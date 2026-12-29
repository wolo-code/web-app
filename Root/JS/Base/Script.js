var pendingInitMap;
var clickHandler;
var map;
var pendingExceptionLogs = [];
var EXCEPTION_RELOAD_ATTEMPTED_KEY = 'wolo_exception_reload_attempted';
var EXCEPTION_RELOAD_DELAY_MS = 5000;
var exceptionReloadTimer = null;
var cacheReloadInProgress = false;

function getGooglePlacesLibrary() {
	if(typeof google == 'object' && google.maps && google.maps.places)
		return google.maps.places;
	return null;
}

function getSearchBoxPlaceList(searchBox) {
	if(!searchBox || typeof searchBox.getPlaces != 'function')
		return [];
	var places = searchBox.getPlaces();
	if(!places || !places.length)
		return [];
	return places;
}

function syncInitMap() {
	try {
		if (document.readyState !== 'loading' && typeof google === 'object' && typeof google.maps === 'object' && typeof google.maps.Map === 'function' && typeof initMap == 'function' && pendingInitMap) {
			var fillMinZoom = typeof getMinZoomToFillMapHeight === 'function' ? getMinZoomToFillMapHeight() : DEFAULT_INIT_ZOOM;
			var mapOptions = {
				center: DEFAULT_LATLNG,
				zoom: Math.max(DEFAULT_INIT_ZOOM, fillMinZoom),
				minZoom: fillMinZoom,
				mapTypeControl: false,
				fullscreenControl: false,
				streetViewControl: false,
				zoomControl: false,
				backgroundColor: 'none'
			};
			if(typeof getGoogleMapStyles == 'function')
				mapOptions.styles = getGoogleMapStyles();
			map = new google.maps.Map(document.getElementById('map'), mapOptions);
			initMap();

			initDecodeCityContext();
			if(typeof flushPendingInitData == 'function')
				flushPendingInitData();
			finishInitialLoader();

			pendingInitMap = false;
		}
	}
	catch(error) {
		showErrorPrompt(error);
	}
}

document.addEventListener('DOMContentLoaded', function() {
	try {
		if(typeof initLoad != 'undefined')
			initLoad();
		if( typeof CSS == 'undefined' || !CSS.supports("backdrop-filter: blur()") ) {
			addClassIfPresent(document.getElementById('logo'), 'plain_background');
			addClassIfPresent(document.getElementById('footer-content'), 'plain_background');
		}
		initExceptionMessageControls();
		flushExceptionPrompt();
	}
	catch(error) {
		showErrorPrompt(error);
	}
});

function initExceptionMessageControls() {
	var message = document.getElementById('exception_message');
	var continueButton = document.getElementById('exception_message_continue');
	var reloadButton = document.getElementById('exception_message_reload');
	var copyButton = document.getElementById('exception_log_copy');
	var title = document.getElementById('exception_message_title');

	if(!message || !continueButton || message.dataset.controlsReady)
		return;

	continueButton.addEventListener('click', hideExceptionMessage);
	if(reloadButton) {
		reloadButton.addEventListener('click', function() {
			setExceptionReloadAttempted();
			clearCacheAndReload();
		});
	}
	if(copyButton)
		copyButton.addEventListener('click', copyExceptionLog);
	if(title && typeof addLongpressListener == 'function')
		addLongpressListener(title, function() {}, showExceptionLog);
	message.dataset.controlsReady = 'true';
}

function copyExceptionLog() {
	var log = document.getElementById('exception_log');
	if(!log)
		return;
	if(typeof copyPlainText == 'function')
		copyPlainText(log.textContent || '');
	else if(navigator.clipboard && navigator.clipboard.writeText)
		navigator.clipboard.writeText(log.textContent || '');
}

function setExceptionReloadAttempted() {
	try {
		sessionStorage.setItem(EXCEPTION_RELOAD_ATTEMPTED_KEY, '1');
		return true;
	}
	catch(error) {
		void error;
		return false;
	}
}

function hadExceptionReloadAttempt() {
	try {
		return sessionStorage.getItem(EXCEPTION_RELOAD_ATTEMPTED_KEY) === '1';
	}
	catch(error) {
		void error;
		return null;
	}
}

function stopExceptionReloadCountdown() {
	clearTimeout(exceptionReloadTimer);
	exceptionReloadTimer = null;
	var countdown = document.getElementById('exception_reload_countdown');
	if(countdown) countdown.classList.add('hide');
}

