// var database;
// var refCityCenter;
// var geoFire;

var firebaseDatabaseRetryStarted = false;
var firebaseSdkRetryAttempted = false;
var firebaseClientUnavailable = false;

function hasFirebaseDatabase() {
	return typeof firebase == 'object' && typeof firebase.database == 'function';
}

function findFirebaseSdkScript(fileName) {
	return document.querySelector('script[src*="/' + fileName + '"]');
}

function appendFirebaseSdkRetry(source, onload, onerror) {
	var retry = document.createElement('script');
	retry.src = source.src + (source.src.indexOf('?') == -1 ? '?' : '&') + '_retry=' + Date.now();
	retry.onload = onload;
	retry.onerror = onerror;
	document.head.appendChild(retry);
}

function finishFirebaseSdkRetry() {
	firebaseDatabaseRetryStarted = false;
	if(typeof initLoad == 'function')
		initLoad();
}

function retryFirebaseDatabaseSdk() {
	var appSource;
	var databaseSource;
	if(firebaseDatabaseRetryStarted)
		return true;
	if(firebaseSdkRetryAttempted)
		return false;
	appSource = findFirebaseSdkScript('firebase-app.js');
	databaseSource = findFirebaseSdkScript('firebase-database.js');
	if(typeof firebase != 'object' && !appSource && !databaseSource)
		return false;
	if(typeof firebase == 'object' && typeof firebase.database != 'function' && !databaseSource)
		return false;
	firebaseSdkRetryAttempted = true;
	firebaseDatabaseRetryStarted = true;
	function loadDatabase() {
		if(!databaseSource || (typeof firebase == 'object' && typeof firebase.database == 'function')) {
			finishFirebaseSdkRetry();
			return;
		}
		appendFirebaseSdkRetry(databaseSource, finishFirebaseSdkRetry, finishFirebaseSdkRetry);
	}
	if(typeof firebase != 'object' && appSource) {
		appendFirebaseSdkRetry(appSource, loadDatabase, finishFirebaseSdkRetry);
		return true;
	}
	loadDatabase();
	return true;
}

function markFirebaseClientUnavailable() {
	firebaseClientUnavailable = true;
	database = null;
	refCityCenter = null;
	geoFire = null;
	if(typeof showNotification == 'function')
		showNotification('Using cached data while Firebase is unavailable');
}

function isFirebaseAuthNetworkError(error) {
	var message = '';
	if(error) {
		if(error.message)
			message = error.message;
		else if(typeof error == 'string')
			message = error;
	}
	if(error && error.code == 'auth/network-request-failed')
		return true;
	return message.indexOf('Network Error') != -1
		|| message.indexOf('network-request-failed') != -1
		|| message.indexOf('Failed to fetch') != -1
		|| message.indexOf('Load failed') != -1;
}

function isFirebaseIndexedDbClosingError(error) {
	var message = '';
	if(error) {
		if(error.message)
			message = error.message;
		else if(typeof error == 'string')
			message = error;
	}
	var closing = message.indexOf('database connection is closing') != -1
		|| message.indexOf('database connection is closed') != -1;
	return message.indexOf('Database deleted by request of the user') != -1
		|| (closing && (!error || !error.name || error.name == 'InvalidStateError'));
}

function isFirebaseInstallationError(error) {
	var message = '';
	if(error) {
		if(error.code && typeof error.code == 'string' && error.code.indexOf('installations/') != -1)
			return true;
		if(error.message)
			message = error.message;
		else if(typeof error == 'string')
			message = error;
	}
	return message.indexOf('installations/') != -1 || message.indexOf('Installations:') != -1;
}

function isFirebaseUiMissingError(error) {
	var message = '';
	if(error) {
		if(error.message)
			message = error.message;
		else if(typeof error == 'string')
			message = error;
	}
	return message.indexOf('firebaseui') != -1 || message.indexOf('firebase ui') != -1;
}

function isFirebaseAuthUnsupportedEnvironmentError(error) {
	var message = '';
	var code = '';
	if(typeof error == 'string')
		message = error;
	else if(error) {
		if(error.code)
			code = String(error.code);
		if(error.message)
			message = String(error.message);
	}
	if(code == 'auth/operation-not-supported-in-this-environment'
		|| code == 'auth/web-storage-unsupported')
		return true;
	return message.indexOf('operation-not-supported-in-this-environment') != -1
		|| message.indexOf('web storage must be enabled') != -1
		|| message.indexOf('3rd party cookies and data may be disabled') != -1;
}

