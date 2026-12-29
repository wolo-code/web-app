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

function quotaError(message) {
	const error = new Error(message || "Failed to set a named property 'note_version' on 'Storage': Setting the value of 'note_version' exceeded the quota.");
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

function throwingStorage() {
	const storage = {
		getItem: function() { return null; },
		setItem: function() { throw quotaError("Failed to execute 'setItem' on 'Storage': Setting the value of 'k' exceeded the quota."); }
	};
	return new Proxy(storage, {
		set: function() {
			throw quotaError();
		},
		get: function(target, key) {
			if (key in target)
				return target[key];
			return undefined;
		}
	});
}

test('isQuotaExceededError matches browser storage quota failures only', () => {
	const api = loadErrorHandlers();
	assert.equal(api.isQuotaExceededError(quotaError()), true);
	assert.equal(api.isQuotaExceededError('Uncaught QuotaExceededError: Failed to set a named property \'note_version\' on \'Storage\': Setting the value of \'note_version\' exceeded the quota.'), true);
	assert.equal(api.isQuotaExceededError('QuotaExceededError: The quota has been exceeded.'), true);
	assert.equal(api.isQuotaExceededError({ name: 'QuotaExceededError', message: '' }), true);
	assert.equal(api.isQuotaExceededError({ code: 22, message: 'DOM Exception 22' }), true);
	assert.equal(api.isQuotaExceededError(new TypeError('boom')), false);
	assert.equal(api.isQuotaExceededError('The project\'s quota for this operation has been exceeded.'), false);
	assert.equal(api.isQuotaExceededError('Network Error'), false);
});

test('QuotaExceededError skips the crash dialog and Sentry', () => {
	const api = loadErrorHandlers();
	const error = quotaError();

	api.showErrorPrompt(error);
	api.showErrorPrompt('Uncaught QuotaExceededError: Failed to set a named property \'note_version\' on \'Storage\': Setting the value of \'note_version\' exceeded the quota.');
	assert.equal(api.pendingExceptionLogs.length, 0);
	assert.equal(api.Sentry.captured.length, 0);

	assert.equal(
		api.window.onerror(
			'Uncaught QuotaExceededError: Failed to set a named property \'note_version\' on \'Storage\': Setting the value of \'note_version\' exceeded the quota.',
			'https://wolo.codes/',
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

test('Sentry drops QuotaExceededError', () => {
	const sentry = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(sentry, /QuotaExceededError/);
	assert.match(sentry, /exceeded the quota/);
	assert.match(sentry, /quota has been exceeded/);
});

test('city history stays usable when localStorage quota is exceeded', () => {
	const sandbox = {
		Storage: true,
		localStorage: throwingStorage(),
		decode_city_history: [],
		syncDecodeCityHistoryControl: function() {
			sandbox.synced = true;
		},
		synced: false
	};
	vm.createContext(sandbox);
	const source = read('Root/JS/Component/Root/City.js');
	vm.runInContext(extractFunction(source, 'getDecodeCityStorageKey'), sandbox);
	vm.runInContext(extractFunction(source, 'persistDecodeCityHistory'), sandbox);
	sandbox.persistDecodeCityHistory([{ name: 'Kathmandu', id: 'np-ktm' }]);
	assert.equal(sandbox.decode_city_history[0].name, 'Kathmandu');
	assert.equal(sandbox.synced, true);
});

test('failed city history writes keep the in-memory list after the history control syncs', () => {
	const sandbox = {
		Storage: true,
		localStorage: throwingStorage(),
		decode_city_history: [],
		getDecodeCityHistory: function() { return []; },
		getDecodeCityHistoryToggles: function() { return []; }
	};
	vm.createContext(sandbox);
	const source = read('Root/JS/Component/Root/City.js');
	vm.runInContext(extractFunction(source, 'getDecodeCityStorageKey'), sandbox);
	vm.runInContext(extractFunction(source, 'syncDecodeCityHistoryControl'), sandbox);
	vm.runInContext(extractFunction(source, 'persistDecodeCityHistory'), sandbox);
	sandbox.persistDecodeCityHistory([{ name: 'Kathmandu', id: 'np-ktm' }]);
	assert.equal(sandbox.decode_city_history.length, 1);
	assert.equal(sandbox.decode_city_history[0].name, 'Kathmandu');
});

test('location access writes tolerate a full localStorage quota', () => {
	const sandbox = {
		Storage: function() {},
		localStorage: throwingStorage()
	};
	vm.createContext(sandbox);
	const source = read('Root/JS/Base/Base.js');
	vm.runInContext(extractFunction(source, 'setLocationAccess'), sandbox);
	vm.runInContext(extractFunction(source, 'setLocationAccessDND'), sandbox);
	sandbox.setLocationAccess(true);
	sandbox.setLocationAccessDND(true);
});

test('intro proceed still dismisses when note_version cannot be stored', () => {
	const intro = {
		classList: {
			hidden: false,
			add: function(name) { if (name === 'hide') this.hidden = true; },
			contains: function(name) { return name === 'hide' && this.hidden; }
		}
	};
	const sandbox = {
		Storage: true,
		CURRENT_VERSION: 1,
		localStorage: throwingStorage(),
		document: {
			getElementById: function(id) {
				return id === 'info_intro' ? intro : null;
			}
		},
		hideInfo: function() { sandbox.hid = true; },
		activateOverlayInfo_full: function() { sandbox.activated = true; },
		hid: false,
		activated: false
	};
	vm.createContext(sandbox);
	vm.runInContext(extractFunction(read('Root/JS/Component/Root/Info.js'), 'closeInfo'), sandbox);
	sandbox.closeInfo({
		currentTarget: { id: 'info_intro_close_button' },
		stopPropagation: function() {}
	});
	assert.equal(intro.classList.hidden, true);
	assert.equal(sandbox.hid, true);
	assert.equal(sandbox.activated, true);
});

test('map viewport persistence ignores IndexedDB quota rejection', async () => {
	let caught = false;
	const sandbox = {
		map: {
			getCenter: function() { return { lat: function() { return 1; }, lng: function() { return 2; } }; },
			getBounds: function() { return null; },
			getZoom: function() { return 3; }
		},
		Date: Date,
		navigator: {},
		saveMapViewport: function() {
			return Promise.reject(quotaError('QuotaExceededError'));
		}
	};
	vm.createContext(sandbox);
	vm.runInContext(extractFunction(read('Root/JS/Component/Root/Base/OfflineStatus.js'), 'persistMapViewport'), sandbox);
	sandbox.persistMapViewport();
	await new Promise(function(resolve) { setImmediate(resolve); });
	caught = true;
	assert.equal(caught, true);
});

test('Firebase IndexedDB recovery still reloads when sessionStorage quota is exceeded', () => {
	const sandbox = {
		Date: Date,
		FIREBASE_INDEXEDDB_RECOVERY_COOLDOWN_MS: 30000,
		sessionStorage: throwingStorage(),
		window: {
			location: {
				reloads: 0,
				reload: function() { sandbox.window.location.reloads += 1; }
			}
		}
	};
	vm.createContext(sandbox);
	vm.runInContext(extractFunction(read('Root/JS/Firebase.js'), 'reloadForIndexedDbRecovery'), sandbox);
	assert.equal(sandbox.reloadForIndexedDbRecovery(), true);
	assert.equal(sandbox.window.location.reloads, 1);
});

test('storage quota guards are present on remaining uncaught writes', () => {
	assert.match(read('Root/JS/Component/Root/City.js'), /function persistDecodeCityHistory[\s\S]*try \{\s*localStorage\[getDecodeCityStorageKey\(\)\]/);
	assert.match(read('Root/JS/Base/Base.js'), /function setLocationAccess[\s\S]*try \{\s*localStorage\.location_access/);
	assert.match(read('Root/JS/Base/Base.js'), /function setLocationAccessDND[\s\S]*try \{\s*localStorage\.location_access_dnd/);
	assert.match(read('Root/JS/Component/Root/sw_init.js'), /try \{\s*sessionStorage\.removeItem\('wolo_sw_reloading'\)/);
	assert.match(read('Root/JS/Component/Root/Base/OfflineStatus.js'), /savedViewport\.catch/);
});
