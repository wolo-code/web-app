<script>var initialWoloLink = typeof prepareInitialWoloLinkView == 'function' ? prepareInitialWoloLinkView() : null;</script>
<div id='wait_loader'></div>
<div id='map_stage'>
	<div id='apple_map' class='hide' aria-hidden='true'></div>
	<div id='map' tabindex='-1'></div>
</div>
<div id='map_pin_adjustment' role='group' aria-label='Pin Adjustment D-pad' hidden>
	<svg class='map_pin_shape' width='0' height='0' aria-hidden='true' focusable='false'>
		<clipPath id='map_pin_outline' clipPathUnits='objectBoundingBox'>
			<path d='M .105,.25 H .275 C .36,.25 .355,.015 .5,.015 S .64,.25 .725,.25 H .895 A .1,.25 0 0 1 .895,.75 H .725 C .64,.75 .645,.985 .5,.985 S .36,.75 .275,.75 H .105 A .1,.25 0 0 1 .105,.25 Z'/>
		</clipPath>
	</svg>
	<button id='map_pin_cancel' type='button' aria-label='Cancel' title='Cancel'>&times;</button>
	<div class='map_pin_nudges' role='group' aria-label='Nudge pin one pixel'>
		<button type='button' data-nudge='ArrowUp' aria-label='Move pin up'>&uarr;</button>
		<button type='button' data-nudge='ArrowLeft' aria-label='Move pin left'>&larr;</button>
		<button type='button' data-nudge='ArrowRight' aria-label='Move pin right'>&rarr;</button>
		<button type='button' data-nudge='ArrowDown' aria-label='Move pin down'>&darr;</button>
	</div>
	<button id='map_pin_apply' type='button' aria-label='Apply' title='Apply'><span aria-hidden='true'>&#10003;</span></button>
</div>
<div id='osm_attribution' class='map_attribution hide blur_background' data-map-layer='osm'>
	<button type='button' class='map_attribution_toggle' aria-expanded='false'>Map &copy; OpenStreetMap</button>
	<span class='map_attribution_full'>Map data &copy; <a class='link' href='https://www.openstreetmap.org/copyright' target='_blank' rel='noopener noreferrer'>OpenStreetMap</a> contributors</span>
</div>
<div id='apple_attribution' class='map_attribution hide' data-map-layer='apple' hidden></div>
<div id='esri_attribution' class='map_attribution hide blur_background' data-map-layer='esri'>
	<button type='button' class='map_attribution_toggle' aria-expanded='false'>Map &copy; Esri</button>
	<span class='map_attribution_full'>Tiles &copy; <a class='link' href='https://www.esri.com/' target='_blank' rel='noopener noreferrer'>Esri</a> &mdash; Esri, OpenStreetMap contributors, and the GIS user community</span>
</div>
<div id='microsoft_attribution' class='map_attribution hide blur_background' data-map-layer='microsoft'>
	<button type='button' class='map_attribution_toggle' aria-expanded='false'>Map &copy; Microsoft</button>
	<span class='map_attribution_full'>&copy; <a class='link' href='https://www.microsoft.com/maps' target='_blank' rel='noopener noreferrer'>Microsoft</a></span>
</div>
<div id='map_input_suggestion_result' class='suggestion_result' data-input='pac-input' data-resize_input='false'></div>
<div id='map_search_cluster'>

	<div id='map_search_bar'>
		<div id='map_search_field'>
			<button id='map_city_history_toggle' class='decode_city_source_button' type='button' aria-label='Choose city or region' title='Choose city or region' aria-expanded='false'>
				<span class='image'><?php includeSVG('', 'List'); ?></span>
				<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Previous</span>
			</button>
			<span id='search_icon' class='image'><?php includeSVG('', 'Search'); ?></span>
			<input id='pac-input' data-suggest='map_input_suggestion_result' data-handler='decode_button' class='controls' type='text' placeholder='' tabindex='3' pattern='[23456789CFJKLMPTcfjklmpt]([\s\-]*[23456789CFJKLMPTcfjklmpt]){9}|[23456789CFGHJMPQRVWXcfghjmpqrvwx]{8}\+[23456789CFGHJMPQRVWXcfghjmpqrvwx]{2,3}|[23456789CFGHJMPQRVWXcfghjmpqrvwx]{4,6}\+[23456789CFGHJMPQRVWXcfghjmpqrvwx]{2,3}( .+)?' >
			<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Search</span>
			<button id='map_code_scan_button' class='control' type='button' aria-label='Scan Wolo Code label' title='Scan Wolo Code label'>
				<span class='image'><?php includeSVG('', 'Scan'); ?></span>
				<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Scan</span>
			</button>
		</div>
		<div id='decode_button' class='control' tabindex='4' title='Go' aria-label='Go'>
			<span class='image'><?php includeSVG('', 'Proceed'); ?></span>
			<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Go</span>
		</div>
		<button id='map_places_toggle' type='button' aria-expanded='false' aria-controls='map_places_panel' title='Places' aria-label='Places' hidden><svg viewBox='0 0 24 24' width='24' height='24' aria-hidden='true' fill='none' stroke='currentColor' stroke-width='2'><path d='M9 8h12M9 16h12'/><circle cx='3' cy='8' r='1'/><circle cx='3' cy='16' r='1'/></svg></button>
	</div>
	<div id='map_places_panel' hidden>
		<ol id='map_places_list' aria-label='Places on the map'></ol>
		<div class='map_places_actions'>
			<div id='map_places_directions'></div>
			<button id='map_places_share' type='button' title='Route — hold to share coordinates' aria-label='Share Wolo Code route; hold to share coordinates'><?php includeSVG('', 'Share'); ?></button>
		</div>
	</div>
