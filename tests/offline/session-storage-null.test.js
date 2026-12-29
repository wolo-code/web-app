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

function extractFunction(source, name, stopMarker) {
	const start = source.indexOf('function ' + name);
	assert.ok(start > -1, 'missing ' + name);
	const next = source.indexOf('\nfunction ', start + 1);
	const stop = stopMarker ? source.indexOf(stopMarker, start + 1) : -1;
	let end = source.length;
	if(next !== -1)
		end = Math.min(end, next);
	if(stop !== -1)
		end = Math.min(end, stop);
	return source.slice(start, end);
}

function nullSessionStorage(sandbox) {
	Object.defineProperty(sandbox, 'sessionStorage', {
		configurable: true,
		get: function() {
			return null;
		}
	});
}

test('service worker load still registers when sessionStorage is null', async () => {
	const handlers = {};
	let registered = 0;
	const registration = { waiting: null, addEventListener() {}, update: async () => {} };
	const sandbox = {
		navigator: {
			serviceWorker: {
				register: async () => {
					registered += 1;
					return registration;
				}
			}
		},
		window: {
			addEventListener: (name, fn) => {
				handlers[name] = fn;
			}
		}
	};
	nullSessionStorage(sandbox);
	vm.runInNewContext(read('Root/JS/Component/Root/sw_init.js'), sandbox);

	assert.doesNotThrow(() => handlers.load());
	await new Promise(resolve => setImmediate(resolve));
	assert.equal(registered, 1);
});

test('controllerchange survives a null sessionStorage read', () => {
	const handlers = {};
	const sandbox = {
		navigator: {
			onLine: true,
			serviceWorker: {
				addEventListener: (name, fn) => {
					handlers[name] = fn;
				}
			}
		},
		document: {
			getElementById: () => null,
			createElement: () => ({
				id: '',
				className: '',
				setAttribute() {},
				innerHTML: ''
			}),
			body: { appendChild() {} },
			addEventListener() {}
		},
		window: {
			addEventListener() {}
		}
	};
	nullSessionStorage(sandbox);
	vm.createContext(sandbox);
	vm.runInContext(read('Root/JS/Component/Root/Base/OfflineStatus.js'), sandbox);
	sandbox.registerServiceWorkerUpdates();
	assert.equal(typeof handlers.controllerchange, 'function');
	assert.doesNotThrow(() => handlers.controllerchange());
});

test('IndexedDB recovery reload survives a null sessionStorage object', () => {
	const sandbox = {
		Date,
		firebaseIndexedDbRecoveryPending: false,
		FIREBASE_INDEXEDDB_RECOVERY_COOLDOWN_MS: 30000,
		reloads: 0,
		window: {
			location: {
				reload: function() {
					sandbox.reloads += 1;
				}
			}
		}
	};
	nullSessionStorage(sandbox);
	vm.createContext(sandbox);
	vm.runInContext(extractFunction(read('Root/JS/Firebase.js'), 'reloadForIndexedDbRecovery'), sandbox);
	assert.doesNotThrow(() => sandbox.reloadForIndexedDbRecovery());
	assert.equal(sandbox.reloads, 1);
});
