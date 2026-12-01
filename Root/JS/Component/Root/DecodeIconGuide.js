var DECODE_ICON_GUIDE_STORAGE_KEY = 'wolo-decode-icon-guide-launches';
var MAP_ICON_GUIDE_STORAGE_KEY = 'wolo-map-icon-guide-launches';
var ICON_GUIDE_SKIP_STORAGE_KEY = 'wolo-icon-guide-skip';
var DECODE_ICON_GUIDE_MAX_LAUNCHES = 2;
var DECODE_ICON_GUIDE_HOLD_MS = getDecodeIconGuideHoldMs();
var DECODE_ICON_GUIDE_FADE_MS = 400;
var DECODE_ICON_GUIDE_DISMISS_GRACE_MS = 700;
var MAP_INFOCARD_CALLOUT_START_GAP = 8;
var MAP_INFOCARD_CALLOUT_END_GAP = 38;
var MAP_ICON_GUIDE_REPLAY_HINT = "Hold Info to show the guide again";
var MAP_ICON_GUIDE_REPLAY_HINT_MS = 5000;
var decodeIconGuideVisible = false;
var decodeIconGuideConsumed = false;
var mapIconGuideConsumed = false;
var decodeIconGuideForced = false;
var decodeIconGuideTimer = null;
var decodeIconGuideFadeTimer = null;
var finishDecodeIconGuideFade = null;
var decodeIconGuideReadyTimer = null;
var decodeIconGuideReady = false;
var decodeIconGuideLaunchRecorded = false;
var mapIconGuideVisitRecorded = false;
var decodeIconGuideCameraTimer = null;
var decodeIconGuideReplayHint = false;
var decodeIconGuideShownOnDecode = false;
var decodeIconGuideAwaitingIntro = false;
var iconGuideAutoShowSkipped = false;

function getDecodeIconGuideHoldMs() {
	if(typeof WOLO_ICON_GUIDE_TIMEOUT_MS === 'number' && WOLO_ICON_GUIDE_TIMEOUT_MS > 0)
		return WOLO_ICON_GUIDE_TIMEOUT_MS;
	return 4000;
}

function markDecodeIconGuideAwaitingIntro() {
	decodeIconGuideAwaitingIntro = true;
	if(decodeIconGuideVisible)
		hideDecodeIconGuide();
}

function clearDecodeIconGuideAwaitingIntro() {
	decodeIconGuideAwaitingIntro = false;
}

function isInfoIntroOpen() {
	var overlay = document.getElementById('overlay');
	var intro = document.getElementById('info_intro');
	return !!(overlay && intro && !overlay.classList.contains('hide') && !intro.classList.contains('hide'));
}

function getDecodeIconGuideLaunchCount() {
	if(typeof(Storage) === 'undefined')
		return DECODE_ICON_GUIDE_MAX_LAUNCHES;
	try {
		var raw = localStorage.getItem(DECODE_ICON_GUIDE_STORAGE_KEY);
		var count = parseInt(raw, 10);
		if(isNaN(count) || count < 0)
			return 0;
		return count;
	}
	catch(error) {
		return DECODE_ICON_GUIDE_MAX_LAUNCHES;
	}
}

function recordDecodeIconGuideLaunch() {
	if(decodeIconGuideLaunchRecorded)
		return getDecodeIconGuideLaunchCount();
	decodeIconGuideLaunchRecorded = true;
	if(typeof(Storage) === 'undefined')
		return DECODE_ICON_GUIDE_MAX_LAUNCHES + 1;
	var count = getDecodeIconGuideLaunchCount() + 1;
	try {
		localStorage.setItem(DECODE_ICON_GUIDE_STORAGE_KEY, String(count));
	}
	catch(error) {}
	return count;
}

function shouldShowDecodeIconGuide() {
	var count = getDecodeIconGuideLaunchCount();
	return count > 0 && count <= DECODE_ICON_GUIDE_MAX_LAUNCHES;
}

function getMapIconGuideLaunchCount() {
	if(typeof(Storage) === 'undefined')
		return DECODE_ICON_GUIDE_MAX_LAUNCHES;
	try {
		var raw = localStorage.getItem(MAP_ICON_GUIDE_STORAGE_KEY);
		var count = parseInt(raw, 10);
		if(isNaN(count) || count < 0)
			return 0;
		return count;
	}
	catch(error) {
		return DECODE_ICON_GUIDE_MAX_LAUNCHES;
	}
}