function startExceptionReloadCountdown(message) {
	var countdown = document.getElementById('exception_reload_countdown');
	if(!countdown || message.classList.contains('hide') || cacheReloadInProgress ||
		exceptionReloadTimer !== null || hadExceptionReloadAttempt() !== false)
		return;

	var reloadAt = Date.now() + EXCEPTION_RELOAD_DELAY_MS;
	countdown.classList.remove('hide');
	function updateCountdown() {
		if(message.classList.contains('hide') || hadExceptionReloadAttempt() !== false) {
			stopExceptionReloadCountdown();
			return;
		}
		var remaining = reloadAt - Date.now();
		if(remaining <= 0) {
			stopExceptionReloadCountdown();
			if(setExceptionReloadAttempted()) clearCacheAndReload();
			return;
		}
		var seconds = Math.ceil(remaining / 1000);
		countdown.textContent = 'Clearing cache and reloading in ' + seconds + (seconds === 1 ? ' second' : ' seconds');
		exceptionReloadTimer = setTimeout(updateCountdown, Math.min(1000, remaining));
	}
	updateCountdown();
}

function syncExceptionSupportVisibility() {
	var support = document.querySelector('#exception_message .exception_support_copy');

	if(!support)
		return;

	if(hadExceptionReloadAttempt())
		support.classList.remove('hide');
	else
		support.classList.add('hide');
}

function clearCacheAndReload() {
	if(cacheReloadInProgress) return;
	cacheReloadInProgress = true;
	stopExceptionReloadCountdown();
	var reload = function() {
		try {
			sessionStorage.wolo_sw_reloading = '1';
		}
		catch(error) {
			void error;
		}
		var url = new URL(window.location.href);
		url.searchParams.set('_reload', String(Date.now()));
		window.location.replace(url.toString());
	};

	var tasks = [];

	if(typeof caches != 'undefined' && caches.keys) {
		tasks.push(caches.keys().then(function(keys) {
			return Promise.all(keys.map(function(key) {
				return caches.delete(key);
			}));
		}).catch(function() {}));
	}

	if(typeof navigator != 'undefined' && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
		tasks.push(navigator.serviceWorker.getRegistrations().then(function(regs) {
			return Promise.all(regs.map(function(reg) {
				return reg.unregister();
			}));
		}).catch(function() {}));
	}

	Promise.all(tasks).catch(function() {}).then(reload);
}

function normalizeException(errorMsg, url, lineNumber, columnNumber, error) {
	if(errorMsg instanceof Error) {
		error = errorMsg;
		errorMsg = error.message;
	}

	return {
		msg: errorMsg && errorMsg.message ? errorMsg.message : String(errorMsg || 'Unhandled error'),
		src: url || '',
		line: lineNumber || '',
		col: columnNumber || '',
		stack: error && error.stack ? error.stack : ''
	};
}

function formatExceptionLog(error) {
	var log = ['Message: ' + error.msg];

	if(error.src)
		log.push('Source: ' + error.src);
	if(error.line)
		log.push('Line: ' + error.line);
	if(error.col)
		log.push('Column: ' + error.col);
	if(error.stack)
		log.push('', error.stack);

	return log.join('\n');
}

function deferExceptionPrompt(callback) {
	if(typeof queueMicrotask == 'function')
		queueMicrotask(callback);
	else
		setTimeout(callback, 0);
}

function isIndexedDbUserDeletedError(error) {
	var message = '';
	if(typeof error == 'string')
		message = error;
	else if(error && error.message)
		message = String(error.message);
	return message.indexOf('Database deleted by request of the user') != -1;
}

function isIndexedDbClosingError(error) {
	if(typeof isFirebaseIndexedDbClosingError == 'function')
		return isFirebaseIndexedDbClosingError(error);
	var message = '';
	var name = '';
	if(error) {
		if(error.name)
			name = error.name;
		if(error.message)
			message = String(error.message);
		else if(typeof error == 'string')
			message = error;
	}
	var closing = message.indexOf('database connection is closing') != -1
		|| message.indexOf('database connection is closed') != -1;
	return closing && (!name || name == 'InvalidStateError');
}

function recoverIndexedDbClosingError(error) {
	if(!isIndexedDbClosingError(error))
		return false;
	if(typeof recoverFirebaseIndexedDbConnection == 'function')
		recoverFirebaseIndexedDbConnection(error);
	return true;
}