</div>
<div id='decode_interface_overlay'>
	<div id='decode_input_container'>
		<div id='decode_city_context'>
			<div id='decode_city_source_controls'>
				<button id='decode_city_history_toggle' class='decode_city_source_button' type='button' aria-label='Choose city or region' title='Choose city or region' aria-expanded='false'>
					<span class='image'><?php includeSVG('', 'List'); ?></span>
					<span class='decode_icon_caption' aria-hidden='true'>Previous</span>
				</button>
				<button id='decode_city_ip' class='decode_city_source_button' type='button' aria-label='Use IP city' title='Use IP city'>
					<span class='image'><?php includeSVG('', 'Globe'); ?></span>
					<span class='decode_icon_caption' aria-hidden='true'>IP city</span>
				</button>
				<button id='decode_city_geolocation' class='decode_city_source_button' type='button' aria-label='Use geolocation city' title='Use geolocation city'>
					<span class='image'><?php includeSVG('', 'Location-source'); ?></span>
					<span class='decode_icon_caption' aria-hidden='true'>GPS city</span>
				</button>
			</div>
			<div id='decode_city_hint'>
				<button id='decode_input_city' type='button' title='Choose city or region' aria-label='Choose city or region' aria-controls='decode_city_history_message' aria-expanded='false'>&nbsp;</button>
				<p id='decode_city_status' role='status'></p>
				<span id='decode_guide_city_example'>
					Bengaluru
					<span class='decode_icon_caption'>Example city</span>
				</span>
			</div>
		</div>
		<div id='decode_input_suggestion_result' class='suggestion_result' data-input='decode_input' data-resize_input='true'></div>
		<div id='decode_input_row'>
			<div id='decode_input_field'>
				<?php require '../../HTML/Fragment/DecodeInputMode.php'; ?>
				<textarea id='decode_input' data-suggest='decode_input_suggestion_result' rows='1' placeholder="\ Wolo Code /" aria-label='Wolo Code' autocomplete='off'></textarea>
				<input id='decode_place_input' type='text' placeholder='Search for a place' aria-label='Search for a place' autocomplete='off' enterkeyhint='search' hidden>
			</div>
			<button id='decode_input_button' class='control' type='button' tabindex='4' title='Go' aria-label='Go' aria-describedby='decode_city_status'>
				<span class='image'><?php includeSVG('', 'Proceed'); ?></span>
				<span class='decode_icon_caption' aria-hidden='true'>Go</span>
			</button>
		</div>
		<input id='decode_input_case' type='text' tabindex='-1' aria-hidden='true' autocomplete='off' required pattern='[23456789CFJKLMPTcfjklmpt]([\s\-]*[23456789CFJKLMPTcfjklmpt]){9}|[23456789CFGHJMPQRVWXcfghjmpqrvwx]{8}\+[23456789CFGHJMPQRVWXcfghjmpqrvwx]{2,3}|[23456789CFGHJMPQRVWXcfghjmpqrvwx]{4,6}\+[23456789CFGHJMPQRVWXcfghjmpqrvwx]{2,3}( .+)?'>
	</div>
</div>
<div id='decode_scan_area'>
	<button id='decode_code_scan_button' class='control' type='button' aria-label='Scan Wolo Code label' title='Scan Wolo Code label' tabindex='5'>
		<span class='image'><?php includeSVG('', 'Scan'); ?></span>
		<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Scan</span>
	</button>