function recordMapIconGuideLaunch() {
	if(typeof(Storage) === 'undefined')
		return DECODE_ICON_GUIDE_MAX_LAUNCHES + 1;
	var count = getMapIconGuideLaunchCount() + 1;
	try {
		localStorage.setItem(MAP_ICON_GUIDE_STORAGE_KEY, String(count));
	}
	catch(error) {}
	return count;
}

function recordMapIconGuideVisit() {
	if(mapIconGuideVisitRecorded)
		return getMapIconGuideLaunchCount();
	mapIconGuideVisitRecorded = true;
	return recordMapIconGuideLaunch();
}

function shouldShowMapIconGuide() {
	var count = getMapIconGuideLaunchCount();
	return count > 0 && count <= DECODE_ICON_GUIDE_MAX_LAUNCHES;
}

function isDecodeIconGuideView() {
	return typeof isDecodeView == 'function'
		? isDecodeView()
		: document.body.classList.contains('decode');
}

function isDecodeIconGuideConsumed() {
	return isDecodeIconGuideView() ? decodeIconGuideConsumed : mapIconGuideConsumed;
}

function markDecodeIconGuideConsumed() {
	if(isDecodeIconGuideView())
		decodeIconGuideConsumed = true;
	else
		mapIconGuideConsumed = true;
}

function shouldHintMapIconGuideReplay() {
	return !decodeIconGuideForced && !isIconGuideAutoShowSkipped() && !isDecodeIconGuideView() && shouldShowMapIconGuide();
}

function isIconGuideAutoShowSkipped() {
	if(iconGuideAutoShowSkipped)
		return true;
	try {
		return localStorage.getItem(ICON_GUIDE_SKIP_STORAGE_KEY) === '1';
	}
	catch(error) {
		return false;
	}
}

function skipIconGuideAutoShow() {
	iconGuideAutoShowSkipped = true;
	try {
		localStorage.setItem(ICON_GUIDE_SKIP_STORAGE_KEY, '1');
	}
	catch(error) {}
	decodeIconGuideReplayHint = false;
	var wasVisible = decodeIconGuideVisible;
	fadeDecodeIconGuide();
	return wasVisible;
}

function showMapIconGuideReplayHint() {
	if(typeof showNotification != 'function')
		return;
	showNotification(MAP_ICON_GUIDE_REPLAY_HINT, MAP_ICON_GUIDE_REPLAY_HINT_MS);
}

function isAppOverlayOpen() {
	var overlay = document.getElementById('overlay');
	return !!(overlay && !overlay.classList.contains('hide'));
}

function shouldHoldDecodeIconGuide() {
	if(typeof isInfoIntroActive == 'function' && isInfoIntroActive())
		return true;
	return decodeIconGuideAwaitingIntro || isInfoIntroOpen() || isAppOverlayOpen();
}

function clearMapInfocardGuideLines(svg) {
	while(svg.firstChild)
		svg.removeChild(svg.firstChild);
}

function placeMapInfocardCallout(el, hx, hy, side, gap, dx, hostRect, cardRect) {
	var width;
	var height;
	var left;
	var top;
	var cardLeft = cardRect ? cardRect.left - hostRect.left : hx;
	var cardRight = cardRect ? cardRect.right - hostRect.left : hx;
	var cardTop = cardRect ? cardRect.top - hostRect.top : hy;
	var cardBottom = cardRect ? cardRect.bottom - hostRect.top : hy;
	el.classList.remove('map_icon_guide_callout_left', 'map_icon_guide_callout_right');
	if(side === 'left')
		el.classList.add('map_icon_guide_callout_left');
	else if(side === 'right')
		el.classList.add('map_icon_guide_callout_right');
	el.style.left = '0px';
	el.style.top = '0px';
	el.style.right = 'auto';
	el.style.bottom = 'auto';
	el.style.transform = 'none';
	width = el.offsetWidth;
	height = el.offsetHeight;
	if(side === 'left') {
		left = cardLeft - gap - width;
		top = hy - height * 0.35;
	}
	else if(side === 'right') {
		left = cardRight + gap;
		top = hy - height * 0.35;
	}
	else if(side === 'top') {
		left = hx - width / 2;
		top = cardTop - gap - height;
	}
	else {
		left = hx - width / 2;
		top = cardBottom + gap;
	}
	left += dx || 0;
	left = Math.max(12, Math.min(left, hostRect.width - width - 12));
	top = Math.max(68, Math.min(top, hostRect.height - height - 78));
	el.style.left = left + 'px';
	el.style.top = top + 'px';
	return { left: left, top: top, width: width, height: height };
}