function getFirebaseAuth() {
	if(typeof firebase != 'object' || !firebase || typeof firebase.auth != 'function')
		return null;
	try {
		return firebase.auth();
	} catch(error) {
		if(isFirebaseAuthUnsupportedEnvironmentError(error))
			return null;
		throw error;
	}
}

function getFirebaseCurrentUser() {
	var auth = getFirebaseAuth();
	if(!auth)
		return null;
	try {
		return auth.currentUser || null;
	} catch(error) {
		if(isFirebaseAuthUnsupportedEnvironmentError(error))
			return null;
		throw error;
	}
}

var firebaseIndexedDbRecoveryPending = false;
var firebasePageUnloading = false;
var firebaseResumeRecoveryReady = false;
var FIREBASE_INDEXEDDB_RECOVERY_COOLDOWN_MS = 30000;

function isFirebasePageLeaving() {
	if(firebasePageUnloading)
		return true;
	return typeof document != 'undefined' && document.visibilityState == 'hidden';
}

function reloadForIndexedDbRecovery() {
	var now = Date.now();
	var last = 0;
	if(typeof sessionStorage != 'undefined' && sessionStorage.firebase_indexeddb_recovery_at)
		last = Number(sessionStorage.firebase_indexeddb_recovery_at) || 0;
	if(last && now - last < FIREBASE_INDEXEDDB_RECOVERY_COOLDOWN_MS)
		return true;
	if(typeof sessionStorage != 'undefined')
		sessionStorage.firebase_indexeddb_recovery_at = String(now);
	window.location.reload();
	return true;
}

function recoverFirebaseIndexedDbConnection() {
	if(isFirebasePageLeaving()) {
		firebaseIndexedDbRecoveryPending = true;
		return true;
	}
	firebaseIndexedDbRecoveryPending = false;
	return reloadForIndexedDbRecovery();
}

function flushPendingIndexedDbRecovery() {
	if(!firebaseIndexedDbRecoveryPending || isFirebasePageLeaving())
		return;
	recoverFirebaseIndexedDbConnection();
}

function firebaseResumeRecoveryInit() {
	if(firebaseResumeRecoveryReady)
		return;
	firebaseResumeRecoveryReady = true;
	window.addEventListener('pagehide', function() {
		firebasePageUnloading = true;
	}, true);
	window.addEventListener('pageshow', function() {
		firebasePageUnloading = false;
		flushPendingIndexedDbRecovery();
	}, true);
	if(typeof document != 'undefined') {
		document.addEventListener('visibilitychange', function() {
			if(document.visibilityState == 'visible') {
				firebasePageUnloading = false;
				flushPendingIndexedDbRecovery();
			}
		});
	}
	window.addEventListener('error', function(event) {
		if(isFirebaseUiMissingError(event.error || event.message)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}
		if(isFirebaseInstallationError(event.error || event.message)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}
		if(isFirebaseIndexedDbClosingError(event.error || event.message)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			recoverFirebaseIndexedDbConnection(event.error || new Error(event.message));
		}
	}, true);
	window.addEventListener('unhandledrejection', function(event) {
		if(isFirebaseUiMissingError(event.reason)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}
		if(isFirebaseInstallationError(event.reason)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}
		if(isFirebaseIndexedDbClosingError(event.reason)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			recoverFirebaseIndexedDbConnection(event.reason);
		}
	}, true);
}

function firebaseInit() {
	if(hasFirebaseDatabase()) {
		firebaseClientUnavailable = false;
		firebaseResumeRecoveryInit();
		pushLoader();
		firebase.initializeApp(FIREBASE_CONFIG);
		popLoader();
		if(typeof authInit != 'undefined') {
			try {
				authInit();
			} catch(authError) {
				console.warn('Firebase Auth UI initialization deferred or failed:', authError);
			}
		}
		if(typeof firebase.analytics != 'undefined') {
			try {
				analytics = firebase.analytics();
			} catch(analyticsError) {}
		}
		if(typeof firebase.performance != 'undefined') {
			try {
				perf = firebase.performance();
			} catch(perfError) {}
		}
		database = firebase.database();
		refCityCenter = database.ref('CityCenter');
		return true;
	}
	if(retryFirebaseDatabaseSdk())
		return false;
	markFirebaseClientUnavailable();
	return true;
}

function geoFireInit() {
	if(geoFire != null)
		return true;
	if(!refCityCenter || typeof GeoFire != 'function')
		return false;
	geoFire = new GeoFire(refCityCenter);
	return true;
}
