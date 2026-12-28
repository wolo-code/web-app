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

function extractFunction(source, name) {
	const start = source.indexOf('function ' + name);
	assert.ok(start > -1, 'missing ' + name);
	const next = source.indexOf('\nfunction ', start + 1);
	return source.slice(start, next === -1 ? source.length : next);
}

function unsupportedEnvironmentError() {
	const error = new Error('This operation is not supported in the environment this application is running on. "location.protocol" must be http, https or chrome-extension and web storage must be enabled.');
	error.code = 'auth/operation-not-supported-in-this-environment';
	return error;
}

function loadFirebaseAuthApi(firebaseAuth) {
	const sandbox = {
		firebase: firebaseAuth === undefined ? undefined : {
			auth: firebaseAuth
		}
	};
	vm.createContext(sandbox);
	vm.runInContext(read('Root/JS/Firebase.js'), sandbox);
	return sandbox;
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

test('isFirebaseAuthUnsupportedEnvironmentError matches the Auth environment rejection only', () => {
	const api = loadFirebaseAuthApi(function() { return {}; });
	const error = unsupportedEnvironmentError();
	assert.equal(api.isFirebaseAuthUnsupportedEnvironmentError(error), true);
	assert.equal(
		api.isFirebaseAuthUnsupportedEnvironmentError('Uncaught Error: ' + error.message),
		true
	);
	assert.equal(
		api.isFirebaseAuthUnsupportedEnvironmentError({
			code: 'auth/web-storage-unsupported',
			message: 'This browser is not supported or 3rd party cookies and data may be disabled.'
		}),
		true
	);
	assert.equal(api.isFirebaseAuthUnsupportedEnvironmentError(new Error('Network Error')), false);
	assert.equal(api.isFirebaseAuthUnsupportedEnvironmentError({ code: 'auth/network-request-failed' }), false);
	assert.equal(api.isFirebaseAuthUnsupportedEnvironmentError(''), false);
});

test('getFirebaseAuth returns null when Auth rejects the current environment', () => {
	const error = unsupportedEnvironmentError();
	const api = loadFirebaseAuthApi(function() {
		throw error;
	});
	assert.equal(api.getFirebaseAuth(), null);
	assert.equal(api.getFirebaseCurrentUser(), null);
});

test('initApp stays signed out when getRedirectResult rejects an unsupported environment', async () => {
	const error = unsupportedEnvironmentError();
	const captured = [];
	const sandbox = {
		firebase: {
			auth: function() {
				return {
					currentUser: null,
					getRedirectResult: function() {
						return Promise.reject(error);
					}
				};
			}
		},
		signedOut: 0,
		Sentry: {
			captureException: function(err) {
				captured.push(err);
			}
		},
		isFirebaseIndexedDbClosingError: function() { return false; },
		isFirebaseAuthNetworkError: function() { return false; },
		recoverFirebaseIndexedDbConnection: function() {},
		showSignedOutAccountChrome: function() {
			sandbox.signedOut += 1;
		}
	};
	vm.createContext(sandbox);
	vm.runInContext(read('Root/JS/Firebase.js'), sandbox);
	vm.runInContext(extractFunction(read('Root/JS/Component/Root/Script.js'), 'initApp'), sandbox);
	sandbox.initApp();
	await Promise.resolve();
	await Promise.resolve();
	assert.equal(sandbox.signedOut, 1);
	assert.equal(captured.length, 0);
});

test('an unsupported Auth environment skips the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = unsupportedEnvironmentError();

	api.showErrorPrompt(error);
	api.showErrorPrompt('Uncaught Error: ' + error.message);
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(
		api.window.onerror('Uncaught Error: ' + error.message, 'https://www.gstatic.com/firebasejs/7.14.2/firebase-auth.js', 1, 1, error),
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

test('Sentry drops the Firebase Auth unsupported-environment error', () => {
	const sentry = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(sentry, /operation-not-supported-in-this-environment/);
	assert.match(sentry, /web storage must be enabled/);
	assert.match(read('Root/JS/Component/Root/Script.js'), /isFirebaseAuthUnsupportedEnvironmentError/);
	assert.match(read('Root/JS/Component/Console/Script.js'), /isFirebaseAuthUnsupportedEnvironmentError/);
});