</div>
<button id='decode_map_view_button' class='control' type='button' aria-label='Terrain map view' title='Terrain map view' tabindex='6'>
	<span class='image'><?php includeSVG('', 'Map-terrain'); ?></span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Map</span>
</button>
<div id='overlay' class="overlay hide">
	<div>
	<?php
		require '../../HTML/Fragment/External.php';
		require '../../HTML/Fragment/NoCity.php';
		require '../../HTML/Fragment/DecodeCityHistory.php';
		require '../../HTML/Fragment/ChooseCity_by_name.php';
		require '../../HTML/Fragment/ChooseCity_by_periphery.php';
		require '../../HTML/Fragment/LocateRight.php';
		require '../../HTML/Fragment/Invalid_code.php';
		require '../../HTML/Fragment/Code_scan.php';
		require '../../HTML/Fragment/Info.php';
		require '../../HTML/Fragment/Exception.html';
		require '../../HTML/Fragment/Incompatible_browser.html';
		require '../../HTML/Fragment/QR.php';
		require '../../HTML/Fragment/Code_qr.php';
		require '../../HTML/Fragment/Authentication.php';
		require '../../HTML/Fragment/Account_Dialog.php';
	?>
	</div>
</div>
<script>if(typeof showInitialWoloLinkPreview == 'function') showInitialWoloLinkPreview(initialWoloLink);</script>
<div id='notification_bottom' class="notification_bar hide"></div>
<div id='logo' tabindex='1' title='Press and hold to clear cache and reload'>
	<div id='logo_surface' class='blur_background'>
		<a id=logo_wolo href='//wolo.codes'>
			<span class='image'><?php includeSVG('', 'logo_wolo'); ?></span>
		</a>
		<a id=logo_codes href='//wolo.codes'>
			<span class='image'><?php includeSVG('', 'logo_code'); ?></span>
		</a>
	</div>
</div>
<button id='saved_button' class='control' type='button' aria-label='Saved addresses' title='Saved addresses'>
	<span class='image'><svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' aria-hidden='true'><path transform='translate(0.6 0.6) scale(0.95)' fill='#69b7cf' d='M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1zm1 2v12.55l5-2.86 5 2.86V5z'/></svg></span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Saved</span>
</button>
<div id='account' class="control" title='Account' aria-label='Account'>
	<span class='image'>
		<img id='account_user_image' alt='Account user image' class='hide' src='data:,'>
		<span id='account_default_image' class="inactive hide"><?php includeSVG('', 'Account'); ?></span>
	</span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Account</span>
</div>
<div id='location_button' class='control' tabindex='5' title='Locate' aria-label='Locate'>
	<span class='image'><?php includeSVG('', 'Location'); ?></span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Locate</span>
</div>
<div id='map_type_button' class='control' tabindex='-1' title='Switch map' aria-label='Switch map'>
	<span class='image map_type_icon'>
		<span class='map_type_icon_terrain'><svg width='24' height='24' viewBox='0 0 24 24' aria-hidden='true'><image width='24' height='24' href='<?php getSVG('', 'Map-google'); ?>'/></svg></span>
		<span class='map_type_icon_satellite'><?php includeSVG('', 'Map-satellite'); ?></span>
		<span class='map_type_icon_osm'><?php includeSVG('', 'Map-osm'); ?></span>
		<span class='map_type_icon_apple'><?php includeSVG('', 'Map-apple'); ?></span>
		<span class='map_type_icon_esri'><?php includeSVG('', 'Map-esri'); ?></span>
		<span class='map_type_icon_microsoft'><?php includeSVG('', 'Map-microsoft'); ?></span>
	</span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Switch map</span>
</div>
<div id='map_camera_label' aria-hidden='true' hidden>
	<span class='decode_icon_caption decode_chrome_caption'>D-pad</span>
