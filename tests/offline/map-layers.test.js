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

test('OSM high zoom is capped at the native tile limit', () => {
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	const focusJs = read('Root/JS/Component/Root/Focus.js');
	assert.match(mapLayers, /OSM_NATIVE_MAX_ZOOM = 19/);
	assert.match(focusJs, /getActiveMapTypeMaxZoom/);
	assert.match(focusJs, /OSM_NATIVE_MAX_ZOOM/);
});

function loadRasterTileFallback(layer, minZoom = 1) {
	let zoom = 19;
	let timerId = 0;
	const timers = new Map();
	const listeners = {};
	const mapTypes = new Map();
	const notices = [];
	const context = {
		map: {
			getZoom: () => zoom,
			setZoom(value) { zoom = value; listeners.zoom_changed(); },
			addListener(event, listener) { listeners[event] = listener; },
			mapTypes
		},
		google: { maps: {
			Size: function() {},
			ImageMapType: function() { this.getTile = () => {}; }
		} },
		document: { body: { classList: { contains: name => name === layer } } },
		navigator: { onLine: true },
		getMinZoomToFillMapHeight: () => minZoom,
		showNotification: message => notices.push(message),
		setTimeout: fn => { timers.set(++timerId, fn); return timerId; },
		clearTimeout: id => timers.delete(id)
	};
	vm.runInNewContext(read('Root/JS/Component/Root/MapLayers.js'), context);
	context.initOsmMapType();
	function runNextTimer() {
		if(!timers.size) return;
		const [id, fn] = timers.entries().next().value;
		timers.delete(id);
		fn();
	}
	function tile(tileZoom = zoom, tileLayer = layer) {
		const ownerDocument = {
			createElement: tag => ({ tagName: tag.toUpperCase(), style: {}, addEventListener() {} })
		};
		return mapTypes.get(tileLayer).getTile({ x: 1, y: 1 }, tileZoom, ownerDocument);
	}
	return { map: context.map, notices, runNextTimer, tile };
}

for(const layer of ['osm', 'esri']) {
	test(`${layer} retries missing tiles through consecutive zoom levels and ignores stale tiles`, () => {
		const api = loadRasterTileFallback(layer);
		const oldTile = api.tile();
		if(layer === 'esri') assert.equal(new URL(oldTile.src).searchParams.get('blankTile'), 'false');
		for(let i = 0; i < 3; i++) api.tile().onerror();
		api.runNextTimer();
		assert.equal(api.map.getZoom(), 18);
		for(let i = 0; i < 3; i++) api.tile().onerror();
		api.runNextTimer();
		assert.equal(api.map.getZoom(), 17);
		for(let i = 0; i < 3; i++) {
			oldTile.onerror();
			api.tile(17, layer === 'esri' ? 'osm' : 'esri').onerror();
		}
		api.runNextTimer();
		assert.equal(api.map.getZoom(), 17);
		assert.deepEqual(api.notices, ['Map data not yet available']);
		for(let i = 0; i < 3; i++) api.tile().onerror();
		api.map.setZoom(12);
		api.runNextTimer();
		assert.equal(api.map.getZoom(), 12);
	});
}

test('Esri skips fallback when tiles recover or the camera reaches its zoom floor', () => {
	const api = loadRasterTileFallback('esri', 18);
	for(let i = 0; i < 3; i++) api.tile().onerror();
	for(let i = 0; i < 3; i++) api.tile().onload();
	api.runNextTimer();
	assert.equal(api.map.getZoom(), 19);
	api.map.setZoom(18);
	for(let i = 0; i < 3; i++) api.tile().onerror();
	api.runNextTimer();
	assert.equal(api.map.getZoom(), 18);
	assert.deepEqual(api.notices, []);
});

test('entering OSM clamps a deeper zoom before changing the map type', () => {
	const calls = [];
	const listeners = {};
	let zoom = 22;
	const context = {
		document: { body: { classList: { contains: name => name === 'osm' } } },
		map: {
			getZoom: () => zoom,
			setZoom: value => { calls.push(['zoom', value]); zoom = value; },
			setOptions: options => calls.push(['maxZoom', options.maxZoom]),
			setMapTypeId: type => calls.push(['type', type]),
			addListener: (event, listener) => { listeners[event] = listener; }
		},
		showNotification: message => calls.push(['notification', message])
	};
	vm.runInNewContext(read('Root/JS/Component/Root/MapLayers.js'), context);
	context.watchRasterZoomFallback();
	context.setGoogleMapTypeId('osm');
	assert.deepEqual(calls, [['maxZoom', 19], ['zoom', 19], ['type', 'osm']]);
	zoom = 20;
	listeners.zoom_changed();
	assert.equal(zoom, 19);
	context.setGoogleMapTypeId('roadmap');
	assert.deepEqual(calls.slice(3), [['zoom', 19], ['maxZoom', null], ['type', 'roadmap']]);
});

