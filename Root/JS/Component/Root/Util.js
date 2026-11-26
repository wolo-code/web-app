function arrayContainsArray(superset, subset) {
	return subset.every(function (value) {
		return (superset.indexOf(value.toLowerCase()) >= 0);
	});
}

function clearURL() {
	if(window.location.pathname.substr(1) != '')
		window.history.pushState({"html":'',"pageTitle":''}, '', '/');
}

function capitalizeWords(s) {
	return s.replace(/(^|\s)\S/g, l => l.toUpperCase());
}

function percantageToColor(perc) {
	var r, g, b = 0;
	if(perc < 50) {
		r = 255;
		g = Math.round(5.1 * perc);
	}
	else {
		g = 255;
		r = Math.round(510 - 5.10 * perc);
	}
	var h = r * 0x10000 + g * 0x100 + b * 0x1;
	return '#' + ('000000' + h.toString(16)).slice(-6);
}

function getTimeDiff(join, lastSeen) {
	let milliseconds = 0, time = '';
	let t1 = new Date(join).getTime(), t2;
	if (lastSeen)
		t2 = new Date(lastSeen).getTime();
	else
		t2 = Date.now()
	if( isNaN(t1) || isNaN(t2) )
		return '';
	if (t1 < t2)
		milliseconds = t2 - t1;
	else
		milliseconds = t1 - t2; // sign = '-'
	var days = Math.floor(milliseconds / 1000 / 60 / (60 * 24));
	var date_offset = (new Date()).getTimezoneOffset() * 60 * 1000;
	var date_diff = new Date( milliseconds + date_offset);
	if (days > 0) time += days + 'd ';
	if (date_diff.getHours() > 0) time += date_diff.getHours() + 'h ';
	if (date_diff.getMinutes() > 0) time += date_diff.getMinutes() + 'm ';
	if (date_diff.getSeconds() > 0) time += date_diff.getSeconds() + 's ';
	return time;
}

function sessionForwarder(session_id, fwd_function, ar_param) {
	if(session_id == encode_session_id) {
		if(typeof ar_param === "undefined")
			fwd_function();
		else
			fwd_function(...ar_param);			
	}
}

function looksLikePlusCode(value) {
	var text = (value || '').trim().toUpperCase();
	if(!text) {
		return false;
	}
	var compact = text.replace(/\s+/g, ' ');
	var global = compact.replace(/ /g, '');
	if(/^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2,3}$/.test(global)) {
		return true;
	}
	if(/^[23456789CFGHJMPQRVWX]{4,6}\+[23456789CFGHJMPQRVWX]{2,3}(\s+.+)?$/.test(compact)) {
		return true;
	}
	return false;
}

function enterHandler(event) {
	if (event.keyCode === 13) {
		event.preventDefault();
		document.getElementById(event.target.getAttribute('data-handler')).click();
	}
}

function hasProceedInput(value) {
	var trimmed = value.replace(/(\\|\/)/gm, '').trim();
	if(trimmed.length === 0) {
		return false;
	}
	if(typeof digipin != 'undefined' && digipin.looksLikeDigipin(trimmed)) {
		return true;
	}
	if(typeof looksLikePlusCode == 'function' && looksLikePlusCode(trimmed)) {
		return true;
	}
	return trimmed.length > 0;
}

function syncDecodeInputCaseSource() {
	var decodeInput = document.getElementById('decode_input');
	var caseInput = document.getElementById('decode_input_case');
	if(!decodeInput || !caseInput) {
		return;
	}
	caseInput.value = decodeInput.value.replace(/(\\|\/)/gm, '').trim();
}

function syncProceedButtons() {
	var pacInput = document.getElementById('pac-input');
	var decodeInput = document.getElementById('decode_input');
	var decodeButton = document.getElementById('decode_button');
	var decodeInputButton = document.getElementById('decode_input_button');

	if(decodeButton && pacInput)
		decodeButton.classList.toggle('active', hasProceedInput(pacInput.value));
	if(decodeInputButton && decodeInput) {
		var placeInput = typeof decodePlaceSearch !== 'undefined' && decodePlaceSearch && document.getElementById('decode_place_input');
		var blocked = !placeInput && isDecodeCityRetryBlocked(decodeInput);
		var canUseDetectedCity = blocked && detectedDecodeCity;
		decodeInputButton.classList.toggle('active', !blocked && hasProceedInput((placeInput || decodeInput).value));
		decodeInputButton.toggleAttribute('data-tap-blocked', blocked);
		if(blocked && !canUseDetectedCity)
			decodeInputButton.setAttribute('aria-disabled', 'true');
		else
			decodeInputButton.removeAttribute('aria-disabled');
		decodeInputButton.title = placeInput ? 'Search places' : canUseDetectedCity ? 'Hold Go to decode with the detected city' : 'Go';
		decodeInputButton.setAttribute('aria-label', decodeInputButton.title);
	}
	syncDecodeInputCaseSource();
}