function mapInfocardCalloutAnchor(box, side) {
	var gap = MAP_INFOCARD_CALLOUT_START_GAP;
	if(side === 'left')
		return { x: box.left + box.width + gap, y: box.top + Math.min(18, box.height * 0.38) };
	if(side === 'right')
		return { x: box.left - gap, y: box.top + Math.min(18, box.height * 0.38) };
	if(side === 'top')
		return { x: box.left + box.width / 2, y: box.top + box.height + gap };
	return { x: box.left + box.width / 2, y: box.top - gap };
}

function mapInfocardCalloutTarget(hx, hy, side) {
	var gap = MAP_INFOCARD_CALLOUT_END_GAP;
	if(side === 'left')
		return { x: hx - gap, y: hy };
	if(side === 'right')
		return { x: hx + gap, y: hy };
	if(side === 'top')
		return { x: hx, y: hy - gap };
	return { x: hx, y: hy + gap };
}

function mapInfocardCalloutPath(from, to, side) {
	var mid;
	if(side === 'left' || side === 'right') {
		mid = (from.x + to.x) / 2;
		return 'M' + from.x.toFixed(1) + ',' + from.y.toFixed(1) + ' H' + mid.toFixed(1) + ' V' + to.y.toFixed(1) + ' H' + to.x.toFixed(1);
	}
	mid = (from.y + to.y) / 2;
	return 'M' + from.x.toFixed(1) + ',' + from.y.toFixed(1) + ' V' + mid.toFixed(1) + ' H' + to.x.toFixed(1) + ' V' + to.y.toFixed(1);
}

function drawMapInfocardCalloutLine(svg, from, to, side) {
	var ns = 'http://www.w3.org/2000/svg';
	var path = document.createElementNS(ns, 'path');
	var ring = document.createElementNS(ns, 'circle');
	var dot = document.createElementNS(ns, 'circle');
	path.setAttribute('d', mapInfocardCalloutPath(from, to, side));
	path.setAttribute('fill', 'none');
	path.setAttribute('stroke', '#69B7CF');
	path.setAttribute('stroke-width', '1.7');
	path.setAttribute('stroke-linecap', 'round');
	path.setAttribute('stroke-linejoin', 'round');
	ring.setAttribute('cx', to.x.toFixed(1));
	ring.setAttribute('cy', to.y.toFixed(1));
	ring.setAttribute('r', '5.4');
	ring.setAttribute('fill', '#fff');
	ring.setAttribute('stroke', '#69B7CF');
	ring.setAttribute('stroke-width', '1.6');
	dot.setAttribute('cx', to.x.toFixed(1));
	dot.setAttribute('cy', to.y.toFixed(1));
	dot.setAttribute('r', '2.4');
	dot.setAttribute('fill', '#69B7CF');
	svg.appendChild(path);
	svg.appendChild(ring);
	svg.appendChild(dot);
}

