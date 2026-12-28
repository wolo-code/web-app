// const CURRENT_VERSION;
// var initWCode;
// var initWCode_jumpToMap;
// var initWCode_jump_ask;
var pendingWoloLinkZoom;
var pendingWoloLinkPrecision;
var directWoloLinkEntry = false;
var initialWoloLinkPreviewDismissed = false;

function isDirectWoloLinkEntry(location) {
	if(location.pathname !== '/')
		return true;

	var params = new URLSearchParams(location.search);
	return !!params.get('q') || (params.has('from') && params.has('to'));
}

function readLocalStorageProperty(key) {
	try {
		if(typeof(Storage) === 'undefined')
			return undefined;
		return localStorage[key];
	}
	catch(error) {
		// Reading window.localStorage throws SecurityError when the browser
		// denies storage for this document. typeof Storage does not catch that.
		void error;
		return undefined;
	}
}

function writeLocalStorageProperty(key, value) {
	try {
		if(typeof(Storage) === 'undefined')
			return false;
		localStorage[key] = value;
		return true;
	}
	catch(error) {
		void error;
		return false;
	}
}

function setLocationAccess(status) {
	writeLocalStorageProperty('location_access', status == true);
}

function locationAccessInitCheck() {
	return typeof(readLocalStorageProperty('location_access')) !== 'undefined';
}

function locationAccessCheck() {
	var stored = readLocalStorageProperty('location_access');
	if (locationAccessInitCheck() === true && stored != '' && JSON.parse(stored) === true)
		return true;
	else
		return false;
}

function setLocationAccessDND(status) {
	writeLocalStorageProperty('location_access_dnd', status == true);
}

function locationAccessDNDcheck() {
	if(locationAccessDNDstatus() && JSON.parse(readLocalStorageProperty('location_access_dnd')) === true)
		return true;
	else
		return false;
}

function locationAccessDNDstatus() {
	var stored = readLocalStorageProperty('location_access_dnd');
	if (typeof(stored) !== 'undefined' && stored != '')
		return true;
	else {
		setLocationAccessDND(false);
		return false;
	}
}

function versionCheck() {
	var set = false;
	var storedVersion = readLocalStorageProperty('note_version');
	if (typeof(Storage) !== 'undefined') {
		if(typeof(storedVersion) === 'undefined')
			set = true;
		else if(storedVersion != '' && storedVersion != 'undefined' && JSON.parse(storedVersion) < CURRENT_VERSION)
			set = true;
	}
	if(set) {
		if(typeof markDecodeIconGuideAwaitingIntro == 'function')
			markDecodeIconGuideAwaitingIntro();
		showInfo();
		return false;
	}
	else {
		activateOverlayInfo_full();
		return true;
	}
}

function activateOverlayInfo_full() {
	addClassIfPresent(document.getElementById('info_intro'), 'hide');
	addClassIfPresent(document.getElementById('info_links'), 'hide');
	removeClassIfPresent(document.getElementById('info_message_close'), 'hide');
	removeClassIfPresent(document.getElementById('info_full'), 'hide');
	addClassIfPresent(document.getElementById('info_agency'), 'hide');
}

function activateOverlayInfo_links() {
	addClassIfPresent(document.getElementById('info_intro'), 'hide');
	addClassIfPresent(document.getElementById('info_full'), 'hide');
	removeClassIfPresent(document.getElementById('info_links'), 'hide');
	removeClassIfPresent(document.getElementById('info_message_close'), 'hide');
	removeClassIfPresent(document.getElementById('info_agency'), 'hide');
}

function normalizeWoloPathToken(token) {
	return String(token || '').toLowerCase().replace(/\+/g, ' ').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
}

function toCanonicalWoloPathToken(token) {
	return normalizeWoloPathToken(token).replace(/ /g, '-');
}

function getCanonicalWoloPathFromWords(words, suffix) {
	var list = Array.isArray(words) ? words : [];
	var canonical = list.map(toCanonicalWoloPathToken).filter(function(entry) { return entry.length > 0; }).join('.');
	return '/' + canonical + (suffix || '');
}

function getPrecisionWoloLinkPath(words, suffix, precisionWords, zoom) {
	var path = getCanonicalWoloPathFromWords(words, suffix);
	var params = new URLSearchParams();
	if(precisionWords && precisionWords.length)
		params.set('precision', precisionWords.join('.'));
	if(Number.isFinite(zoom))
		params.set('zoom', zoom);
	var query = params.toString();
	return query ? path + '?' + query : path;
}

function getWoloLinkPrecision(search) {
	if(!search)
		return null;
	var precision = new URLSearchParams(search).get('precision');
	return precision === null ? null : precision.toLowerCase().split('.');
}

