var decodeCodeInputMode = 'wolo';

function syncDecodeInputMode() {
	var control = document.getElementById('decode_input_mode_control');
	if(!control) return;
	var mode = decodePlaceSearch ? 'place' : decodeCodeInputMode;
	var button = document.getElementById('decode_input_mode_button');
	var options = control.querySelectorAll('[data-input-mode]');
	for(var option of options) {
		var selected = option.dataset.inputMode === mode;
		option.setAttribute('aria-pressed', String(selected));
		if(selected) {
			button.querySelector('use').setAttribute('href', '#input-mode-' + mode);
			button.title = 'Input mode (' + option.getAttribute('aria-label') + ')';
			button.setAttribute('aria-label', button.title);
		}
	}
	document.getElementById('decode_input_container').dataset.inputMode = mode;
}

function selectDecodeInputMode(mode) {
	if(mode === 'place') {
		if(!decodePlaceSearch) {
			var places = getGooglePlacesLibrary();
			if(!places || !places.SearchBox || !places.PlacesService || !map || isOfflineMode()) {
				showNotification('Map search is unavailable');
				return false;
			}
			var city = selected_decode_city || detectedDecodeCity;
			var geometry = city && city.center && {location: city.center};
			startDecodePlaceSearch(places, geometry && getDecodeCityDisplayName(city), geometry);
		}
		document.getElementById('decode_place_input').focus();
		return true;
	}

	decodeCodeInputMode = mode;
	stopDecodePlaceSearch();
	var input = document.getElementById('decode_input');
	var label = {wolo: 'Wolo Code', digipin: 'DIGIPIN', plus: 'Plus Code'}[mode];
	input.placeholder = mode === 'wolo' ? '\\ Wolo Code /' : label;
	input.setAttribute('aria-label', label);
	document.getElementById('decode_input_suggestion_result').textContent = '';
	syncDecodeInputMode();
	resizeInput.call(input);
	input.focus();
	return true;
}

function initDecodeInputMode() {
	var control = document.getElementById('decode_input_mode_control');
	var button = document.getElementById('decode_input_mode_button');
	var picker = document.getElementById('decode_input_mode_picker');
	if(!control || !button || !picker) return;

	function closePicker() {
		picker.inert = true;
		button.setAttribute('aria-expanded', 'false');
	}
	button.addEventListener('click', function() {
		if(!picker.inert) {
			closePicker();
			button.focus();
			return;
		}
		picker.inert = false;
		button.setAttribute('aria-expanded', 'true');
		picker.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
	});
	picker.addEventListener('click', function(event) {
		var option = event.target.closest('button[data-input-mode]');
		if(!option) return;
		closePicker();
		if(!selectDecodeInputMode(option.dataset.inputMode)) button.focus();
	});
	control.addEventListener('focusout', function(event) {
		if(event.relatedTarget && !control.contains(event.relatedTarget)) closePicker();
	});
	control.addEventListener('keydown', function(event) {
		if(event.key !== 'Escape' || picker.inert) return;
		event.preventDefault();
		event.stopPropagation();
		closePicker();
		button.focus();
	});
	document.addEventListener('pointerdown', function(event) {
		if(!picker.inert && !control.contains(event.target)) closePicker();
	});
	syncDecodeInputMode();
}