function layoutMapInfocardGuide() {
	var host = document.getElementById('map_icon_guide_infocard');
	var svg;
	var hostRect;
	var card;
	var cardRect;
	var compact;
	var specs;
	var i;
	var spec;
	var callout;
	var hotspot;
	var hotspotRect;
	var hx;
	var hy;
	var box;
	var from;
	if(!host)
		return;
	svg = host.querySelector('.map_icon_guide_infocard_lines');
	if(!svg)
		return;
	if(document.body.classList.contains('decode') || !document.body.classList.contains('decode-icon-guide')) {
		clearMapInfocardGuideLines(svg);
		return;
	}
	hostRect = host.getBoundingClientRect();
	if(hostRect.width < 8 || hostRect.height < 8)
		return;
	card = host.querySelector('.map_icon_guide_infocard_card');
	cardRect = card ? card.getBoundingClientRect() : hostRect;
	svg.setAttribute('viewBox', '0 0 ' + hostRect.width + ' ' + hostRect.height);
	clearMapInfocardGuideLines(svg);
	compact = window.innerWidth < 720 || window.innerHeight < 560;
	specs = compact
		? [
			{ id: 'infocard-city', side: 'top', gap: 18, dx: -40 },
			{ id: 'infocard-code', side: 'top', gap: 18, dx: 52 },
			{ id: 'infocard-address', side: 'bottom', gap: 22, dx: -78 },
			{ id: 'infocard-launch', side: 'bottom', gap: 22, dx: 0 },
			{ id: 'infocard-share', side: 'bottom', gap: 22, dx: 78 }
		]
		: [
			{ id: 'infocard-city', side: 'left', gap: 28, dx: 0 },
			{ id: 'infocard-code', side: 'right', gap: 28, dx: 0 },
			{ id: 'infocard-address', side: 'left', gap: 28, dx: 0 },
			{ id: 'infocard-launch', side: 'bottom', gap: 36, dx: 0 },
			{ id: 'infocard-share', side: 'right', gap: 28, dx: 0 }
		];
	for(i = 0; i < specs.length; i++) {
		spec = specs[i];
		callout = host.querySelector('.map_icon_guide_callout[data-guide-id="' + spec.id + '"]');
		hotspot = host.querySelector('.map_icon_guide_hotspot[data-guide-id="' + spec.id + '"]');
		if(!callout || !hotspot)
			continue;
		hotspotRect = hotspot.getBoundingClientRect();
		hx = hotspotRect.left + hotspotRect.width / 2 - hostRect.left;
		hy = hotspotRect.top + hotspotRect.height / 2 - hostRect.top;
		box = placeMapInfocardCallout(callout, hx, hy, spec.side, spec.gap, spec.dx, hostRect, cardRect);
		from = mapInfocardCalloutAnchor(box, spec.side);
		drawMapInfocardCalloutLine(svg, from, mapInfocardCalloutTarget(hx, hy, spec.side), spec.side);
	}
}

function removeMapIconGuideDim() {
	var dim = document.getElementById('map_icon_guide_dim');
	if(dim && dim.parentNode)
		dim.parentNode.removeChild(dim);
}

function syncMapIconGuideDim() {
	var map = document.getElementById('map');
	var dim = document.getElementById('map_icon_guide_dim');
	var gmStyle;
	if(!map || document.body.classList.contains('decode') || !document.body.classList.contains('decode-icon-guide')) {
		removeMapIconGuideDim();
		return;
	}
	if(!dim) {
		dim = document.createElement('div');
		dim.id = 'map_icon_guide_dim';
		dim.addEventListener('click', onDecodeIconGuideDismiss);
	}
	gmStyle = map.querySelector('.gm-style');
	if(!gmStyle)
		return;
	if(dim.parentNode !== gmStyle)
		gmStyle.appendChild(dim);
}

function unwatchMapCameraCaption() {
	if(decodeIconGuideCameraTimer != null) {
		clearTimeout(decodeIconGuideCameraTimer);
		decodeIconGuideCameraTimer = null;
	}
}

function watchMapCameraCaption() {
	var tries = 0;
	unwatchMapCameraCaption();
	function tick() {
		decodeIconGuideCameraTimer = null;
		if(!decodeIconGuideVisible || document.body.classList.contains('decode') || document.body.classList.contains('decode-icon-guide-fade'))
			return;
		layoutDecodeIconGuide();
		tries++;
		if(tries < 8)
			decodeIconGuideCameraTimer = setTimeout(tick, 250);
	}
	decodeIconGuideCameraTimer = setTimeout(tick, 250);
}

function layoutMapCameraCaption() {
	var host = document.getElementById('map_camera_label');
	var camera;
	var cameraButton;
	var cameraClone;
	if(!host)
		return;
	host.hidden = true;
	if(document.body.classList.contains('decode') || !document.body.classList.contains('decode-icon-guide'))
		return;
	camera = document.querySelector('#map gmp-internal-camera-control');
	if(!camera)
		return;
	var rect = camera.getBoundingClientRect();
	if(rect.width < 8 || rect.height < 8)
		return;
	host.hidden = false;
	cameraButton = camera.querySelector(':scope > button');
	cameraClone = host.querySelector('.map_camera_guide_clone');
	if(cameraButton) {
		if(cameraClone)
			cameraClone.parentNode.removeChild(cameraClone);
		cameraClone = cameraButton.cloneNode(true);
		cameraClone.classList.add('map_camera_guide_clone');
		cameraClone.removeAttribute('title');
		cameraClone.setAttribute('aria-hidden', 'true');
		cameraClone.setAttribute('tabindex', '-1');
		host.insertBefore(cameraClone, host.firstChild);
	}
	host.style.top = rect.top + 'px';
	host.style.left = rect.left + 'px';
	host.style.width = rect.width + 'px';
	host.style.height = rect.height + 'px';
}

