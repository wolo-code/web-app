'use strict';

var OFFLINE_DB_NAME = 'wolo-offline';
var OFFLINE_DB_VERSION = 1;
var offlineDbPromise = null;
var offlineDb = null;

function isRecoverableOfflineDbError(error) {
	var message = '';
	var name = '';
	if (error) {
		if (error.name)
			name = error.name;
		if (error.message)
			message = String(error.message);
		else if (typeof error == 'string')
			message = error;
	}
	var closing = message.indexOf('database connection is closing') != -1
		|| message.indexOf('database connection is closed') != -1;
	return message.indexOf('Database deleted by request of the user') != -1
		|| (closing && (!name || name == 'InvalidStateError'));
}

function invalidateOfflineDb(db) {
	if (db) {
		db.onclose = null;
		db.onversionchange = null;
	}
	if (offlineDb === db) {
		offlineDb = null;
		offlineDbPromise = null;
	}
	if (db && typeof db.close == 'function') {
		try {
			db.close();
		} catch (error) {
			void error;
		}
	}
}

function watchOfflineDb(db) {
	offlineDb = db;
	db.onversionchange = function() {
		invalidateOfflineDb(db);
	};
	db.onclose = function() {
		if (offlineDb === db) {
			offlineDb = null;
			offlineDbPromise = null;
		}
	};
	return db;
}

function stopIndexedDbErrorEvent(event) {
	if (event && typeof event.preventDefault == 'function') {
		event.preventDefault();
	}
}

function openOfflineDb() {
	if (offlineDbPromise) {
		return offlineDbPromise;
	}
	if (typeof indexedDB === 'undefined') {
		return Promise.reject(new Error('IndexedDB unavailable'));
	}
	var promise = new Promise(function(resolve, reject) {
		var request;
		try {
			request = indexedDB.open(OFFLINE_DB_NAME, OFFLINE_DB_VERSION);
		} catch (error) {
			reject(error);
			return;
		}
		request.onupgradeneeded = function(event) {
			var db = event.target.result;
			if (!db.objectStoreNames.contains('wordList')) {
				db.createObjectStore('wordList');
			}
			if (!db.objectStoreNames.contains('cityDetail')) {
				db.createObjectStore('cityDetail');
			}
			if (!db.objectStoreNames.contains('cityCenter')) {
				db.createObjectStore('cityCenter');
			}
			if (!db.objectStoreNames.contains('saveQueue')) {
				db.createObjectStore('saveQueue', { keyPath: 'id' });
			}
			if (!db.objectStoreNames.contains('meta')) {
				db.createObjectStore('meta');
			}
		};
		request.onsuccess = function(event) {
			resolve(watchOfflineDb(event.target.result));
		};
		request.onerror = function(event) {
			stopIndexedDbErrorEvent(event);
			reject(request.error || new Error('Failed to open offline database'));
		};
	});
	var opened = promise.then(function(db) {
		return db;
	}, function(error) {
		if (offlineDbPromise === opened)
			offlineDbPromise = null;
		throw error;
	});
	offlineDbPromise = opened;
	return offlineDbPromise;
}

function withOfflineDb(operation, allowRetry) {
	var connection;
	return openOfflineDb().then(function(db) {
		connection = db;
		return operation(db);
	}).catch(function(error) {
		if (allowRetry !== false && isRecoverableOfflineDbError(error)) {
			if (connection) {
				invalidateOfflineDb(connection);
			}
			return withOfflineDb(operation, false);
		}
		throw error;
	});
}

function withStore(storeName, mode, onStore) {
	return withOfflineDb(function(db) {
		var tx = db.transaction(storeName, mode);
		var store = tx.objectStore(storeName);
		return new Promise(function(resolve, reject) {
			var value;
			try {
				value = onStore(store);
			} catch (error) {
				reject(error);
				return;
			}
			tx.oncomplete = function() {
				resolve(value);
			};
			tx.onerror = function(event) {
				stopIndexedDbErrorEvent(event);
				reject(tx.error || new Error('IndexedDB transaction failed'));
			};
			tx.onabort = function(event) {
				stopIndexedDbErrorEvent(event);
				reject(tx.error || new Error('IndexedDB transaction aborted'));
			};
		});
	});
}

function offlineStoreGet(storeName, key) {
	return withOfflineDb(function(db) {
		var tx = db.transaction(storeName, 'readonly');
		var request = tx.objectStore(storeName).get(key);
		return new Promise(function(resolve, reject) {
			var value;
			request.onsuccess = function() {
				value = request.result;
			};
			tx.oncomplete = function() {
				resolve(value);
			};
			tx.onerror = function(event) {
				stopIndexedDbErrorEvent(event);
				reject(tx.error || request.error || new Error('IndexedDB get failed'));
			};
			tx.onabort = tx.onerror;
		});
	});
}

