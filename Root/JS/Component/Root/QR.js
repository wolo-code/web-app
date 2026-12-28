function showQR() {
	if(code_city && code_city.detected && !requirePublishedWoloCode())
		return;
	if(typeof applyPoiPlaceLabelPrefill === 'function')
		applyPoiPlaceLabelPrefill();
	hideOverlay(document.getElementById('copy_wcode_message'));
	if(current_title)
		document.getElementById('qr_title_main').value = current_title;
	else
		document.getElementById('qr_title_main').value = '';
	if(current_segment)
		document.getElementById('qr_title_segment').value = current_segment;
	else
		document.getElementById('qr_title_segment').value = '';
		
	setQRAddressFields(current_address_lines || { address: current_address || address || '' });
	
	var city_accent = getProperCityAccent(code_city);
	if(typeof isRegionAnchor === 'function' && isRegionAnchor(code_city))
		city_accent = getRegionReferenceHTML(code_city, city_accent);
	var code_string = code_wcode.join(' ');
	document.getElementById('qr_wcode_city').innerHTML = city_accent;
	document.getElementById('qr_wcode_code').innerHTML = code_string;
	showOverlay(document.getElementById('qr_container'));
	updateQRBookmarkStatus();
	
	window.addEventListener('beforeprint', beforeQRprint);
	window.addEventListener('afterprint', afterQRprint);
}

function closeQR() {
	hideOverlay(document.getElementById('qr_container'));
	previewQR_deactivate()
	window.removeEventListener('afterprint', afterQRprint);
	window.removeEventListener('beforeprint', beforeQRprint);
	current_title = document.getElementById('qr_title_main').value;
	current_segment = document.getElementById('qr_title_segment').value;
	if(!qr_address_active_first) {
		current_address_lines = getQRDialogAddressLines();
		current_address = formatSavedAddress(current_address_lines);
	}
}

var qrAddressSplit = false;
var qrRememberedAddressLines = null;
var qrMergedAddressText = '';

function renderQRAddressMode() {
	var first = document.getElementById('qr_address');
	var second = document.getElementById('qr_address_line_2');
	var toggle = document.getElementById('qr_address_split_toggle');
	first.setAttribute('data-placeholder', qrAddressSplit ? 'Address line 1 – e.g. 12 MG Road' : 'Address (optional)');
	first.setAttribute('aria-label', qrAddressSplit ? 'Address line 1 (optional)' : 'Address (optional)');
	second.hidden = !qrAddressSplit;
	second.setAttribute('contenteditable', String(qrAddressSplit));
	toggle.setAttribute('aria-expanded', String(qrAddressSplit));
	toggle.setAttribute('aria-label', qrAddressSplit ? 'Merge address' : 'Split address');
	toggle.title = qrAddressSplit ? 'Merge address' : 'Split address';
	toggle.classList.toggle('is-split', qrAddressSplit);
}

function setQRAddressFields(value) {
	var lines = readSavedAddressLines(value);
	qrAddressSplit = !!lines.address_line_2;
	qrRememberedAddressLines = null;
	qrMergedAddressText = lines.address_line_1;
	document.getElementById('qr_address').innerText = lines.address_line_1;
	document.getElementById('qr_address_line_2').innerText = lines.address_line_2;
	qr_address_active_first = !formatSavedAddress(lines);
	renderQRAddressMode();
}

function getQRDialogAddressLines() {
	if(qr_address_active_first)
		return readSavedAddressLines(current_address_lines || { address: address || '' });
	return readSavedAddressLines({
		address_line_1: document.getElementById('qr_address').innerText,
		address_line_2: qrAddressSplit ? document.getElementById('qr_address_line_2').innerText : ''
	});
}

function onQRAddressInput() {
	qr_address_active_first = false;
	if(!qrAddressSplit) qrRememberedAddressLines = null;
	['qr_address', 'qr_address_line_2'].forEach(function(id) {
		var field = document.getElementById(id);
		if(!field.innerText.trim()) field.textContent = '';
	});
	updateQRBookmarkStatus();
}