function parseWoloPathWords(rawCodeString) {
	var decoded = String(rawCodeString || '');
	try {
		decoded = decodeURIComponent(decoded);
	}
	catch(error) {
		// Reference the binding so publish minify keeps `catch (error)`.
		// An unused binding becomes optional `catch {}`, and browsers that
		// cannot parse that fail this whole script. The direct-link preview
		// call then throws ReferenceError: showInitialWoloLinkPreview is not defined.
		void error;
		return null;
	}
	var words = decoded.split('.').map(normalizeWoloPathToken);
	if(words.length < 4 || words.some(function(entry) { return entry.length === 0; }))
		return null;
	return words;
}

function parseWoloLinkPath(pathname) {
	var suffix = /[/_.]$/.test(pathname) ? pathname.slice(-1) : '';
	var code = suffix ? pathname.slice(1, -1) : pathname.slice(1);
	var words = /^[A-Za-z0-9._%+-]+$/.test(code) ? parseWoloPathWords(code) : null;
	return words ? {words: words, suffix: suffix} : null;
}

function prepareInitialWoloLinkView() {
	var link = parseWoloLinkPath(window.location.pathname);
	if(link) {
		document.body.classList.remove('decode');
		document.body.classList.add(link.suffix === '_' ? 'satellite' : 'map');
	}
	return link;
}

function external_setCode(city, code) {
	var parts = code.split(' . ', 2);
	document.getElementById('external_wcode_city').textContent = city;
	document.getElementById('external_wcode_code').textContent = parts[0];
	document.getElementById('external_wcode_precision').textContent = parts[1] ? ' . ' + parts[1] : '';
	fitExternalWoloCode();
}

function fitExternalWoloCode() {
	var row = document.getElementById('external_wcode_right');
	if(!row || !row.clientWidth)
		return;
	var words = document.getElementById('external_wcode_code');
	var slash = row.querySelector('.slash');
	var slashStyle = window.getComputedStyle(slash);
	var availableWidth = row.clientWidth - slash.getBoundingClientRect().width - parseFloat(slashStyle.marginInlineStart);
	words.style.fontSize = '';
	var naturalWidth = words.getBoundingClientRect().width;
	if(availableWidth > 0 && naturalWidth > availableWidth) {
		var defaultSize = parseFloat(window.getComputedStyle(words).fontSize);
		words.style.fontSize = Math.floor(defaultSize * availableWidth / naturalWidth * 10) / 10 + 'px';
	}
}

function showInitialWoloLinkPreview(link) {
	if(!link || link.suffix === '.')
		return;
	var dialog = document.getElementById('external_message');
	var redirect = link.suffix === '/';
	var precision = getWoloLinkPrecision(window.location.search);
	var code = precision && typeof precisionWoloText === 'function'
		? precisionWoloText(link.words.slice(-3), precision)
		: link.words.slice(-3).join(' ');
	addClassIfPresent(document.getElementById('external_address'), 'hide');
	removeClassIfPresent(document.getElementById('external_address_loader'), 'hide');
	var proceed = document.getElementById('external_proceed');
	if(proceed)
		proceed.disabled = true;
	if(redirect) {
		dialog.classList.add('redirect-pending');
		document.getElementById('external_redirect_status').textContent = 'Opening external map…';
		getWaitLoader().classList.add('redirect-loading');
	}
	document.body.classList.add('external');
	dialog.classList.remove('hide');
	removeClassIfPresent(document.getElementById('overlay'), 'hide');
	external_setCode(link.words.slice(0, -3).join(' '), code);
}

function urlDecode() {
	if(window.location.pathname !== '/') {
		var link = parseWoloLinkPath(window.location.pathname);
		if(!link) {
			window.location.replace('/404'+'?url='+window.location.host+window.location.pathname+window.location.search);
			return false;
		}
		if(link.suffix === '_')
			init_map_mode = 'satellite';
		pushLoader();
		pendingWords = link.words;
		pendingWoloLinkPrecision = getWoloLinkPrecision(window.location.search);
		pendingWoloLinkSuffix = link.suffix;
		initWCode_jumpToMap = link.suffix === '/';
		if(initWCode_jumpToMap)
			redirect_showLoader(link.words);
		var zoomParam = window.location.search && new URLSearchParams(window.location.search).get('zoom');
		pendingWoloLinkZoom = zoomParam && /^\d+(\.\d+)?$/.test(zoomParam) && Number.isFinite(Number(zoomParam))
			? Number(zoomParam) : null;
		var canonicalPath = getCanonicalWoloPathFromWords(link.words, link.suffix);
		if(window.location.pathname !== canonicalPath && window.history && typeof window.history.replaceState == 'function')
			window.history.replaceState(window.history.state, '', canonicalPath + window.location.search);
		initWCode = true;
		return true;
	}
	else {
		var urlParams = new URLSearchParams(window.location.search);
		var qParam = urlParams.get('q');
		if(qParam != null && qParam != '') {
			toggleMapType();
			var lat_lng = qParam.split(',');
			pendingPosition = (typeof parseWoloDecimalPosition === 'function' && parseWoloDecimalPosition(qParam)) ||
				{lat: parseFloat(lat_lng[0]), lng: parseFloat(lat_lng[1])};
		}
		return false;
	}
}