function layoutDecodeIconGuide() {
	syncMapIconGuideDim();
	layoutMapInfocardGuide();
	layoutMapCameraCaption();
}

function clearDecodeIconGuideTimers() {
	finishDecodeIconGuideFade = null;
	if(decodeIconGuideTimer != null) {
		clearTimeout(decodeIconGuideTimer);
		decodeIconGuideTimer = null;
	}
	if(decodeIconGuideFadeTimer != null) {
		clearTimeout(decodeIconGuideFadeTimer);
		decodeIconGuideFadeTimer = null;
	}
	if(decodeIconGuideReadyTimer != null) {
		clearTimeout(decodeIconGuideReadyTimer);
		decodeIconGuideReadyTimer = null;
	}
}

function bindDecodeIconGuideDismiss() {
	var scrim = document.getElementById('decode_icon_guide_scrim');
	if(scrim)
		scrim.addEventListener('click', onDecodeIconGuideDismiss);
	document.addEventListener('click', onDecodeIconGuideDismiss, true);
}

function unbindDecodeIconGuideDismiss() {
	var scrim = document.getElementById('decode_icon_guide_scrim');
	if(scrim)
		scrim.removeEventListener('click', onDecodeIconGuideDismiss);
	document.removeEventListener('click', onDecodeIconGuideDismiss, true);
	document.removeEventListener('keydown', onDecodeIconGuideDismiss, true);
}

function isDecodeIconGuideDismissEvent(event) {
	var overlay;
	var target;
	var infoButton;
	if(!event || event.isTrusted === false)
		return false;
	if(event.type === 'keydown')
		return true;
	if(event.type !== 'click')
		return false;
	if(typeof event.detail === 'number' && event.detail === 0)
		return false;
	target = event.target;
	infoButton = target && target.closest && target.closest('#action_menu_info');
	if(infoButton && infoButton.longpress)
		return false;
	overlay = document.getElementById('overlay');
	if(overlay && !overlay.classList.contains('hide') && overlay.contains(target))
		return false;
	return true;
}

function onDecodeIconGuideDismiss(event) {
	if(!decodeIconGuideVisible || document.body.classList.contains('decode-icon-guide-fade'))
		return;
	if(!isDecodeIconGuideDismissEvent(event))
		return;
	if(event.type === 'click' && !decodeIconGuideReady)
		return;
	if(event.cancelable)
		event.preventDefault();
	if(event.stopPropagation)
		event.stopPropagation();
	fadeDecodeIconGuide();
}

function blurInputsForIconGuide() {
	var decodeInput = document.getElementById('decode_input');
	if(decodeInput && document.activeElement === decodeInput)
		decodeInput.blur();
	if(typeof blurMapSearchInput == 'function')
		blurMapSearchInput();
}

function hideDecodeIconGuide(fromFade) {
	var hintReplay = fromFade && decodeIconGuideReplayHint;
	clearDecodeIconGuideTimers();
	unbindDecodeIconGuideDismiss();
	decodeIconGuideVisible = false;
	decodeIconGuideReady = false;
	decodeIconGuideReplayHint = false;
	document.body.classList.remove('decode-icon-guide', 'decode-icon-guide-fade');
	if(typeof syncDecodeCityHistoryControl == 'function')
		syncDecodeCityHistoryControl();
	unwatchMapCameraCaption();
	removeMapIconGuideDim();
	layoutMapCameraCaption();
	if(typeof scheduleFocusMapSearchInput == 'function')
		scheduleFocusMapSearchInput();
	if(hintReplay)
		showMapIconGuideReplayHint();
}

