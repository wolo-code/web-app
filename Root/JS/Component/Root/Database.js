var offlineWordListReady;
var pendingInitDataRun = false;
var pendingWoloLinkSuffix = '';

function canRunInitDataNow() {
	return typeof map !== 'undefined' && !!map && typeof google === 'object' && !!google && typeof google.maps === 'object';
}

function dbInit() {
	offlineWordListReady = initOfflineWordList();
}

function initData() {
	if((pendingPosition != null || pendingWords != null) && !canRunInitDataNow()) {
		pendingInitDataRun = true;
		return;
	}
	pendingInitDataRun = false;
	if(pendingPosition != null) {
		encode(pendingPosition);
	}
	else if(pendingWords != null) {
		initWCode_jump_ask = pendingWoloLinkSuffix !== '/' && pendingWoloLinkSuffix !== '.' &&
			(typeof initialWoloLinkPreviewDismissed === 'undefined' || !initialWoloLinkPreviewDismissed);
		decode(pendingWords, null, null, true, typeof pendingWoloLinkPrecision === 'undefined' ? null : pendingWoloLinkPrecision);
	}
}

function flushPendingInitData() {
	if(!pendingInitDataRun || !canRunInitDataNow())
		return;
	initData();
}
