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

function deniedStorageError(name) {
	const error = new Error(
		"Failed to read the '" + name + "' property from 'Window': Access is denied for this document."
	);
	error.name = 'SecurityError';
	return error;
}

function denyStorage(sandbox, name) {
	Object.defineProperty(sandbox, name, {
		configurable: true,
		get: function() {
			throw deniedStorageError(name);
		}
	});
}

test('location and version checks survive a denied localStorage getter', () => {
	const sandbox = {
		Storage: function Storage() {},
		CURRENT_VERSION: 1,
		shownInfo: 0,
		showInfo: function() {
			sandbox.shownInfo += 1;
		},
		activateOverlayInfo_full: function() {}
	};
	denyStorage(sandbox, 'localStorage');
	vm.createContext(sandbox);
	vm.runInContext(read('Root/JS/Base/Base.js'), sandbox);

	assert.equal(sandbox.locationAccessInitCheck(), false);
	assert.equal(sandbox.locationAccessCheck(), false);
	assert.equal(sandbox.locationAccessDNDstatus(), false);
	assert.equal(sandbox.locationAccessDNDcheck(), false);
	sandbox.setLocationAccess(true);
	sandbox.setLocationAccessDND(true);
	assert.equal(sandbox.versionCheck(), false);
	assert.equal(sandbox.shownInfo, 1);
});

test('city history reads and writes survive a denied localStorage getter', () => {
	const sandbox = {
		Storage: function Storage() {},
		decode_city_history: [],
		syncDecodeCityHistoryControl: function() {},
		document: { getElementById: function() { return null; } }
	};
	denyStorage(sandbox, 'localStorage');
	vm.createContext(sandbox);
	vm.runInContext(read('Root/JS/Component/Root/City.js'), sandbox);

	assert.equal(sandbox.getDecodeCityHistory().length, 0);
	sandbox.persistDecodeCityHistory([{ name: 'Kathmandu', id: 'np-ktm' }]);
	assert.equal(sandbox.getDecodeCityHistory().length, 0);
});

test('isIgnorableStorageDeniedError matches blocked localStorage and sessionStorage only', () => {
	const source = read('Root/JS/Base/Script.js');
	const start = source.indexOf('function isIgnorableStorageDeniedError');
	const sandbox = {};
	vm.createContext(sandbox);
	vm.runInContext(source.slice(start, source.indexOf('function isIgnorableWebViewBridgeError')), sandbox);

	assert.equal(sandbox.isIgnorableStorageDeniedError(deniedStorageError('localStorage')), true);
	assert.equal(
		sandbox.isIgnorableStorageDeniedError(
			"Uncaught SecurityError: Failed to read the 'sessionStorage' property from 'Window': Access is denied for this document."
		),
		true
	);
	assert.equal(sandbox.isIgnorableStorageDeniedError(new Error('Access is denied for this document.')), false);
	assert.equal(sandbox.isIgnorableStorageDeniedError(new TypeError('localStorage is not defined')), false);
});

test('window.onerror skips the crash dialog for a denied localStorage read', () => {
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

	const error = deniedStorageError('localStorage');
	assert.equal(
		sandbox.window.onerror(
			"Uncaught SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document.",
			'https://wolo.codes/root.js',
			1,
			1,
			error
		),
		true
	);
	assert.equal(sandbox.pendingExceptionLogs.length, 0);
	assert.equal(sandbox.Sentry.captured.length, 0);

	assert.equal(sandbox.window.onerror('boom', '', 0, 0, new Error('boom')), false);
	assert.equal(sandbox.pendingExceptionLogs.length, 1);
});
