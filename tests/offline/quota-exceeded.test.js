'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..', '..');

function read(filePath) {
	return fs.readFileSync(path.join(repoRoot, filePath), 'utf8');
}

function quotaError(message = '') {
	const error = new Error(message);
	error.name = 'QuotaExceededError';
	error.code = 22;
	return error;
}

function loadErrorHandlers() {
	const source = read('Root/JS/Base/Script.js');
	const start = source.indexOf('function normalizeException');
	const sandbox = {
		pendingExceptionLogs: [],
		listeners: {},
		Sentry: {
			captured: [],
			captureException: function(error) {
				this.captured.push(error);
			}
		},
		document: {
			getElementById: function() {
				return null;
			}
		},
		queueMicrotask: queueMicrotask,
		setTimeout: setTimeout
	};
	sandbox.window = {
		addEventListener: function(type, fn) {
			sandbox.listeners[type] = fn;
		}
	};
	vm.createContext(sandbox);
	vm.runInContext(source.slice(start), sandbox);
	return sandbox;
}

function quotaStorage() {
	const store = {};
	return {
		getItem: function(key) {
			return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
		},
		setItem: function() {
			throw quotaError('Failed to execute \'setItem\' on \'Storage\': exceeded the quota.');
		},
		removeItem: function(key) {
			delete store[key];
		}
	};
}

test('isQuotaExceededError matches empty, Chrome, and Safari quota failures', () => {
	const api = loadErrorHandlers();
	assert.equal(api.isQuotaExceededError(quotaError('')), true);
	assert.equal(api.isQuotaExceededError(quotaError('Failed to set a named property \'decode_city_history\' on \'Storage\': Setting the value of \'decode_city_history\' exceeded the quota.')), true);
	assert.equal(api.isQuotaExceededError('Uncaught QuotaExceededError: The quota has been exceeded.'), true);
	assert.equal(api.isQuotaExceededError({ name: 'QuotaExceededError', message: '' }), true);
	assert.equal(api.isQuotaExceededError({ code: 22, message: '' }), true);
	assert.equal(api.isQuotaExceededError(new TypeError('boom')), false);
	assert.equal(api.isQuotaExceededError('Database deleted by request of the user'), false);
});

test('quota exhaustion skips the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = quotaError('');

	api.showErrorPrompt(error);
	api.showErrorPrompt('QuotaExceededError');
	api.showErrorPrompt('Uncaught QuotaExceededError: exceeded the quota.');
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(api.window.onerror('QuotaExceededError', '', 0, 0, error), true);
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	let prevented = false;
	api.listeners.unhandledrejection({
		reason: error,
		preventDefault: function() {
			prevented = true;
		}
	});
	assert.equal(prevented, true);
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	api.showErrorPrompt(new TypeError('boom'));
	assert.equal(api.pendingExceptionLogs.length, 1);
	assert.equal(api.Sentry.captured.length, 1);
});

test('city history and location writes keep the session when storage quota is full', () => {
	const sandbox = {
		Storage: true,
		decode_city_history: [],
		synced: 0,
		localStorage: {},
		syncDecodeCityHistoryControl: function() {
			sandbox.synced += 1;
		}
	};
	Object.defineProperty(sandbox.localStorage, 'decode_city_history', {
		set: function() {
			throw quotaError('');
		},
		get: function() {
			return undefined;
		}
	});
	Object.defineProperty(sandbox.localStorage, 'location_access', {
		set: function() {
			throw quotaError('');
		}
	});
	Object.defineProperty(sandbox.localStorage, 'location_access_dnd', {
		set: function() {
			throw quotaError('');
		}
	});
	vm.createContext(sandbox);
	const cityJs = read('Root/JS/Component/Root/City.js');
	vm.runInContext(cityJs.slice(
		cityJs.indexOf('function getDecodeCityStorageKey'),
		cityJs.indexOf('function cloneDecodeCity')
	), sandbox);
	vm.runInContext(read('Root/JS/Base/Base.js'), sandbox);

	sandbox.persistDecodeCityHistory([{ name: 'Quota City', id: 'quota-city' }]);
	assert.equal(sandbox.decode_city_history[0].name, 'Quota City');
	assert.equal(sandbox.synced, 1);

	sandbox.setLocationAccess(true);
	sandbox.setLocationAccessDND(false);
});

test('Sentry drops QuotaExceededError even when the browser supplies no message', () => {
	const sentry = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(sentry, /QuotaExceededError/);
	assert.match(sentry, /exceeded the quota/);
	assert.match(sentry, /beforeSend/);
	assert.match(read('Root/JS/Component/Root/City.js'), /localStorage\[getDecodeCityStorageKey\(\)\] = JSON\.stringify\(history\);/);
	assert.match(read('Root/JS/Base/Base.js'), /localStorage\.location_access = \(status == true\);/);
	assert.match(read('Root/JS/Component/Root/Info.js'), /localStorage\.note_version = CURRENT_VERSION;/);
	assert.match(read('Root/JS/Component/Root/Base/OfflineStatus.js'), /saveMapViewport\(viewport\)\.catch/);
	assert.match(read('Root/JS/Component/Root/Base/OfflineStore.js'), /saveWordListSnapshot\(formatted\)\.catch/);
	assert.match(read('Root/JS/Component/Root/Base/OfflineStore.js'), /saveWordListSnapshot\(list\)\.catch/);
});