</div>
<div id='decode_icon_guide_scrim'>
	<?php includeSVG('', 'World-map'); ?>
	<div id='map_icon_guide_infocard' aria-hidden='true'>
		<div class='map_icon_guide_infocard_card'>
			<?php includeSVG('', 'Wolo-infocard-sample'); ?>
			<span class='map_icon_guide_hotspot' data-guide-id='infocard-city'></span>
			<span class='map_icon_guide_hotspot' data-guide-id='infocard-code'></span>
			<span class='map_icon_guide_hotspot' data-guide-id='infocard-address'></span>
			<span class='map_icon_guide_hotspot' data-guide-id='infocard-launch'></span>
			<span class='map_icon_guide_hotspot' data-guide-id='infocard-share'></span>
		</div>
		<svg class='map_icon_guide_infocard_lines' aria-hidden='true'></svg>
		<div class='map_icon_guide_callout' data-guide-id='infocard-city'>
			<span class='map_icon_guide_callout_title'>City</span>
			<span class='map_icon_guide_callout_desc'>Place this Wolo Code belongs to</span>
		</div>
		<div class='map_icon_guide_callout' data-guide-id='infocard-code'>
			<span class='map_icon_guide_callout_title'>Wolo Code</span>
			<span class='map_icon_guide_callout_desc'>Three words for this point</span>
		</div>
		<div class='map_icon_guide_callout' data-guide-id='infocard-address'>
			<span class='map_icon_guide_callout_title'>Address</span>
			<span class='map_icon_guide_callout_desc'>Street details and plus codes</span>
		</div>
		<div class='map_icon_guide_callout' data-guide-id='infocard-launch'>
			<span class='map_icon_guide_callout_title'>Open</span>
			<span class='map_icon_guide_callout_desc'>Launch in another maps app</span>
		</div>
		<div class='map_icon_guide_callout' data-guide-id='infocard-share'>
			<span class='map_icon_guide_callout_title'>Label</span>
			<span class='map_icon_guide_callout_desc'>Share, print, or save a QR</span>
		</div>
	</div>
</div>
<button id='action_menu_info' class='control action_menu_item' type='button' tabindex='-1' aria-label='Info' title='Info'>
	<span class='image'><?php includeSVG('', 'Info'); ?></span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Info</span>
</button>
<button id='action_menu_decode' class='control action_menu_item' type='button' tabindex='-1' aria-label='Wolo Code input' title='Wolo Code input'>
	<span class='image view_toggle_icon'>
		<span class='view_toggle_icon_map'><?php includeSVG('', 'Map-view'); ?></span>
		<span class='view_toggle_icon_code'><?php includeSVG('', 'Wolo-code'); ?></span>
	</span>
	<span class='decode_icon_caption decode_chrome_caption' aria-hidden='true'>Wolo Code</span>
</button>
<button id='action_menu_map' class='control action_menu_item' type='button' tabindex='-1' aria-label='Map view' title='Map view'>
	<span class='image map_type_icon'>
		<span class='map_type_icon_terrain'><svg width='24' height='24' viewBox='0 0 24 24' aria-hidden='true'><image width='24' height='24' href='<?php getSVG('', 'Map-google'); ?>'/></svg></span>
		<span class='map_type_icon_satellite'><?php includeSVG('', 'Map-satellite'); ?></span>
		<span class='map_type_icon_osm'><?php includeSVG('', 'Map-osm'); ?></span>
		<span class='map_type_icon_apple'><?php includeSVG('', 'Map-apple'); ?></span>
		<span class='map_type_icon_esri'><?php includeSVG('', 'Map-esri'); ?></span>
		<span class='map_type_icon_microsoft'><?php includeSVG('', 'Map-microsoft'); ?></span>
	</span>
</button>
<div id='notification_top' class="notification_bar hide">Try: Bengaluru, India</div>
<div id='offline_queue_badge' class='offline_queue_badge hide' aria-live='polite'></div>
<div id='map_bottom_stack'>
	<?php require '../../HTML/Fragment/Accuracy.php' ?>
	<?php require '../../HTML/Fragment/Address.php'; ?>
</div>
<div id='footer-content-container' class='center'>
	<div id='footer-content' class='blur_background'>
		<a class='link-gray' href='/license'>&copy; <?php echo date('Y'); ?> </a>
		<span id='footer_author' class='link'>Wolo</span>
	</div>
</div>
<?php require '../../HTML/Fragment/Firebase_includes.php'; ?>
<script src='https://www.gstatic.com/firebasejs/<?php echo $config['firebase_version'] ?>/firebase-auth.js'></script>
<script src='https://www.gstatic.com/firebasejs/ui/<?php echo $config['firebase_ui_version'] ?>/firebase-ui-auth.js' onload='typeof authInit == "function" && authInit()'></script>
<link type="text/css" rel="stylesheet" href="https://www.gstatic.com/firebasejs/ui/<?php echo $config['firebase_ui_version'] ?>/firebase-ui-auth.css" />
<script type="module" src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/<?php echo $config['jspdf_version'] ?>/jspdf.umd.min.js"></script>