test('OSM and raster tiles do not steal map click or drag', () => {
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const clickHandler = read('Root/JS/ClickHandler.js');
	const rootCss = read('Root/CSS/Component/Root/Base/Root.css');
	assert.match(mapLayers, /function disableRasterTileGestures/);
	assert.match(mapLayers, /pointerEvents = 'none'/);
	assert.match(mapLayers, /disableRasterTileGestures\(tile\)/);
	assert.match(mapJs, /function isIgnorableMapClick/);
	assert.match(mapJs, /gmp-internal-camera-control/);
	assert.match(mapJs, /markMapDragClickGuard/);
	assert.match(clickHandler, /isIgnorableMapClick/);
	assert.match(rootCss, /right:\s*88px\s*!important/);
	assert.doesNotMatch(rootCss, /gmp-internal-camera-control \{[\s\S]*transform:\s*translate/);
});

test('ensureMapViewForLocation leaves decode view for map layers', () => {
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	assert.match(mapLayers, /function ensureMapViewForLocation/);
	assert.match(mapLayers, /classList\.contains\('decode'\)/);
	assert.match(mapLayers, /classList\.remove\('decode'\)/);
});

test('map view keeps Place Search Input ready for typing', () => {
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	const overlayJs = read('Root/JS/Component/Root/Overlay.js');
	const clickHandler = read('Root/JS/ClickHandler.js');
	assert.match(mapJs, /function shouldKeepMapSearchFocused/);
	assert.match(mapJs, /function focusMapSearchInput/);
	assert.match(mapJs, /function scheduleFocusMapSearchInput/);
	assert.match(mapJs, /document\.addEventListener\('keydown', onMapSearchGlobalKeydown\)/);
	assert.match(mapJs, /blurMapSearchInput\(\)/);
	assert.match(mapLayers, /scheduleFocusMapSearchInput\(\)/);
	assert.match(overlayJs, /scheduleFocusMapSearchInput/);
	assert.match(clickHandler, /scheduleFocusMapSearchInput/);
	assert.doesNotMatch(clickHandler, /getElementById\('pac-input'\)\.blur\(\)/);
});

function loadMapSearchFocusApi(options) {
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const start = mapJs.indexOf('function isMapSearchTypingTarget(');
	const end = mapJs.indexOf('function initMap(');
	const pacInput = {
		id: 'pac-input',
		tagName: 'INPUT',
		isContentEditable: false,
		focusCalls: 0,
		focus: function() {
			this.focusCalls += 1;
			sandbox.document.activeElement = this;
		}
	};
	const otherInput = {
		id: 'other',
		tagName: 'INPUT',
		isContentEditable: false
	};
	const bodyClasses = new Set(options.bodyClasses || ['map']);
	const sandbox = {
		document: {
			body: {
				classList: {
					contains: function(name) {
						return bodyClasses.has(name);
					}
				}
			},
			documentElement: {},
			activeElement: null,
			getElementById: function(id) {
				return id === 'pac-input' ? pacInput : null;
			}
		},
		isMapViewActive: function() {
			return options.mapView !== false;
		},
		getVisibleOverlayDialog: function() {
			return options.overlay || null;
		}
	};
	if(options.active === 'other')
		sandbox.document.activeElement = otherInput;
	else if(options.active === 'body')
		sandbox.document.activeElement = sandbox.document.body;
	else
		sandbox.document.activeElement = pacInput;
	vm.createContext(sandbox);
	vm.runInContext(mapJs.slice(start, end), sandbox);
	sandbox.pacInput = pacInput;
	return sandbox;
}

test('shouldKeepMapSearchFocused skips decode, overlays, and other fields', () => {
	assert.equal(loadMapSearchFocusApi({}).shouldKeepMapSearchFocused(), true);
	assert.equal(loadMapSearchFocusApi({mapView: false}).shouldKeepMapSearchFocused(), false);
	assert.equal(loadMapSearchFocusApi({bodyClasses: ['map', 'decode']}).shouldKeepMapSearchFocused(), false);
	assert.equal(loadMapSearchFocusApi({bodyClasses: ['map', 'decode-icon-guide']}).shouldKeepMapSearchFocused(), false);
	assert.equal(loadMapSearchFocusApi({overlay: {}}).shouldKeepMapSearchFocused(), false);
	assert.equal(loadMapSearchFocusApi({active: 'other'}).shouldKeepMapSearchFocused(), false);
});

test('focusMapSearchInput focuses the search field in map view', () => {
	const api = loadMapSearchFocusApi({active: 'body'});
	assert.equal(api.focusMapSearchInput(), true);
	assert.equal(api.pacInput.focusCalls, 1);
	assert.equal(api.document.activeElement, api.pacInput);
});


test('locate and map-type toggle leave Wolo Code input view', () => {
	const locateJs = read('Root/JS/Base/Locate.js');
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	assert.match(locateJs, /ensureMapViewForLocation/);
	assert.match(mapJs, /if\(document\.body\.classList\.contains\('decode'\)\) \{\s*activateMapType\(\);/);
	assert.match(mapLayers, /clearMapViewClasses\(\);\s*document\.body\.classList\.remove\('decode'\);/);
});

test('map view toggle cycles enabled map layers', () => {
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	assert.match(mapJs, /getNextMapLayer\(getCurrentMapLayer\(\)\)/);
	assert.match(mapJs, /getDefaultMapLayer\(\)/);
	assert.match(mapJs, /setMapLayer\(MAP_LAYER_SATELLITE\)/);
	assert.match(mapLayers, /function getNextMapLayer/);
	assert.match(mapLayers, /MAP_LAYER_OSM/);
});

test('holding Switch map cycles backward and skips disabled layers', () => {
	const context = {};
	vm.runInNewContext(read('Root/JS/Component/Root/MapLayers.js'), context);
	vm.runInNewContext(read('Root/JS/Component/Root/Map.js'), context);
	let selected;
	context.getCurrentMapLayer = () => 'roadmap';
	context.isMapViewActive = () => true;
	context.setMapLayer = layer => { selected = layer; };
	context.mapSourcePrefs.microsoft = 'off';
	context.switchToPreviousMapLayer();
	assert.equal(selected, 'esri');
	assert.equal(context.getNextMapLayer('esri'), 'roadmap');
});

test('holding Info requests the guide and consumes the release click', () => {
	let showInfoCalls = 0;
	let guideRequests = 0;
	let timer;
	const handlers = {};
	const info = {
		addEventListener: (event, handler) => { handlers[event] = handler; },
		closest: selector => selector === '#action_menu_info' ? info : null
	};
	const context = {
		document: { getElementById: id => id === 'action_menu_info' ? info : null },
		showInfo: () => { showInfoCalls++; },
		setTimeout: fn => { timer = fn; return 1; },
		clearTimeout: () => {}
	};
	vm.createContext(context);
	vm.runInContext(read('Root/JS/Base/LongPress.js'), context);
	vm.runInContext(read('Root/JS/Component/Root/DecodeIconGuide.js'), context);
	context.startDecodeIconGuide = force => { assert.equal(force, true); guideRequests++; };
	const setup = read('Root/JS/Component/Root/Script.js');
	const binding = setup.split(/\r?\n/).find(line => line.includes("addLongpressListener(document.getElementById('action_menu_info')"));
	vm.runInContext(binding, context);

	handlers.pointerdown.call(info, {button: 0, pointerType: 'touch'});
	timer();
	handlers.pointerup.call(info, {});
	const click = {type: 'click', detail: 1, target: info};
	assert.equal(context.isDecodeIconGuideDismissEvent(click), false);
	handlers.click.call(info, click);
	assert.equal(guideRequests, 1);
	assert.equal(showInfoCalls, 0);
	handlers.click.call(info, {type: 'click', detail: 0, target: info});
	assert.equal(showInfoCalls, 1);
});

test('a manual Input Icon Guide stays visible through its fade during a view sync', async () => {
	const classes = new Set(['decode', 'decode-icon-guide']);
	let finishFade;
	const finished = new Promise(resolve => { finishFade = resolve; });
	const scrim = {
		getAnimations: () => [{ transitionProperty: 'opacity', finished }],
		removeEventListener() {}
	};
	const context = {
		directWoloLinkEntry: true,
		document: {
			body: { classList: {
				contains: name => classes.has(name),
				add: name => classes.add(name),
				remove: (...names) => names.forEach(name => classes.delete(name))
			} },
			getElementById: id => id === 'decode_icon_guide_scrim' ? scrim : null,
			removeEventListener() {}
		}
	};
	vm.runInNewContext(read('Root/JS/Component/Root/DecodeIconGuide.js'), context);
	context.decodeIconGuideVisible = context.decodeIconGuideShownOnDecode = context.decodeIconGuideForced = true;
	context.layoutDecodeIconGuide = context.layoutMapCameraCaption = () => {};
	context.fadeDecodeIconGuide();
	context.syncDecodeIconGuide();
	assert.ok(classes.has('decode-icon-guide-fade'));
	assert.ok(classes.has('decode-icon-guide'));
	finishFade();
	await finished;
	assert.equal(classes.has('decode-icon-guide'), false);
	assert.equal(classes.has('decode-icon-guide-fade'), false);
});

test('a key dismisses the guide during its click grace period and skipping persists across views', () => {
	const storage = new Map();
	const events = new Map();
	let decodeView = true;
	const ctx = {
		directWoloLinkEntry: false,
		Storage: function() {},
		localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
		isDecodeView: () => decodeView,
		setTimeout: () => 1,
		clearTimeout() {},
		document: {
			body: { classList: { contains: () => false } },
			getElementById: () => null,
			addEventListener: (name, handler, capture) => events.set(name, {handler, capture}),
			removeEventListener: name => events.delete(name)
		}
	};
	const guide = read('Root/JS/Component/Root/DecodeIconGuide.js');
	const current = vm.createContext({...ctx});
	vm.runInContext(guide, current);
	current.decodeIconGuideVisible = true;
	current.fadeDecodeIconGuide = () => { current.decodeIconGuideVisible = false; };
	current.beginDecodeIconGuideTimers();
	const {handler, capture} = events.get('keydown');
	assert.equal(capture, true);
	let prevented = false;
	handler({type: 'keydown', key: 'a', cancelable: true, preventDefault() { prevented = true; }});
	assert.equal(prevented, true);
	assert.equal(current.decodeIconGuideVisible, false);
	assert.equal(storage.size, 0);
	current.skipIconGuideAutoShow();

	const reloaded = vm.createContext({...ctx});
	vm.runInContext(guide, reloaded);
	const starts = [];
	reloaded.startDecodeIconGuide = force => starts.push(force);
	reloaded.recordDecodeIconGuideLaunch();
	reloaded.syncDecodeIconGuide();
	decodeView = false;
	reloaded.syncDecodeIconGuide();
	assert.deepEqual(starts, []);
	reloaded.requestDecodeIconGuide();
	assert.deepEqual(starts, [true]);
});

test('map source constants are declared before pref helpers and layer setters', () => {
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	const constantsPos = mapLayers.indexOf('var MAP_SOURCE_IDS');
	const copyPrefsPos = mapLayers.indexOf('function copyMapSourcePrefs');
	const setLayerPos = mapLayers.indexOf('function setMapLayer');
	assert.ok(constantsPos > -1);
	assert.ok(copyPrefsPos > -1);
	assert.ok(setLayerPos > -1);
	assert.ok(constantsPos < copyPrefsPos);
	assert.ok(constantsPos < setLayerPos);
});

test('initLoad is triggered after component scripts define map sources', () => {
	const rootScript = read('Root/JS/Script.js');
	const componentScript = read('Root/JS/Component/Root/Script.js');
	assert.doesNotMatch(rootScript, /typeof initLoad[^;]*initLoad\(\)/);
	assert.match(componentScript, /typeof initLoad[^;]*initLoad\(\)/);
});

function loadMapSourcePrefsApi(overrides) {
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	const start = mapLayers.indexOf('function getMapSourceIds()');
	const end = mapLayers.indexOf('function readStoredMapSourcePrefs()');
	const sandbox = {
		MAP_SOURCE_GOOGLE: 'google',
		MAP_SOURCE_OSM: 'osm',
		MAP_SOURCE_APPLE: 'apple',
		MAP_SOURCE_ESRI: 'esri',
		MAP_SOURCE_MICROSOFT: 'microsoft',
		MAP_SOURCE_IDS: [ 'google', 'osm', 'apple', 'esri', 'microsoft' ],
		MAP_SOURCE_STATE_DEFAULT: 'default',
		MAP_SOURCE_STATE_ON: 'on',
		MAP_SOURCE_STATE_OFF: 'off',
		MAP_SOURCE_PREF_DEFAULTS: {
			google: 'default',
			osm: 'on',
			apple: 'off',
			esri: 'on',
			microsoft: 'on'
		},
		hasAppleMapsToken: function() {
			return false;
		}
	};
	Object.assign(sandbox, overrides);
	vm.createContext(sandbox);
	vm.runInContext(mapLayers.slice(start, end), sandbox);
	return sandbox;
}

test('copyMapSourcePrefs and normalizeMapSourcePrefs handle missing MAP_SOURCE_IDS', () => {
	const api = loadMapSourcePrefsApi({ MAP_SOURCE_IDS: undefined });
	const copied = api.copyMapSourcePrefs({ google: 'off', osm: 'default' });
	assert.equal(copied.google, 'off');
	assert.equal(copied.osm, 'default');
	assert.equal(copied.esri, 'on');
	const normalized = api.normalizeMapSourcePrefs({ google: 'off', osm: 'off', apple: 'off', esri: 'off', microsoft: 'off' });
	assert.equal(normalized.google, 'default');
	assert.equal(normalized.osm, 'on');
});

test('normalizeMapSourcePrefs keeps a single default source', () => {
	const api = loadMapSourcePrefsApi();
	const normalized = api.normalizeMapSourcePrefs({
		google: 'default',
		osm: 'default',
		apple: 'off',
		esri: 'on',
		microsoft: 'on'
	});
	assert.equal(normalized.google, 'default');
	assert.equal(normalized.osm, 'on');
});

test('profile menu can affix google, osm, apple, esri, and microsoft map sources', () => {
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	const selector = read('Root/HTML/Fragment/Map_source_selector.php');
	const account = read('Root/HTML/Fragment/Account_dialog.php');
	const auth = read('Root/HTML/Fragment/Authentication.php');
	assert.match(mapLayers, /MAP_SOURCE_STORAGE_KEY/);
	assert.match(mapLayers, /function setMapSourceState/);
	assert.match(mapLayers, /function initMapSource/);
	assert.match(mapLayers, /MAP_LAYER_APPLE/);
	assert.match(mapLayers, /MAP_LAYER_ESRI/);
	assert.match(mapLayers, /MAP_LAYER_MICROSOFT/);
	assert.match(mapLayers, /MAPKIT_SCRIPT_URL/);
	assert.match(mapLayers, /cdn\.apple-mapkit\.com/);
	assert.match(mapLayers, /function activateAppleMapLayer/);
	assert.match(mapLayers, /showAppleMapStage\(\)/);
	assert.match(mapLayers, /function setControlTooltip/);
	assert.match(mapLayers, /function syncMapChromeTooltips/);
	assert.match(mapLayers, /Google Satellite view/);
	assert.match(mapLayers, /function syncMapTypeSwitcherIcons/);
	assert.match(mapLayers, /data-map-next/);
	assert.match(mapLayers, /arcgisonline\.com/);
	assert.match(mapLayers, /virtualearth\.net/);
	assert.match(selector, /data-map-source='google'/);
	assert.match(selector, /data-map-source='osm'/);
	assert.match(selector, /data-map-source='apple'/);
	assert.match(selector, /data-map-source='esri'/);
	assert.match(selector, /data-map-source='microsoft'/);
	assert.match(selector, /map-source-toggle/);
	assert.match(selector, /map-source-default/);
	assert.match(mapLayers, /map-source-row-default/);
	assert.match(mapLayers, /MAP_SOURCE_STATE_DEFAULT/);
	assert.match(mapLayers, /MAP_SOURCE_STATE_ON/);
	assert.match(mapLayers, /MAP_SOURCE_STATE_OFF/);
	assert.match(account, /Map_source_selector\.php/);
	assert.match(auth, /Map_source_selector\.php/);
});

test('decode flow recognizes DIGIPIN and plus-code input', () => {
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const utilJs = read('Root/JS/Component/Root/Util.js');
	assert.match(mapJs, /execDecodeDigipin/);
	assert.match(mapJs, /digipin\.looksLikeDigipin/);
	assert.match(mapJs, /execDecodePlusCode/);
	assert.match(mapJs, /steerToDecodedCoordinate/);
	assert.match(mapJs, /keepAddressPanelOpen/);
	assert.match(mapJs, /showAddress/);
	assert.match(mapJs, /showInvalidCodeDialog/);
	assert.match(mapJs, /searchMapWithQuery/);
	assert.match(mapJs, /keepAddressPanelOpen = true/);
	assert.match(mapJs, /showAddress\(\)/);
	assert.match(utilJs, /function looksLikePlusCode/);
	assert.match(utilJs, /syncDecodeInputCaseSource/);
});

test('decode and map inputs uppercase DIGIPIN and plus-code values with CSS', () => {
	const index = read('root/HTML/Component/Root/Index.php');
	const decodeCss = read('Root/CSS/Component/Root/Base/Decode.css');
	const baseCss = read('Root/CSS/Base/Base.css');
	assert.match(index, /id='decode_input_case'/);
	assert.match(index, /id='pac-input'[\s\S]*pattern=/);
	assert.match(decodeCss, /#decode_input_case:valid/);
	assert.match(decodeCss, /text-transform:\s*uppercase/);
	assert.match(baseCss, /#pac-input:valid/);
	assert.match(baseCss, /text-transform:\s*uppercase/);
});

test('map infowindow omits DIGIPIN; address panel labels DIGIPIN and plus code', () => {
	const infoWindow = read('Root/JS/Component/Root/InfoWindow.js');
	const addressHtml = read('Root/HTML/Fragment/Address.php');
	assert.doesNotMatch(infoWindow, /infowindow_digipin/);
	assert.match(addressHtml, /address_text_digipin/);
	assert.match(addressHtml, /address_text_plus/);
	assert.match(addressHtml, />DIGIPIN</);
	assert.match(addressHtml, /Plus code/);
});

test('map infowindow scrolls overflowing content with hidden scrollbars', () => {
	const infoWindowCss = read('Root/CSS/Base/Info_window.css');
	assert.match(infoWindowCss, /\.gm-style-iw-d\s*\{[^}]*overflow-y:\s*auto\s*!important/);
	assert.match(infoWindowCss, /\.gm-style-iw-d\s*\{[^}]*max-height:/);
	assert.match(infoWindowCss, /\.gm-style-iw-d\s*\{[^}]*scrollbar-width:\s*none/);
	assert.doesNotMatch(infoWindowCss, /@media[^{]*max-width:\s*320px[^{]*max-height:\s*360px/);
});

test('unrecognized-code dialog and decode input tip are wired', () => {
	const index = read('root/HTML/Component/Root/Index.php');
	const fragment = read('Root/HTML/Fragment/Invalid_code.php');
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const notificationJs = read('Root/JS/Notification.js');
	assert.match(index, /Invalid_code\.php/);
	assert.match(mapJs, /showDecodeInputAltTip/);
	assert.match(mapJs, /DECODE_INPUT_ALT_TIP_MESSAGE/);
	assert.match(notificationJs, /fadeOutNotification/);
	assert.match(fragment, /class="invalid_code_actions"/);
	assert.match(fragment, /invalid_code_correct/);
	assert.match(fragment, /invalid_code_search/);
	assert.match(fragment, /Edit code/);
	assert.match(fragment, /Search map/);
	assert.match(fragment, /includeSVG\('', 'Reverse'\)/);
	assert.match(fragment, /includeSVG\('', 'Proceed'\)/);
	assert.doesNotMatch(fragment, /button_highlight/);
	assert.doesNotMatch(fragment, /Either correct the code/);
	const dialogCss = read('Root/CSS/Base/Message_dialog.css');
	const themeCss = read('Root/CSS/Component/Root/Base/Theme.css');
	assert.match(dialogCss, /#invalid_code_query_wrap/);
	assert.match(dialogCss, /text-align:\s*center/);
	assert.match(dialogCss, /#invalid_code_message \.message_dialog_body \{[\s\S]*?padding:\s*8px 20px 20px/);
	assert.match(dialogCss, /invalid_code_actions button \{[\s\S]*?background:\s*#69B7CF/);
	assert.match(themeCss, /html\.dark-mode #invalid_code_message #invalid_code_query/);
	assert.match(themeCss, /html\.dark-mode #invalid_code_message \.invalid_code_actions button \{[\s\S]*?background:\s*#69B7CF/);
});

test('info links include OSM, Esri, Microsoft, and DIGIPIN attribution', () => {
	const infoLinks = read('Root/HTML/Fragment/Info_links.php');
	assert.match(infoLinks, /openstreetmap\.org\/copyright/);
	assert.match(infoLinks, /esri\.com/);
	assert.match(infoLinks, /microsoft\.com\/maps/);
	assert.match(infoLinks, /apple\.com\/maps/);
	assert.match(infoLinks, /google\.com\/maps/);
	assert.match(infoLinks, /indiapost\.gov\.in\/digipin/);
	assert.match(infoLinks, /renderMailLink\('support', 'wolo\.codes'/);
	assert.match(infoLinks, /Mail_link\.php/);
	assert.doesNotMatch(infoLinks, /mailto:/);
	assert.doesNotMatch(infoLinks, /ujjwal@wolo/);
	assert.doesNotMatch(infoLinks, /software_info/);
	assert.doesNotMatch(infoLinks, /info_version_value/);
	assert.doesNotMatch(infoLinks, /updated-timestamp/);
});

test('root index exposes OSM, Apple, Esri, and Microsoft map icons and attribution', () => {
	const index = read('root/HTML/Component/Root/Index.php');
	const decodeCss = read('Root/CSS/Component/Root/Base/Decode.css');
	assert.match(index, /map_type_icon_osm/);
	assert.match(index, /map_type_icon_apple/);
	assert.match(index, /map_type_icon_esri/);
	assert.match(index, /map_type_icon_microsoft/);
	assert.match(decodeCss, /#map_type_button\[data-map-next='satellite'\]/);
	assert.match(decodeCss, /#action_menu_map\[data-map-next='osm'\]/);
	assert.match(index, /osm_attribution/);
	assert.match(index, /id='apple_map'/);
	assert.match(index, /id='map_stage'/);
	assert.match(index, /esri_attribution/);
	assert.match(index, /microsoft_attribution/);
	const decodeMapButton = index.match(/id='decode_map_view_button'[\s\S]*?<\/button>/)[0];
	assert.match(decodeMapButton, /Map-terrain/);
	assert.doesNotMatch(decodeMapButton, /Map-google|Map-osm|Map-apple|Map-esri|Map-microsoft|Map-satellite/);
	assert.doesNotMatch(decodeCss, /#decode_map_view_button \.map_type_icon_/);
});

test('apple maps follows google camera without animated region snaps', () => {
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const mapLayers = read('Root/JS/Component/Root/MapLayers.js');
	assert.match(mapJs, /scheduleAppleMapFollow/);
	assert.match(mapLayers, /function scheduleAppleMapFollow/);
	assert.match(mapLayers, /function followAppleMapFromGoogle/);
	assert.match(mapLayers, /setRegionAnimated/);
	assert.match(mapLayers, /googleLatLngToContainerPixel/);
});

test('map source attribution stays left-aligned on wide and narrow layouts', () => {
	const rootCss = read('Root/CSS/Component/Root/Base/Root.css');
	const narrowCss = read('Root/CSS/Component/Root/Base/Root_narrow.css');
	assert.match(rootCss, /\.map_attribution \{[\s\S]*left:\s*3px/);
	assert.match(rootCss, /@media \(max-width:\s*662px\) \{[\s\S]*\.map_attribution \{[\s\S]*left:\s*6px/);
	assert.doesNotMatch(rootCss, /#action_menu\.open\) \.map_attribution/);
	assert.match(narrowCss, /\.map_attribution \{[\s\S]*left:\s*6px/);
	assert.match(narrowCss, /max-width:\s*calc\(100vw - 12px\)/);
});

test('theme selector shows labels on hover', () => {
	const themeHtml = read('Root/HTML/Fragment/Theme_selector.php');
	const themeCss = read('Root/CSS/Component/Root/Base/Theme.css');
	assert.match(themeHtml, /theme-option-label/);
	assert.match(themeCss, /\.theme-option:hover \.theme-option-label/);
	assert.match(themeCss, /\.theme-option:hover \.theme-option-icon/);
	assert.match(themeCss, /height:\s*18px/);
	assert.match(themeCss, /\.theme-option-active \.theme-option-label \{[\s\S]*color:\s*#69B7CF/);
	assert.match(themeCss, /\.map-source-row-default \.map-source-label \{[\s\S]*color:\s*#69B7CF/);
	assert.match(themeCss, /html\.dark-mode #map_camera_label > \.map_camera_guide_clone \{[\s\S]*background-color:\s*rgb\(34 34 68 \/ 70%\)/);
});

test('non-Google map views hide Google branding and keep Apple Maps transparent', () => {
	const baseCss = read('Root/CSS/Base/Base.css');
	assert.match(baseCss, /body\.osm #map \.gm-style-cc/);
	assert.match(baseCss, /body\.apple #map \.gm-style-cc/);
	assert.match(baseCss, /a\[href\^="https:\/\/maps\.google\.com\/maps"\]/);
	assert.match(baseCss, /body\.apple #map/);
	assert.match(baseCss, /background:\s*transparent\s*!important/);
});

test('chrome controls include native tooltips', () => {
	const index = read('root/HTML/Component/Root/Index.php');
	assert.match(index, /id='location_button'[\s\S]*title='Locate'/);
	assert.match(index, /id='map_search_cluster'/);
	assert.match(index, /id='map_city_history_toggle'/);
	assert.match(index, /id='map_search_field'>\s*<button id='map_city_history_toggle'[\s\S]*?<\/button>[\s\S]*?<input id='pac-input'/);
	assert.match(index, /id='map_search_bar'/);
	assert.match(index, /id='decode_button'[\s\S]*title='Go'/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Search/);
	assert.match(index, /id='decode_button'[\s\S]*Go/);
	assert.match(index, /id='action_menu_info'[\s\S]*title='Info'/);
	assert.match(index, /id='account'[\s\S]*title='Account'/);
});

test('Wolo Code Input View has first-launch icon captions', () => {
	const index = read('root/HTML/Component/Root/Index.php');
	const guideJs = read('Root/JS/Component/Root/DecodeIconGuide.js');
	const infoPhp = read('Root/HTML/Fragment/Info.php');
	const scriptJs = read('Root/JS/Component/Root/Script.js');
	const mapJs = read('Root/JS/Component/Root/Map.js');
	const decodeCss = read('Root/CSS/Component/Root/Base/Decode.css');
	const decodeNarrowCss = read('Root/CSS/Component/Root/Base/Decode_narrow.css');
	const infoCss = read('Root/CSS/Component/Root/Base/Info.css');
	const rootCss = read('Root/CSS/Component/Root/Base/Root.css');
	const themeCss = read('Root/CSS/Component/Root/Base/Theme.css');
	assert.match(index, /class='decode_icon_caption'[\s\S]*IP city/);
	assert.match(index, /class='decode_icon_caption'[\s\S]*GPS city/);
	assert.match(index, /class='decode_icon_caption'[\s\S]*Previous/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Account/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Info/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Locate/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Map/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Wolo Code/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Switch map/);
	assert.match(index, /id='map_camera_label'[\s\S]*D-pad/);
	assert.match(index, /class='decode_icon_caption decode_chrome_caption'[\s\S]*Search/);
	assert.match(index, /id='decode_button'[\s\S]*Go/);
	assert.match(index, /id='decode_icon_guide_scrim'/);
	assert.match(index, /includeSVG\('', 'World-map'\)/);
	assert.match(index, /includeSVG\('', 'Wolo-infocard-sample'\)/);
	assert.match(index, /id='map_icon_guide_infocard'/);
	assert.match(index, /class='map_icon_guide_callout_title'/);
	assert.match(index, /class='map_icon_guide_callout_desc'/);
	const varsTsv = read('Root/Config/Vars.tsv');
	const basePhp = read('Root/HTML/Template/Base.php');
	const overlayJs = read('Root/JS/Component/Root/Overlay.js');
	const infoJs = read('Root/JS/Component/Root/Info.js');
	const baseJs = read('Root/JS/Base/Base.js');
	assert.match(varsTsv, /^icon_guide_timeout\t4\s*$/m);
	assert.match(basePhp, /WOLO_ICON_GUIDE_TIMEOUT_MS/);
	assert.match(basePhp, /icon_guide_timeout/);
	assert.match(guideJs, /DECODE_ICON_GUIDE_MAX_LAUNCHES = 2/);
	assert.match(guideJs, /function getDecodeIconGuideHoldMs/);
	assert.match(guideJs, /WOLO_ICON_GUIDE_TIMEOUT_MS/);
	assert.match(guideJs, /function markDecodeIconGuideAwaitingIntro/);
	assert.match(guideJs, /function shouldHoldDecodeIconGuide/);
	assert.match(guideJs, /DECODE_ICON_GUIDE_DISMISS_GRACE_MS/);
	assert.match(baseJs, /markDecodeIconGuideAwaitingIntro/);
	assert.match(infoJs, /clearDecodeIconGuideAwaitingIntro/);
	assert.match(overlayJs, /info_intro/);
	assert.match(guideJs, /wolo-decode-icon-guide-launches/);
	assert.match(guideJs, /wolo-map-icon-guide-launches/);
	assert.match(guideJs, /fadeDecodeIconGuide/);
	assert.match(guideJs, /decodeIconGuideConsumed = true/);
	assert.match(guideJs, /mapIconGuideConsumed = true/);
	assert.match(guideJs, /recordDecodeIconGuideLaunch/);
	assert.match(guideJs, /recordMapIconGuideVisit/);
	assert.match(guideJs, /shouldShowMapIconGuide/);
	assert.match(guideJs, /MAP_ICON_GUIDE_REPLAY_HINT/);
	assert.match(guideJs, /function mapInfocardCalloutTarget/);
	assert.match(guideJs, /MAP_INFOCARD_CALLOUT_END_GAP/);
	assert.match(guideJs, /function requestDecodeIconGuide/);
	assert.doesNotMatch(guideJs, /toggleDecodeView/);
	assert.match(infoPhp, /id='info_show_icon_labels'/);
	assert.match(scriptJs, /function showInfoIconGuide/);
	assert.match(decodeCss, /rgba\(0,\s*0,\s*0,\s*0\.8\)/);
	assert.match(decodeCss, /html\.dark-mode body\.decode-icon-guide:not\(\.osm\)/);
	assert.match(decodeCss, /#map_icon_guide_dim \{[\s\S]*--app-background-wcode/);
	assert.match(mapJs, /map_search_cluster/);
	assert.match(mapJs, /ControlPosition\.TOP_LEFT\]\.push\(searchCluster\)/);
	assert.match(decodeCss, /#map_search_cluster/);
	assert.match(decodeCss, /#map_search_bar/);
	assert.match(decodeCss, /#map_camera_label/);
	assert.match(guideJs, /function layoutMapCameraCaption/);
	assert.match(guideJs, /gmp-internal-camera-control/);
	assert.match(index, /id='map_search_cluster'/);
	assert.match(index, /id='map_city_history_toggle'/);
	const cityJs = read('Root/JS/Component/Root/City.js');
	assert.match(cityJs, /function getDecodeCityHistoryToggles/);
	assert.match(cityJs, /function focusSelectedDecodeCityOnMap/);
	assert.match(scriptJs, /map_city_history_toggle/);
	assert.match(guideJs, /function layoutMapSearchCaptions/);
	assert.match(guideJs, /function raiseMapSearchBarForGuide/);
	assert.match(guideJs, /document\.body\.appendChild\(bar\)/);
	assert.match(guideJs, /style:\s*bar\.getAttribute\('style'\)/);
	assert.match(guideJs, /bar\.setAttribute\('style', home\.style\)/);
	assert.doesNotMatch(guideJs, /bar\.style\.removeProperty\('top'\)/);
	assert.match(guideJs, /rect\.top < 0 \|\| rect\.bottom > window\.innerHeight - 8/);
	assert.match(guideJs, /function pinGuideCaptionBeside/);
	assert.match(guideJs, /map_icon_guide_dim/);
	assert.match(guideJs, /function layoutMapInfocardGuide/);
	assert.match(guideJs, /drawMapInfocardCalloutLine/);
	assert.doesNotMatch(guideJs, /closest\('#map_stage'\)/);
	assert.doesNotMatch(guideJs, /observe\(mapEl/);
	assert.doesNotMatch(infoCss, /#info_show_icon_labels:hover[\s\S]{0,80}text-decoration:\s*underline/);
	assert.match(decodeCss, /#action_menu_decode \.decode_chrome_caption \{[\s\S]*left:\s*calc\(100% \+ 8px\)/);
	assert.match(decodeCss, /#map_icon_guide_dim/);
	assert.match(decodeCss, /map_icon_guide_world_land/);
	assert.match(decodeCss, /body:not\(\.decode\)\.decode-icon-guide #decode_icon_guide_scrim \.map_icon_guide_world/);
	assert.match(decodeCss, /#map_icon_guide_infocard/);
	assert.match(decodeCss, /\.map_icon_guide_callout_title/);
	assert.match(decodeCss, /\.map_icon_guide_callout_desc/);
	assert.match(decodeCss, /body:not\(\.decode\)\.decode-icon-guide #map_search_cluster/);
	assert.match(decodeCss, /body:not\(\.decode\)\.decode-icon-guide #map_search_bar/);
	assert.match(decodeCss, /body:not\(\.decode\)\.decode-icon-guide #pac-input \{\s*opacity:\s*1;\s*\}/);
	assert.match(decodeCss, /body\.decode-icon-guide #pac-input,\s*body\.decode-icon-guide :is\(#decode_input, #decode_place_input\) \{\s*caret-color:\s*transparent;\s*\}/);
	assert.match(mapJs, /classList\.contains\('decode-icon-guide'\)/);
	assert.match(guideJs, /function blurInputsForIconGuide/);
	assert.match(guideJs, /blurInputsForIconGuide\(\)/);
	assert.match(guideJs, /scheduleFocusMapSearchInput/);
	assert.doesNotMatch(decodeCss, /body:not\(\.decode\)\.decode-icon-guide #pac-input \{[^}]*background-color:\s*#fff/);
	assert.doesNotMatch(decodeCss, /0 0 0 1px #69B7CF/);
	assert.match(decodeCss, /body:not\(\.decode\)\.decode-icon-guide #decode_button \{[\s\S]*background-color:\s*#fff[\s\S]*#69B7CF/);
	assert.match(themeCss, /html\.dark-mode body:not\(\.decode\)\.decode-icon-guide #decode_button \{[\s\S]*background-color:\s*#222244/);
	assert.doesNotMatch(themeCss, /html\.dark-mode body:not\(\.decode\)\.decode-icon-guide #pac-input \{[\s\S]*background-color:\s*#fff/);
	assert.match(decodeCss, /body\.osm\.decode-icon-guide:not\(\.decode\) #decode_icon_guide_scrim/);
	assert.match(decodeCss, /body\.osm\.decode-icon-guide:not\(\.decode\) #map_icon_guide_dim/);
	assert.match(decodeCss, /--app-background-wcode/);
	assert.match(decodeCss, /#location_button \{[\s\S]*width:\s*39px/);
	assert.doesNotMatch(rootCss, /body:not\(\.decode\) #action_menu_info/);
	assert.match(rootCss, /#action_menu_decode \{[\s\S]*left:\s*62px/);
	assert.match(decodeNarrowCss, /max-width:\s*662px/);
});

test('Map Guide restores Google search positioning on wide and narrow layouts', () => {
	const guideJs = read('Root/JS/Component/Root/DecodeIconGuide.js');
	for(const originalStyle of [
		'position: absolute; left: 0px; top: 0px;',
		'position: absolute; left: 0px; top: 64px;'
	]) {
		let currentStyle = 'position: fixed; left: 12px; top: 90px; margin: 0px; z-index: 202;';
		const parent = {
			insertBefore(node) { node.parentNode = this; },
			appendChild(node) { node.parentNode = this; }
		};
		const bar = {
			parentNode: {},
			removeAttribute(name) { if(name === 'style') currentStyle = null; },
			setAttribute(name, value) { if(name === 'style') currentStyle = value; }
		};
		const context = {
			document: { getElementById: id => id === 'map_search_cluster' ? bar : null },
			window: {}
		};
		vm.runInNewContext(guideJs, context);
		context.decodeIconGuideSearchHome = { parent, next: null, style: originalStyle };
		context.restoreMapSearchBarStacking();
		assert.equal(bar.parentNode, parent);
		assert.equal(currentStyle, originalStyle);
	}
});

test('first Map Guide uses responsive CSS offsets instead of unsettled Google geometry', () => {
	const guideJs = read('Root/JS/Component/Root/DecodeIconGuide.js');
	let appendCount = 0;
	const originalParent = {};
	const bar = {
		parentNode: originalParent,
		nextSibling: null,
		style: {},
		getAttribute: () => 'position: absolute; left: 0px; top: 0px;'
	};
	const context = {
		document: {
			body: { appendChild(node) { appendCount++; node.parentNode = this; } },
			getElementById: id => id === 'map_search_cluster' ? bar : null
		},
		window: { getComputedStyle: () => ({ marginLeft: '8px', marginTop: '90px' }) },
		setTimeout
	};
	context.document.body.classList = { contains: name => name === 'decode-icon-guide' };
	vm.runInNewContext(guideJs, context);
	assert.equal(context.raiseMapSearchBarForGuide(), true);
	assert.equal(appendCount, 1);
	assert.equal(bar.style.left, '8px');
	assert.equal(bar.style.top, '90px');
});

test('Firebase initialization retries a missing Database SDK module', () => {
	const firebaseJs = read('Root/JS/Firebase.js');
	const scriptJs = read('Root/JS/Component/Root/Script.js');
	assert.match(firebaseJs, /function retryFirebaseDatabaseSdk/);
	assert.match(firebaseJs, /function hasFirebaseDatabase/);
	assert.match(firebaseJs, /function markFirebaseClientUnavailable/);
	assert.match(firebaseJs, /findFirebaseSdkScript\('firebase-database\.js'\)/);
	assert.match(firebaseJs, /typeof firebase\.database != 'function'/);
	assert.match(firebaseJs, /finishFirebaseSdkRetry/);
	assert.doesNotMatch(firebaseJs, /Firebase Database SDK failed to load/);
	assert.match(scriptJs, /if\(!firebaseInit\(\)\)\s+return/);
});

test('unexpected error dialog uses equal-width actions without an info toggle', () => {
	const exceptionHtml = read('Root/HTML/Fragment/Exception.html');
	const baseScript = read('Root/JS/Base/Script.js');
	const dialogCss = read('Root/CSS/Base/Message_dialog.css');
	assert.match(exceptionHtml, /Oops an error occured!/);
	assert.match(exceptionHtml, /includeSVG\('', 'Warning'\)/);
	assert.match(exceptionHtml, /id='exception_message_title'/);
	assert.match(exceptionHtml, /You may contact our support team\./);
	assert.match(exceptionHtml, /class='exception_support_copy hide'/);
	assert.match(exceptionHtml, /renderMailLink\('support', 'wolo\.codes'/);
	assert.match(exceptionHtml, /Wolo web app crash/);
	assert.match(exceptionHtml, /Mail_link\.php/);
	assert.doesNotMatch(exceptionHtml, /mailto:/);
	assert.doesNotMatch(exceptionHtml, /support@wolo/);
	assert.match(exceptionHtml, /id='exception_dev_controls'/);
	assert.match(exceptionHtml, /id='exception_log_frame'/);
	assert.match(exceptionHtml, /id='exception_log_copy'/);
	assert.match(exceptionHtml, /includeSVG\('', 'Copy'\)/);
	assert.doesNotMatch(exceptionHtml, /Unexpected Error/);
	assert.doesNotMatch(exceptionHtml, /id='exception_message_close'/);
	assert.doesNotMatch(exceptionHtml, /title='Press and hold/);
	assert.doesNotMatch(exceptionHtml, /id='exception_log_toggle'/);
	assert.doesNotMatch(exceptionHtml, />i</);
	assert.doesNotMatch(baseScript, /addLongpressListener\(toggle/);
	assert.doesNotMatch(baseScript, /exception_message_close/);
	assert.match(baseScript, /addLongpressListener\(title, function\(\) \{\}, showExceptionLog\)/);
	assert.match(baseScript, /exception_dev_controls/);
	assert.match(baseScript, /wolo_exception_reload_attempted/);
	assert.match(baseScript, /function setExceptionReloadAttempted/);
	assert.match(baseScript, /function clearExceptionReloadAttempt/);
	assert.match(baseScript, /syncExceptionSupportVisibility/);
	assert.match(baseScript, /function copyExceptionLog/);
	assert.match(baseScript, /copyButton\.addEventListener\('click', copyExceptionLog\)/);
	assert.match(baseScript, /setExceptionReloadAttempted\(\);/);
	assert.match(baseScript, /if\(!pendingExceptionLogs\.length\)\s+clearExceptionReloadAttempt\(\);/);
	const mailJs = read('Root/JS/Base/Mail.js');
	assert.match(mailJs, /function revealMailLink/);
	assert.match(mailJs, /function bindMailLinks/);
	const mailHelper = read('Root/HTML/Fragment/Mail_link.php');
	assert.match(mailHelper, /function renderMailLink/);
	assert.match(mailHelper, /data-u=/);
	assert.match(mailHelper, /mail-obf/);
	assert.doesNotMatch(mailHelper, /mailto:/);
	assert.match(dialogCss, /#exception_message \.message_dialog_control button/);
	assert.match(dialogCss, /#exception_prompt_controls/);
	assert.match(dialogCss, /flex-direction:\s*column/);
	assert.match(dialogCss, /\.exception_support_copy/);
	assert.match(dialogCss, /white-space:\s*nowrap/);
	assert.match(dialogCss, /#exception_message \.hide/);
	assert.match(dialogCss, /min\(36rem,\s*calc\(100vw - 24px\)\)/);
	assert.match(dialogCss, /min\(42rem,\s*calc\(100vw - 24px\)\)/);
	assert.match(dialogCss, /#exception_message_title/);
	assert.match(dialogCss, /\.exception_log_copy \{[\s\S]*position:\s*absolute[\s\S]*right:\s*8px[\s\S]*top:\s*8px/);
});

test('overlay backdrop click closes dialogs except the crash dialog', () => {
	const overlayJs = read('Root/JS/Component/Root/Overlay.js');
	const baseJs = read('Root/JS/Base/Base.js');
	const overlayCss = read('Root/CSS/Base/Overlay.css');
	const scriptJs = read('Root/JS/Component/Root/Script.js');
	const qrJs = read('Root/JS/Component/Root/QR.js');
	const infoJs = read('Root/JS/Component/Root/Info.js');
	const guideJs = read('Root/JS/Component/Root/DecodeIconGuide.js');
	assert.match(overlayJs, /function onOverlayBackdropClick/);
	assert.match(overlayJs, /function isInfoIntroActive/);
	assert.match(overlayJs, /function isBlockingOverlayDialog/);
	assert.match(overlayJs, /dialog\.id === 'exception_message'/);
	assert.match(overlayJs, /e\.id !== 'info_message'/);
	assert.match(overlayJs, /info_intro/);
	assert.match(infoJs, /intro.classList.add\('hide'\)/);
	assert.match(guideJs, /isInfoIntroActive/);
	assert.match(overlayCss, /#overlay\.overlay \{[\s\S]*z-index:\s*10000/);
	assert.match(overlayJs, /\.message_dialog_close:not\(\.message_dialog_leading_action\):not\(\.hide\)/);
	assert.match(overlayJs, /function unbindOverlayBackdropClick/);
	assert.match(infoJs, /info_intro_close_button/);
	assert.doesNotMatch(baseJs, /if\(set\)\s*\{\s*localStorage\.note_version/);
	assert.match(infoJs, /if\(fromIntroProceed[^\n]*\)\s*localStorage\.note_version = CURRENT_VERSION/);
	assert.match(overlayJs, /function bindOverlayBackdropClick/);
	assert.match(scriptJs, /typeof bindOverlayBackdropClick == 'function'/);
	assert.match(scriptJs, /typeof onOverlayBackdropClick == 'function'/);
	assert.doesNotMatch(scriptJs, /onQROverlayClick/);
	assert.doesNotMatch(qrJs, /onQROverlayClick/);
	assert.doesNotMatch(qrJs, /isQROverlayDismissTarget/);
	assert.match(overlayJs, /function hideOverlay[\s\S]*syncDecodeIconGuide/);
	assert.match(overlayJs, /function showOverlay[\s\S]*hideDecodeIconGuide/);
	assert.doesNotMatch(overlayJs, /function showOverlay[\s\S]*syncDecodeIconGuide/);
});

test('Firebase installation and analytics errors are suppressed and do not trigger crash prompt', () => {
	const firebaseJs = read('Root/JS/Firebase.js');
	const baseScript = read('Root/JS/Base/Script.js');
	const sentryExec = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	assert.match(firebaseJs, /function isFirebaseInstallationError/);
	assert.match(firebaseJs, /isFirebaseInstallationError\(event\.reason\)/);
	assert.match(firebaseJs, /isFirebaseInstallationError\(event\.error \|\| event\.message\)/);
	assert.match(baseScript, /message\.indexOf\('installations\/'\)/);
	assert.match(sentryExec, /'installations\/request-failed'/);
});

test('FirebaseUI missing or deferred does not crash authInit or trigger crash prompt', () => {
	const authJs = read('Root/JS/Component/Root/Firebase_auth.js');
	const firebaseJs = read('Root/JS/Firebase.js');
	const authComponentJs = read('Root/JS/Component/Root/Authentication.js');
	const baseScript = read('Root/JS/Base/Script.js');
	const sentryExec = read('Root/Framework/JS/Fragment/Sentry_exec.php');
	const indexPhp = read('root/HTML/Component/Root/Index.php');

	assert.match(authJs, /typeof firebaseui !== 'undefined'/);
	assert.match(authJs, /isFirebaseUiAvailable/);
	assert.match(authJs, /isFirebaseAuthAvailable/);
	assert.match(firebaseJs, /isFirebaseUiMissingError/);
	assert.match(authComponentJs, /retryFirebaseUiSdk/);
	assert.match(baseScript, /firebaseui/);
	assert.match(sentryExec, /firebaseui/);
	assert.match(indexPhp, /firebase-ui-auth\.js/);

	// Test authInit in an environment without firebaseui defined
	const context = {
		console: { warn: () => {} },
		firebase: {
			apps: [{ name: '[DEFAULT]' }],
			auth: () => ({}),
		}
	};
	context.firebase.auth.GoogleAuthProvider = { PROVIDER_ID: 'google.com' };
	context.firebase.auth.EmailAuthProvider = { PROVIDER_ID: 'password' };
	vm.runInNewContext(authJs, context);
	assert.equal(typeof context.authInit, 'function');
	// Must return false and NOT throw ReferenceError: Can't find variable: firebaseui
	assert.equal(context.authInit(), false);
	assert.equal(context.ui, undefined);
	assert.ok(context.uiConfig);
});

test('map view controls replicate Go button transparency', () => {
	const baseCss = read('Root/CSS/Base/Base.css');
	const rootCss = read('Root/CSS/Component/Root/Base/Root.css');
	const decodeCss = read('Root/CSS/Component/Root/Base/Decode.css');
	const themeCss = read('Root/CSS/Component/Root/Base/Theme.css');

	assert.match(baseCss, /#pac-input \{[\s\S]*background-color:\s*rgb\(255 255 255 \/ 50%\);/);
	assert.doesNotMatch(baseCss, /#pac-input \{[\s\S]*opacity:\s*0\.5;/);
	assert.match(rootCss, /#decode_button \{[\s\S]*background-color:\s*rgb\(255 255 255 \/ 50%\);/);
	assert.match(decodeCss, /body:not\(\.decode\):not\(\.decode-icon-guide\) :is\(#action_menu_info, #action_menu_decode, #map_type_button, #location_button, #saved_button\) svg/);
	assert.match(decodeCss, /background-color:\s*rgb\(255 255 255 \/ 50%\)\s*!important/);
	assert.match(decodeCss, /body:not\(\.decode\):not\(\.decode-icon-guide\) #account > span\.image/);
	assert.match(themeCss, /html\.dark-mode #pac-input \{[\s\S]*background-color:\s*rgb\(34 34 68 \/ 50%\);/);
	assert.match(themeCss, /html\.dark-mode #decode_button \{[\s\S]*background-color:\s*rgb\(34 34 68 \/ 50%\);/);
	assert.match(themeCss, /html\.dark-mode body:not\(\.decode\):not\(\.decode-icon-guide\) :is\(#action_menu_info, #action_menu_decode, #map_type_button, #location_button, #saved_button\) svg/);
});