function isIgnorableWebViewBridgeError(error) {
	var message = '';
	if(typeof error == 'string')
		message = error;
	else if(error && error.message)
		message = String(error.message);
	if(!message)
		return false;
	// Android in-app browsers inject a navigation logger that calls postMessage
	// after the WebView has already released its Java bridge.
	// Other in-app browsers inject scripts that read WebViewJavascriptBridge
	// before that host object exists. This app never defines or uses it.
	return message.indexOf('Java object is gone') != -1
		|| message.indexOf('Java exception was raised during method invocation') != -1
		|| message.indexOf('WebViewJavascriptBridge') != -1;
}

function isIgnorableMapsStorageError(error) {
	var message = '';
	if(typeof error == 'string')
		message = error;
	else if(error && error.message)
		message = String(error.message);
	if(!message)
		return false;
	// Google Maps reads sessionStorage during startup. When that store exists
	// but cannot keep a write, Maps throws this Closure error. The map still
	// loads, and reloading cannot make the store writable.
	return message.indexOf('Storage mechanism: Storage unavailable') != -1;
}

function isIgnorableServiceWorkerError(error) {
	var name = error && error.name ? String(error.name) : '';
	var message = '';
	if(typeof error == 'string')
		message = error;
	else if(error && error.message)
		message = String(error.message);

	if(
		message.indexOf('Failed to update a ServiceWorker') != -1
		|| message.indexOf('Failed to register a ServiceWorker') != -1
		|| message.indexOf('Service Worker system has shutdown') != -1
	)
		return true;

	return name == 'AbortError' && (
		message.indexOf('ServiceWorker') != -1
		|| message.indexOf('Service Worker') != -1
	);
}

function isQuotaExceededError(error) {
	var name = '';
	var message = '';
	var code = null;

	if(typeof error == 'string')
		message = error;
	else if(error) {
		if(error.name)
			name = String(error.name);
		if(error.message)
			message = String(error.message);
		if(typeof error.code == 'number')
			code = error.code;
	}

	// Safari can throw QuotaExceededError with an empty message, including in
	// private mode on older WebKit. Chrome names the Storage key in the message.
	if(name == 'QuotaExceededError' || name == 'NS_ERROR_DOM_QUOTA_REACHED')
		return true;
	if(code == 22 || code == 1014)
		return true;
	return message.indexOf('QuotaExceededError') != -1
		|| message.indexOf('exceeded the quota') != -1
		|| message.indexOf('The quota has been exceeded') != -1
		|| message.indexOf('Persistent storage maximum size reached') != -1;
}

function showErrorPrompt(errorMsg, url, lineNumber, columnNumber, error) {
	if(isIgnorableWebViewBridgeError(error) || isIgnorableWebViewBridgeError(errorMsg))
		return;
	if(isIgnorableMapsStorageError(error) || isIgnorableMapsStorageError(errorMsg))
		return;
	if(isIgnorableServiceWorkerError(error) || isIgnorableServiceWorkerError(errorMsg))
		return;
	if(isIndexedDbUserDeletedError(error) || isIndexedDbUserDeletedError(errorMsg)
		|| recoverIndexedDbClosingError(error) || recoverIndexedDbClosingError(errorMsg))
		return;
	if(isQuotaExceededError(error) || isQuotaExceededError(errorMsg))
		return;

	var exception = normalizeException(errorMsg, url, lineNumber, columnNumber, error);
	pendingExceptionLogs.push(exception);
	reportExceptionPrompt(error || errorMsg || exception.msg, exception);
	deferExceptionPrompt(flushExceptionPrompt);
}

function reportExceptionPrompt(error, exception) {
	if(typeof Sentry == 'undefined' || typeof Sentry.captureException != 'function')
		return;

	if(error instanceof Error)
		Sentry.captureException(error);
	else
		Sentry.captureException(new Error(exception.msg));
}

function flushExceptionPrompt() {
	var message = document.getElementById('exception_message');

	if(!message || !pendingExceptionLogs.length)
		return;

	showExceptionMessage(pendingExceptionLogs.map(formatExceptionLog).join('\n\n---\n\n'));
}

