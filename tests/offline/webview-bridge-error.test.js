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

function bridgeError() {
	return new Error('Error invoking postMessage: Java object is gone');
}

test('isIgnorableWebViewBridgeError matches a destroyed Android WebView bridge only', () => {
	const api = loadErrorHandlers();
	assert.equal(api.isIgnorableWebViewBridgeError(bridgeError()), true);
	assert.equal(
		api.isIgnorableWebViewBridgeError('Uncaught Error: Error invoking postMessage: Java object is gone'),
		true
	);
	assert.equal(
		api.isIgnorableWebViewBridgeError('Error invoking postMessage: Java exception was raised during method invocation'),
		true
	);
	assert.equal(api.isIgnorableWebViewBridgeError(new TypeError("Cannot read properties of null (reading 'postMessage')")), false);
	assert.equal(api.isIgnorableWebViewBridgeError('Failed to execute \'postMessage\' on \'Worker\': Worker has been terminated'), false);
	assert.equal(api.isIgnorableWebViewBridgeError(''), false);
});

test('isIgnorableWebViewBridgeError matches an injected WebViewJavascriptBridge lookup only', () => {
	const api = loadErrorHandlers();
	assert.equal(api.isIgnorableWebViewBridgeError(new ReferenceError('WebViewJavascriptBridge is not defined')), true);
	assert.equal(
		api.isIgnorableWebViewBridgeError('Uncaught ReferenceError: WebViewJavascriptBridge is not defined'),
		true
	);
	assert.equal(
		api.isIgnorableWebViewBridgeError("Can't find variable: WebViewJavascriptBridge"),
		true
	);
	assert.equal(api.isIgnorableWebViewBridgeError(new ReferenceError('syncInitMap is not defined')), false);
	assert.equal(api.isIgnorableWebViewBridgeError('WeixinJSBridge is not defined'), false);
});

test('a destroyed WebView bridge skips the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = bridgeError();

	api.showErrorPrompt(error);
	api.showErrorPrompt('Uncaught Error: Error invoking postMessage: Java object is gone');
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(
		api.window.onerror('Uncaught Error: Error invoking postMessage: Java object is gone', 'iabjs://navigation_performance_logger_android', 1, 1, error),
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

test('an injected WebViewJavascriptBridge lookup skips the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = new ReferenceError('WebViewJavascriptBridge is not defined');

	api.showErrorPrompt(error);
	api.showErrorPrompt('Uncaught ReferenceError: WebViewJavascriptBridge is not defined');
	api.showErrorPrompt("Can't find variable: WebViewJavascriptBridge");
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(
		api.window.onerror(
			'Uncaught ReferenceError: WebViewJavascriptBridge is not defined',
			'https://example.test/injected.js',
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

	api.showErrorPrompt(new ReferenceError('syncInitMap is not defined'));
	assert.equal(api.pendingExceptionLogs.length, 1);
	assert.equal(api.Sentry.captured.length, 1);
});

test('Sentry drops the Android in-app browser bridge error', () => {
	const sentry = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(sentry, /Java object is gone/);
	assert.match(sentry, /Java exception was raised during method invocation/);
	assert.match(sentry, /WebViewJavascriptBridge/);
	assert.match(sentry, /iabjs:/);
	assert.match(sentry, /navigation_performance_logger_android/);
});
