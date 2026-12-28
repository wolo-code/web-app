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

function permissionDeniedError() {
	const error = new Error('The user denied permission to access the database.');
	error.name = 'UnknownError';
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

function createDeniedIndexedDb() {
	const state = { opens: 0, prevented: 0 };
	const indexedDB = {
		open: function() {
			state.opens += 1;
			const request = {};
			setTimeout(function() {
				request.error = permissionDeniedError();
				if (request.onerror) {
					request.onerror({
						preventDefault: function() {
							state.prevented += 1;
						}
					});
				}
			}, 0);
			return request;
		}
	};
	return { indexedDB: indexedDB, state: state };
}

test('permission-denied IndexedDB errors are recognized without matching unrelated failures', () => {
	const api = loadErrorHandlers();
	assert.equal(api.isIndexedDbPermissionDeniedError(permissionDeniedError()), true);
	assert.equal(api.isIndexedDbPermissionDeniedError('UnknownError: The user denied permission to access the database.'), true);
	assert.equal(api.isIndexedDbPermissionDeniedError('Uncaught UnknownError: The user denied permission to access the database.'), true);
	assert.equal(api.isIndexedDbPermissionDeniedError({ name: 'UnknownError', message: 'Internal error' }), false);
	assert.equal(api.isIndexedDbUserDeletedError(permissionDeniedError()), false);
	assert.equal(api.isIgnorableIndexedDbAccessError(permissionDeniedError()), true);
});

test('permission-denied IndexedDB errors skip the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = permissionDeniedError();
	api.showErrorPrompt(error);
	api.showErrorPrompt('UnknownError: The user denied permission to access the database.');
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(api.window.onerror('Uncaught UnknownError: The user denied permission to access the database.', '', 0, 0, error), true);
	assert.equal(api.pendingExceptionLogs.length, 0);

	let prevented = false;
	api.listeners.unhandledrejection({
		reason: error,
		preventDefault: function() {
			prevented = true;
		}
	});
	assert.equal(prevented, true);
	assert.equal(api.Sentry.captured.length, 0);

	api.showErrorPrompt(new TypeError('boom'));
	assert.equal(api.pendingExceptionLogs.length, 1);
	assert.equal(api.Sentry.captured.length, 1);
});

test('Sentry init ignores the browser database permission message', () => {
	const source = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(source, /The user denied permission to access the database/);
});

test('offline store does not retry a permission-denied IndexedDB open', async () => {
	const fake = createDeniedIndexedDb();
	const sandbox = {
		indexedDB: fake.indexedDB,
		setTimeout: setTimeout
	};
	vm.createContext(sandbox);
	vm.runInContext(read('Root/JS/Component/Root/Base/OfflineStore.js'), sandbox);
	await assert.rejects(sandbox.offlineStoreGet('meta', 'mapViewport'), /denied permission to access the database/);
	assert.equal(fake.state.opens, 1);
	assert.equal(fake.state.prevented, 1);
});

test('auth treats a permission-denied IndexedDB error as signed out', () => {
	const source = read('Root/JS/Component/Root/Script.js');
	assert.match(source, /isIndexedDbPermissionDeniedError\(error\)/);
	assert.match(source, /showSignedOutAccountChrome\(\)/);
	assert.match(read('Root/JS/Component/Console/Script.js'), /isIndexedDbPermissionDeniedError\(error\)/);
});