function showExceptionMessage(log) {
	var message = document.getElementById('exception_message');
	var logNode = document.getElementById('exception_log');
	var logFrame = document.getElementById('exception_log_frame');
	var controls = document.getElementById('exception_prompt_controls');
	var continueControls = document.getElementById('exception_dev_controls');

	if(!message || !logNode || !controls)
		return;

	initExceptionMessageControls();
	syncExceptionSupportVisibility();
	logNode.textContent = log;
	if(message.classList.contains('exception_log_open') && !message.classList.contains('hide'))
		return;
	if(logFrame)
		logFrame.classList.add('hide');
	controls.classList.remove('hide');
	if(continueControls)
		continueControls.classList.add('hide');
	message.classList.remove('exception_log_open');

	if(typeof showOverlay == 'function')
		showOverlay(message);
	else {
		removeClassIfPresent(document.getElementById('overlay'), 'hide');
		removeClassIfPresent(message, 'hide');
	}
	startExceptionReloadCountdown(message);
}

function hideExceptionMessage() {
	var message = document.getElementById('exception_message');

	pendingExceptionLogs = [];
	stopExceptionReloadCountdown();
	if(message)
		message.classList.remove('exception_log_open');
	if(typeof hideOverlay == 'function')
		hideOverlay(message);
	else {
		addClassIfPresent(document.getElementById('overlay'), 'hide');
		addClassIfPresent(message, 'hide');
	}
}

function showExceptionLog() {
	var message = document.getElementById('exception_message');
	var log = document.getElementById('exception_log');
	var logFrame = document.getElementById('exception_log_frame');
	var controls = document.getElementById('exception_prompt_controls');
	var continueControls = document.getElementById('exception_dev_controls');

	if(!log || !controls)
		return;

	stopExceptionReloadCountdown();
	if(logFrame)
		logFrame.classList.remove('hide');
	controls.classList.add('hide');
	if(continueControls)
		continueControls.classList.remove('hide');
	if(message)
		message.classList.add('exception_log_open');
}

window.onerror = function myErrorHandler(errorMsg, url, lineNumber, columnNumber, error) {
	var message = (typeof errorMsg == 'string' ? errorMsg : '') || (error && error.message ? error.message : '');
	if(message.indexOf('installations/') != -1 || message.indexOf('Installations:') != -1
		|| message.indexOf('firebaseui') != -1 || message.indexOf('firebase ui') != -1)
		return true;
	if(isIndexedDbUserDeletedError(error) || isIndexedDbUserDeletedError(message)
		|| recoverIndexedDbClosingError(error || message))
		return true;
	if(isIgnorableWebViewBridgeError(error) || isIgnorableWebViewBridgeError(message)
		|| isIgnorableWebViewBridgeError(errorMsg))
		return true;
	if(isQuotaExceededError(error) || isQuotaExceededError(message) || isQuotaExceededError(errorMsg))
		return true;
	if(isIgnorableMapsStorageError(error) || isIgnorableMapsStorageError(message)
		|| isIgnorableMapsStorageError(errorMsg))
		return true;
	showErrorPrompt(errorMsg, url, lineNumber, columnNumber, error);
	return false;
}

window.addEventListener('unhandledrejection', function myRejectionHandler(event) {
	var reason = event.reason || 'Unhandled promise rejection';
	if(isIgnorableWebViewBridgeError(reason) || isIgnorableWebViewBridgeError(reason && reason.message)
		|| isIgnorableMapsStorageError(reason) || isIgnorableMapsStorageError(reason && reason.message)
		|| isIgnorableServiceWorkerError(reason) || isIgnorableServiceWorkerError(reason && reason.message)
		|| isIndexedDbUserDeletedError(reason)
		|| isQuotaExceededError(reason) || isQuotaExceededError(reason && reason.message)) {
		if(event && typeof event.preventDefault == 'function')
			event.preventDefault();
		return;
	}
	if(recoverIndexedDbClosingError(reason)) {
		if(event && typeof event.preventDefault == 'function')
			event.preventDefault();
		return;
	}
	var message = reason && reason.message ? reason.message : (typeof reason == 'string' ? reason : '');
	if((reason && reason.code && typeof reason.code == 'string' && reason.code.indexOf('installations/') != -1)
		|| message.indexOf('installations/') != -1 || message.indexOf('Installations:') != -1
		|| message.indexOf('firebaseui') != -1 || message.indexOf('firebase ui') != -1)
		return;
	showErrorPrompt(reason.message || reason, '', '', '', reason);
});