function toggleQRAddressSplit() {
	var first = document.getElementById('qr_address');
	var second = document.getElementById('qr_address_line_2');
	if(qrAddressSplit) {
		qrRememberedAddressLines = getQRDialogAddressLines();
		qrMergedAddressText = formatSavedAddress(qrRememberedAddressLines, ', ');
		first.innerText = qrMergedAddressText;
		second.innerText = '';
		qrAddressSplit = false;
	} else {
		var lines = qrRememberedAddressLines && first.innerText === qrMergedAddressText ? qrRememberedAddressLines : getQRDialogAddressLines();
		first.innerText = lines.address_line_1;
		second.innerText = lines.address_line_2;
		qrAddressSplit = true;
		qrRememberedAddressLines = null;
	}
	qr_address_active_first = false;
	renderQRAddressMode();
	(qrAddressSplit ? second : first).focus();
	updateQRBookmarkStatus();
}

function previewQR_activate() {
	mode_preview = true;
	addClassIfPresent(document.getElementById('qr_body'), 'qr-preview');
	hideEmptyElsePreview(document.getElementById('qr_title_main'));
	hideEmptyElsePreview(document.getElementById('qr_title_segment'));
	var text = qr_address_active_first ? '' : formatSavedAddress(getQRDialogAddressLines());
	var preview = document.getElementById('qr_address_preview');
	preview.innerText = text;
	preview.hidden = !text;
	addClassIfPresent(document.getElementById('qr_address_fields'), 'hide');
	addClassIfPresent(document.getElementById('qr_preview'), 'button_active');
}

function previewQR_deactivate() {
	mode_preview = false;
	removeClassIfPresent(document.getElementById('qr_body'), 'qr-preview');
	unHideEmptyAndRemovePreview(document.getElementById('qr_title_main'));
	unHideEmptyAndRemovePreview(document.getElementById('qr_title_segment'));
	document.getElementById('qr_address_preview').hidden = true;
	removeClassIfPresent(document.getElementById('qr_address_fields'), 'hide');
	removeClassIfPresent(document.getElementById('qr_preview'), 'button_active');
}

function qr_address_active() {
	if(qr_address_active_first) {
		var lines = getQRDialogAddressLines();
		setQRAddressFields(lines);
		qr_address_active_first = false;
	}
	updateQRBookmarkStatus();
}

function hideEmptyElsePreview(node) {
	if(!node || !node.classList)
		return;
	if(typeof node.value == 'string' && node.value.trim() == '')
		node.classList.add('hide');
	else
		node.classList.add('preview');
}

function unHideEmptyAndRemovePreview(node) {
	if(!node || !node.classList)
		return;
	node.classList.remove('hide');
	node.classList.remove('preview');
}

function toggleQRpreview() {
	if(mode_preview)
		previewQR_deactivate();
	else
		previewQR_activate();
}

function setQRChromeHidden(hidden) {
	if(hidden) {
		addClassIfPresent(document.getElementById('qr_close'), 'hide');
		addClassIfPresent(document.getElementById('qr_save'), 'hide');
	}
	else {
		removeClassIfPresent(document.getElementById('qr_close'), 'hide');
		removeClassIfPresent(document.getElementById('qr_save'), 'hide');
	}
}

function beforeQRprint() {
	var overlay = document.getElementById('overlay');
	document.body.classList.add('print');
	if(!mode_preview) {
		toggleQRpreview();
		mode_preview_activated = true;
	}
	removeClassIfPresent(overlay, 'overlay');
	addClassIfPresent(overlay, 'section-to-print');
	setQRChromeHidden(true);
	addClassIfPresent(overlay, 'raster');
}

function afterQRprint() {
	var overlay = document.getElementById('overlay');
	document.body.classList.remove('print');
	addClassIfPresent(overlay, 'overlay');
	removeClassIfPresent(overlay, 'section-to-print');
	setQRChromeHidden(false);
	removeClassIfPresent(overlay, 'raster');
	if(mode_preview_activated)
		toggleQRpreview();
}

function printQR() {
	var safari = typeof UMB == 'object' && UMB.getCurrentBrowser() == 'safari';
	if(safari)
		beforeQRprint();
	window.print();
	if(safari)
		afterQRprint();
}