function offlineStorePut(storeName, key, value) {
	return withStore(storeName, 'readwrite', function(store) {
		store.put(value, key);
	});
}

function offlineStoreGetAll(storeName) {
	return withOfflineDb(function(db) {
		var tx = db.transaction(storeName, 'readonly');
		var request = tx.objectStore(storeName).getAll();
		return new Promise(function(resolve, reject) {
			var value = [];
			request.onsuccess = function() {
				value = request.result || [];
			};
			tx.oncomplete = function() {
				resolve(value);
			};
			tx.onerror = function(event) {
				stopIndexedDbErrorEvent(event);
				reject(tx.error || request.error || new Error('IndexedDB getAll failed'));
			};
			tx.onabort = tx.onerror;
		});
	});
}

function offlineStoreDelete(storeName, key) {
	return withStore(storeName, 'readwrite', function(store) {
		store.delete(key);
	});
}

function saveWordListSnapshot(list) {
	return offlineStorePut('wordList', 'current', list);
}

function getWordListSnapshot() {
	return offlineStoreGet('wordList', 'current');
}

function plainCityCenter(center) {
	if (!center) {
		return null;
	}
	var lat = typeof center.lat === 'function' ? center.lat() : center.lat;
	var lng = typeof center.lng === 'function' ? center.lng() : center.lng;
	if (lat == null || lng == null || !isFinite(Number(lat)) || !isFinite(Number(lng))) {
		return null;
	}
	return { lat: Number(lat), lng: Number(lng) };
}

function sanitizeCityDetail(city) {
	if (!city) {
		return null;
	}
	var payload = {
		name: city.name || null,
		name_id: city.name_id || null,
		accent: city.accent || null,
		country: city.country || null,
		administrative_level_1: city.administrative_level_1 || null,
		administrative_level_2: city.administrative_level_2 || null,
		locality: city.locality || null,
		gp_id: city.gp_id || null
	};
	if (city.name_id == null && city.name) {
		payload.name_id = String(city.name).toLowerCase();
	}
	return payload;
}

function cacheCityDetail(id, city) {
	if (!id || !city) {
		return Promise.resolve();
	}
	var payload = sanitizeCityDetail(city);
	if (!payload) {
		return Promise.resolve();
	}
	return offlineStorePut('cityDetail', id, payload);
}

function getCachedCityDetail(id) {
	return offlineStoreGet('cityDetail', id).then(function(city) {
		if (!city) {
			return null;
		}
		city.id = id;
		return city;
	});
}

function cacheCityCenter(id, center) {
	var plain = plainCityCenter(center);
	if (!id || !plain) {
		return Promise.resolve();
	}
	return offlineStorePut('cityCenter', id, plain);
}

function getCachedCityCenter(id) {
	return offlineStoreGet('cityCenter', id);
}

function scanCityDetail(matchFn) {
	return withOfflineDb(function(db) {
		var tx = db.transaction('cityDetail', 'readonly');
		var request = tx.objectStore('cityDetail').openCursor();
		return new Promise(function(resolve, reject) {
			var matches = [];
			request.onsuccess = function(event) {
				var cursor = event.target.result;
				if (!cursor) {
					return;
				}
				var city = cursor.value;
				if (city && matchFn(city, cursor.key)) {
					city.id = cursor.key;
					matches.push(city);
				}
				cursor.continue();
			};
			tx.oncomplete = function() {
				resolve(matches);
			};
			tx.onerror = function(event) {
				stopIndexedDbErrorEvent(event);
				reject(tx.error || request.error || new Error('IndexedDB city scan failed'));
			};
			tx.onabort = tx.onerror;
		});
	});
}

function findCachedCitiesByNameId(name_id) {
	if (name_id == null || name_id === '') {
		return Promise.resolve([]);
	}
	var needle = String(name_id).toLowerCase();
	return scanCityDetail(function(city) {
		var candidate = city.name_id != null ? city.name_id : city.name;
		return candidate != null && String(candidate).toLowerCase() === needle;
	});
}

function findCachedCityByGpId(gp_id) {
	if (!gp_id) {
		return Promise.resolve(null);
	}
	return scanCityDetail(function(city) {
		return city.gp_id === gp_id;
	}).then(function(matches) {
		return matches.length ? matches[0] : null;
	});
}

function saveMapViewport(viewport) {
	return offlineStorePut('meta', 'mapViewport', viewport);
}

function getMapViewport() {
	return offlineStoreGet('meta', 'mapViewport');
}

function getOfflineSaveQueue() {
	return offlineStoreGetAll('saveQueue');
}