function fadeDecodeIconGuide() {
	if(!decodeIconGuideVisible || finishDecodeIconGuideFade)
		return;
	decodeIconGuideReplayHint = shouldHintMapIconGuideReplay();
	markDecodeIconGuideConsumed();
	decodeIconGuideForced = false;
	clearDecodeIconGuideTimers();
	unbindDecodeIconGuideDismiss();
	unwatchMapCameraCaption();
	document.body.classList.add('decode-icon-guide-fade');
	var scrim = document.getElementById('decode_icon_guide_scrim');
	function finish() {
		if(finishDecodeIconGuideFade === finish)
			hideDecodeIconGuide(true);
	}
	finishDecodeIconGuideFade = finish;
	if(scrim && scrim.getAnimations) {
		var fade = scrim.getAnimations().find(function(animation) {
			return animation.transitionProperty === 'opacity';
		});
		if(fade) fade.finished.then(finish, finish);
		else finish();
	}
	else decodeIconGuideFadeTimer = setTimeout(finish, DECODE_ICON_GUIDE_FADE_MS);
}

function beginDecodeIconGuideTimers() {
	clearDecodeIconGuideTimers();
	unbindDecodeIconGuideDismiss();
	decodeIconGuideReady = false;
	document.addEventListener('keydown', onDecodeIconGuideDismiss, true);
	decodeIconGuideReadyTimer = setTimeout(function() {
		decodeIconGuideReadyTimer = null;
		if(!decodeIconGuideVisible || document.body.classList.contains('decode-icon-guide-fade'))
			return;
		decodeIconGuideReady = true;
		bindDecodeIconGuideDismiss();
	}, DECODE_ICON_GUIDE_DISMISS_GRACE_MS);
	decodeIconGuideTimer = setTimeout(fadeDecodeIconGuide, DECODE_ICON_GUIDE_HOLD_MS + DECODE_ICON_GUIDE_DISMISS_GRACE_MS);
}

function startDecodeIconGuide(force) {
	if(!force && shouldHoldDecodeIconGuide())
		return;
	if(force) {
		decodeIconGuideConsumed = false;
		mapIconGuideConsumed = false;
		decodeIconGuideForced = true;
		decodeIconGuideReplayHint = false;
		if(decodeIconGuideVisible) {
			decodeIconGuideShownOnDecode = isDecodeIconGuideView();
			document.body.classList.remove('decode-icon-guide-fade');
			blurInputsForIconGuide();
			layoutDecodeIconGuide();
			watchMapCameraCaption();
			beginDecodeIconGuideTimers();
			return;
		}
	}
	if(decodeIconGuideVisible || isDecodeIconGuideConsumed())
		return;
	decodeIconGuideVisible = true;
	decodeIconGuideShownOnDecode = isDecodeIconGuideView();
	document.body.classList.add('decode-icon-guide');
	if(typeof syncDecodeCityHistoryControl == 'function')
		syncDecodeCityHistoryControl();
	document.body.classList.remove('decode-icon-guide-fade');
	blurInputsForIconGuide();
	layoutDecodeIconGuide();
	watchMapCameraCaption();
	beginDecodeIconGuideTimers();
}

function requestDecodeIconGuide() {
	startDecodeIconGuide(true);
}

function syncDecodeIconGuide() {
	var decodeView = isDecodeIconGuideView();
	var autoShow;
	var allow;
	if(decodeIconGuideVisible && decodeIconGuideShownOnDecode !== decodeView) {
		if(decodeIconGuideShownOnDecode)
			decodeIconGuideConsumed = true;
		hideDecodeIconGuide();
	}
	if(decodeView) {
		mapIconGuideVisitRecorded = false;
		mapIconGuideConsumed = false;
	}
	else if(!directWoloLinkEntry)
		recordMapIconGuideVisit();
	autoShow = !directWoloLinkEntry && !isIconGuideAutoShowSkipped() && (decodeView ? shouldShowDecodeIconGuide() : shouldShowMapIconGuide());
	allow = (decodeIconGuideForced || autoShow || finishDecodeIconGuideFade) && !shouldHoldDecodeIconGuide();
	if(allow && !isDecodeIconGuideConsumed() && !decodeIconGuideVisible)
		startDecodeIconGuide();
	else if(!allow && decodeIconGuideVisible)
		hideDecodeIconGuide();
	else if(decodeIconGuideVisible)
		layoutDecodeIconGuide();
}

function initDecodeIconGuide() {
	if(!directWoloLinkEntry)
		recordDecodeIconGuideLaunch();
	syncDecodeIconGuide();
	window.addEventListener('resize', layoutDecodeIconGuide);
}
