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

function mapsStorageError() {
	return new Error('Storage mechanism: Storage unavailable');
}

test('isIgnorableMapsStorageError matches the Maps sessionStorage failure only', () => {
	const api = loadErrorHandlers();
	assert.equal(api.isIgnorableMapsStorageError(mapsStorageError()), true);
	assert.equal(
		api.isIgnorableMapsStorageError('Uncaught Error: Storage mechanism: Storage unavailable'),
		true
	);
	assert.equal(api.isIgnorableMapsStorageError('Storage mechanism: Storage disabled'), false);
	assert.equal(api.isIgnorableMapsStorageError('Storage mechanism: Quota exceeded'), false);
	assert.equal(api.isIgnorableMapsStorageError(new TypeError('Cannot read properties of undefined')), false);
	assert.equal(api.isIgnorableMapsStorageError(''), false);
});

test('Maps storage unavailable skips the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = mapsStorageError();

	api.showErrorPrompt(error);
	api.showErrorPrompt('Uncaught Error: Storage mechanism: Storage unavailable');
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(
		api.window.onerror(
			'Uncaught Error: Storage mechanism: Storage unavailable',
			'https://maps.googleapis.com/maps-api-v3/api/js/main.js',
			1,
			1,
			error
		),
		true
	);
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

test('Sentry drops the Maps storage unavailable error', () => {
	const sentry = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(sentry, /Storage mechanism: Storage unavailable/);
});