function downloadQR() {
	var overlay = document.getElementById('overlay');
	var qrBody = document.getElementById('qr_body');
	if(!mode_preview) {
		toggleQRpreview();
		mode_preview_activated = true;
	}
	addClassIfPresent(document.getElementById('qr_close'), 'hide');
	addClassIfPresent(document.getElementById('qr_save'), 'hide');
	addClassIfPresent(document.getElementById('qr_controls'), 'hide');
	addClassIfPresent(overlay, 'raster');
	if(qrBody)
		qrBody.setAttribute( 'style',
		 "height: "+(qrBody.offsetHeight-6)+"px"+"; "+
		 "width: "+qrBody.offsetWidth+"px" );
	html2canvas(qrBody, {
		scale: 1,
		onclone: function(clonedDocument) {
			// html2canvas uses SVG attributes to determine the source image size.
			clonedDocument.querySelectorAll('#logo_qr svg').forEach(function(logo) {
				var style = clonedDocument.defaultView.getComputedStyle(logo);
				var width = style.width;
				var height = style.height;
				logo.setAttribute('width', width);
				logo.setAttribute('height', height);
			});
		}
	}).then( canvas => {
		if(mode_preview_activated)
			toggleQRpreview();
		removeClassIfPresent(overlay, 'raster');
		if(qrBody)
			qrBody.removeAttribute('style');
		removeClassIfPresent(document.getElementById('qr_close'), 'hide');
		removeClassIfPresent(document.getElementById('qr_save'), 'hide');
		removeClassIfPresent(document.getElementById('qr_controls'), 'hide');
		var qrImage = canvas.toDataURL("image/png");
		downloadURI(qrImage, "Wolo Code - " + getCodeFull_text() + ".png");
	} );
}

function downloadQR_minimal() {
	if(code_city && code_city.detected && !requirePublishedWoloCode())
		return;
	
	if(!mode_preview) {
		toggleQRpreview();
		mode_preview_activated = true;
	}
	addClassIfPresent(document.getElementById('qr_close'), 'hide');
	addClassIfPresent(document.getElementById('qr_save'), 'hide');
	addClassIfPresent(document.getElementById('qr_controls'), 'hide');
	addClassIfPresent(document.getElementById('overlay'), 'raster');
	addClassIfPresent(document.getElementById('overlay'), 'qr_minimal');
	addClassIfPresent(document.getElementById('qr_label'), 'hide');
	addClassIfPresent(document.getElementById('qr_webapp_url'), 'hide');
	html2canvas( document.querySelector('#qr_body'), {scale:1} ).then( canvas => {
		if(mode_preview_activated)
			toggleQRpreview();
		removeClassIfPresent(document.getElementById('overlay'), 'raster');
		removeClassIfPresent(document.getElementById('overlay'), 'qr_minimal');
		removeClassIfPresent(document.getElementById('qr_label'), 'hide');
		removeClassIfPresent(document.getElementById('qr_webapp_url'), 'hide');
		removeClassIfPresent(document.getElementById('qr_close'), 'hide');
		removeClassIfPresent(document.getElementById('qr_save'), 'hide');
		removeClassIfPresent(document.getElementById('qr_controls'), 'hide');

		window.jsPDF = window.jspdf.jsPDF;
		const doc = new jsPDF({orientation: "l", unit: "mm", format: [50, 75]});
		
		// offset - printer specific
		const xPadding = 6;
		const xStart = 6;
		const yStart = 12;
		const xSlashMargin = 4;
		const yMargin = 4;
		const sizeSlash = 14;
		const sizeWCode = 28;
		const wCodeHeight = 14;
		
		var text;
		var textWidth;
		
		doc.addFileToVFS('Abel-regular.ttf', font_abel_normal);
		doc.addFont('Abel-regular.ttf', 'Abel', 'normal');
		doc.addFileToVFS('Abel-bold.ttf', font_abel_bold);
		doc.addFont('Abel-bold.ttf', 'Abel', 'bold');
		
		x = xStart;
		y = yStart;
		doc.setFont('Abel', 'normal');
		doc.setFontSize(sizeSlash);
		text = '\\';
		doc.text(text, x, y);
		
		x += doc.getTextWidth(text) + xSlashMargin;
		var cityName = getCodeCityName();
		var regionalAnchor = typeof isRegionAnchor === 'function' && isRegionAnchor(getCodeCity()) && regionAnchorFromId(getCodeCity().id);
		if(regionalAnchor) {
			var index = regionalAnchor.id.split(':').pop();
			var regionName = cityName.slice(0, -index.length);
			doc.text(regionName, x, y);
			x += doc.getTextWidth(regionName);
			doc.setFont('courier', 'bold');
			doc.text(index, x, y);
		} else {
			doc.text(cityName, x, y);
		}
		
		doc.setFont('Abel', 'bold');
		doc.setFontSize(sizeWCode);
		x = (xPadding + doc.internal.pageSize.width) / 2;
		y += wCodeHeight + yMargin;
		text = getCodeWCode().join(' ');
		textWidth = doc.getTextWidth(text);
		doc.text(text, x, y, {align:'center', maxWidth:70});
		
		x += textWidth/2 + xSlashMargin;
		doc.setFont('Abel', 'normal');
		doc.setFontSize(sizeSlash);
		doc.text('/', x, y);

		doc.save("Wolo Code - " + getCodeFull_text() + ".pdf");
	} );
	
	hideCopyCodeMessage();
	
}