function putOfflineSaveQueueItem(item) {
	return withStore('saveQueue', 'readwrite', function(store) {
		store.put(item);
	});
}

function deleteOfflineSaveQueueItem(id) {
	return offlineStoreDelete('saveQueue', id);
}

function loadBootstrapWordList() {
	return fetch('/offline-data/WordList.json', { cache: 'no-store' })
		.then(function(response) {
			if (!response.ok) {
				throw new Error('bootstrap word list missing');
			}
			return response.json();
		});
}

function applyWordListSnapshot(list) {
	if (!list) {
		return false;
	}
	wordList = new WordList(list);
	city_styled_wordlist = wordList.curList;
	return true;
}

var CANONICAL_WORDLIST_BASE = 'https://wordlist.wcodes.org/';

function getWordListVersion() {
	return offlineStoreGet('wordList', 'version')
		.then(function(version) { return Number.isInteger(version) ? version : 0; })
		.catch(function() { return 0; });
}

function saveWordListVersion(version) {
	return offlineStorePut('wordList', 'version', version);
}

function fetchCanonicalJson(name) {
	return fetch(CANONICAL_WORDLIST_BASE + name, { cache: 'no-cache' })
		.then(function(response) {
			return response.ok ? response.json() : null;
		});
}

// wordlist.json is a plain array (v3) or { version, words } (v4+); retired words come from aliases.json.
// A version change (or any content change) replaces the snapshot; an older version never replaces a newer one.
function syncCanonicalWordListInBackground() {
	if (typeof fetch !== 'function') {
		return Promise.resolve(false);
	}
	if (typeof navigator !== 'undefined' && navigator.onLine === false) {
		return Promise.resolve(false);
	}
	return fetchCanonicalJson('wordlist.json')
		.then(function(raw) {
			var canon = normalizeCanonicalWordList(raw);
			if (!canon) {
				return false;
			}
			var aliasesRequest = canon.version >= 4
				? fetchCanonicalJson('aliases.json').catch(function() { return null; })
				: Promise.resolve(null);
			return Promise.all([aliasesRequest, getWordListVersion()]).then(function(results) {
				var aliases = results[0];
				var storedVersion = results[1];
				if (canon.version < storedVersion) {
					return false;
				}
				if (canon.version >= 4 && (!aliases || aliases.version !== canon.version)) {
					return false;
				}
				var existing = (wordList && wordList.wordList) ? wordList.wordList : [];
				var formatted = mergeCanonicalWordList(canon, aliases, existing);
				if (!formatted) {
					return false;
				}
				if (JSON.stringify(formatted) !== JSON.stringify(existing) || canon.version !== storedVersion) {
					applyWordListSnapshot(formatted);
					saveWordListSnapshot(formatted).catch(function() {});
					saveWordListVersion(canon.version).catch(function() {});
				}
				return true;
			});
		})
		.catch(function() {
			return false;
		});
}

function initOfflineWordList() {
	return getWordListSnapshot()
		.then(function(snapshot) {
			if (applyWordListSnapshot(snapshot)) {
				initData();
				syncCanonicalWordListInBackground();
				return true;
			}
			return loadBootstrapWordList().then(function(list) {
				if (applyWordListSnapshot(list)) {
					initData();
					saveWordListSnapshot(list).catch(function() {});
					syncCanonicalWordListInBackground();
					return true;
				}
				return false;
			});
		})
		.catch(function() {
			return false;
		});
}

function isOfflineMode() {
	if(typeof firebaseClientUnavailable != 'undefined' && firebaseClientUnavailable)
		return true;
	return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function mergeCityWithCenter(city, center) {
	if (!city) {
		return null;
	}
	var plain = plainCityCenter(center);
	if (plain) {
		city.center = plain;
	}
	return city;
}

function getCityFromCache(id, callback) {
	getCachedCityDetail(id).then(function(city) {
		if (!city) {
			callback(null);
			return;
		}
		getCachedCityCenter(id).then(function(center) {
			callback(mergeCityWithCenter(city, center));
		});
	}).catch(function() {
		callback(null);
	});
}

function rememberCity(city) {
	if (!city || !city.id) {
		return Promise.resolve();
	}
	var center = plainCityCenter(city.center);
	if (center) {
		city.center = center;
	}
	return cacheCityDetail(city.id, city).then(function() {
		if (center) {
			return cacheCityCenter(city.id, center);
		}
	}).catch(function() {
		return null;
	});
}

function seedCitiesFromHistory(history) {
	if (!history || !history.length) {
		return Promise.resolve();
	}
	return history.reduce(function(chain, city) {
		return chain.then(function() {
			return rememberCity(city);
		});
	}, Promise.resolve());
}