function downloadURI(uri, name) {
	var link = document.createElement('a');
	link.download = name;
	link.href = uri;
	link.click();
}

function onQRDialogSave() {
	if(!document.getElementById('qr_title_main').value.length) {
		showNotification("Title is required");
		return;
	}
	if(locating) {
		showNotification("Still locating..");
		return;
	}
	var user = typeof getFirebaseCurrentUser == 'function'
		? getFirebaseCurrentUser()
		: (typeof firebase == 'object' && firebase && typeof firebase.auth == 'function' ? firebase.auth().currentUser : null);
	if(user != null)
		uid = user.uid;
	var saveAddr = getQRDialogAddressLines();
	current_title = document.getElementById('qr_title_main').value;
	current_segment = document.getElementById('qr_title_segment').value;
	current_address_lines = saveAddr;
	current_address = formatSavedAddress(current_address_lines);
	saveAddress(current_title, current_segment, current_address_lines);
}

function getQRBookmarkState(entries, city, words, labelAddress) {
 var normalizeAddress = function(value) { return String(value || '').replace(/\s+/g, ' ').trim(); };
 var code = normalizeSavedWcode(words).join(' ').toLowerCase();
 var matches = Object.keys(entries || {}).map(function(key) { return entries[key]; }).filter(function(entry) {
  if(!entry || !city || !code) return false;
  var sameCity = city.id != null && entry.city_id != null && String(city.id) === String(entry.city_id);
  if(!sameCity && city.gp_id && entry.gp_id) sameCity = city.gp_id === entry.gp_id;
  return sameCity && normalizeSavedWcode(entry.code).join(' ').toLowerCase() === code;
 });
 return { saved: matches.length > 0, changed: matches.length > 0 && !matches.some(function(entry) {
  return normalizeAddress(formatSavedAddress(entry)) === normalizeAddress(labelAddress);
 }) };
}

function updateQRBookmarkStatus() {
 var button = document.getElementById('qr_save');
 var field = document.getElementById('qr_address');
 var marker = document.getElementById('qr_bookmark_changed');
 if(!button || !field || !marker) return;
 var labelAddress = formatSavedAddress(getQRDialogAddressLines());
 var entries = Object.assign({}, cloudBookmarks, readLocalBookmarks());
 var state = getQRBookmarkState(entries, getCodeCity(), getCodeWCode(), labelAddress);
 button.classList.toggle('bookmarked', state.saved);
 marker.classList.toggle('hide', !state.changed);
 var description = state.changed ? 'Saved bookmark: address differs' : (state.saved ? 'Saved in address book' : 'Save to address book');
 button.title = description;
 button.setAttribute('aria-label', description);
}
