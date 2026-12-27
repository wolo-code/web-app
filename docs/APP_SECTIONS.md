# App Section Names

## GIS Integration Guide

| Part | Use this name | Current implementation signal | Purpose |
| --- | --- | --- | --- |
| Client guide page | GIS Integration Guide | `/gis_integration` site component | Explains Wolo's SDK-first GIS integration plan, coordinate handling, evaluation checklist, and current package and production-integration limits. |
| PDF download | GIS Integration Guide PDF | `/gis-integration-guide.pdf` | Printable copy of the client guide, linked from the page and published as a static resource. |

## Map View: camera navigation

The Terrain Map Canvas and alternate map sources keep manual pan and zoom in control: wheel, touch, drag, double-click, and camera-key input cancel automatic location focus, including its delayed final fit and chrome pan. New location selections, map-source changes, and entering Wolo Code Input View discard earlier camera callbacks. Bounds focus uses the full projected bounds and actual map dimensions with consistent padding, including across the dateline, so it does not zoom in too far before fitting back out. Focusing the current center works without a pan event, and camera limits stop animation cleanly.

## Map View: Pin Adjustment D-pad

Hold a marker for half a second. Keep holding and drag to place the draft crosshair while the map stays still. Release to resume map gestures. The draggable crosshair starts at the marker's exact coordinate. The selected marker and info cards are hidden during adjustment. The directional buttons and arrow keys nudge the crosshair one screen pixel at a time. The **Pin Adjustment D-pad** has a rounded center and two side arms. Up and down stack in the center, and left and right sit on either side. The arrow glyph glows on press, and the panel uses the same frosted background as the other map controls. The **Camera D-pad** remains available for camera movement, and the **Locate Button** stays centered below the **Pin Adjustment D-pad**. Hold a directional button to keep nudging. The crosshair stays anchored to its draft coordinate through map pan and zoom. The checkmark on the right applies the move without reframing the map. The × on the left or Escape discards it.

## Country and regional choices in city selectors

The nearby, matching-name, and previous-city dialogs share the **City** and **Region** tabs in `CityRegionOptions.php`. The tabs use the centered pipe, fading underline, and keyboard controls of **Info Full View**. **Search cities** looks up registered cities and **Search regions or countries** filters the region registry by name and alias. The current reference is highlighted when available, and previous cities and regional references appear in their respective tabs. Both search fields are centered, with a search icon and a light gray underline (`#ccc`). Each field starts compact and expands on focus or while it contains a query. Switching tabs keeps the picker’s top, width, and shared controls fixed as its height adapts. Selecting a city or region in the previous-city dialog focuses the map to city or region scope with animated zoom without changing the point marker or Wolo Code, and reopening the dialog retains the respective tab and active item.

The previous-city and nearby versions of **Choose city or region** open with the **City** and **Region** tabs at the top. The **Anchor Icon** and **Close Button** have matching visible insets from the top and their respective side edges. Selecting a region that covers the map pin uses the pin's calculated index. Selecting another region pre-fills its name in the **Wolo Code Input** and positions the cursor for index entry. Calculated and previous regional references retain the outlined monospace index badge.

The **City** and **Region** tabs, search fields, and result lists stay centered in **Choose city or region** with equal side space as the scrollbar appears or disappears. In light mode, both labels have extra padding and use accent text, as does the pipe. The selected label is bold and the other label uses a lighter weight. In dark mode, the selected tab uses accent text over a transparent header. The fading underline marks selection in both themes. Keyboard focus adds an inset outline.

**Google Maps City Results** appear in a lightly tinted group below registered cities in **Search cities** when the picker opens from **Wolo Code Input View** and Google Places is available. **Google Maps Attribution** is visible at the bottom of that group. Each **City Result Button** uses a sans-serif face with a distinct bold weight for the final city name. The preceding parts of the backslash-separated path stay regular. Grouped registered results show shared ancestors separately and retain the full path as the accessible name. A city outside the registry becomes the bias for **City Place Search Input**. **Input City Hint** shows that city and still opens **Choose city or region**.

City rows in **Input Previous City Popup** also show their city name in bold. The **Full City Path Tooltip** (`title`) shows the full backslash-separated path when the pointer rests on a shortened **City Result Button** or a city row with geographic context in **Input Previous City Popup**. A result that already shows its full path has no tooltip.

Hover over or keyboard-focus the **Code Reference Info Icon** (`.city_region_reference_info > button`) at the bottom right of the nearby, matching-name, and previous-city pickers to reveal the **Code Reference Hint** (`.city_region_reference_hint`). The icon has equal bottom and side insets. The hint opens beside the trigger with a pointer, a centered **Code Reference Hint Icon**, and a divider between two paragraphs that share the same typography and omit closing full stops. In the second paragraph, “Their use” starts a new line.


The Address Panel omits the Code reference selector and Propose a city button.

## Regional reference and city proposal controls

| Section | Controls | Behavior |
| --- | --- | --- |
| City Proposal Modal View | `#no_city_message`, `#no_city_name`, `#no_city_country`, `#no_city_location` | City name and map location are required; country or territory is optional. |
| City proposal confirmation | `#no_city_request_id`, `#no_city_email_details` | Displays an acknowledged request ID, opens an editable email draft, and retains a fallback email link. Closing does not cancel an already submitted request. |


The Bottom Notification Bar (`#notification_bottom`) sits above the Overlay Layer so modal action feedback remains visible.

Use these names consistently in code comments, tickets, copy docs, and design notes.

Overlay Layer dismissal safely handles a missing dialog or no visible dialog, so opening QR Label View can proceed.

## View Names

| View | Use this name | Current implementation signal | Purpose |
| --- | --- | --- | --- |
| First-run cookie consent screen | Cookie Consent View | cookie/privacy copy inside `#overlay` | First visit state shown before the app accepts anonymous cookies and third-party service usage. |
| Wolo Code input page | Wolo Code Input View | `body.decode`, `#decode_interface_overlay`, `#decode_input` | Entry state for typing, pasting, or resolving a Wolo Code before moving into the map flow. |
| Terrain map page | Terrain Map View | `body.map`, Google Maps `ROADMAP`, `#map`, `#pac-input` | Primary map interaction state for searching places, selecting points, encoding locations, and viewing decoded results on the standard Google map. Camera min zoom is the smallest level that still fills the map height so poleward gray bars do not appear. |
| Google Satellite map page | Google Satellite View | `body.satellite`, Google Maps `SATELLITE`, `#map`, `#pac-input` | Imagery-based map interaction state for the same location workflows when satellite context is useful. |
| OpenStreetMap page | OSM Map View | `body.osm`, OSM tiles, `#map`, `#pac-input` | Map interaction state using OpenStreetMap tiles when that source is enabled or affixed as default. Automatic zoom, including bounds fitting, shares the manual zoom ceiling. If tiles 404, the camera steps back and a bottom notification says `Map data not yet available`. |
| Apple Maps page | Apple Maps View | `body.apple`, `#apple_map` MapKit JS, `#map`, `#pac-input` | Map interaction state using Apple MapKit JS for tiles when `apple_maps_token` is configured. Google Maps remains the interaction layer for encode/decode, search, and city add. Apple tiles follow the Google camera during drag with a CSS transform instead of committing MapKit’s region on every move. |
| Esri page | Esri Map View | `body.esri`, Esri World Street Map tiles, `#map`, `#pac-input` | Map interaction state using Esri street tiles when that source is enabled or affixed as default. If tile coverage is missing after using the Locate Button or changing zoom, the camera steps back and shows `Map data not yet available`. |
| Microsoft Maps page | Microsoft Maps View | `body.microsoft`, Bing tiles, `#map`, `#pac-input` | Map interaction state using Microsoft/Bing road tiles when that source is enabled or affixed as default. |
| Location permission prompt | Location Access Prompt | `#locate_right_message` inside `#overlay` | Consent dialog shown after the user taps Locate and the app needs permission to use automatic location detection. |
| Active location detection indicator | Location Accuracy Indicator | `#accuracy_container`, `#accuracy_meter`, `#proceed_progress` | Temporary locate-in-progress state that shows accuracy in meters and a duration progress bar before proceeding. |
| Selected-location Wolo Code popup | Location Wolo Label View | `infoWindow`, `#infowindow_code`, `#infowindow_actions` | Map label shown above the selected location marker with the city, Wolo Code, and result actions; scrollbars do not appear unless the screen size can barely fit it on extremely tiny screens. |
| Printable/shareable label dialog | QR Label View | `#qr_container` | Overlay dialog for editing, previewing, downloading, printing, and saving the selected Wolo Code label. |
| Logged-in address book dialog | Account Address Book View | `#account_dialog_container`, `#account_dialog` | Account dialog reached from the Account Button after login; lists saved Wolo Code addresses. |
| App information dialog | Info Modal View | `#info_message`, `#info_intro`, `#info_full`, `#info_links` | Overlay dialog explaining Wolo Code format, usage steps, app links, and policy/contact details. |
| Add city dialog | Add City Modal View | `#no_city_message`, `NoCity.php` | City proposal form with mandatory map location; acknowledged request ID and editable email draft. Follows light and dark theme. |

## Cookie Consent View

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Dimming layer | Cookie Consent Scrim | `#overlay` | Full viewport | Dims the app while the first-run consent card is active. |
| Consent card | Cookie Consent Card | cookie/privacy copy in overlay | Center of viewport | Explains anonymous cookies and third-party services before app use. |
| Consent brand area | Cookie Consent Brand | Wolo logo and tagline links | Top of consent card | Identifies Wolo Code before the user continues. |
| Policy link | Cookie Policy Link | `/policy` link | Inside consent copy | Opens cookie and privacy policies. |
| Continue control | Cookie Consent Proceed Button | unlabeled proceed button with front-arrow icon | Centered below consent copy | Accepts and persists the first-run prompt, then reveals the active app view. Opening the prompt alone does not persist acceptance, so reloads and navigation keep it visible until this control is used. The Input Icon Guide does not start until this control is used. Info Intro View stays until this control is used: the dimmed overlay, other dialogs, and the icon guide cannot dismiss or replace it. |
| Author credit | Cookie Consent Credit | author link | Bottom-right of consent card | Shows the creator credit inside the first-run card. |

## Wolo Code Input View

**Wolo Code Input** and **Place Search Input** accept a Precision Wolo Code or a comma-separated decimal latitude and longitude. The **Location Wolo Label View** shows the suffix when the grid can preserve the pair. Copying the code or sharing its link includes that suffix. **Address Preview** displays the suffix from a shared link.

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Full-screen input surface | Wolo Code Input Surface | `#decode_interface_overlay` | Full viewport | Covers the map with the plain input-focused state. Static text hides the caret while editable fields retain it. |
| Shared input container | Input Box | `#decode_input_field` | Center of viewport | The active text field and **Input Mode Button** share one underline. The width responds to the viewport and stays steady while typing or switching modes. Keyboard focus on the field emphasizes the underline. |
| Code entry field | Wolo Code Input | `#decode_input`, `#decode_input_case` | Center of viewport | Accepts a Wolo Code such as `\ Wolo Code /`, a DIGIPIN, or a plus code. Recognized alternate codes appear in uppercase. Choosing DIGIPIN or Plus Code also applies the matching placeholder and hides Wolo word suggestions. |
| Current mode control | Input Mode Button | `#decode_input_mode_button` | Inside the left edge of **Input Box** | Shows the current mode as a small line icon and opens **Input Mode Picker**. Hover, keyboard focus, and opening fill the circle with the primary accent. In light mode, the icon is accent-coloured at rest and white on the accent fill. Its accessible name and hover tooltip include the current mode. |
| Mode popup | Input Mode Picker | `#decode_input_mode_picker` | In an arc above **Input Mode Button** | Four circular buttons fan out with the staggered animation from the former radial **Action Menu**. On narrow screens the arc turns inward so each button stays visible. In light mode, inactive options have accent icons on white, and highlighted options have white icons on the accent fill. Icons for Wolo Code, Place Search, DIGIPIN, and Plus Code have accessible names and hover tooltips. Selecting a mode focuses its field. Switching back to a code mode restores the code draft. Escape returns focus to **Input Mode Button**. |
| Mode selection segments | Input Mode Segments | `#decode_input_mode_picker > button::before` | Between **Input Mode Button** and the four mode icons | Each segment is part of its mode button. Clicking or tapping the segment selects the mode. Hover, keyboard focus, and selection fill the icon circle with the primary accent and strengthen the matching tint of its segment. |
| City-biased search field | City Place Search Input | `#decode_place_input`, `startDecodePlaceSearch()` | Center of viewport in search mode | Replaces **Wolo Code Input** when selected in **Input Mode Picker** or when choosing a city from **Google Maps City Results**. Google Places suggestions favor the city when its location is available. Selecting a suggestion or using the **Wolo Code Proceed Button** opens results in Map View. |
| City hint row | Input City Hint | `#decode_city_context`, `#decode_input_city` | Slightly above centered Wolo Code Input, below city source controls | Shows the verified city or region used for decoding, or the muted name of an unavailable detected city. Activating it opens **Choose city or region**. The city text glows softly and grows slightly on hover, with both effects easing in and out. On startup it uses a previous reference when available and otherwise checks the IP city without requesting geolocation. |
| Reference feedback | Input City Status | `#decode_city_status` | Directly below the city in **Input City Hint** | Appears after a decode attempt needs an unavailable city reference, with the city and input controls in place. Displays the city feedback on its own line, then asks the user to choose a city or region, or enter the full Wolo Code. Both lines wrap on narrow screens. |
| City source controls | Input City Source Controls | `#decode_city_geolocation`, `#decode_city_ip`, `#decode_city_history_toggle` | Above Input City Hint | Lets the user request coarse geolocation, switch to IP city, or open the previous-city popup using action-sized, widely spaced controls whose full circular button grows slightly on hover, active, or opening states and animates back when inactive. The selected source uses the primary icon accent; inactive sources stay muted. During lookup, **Input City Hint** shows `Loading...`. A location detection failure appears in **Input City Status** after a decode attempt needs a city. |
| Code scan control | Decode Scan Button | `#decode_code_scan_button`, `#decode_scan_area` | Bottom right, beside Bookmarks | Opens the Wolo Code Scan Dialog for on-device camera OCR label scanning. Uses a circular frosted-glass button matching the adjacent navigation controls. |
| Label scan dialog | Wolo Code Scan Dialog | `#code_scan_message`, `Code_scan.php`, `CodeScan.js` | Center overlay when opened | On-device live OCR reads landscape code frames from native camera pixels and can straighten a slightly tilted label. One high-confidence read or two reads of the same three words in the same region open Label Edit View. A single missed frame may occur between the two reads. The OCR worker starts alongside the camera and retries the previously read box first when confirming a scan. If a live read fails and the scene has changed substantially, recognition resumes on a fresh Viewfinder frame. With three exact, high-confidence words, Label Edit View can open even if the city is unreadable. Hiding the page releases the live camera. Returning to a live scan restarts the camera in a fresh Viewfinder video element. Gallery and Typing sit below the Viewfinder, joined by Flashlight when the camera supports it. |
| Photo picker | Gallery | `#code_scan_use_photo`, `#code_scan_photo_input` | Below the viewfinder | Opens the system image picker and reads the detected code region in the selected photo. Label Edit View opens with the city and words while optional details finish reading. |
| Camera light | Flashlight | `#code_scan_flashlight` | Between Gallery and Typing | Toggles the active camera's continuous light when the camera supports it. Releasing the camera switches it off. |
| Camera preview | Viewfinder | `.code_scan_viewport` | Within Wolo Code Scan Dialog | Uses a solid background during live scanning and a chequered background behind the frozen label preview. Both backgrounds follow the active theme. The live Viewfinder draws the same centered camera crop that OCR reads, filling it edge to edge on open, after Rescan, and when the device rotates. |
| Viewfinder alignment guide | Scan Frame | `#code_scan_fixed_guide` | Inside the viewfinder | Shows a dashed aiming guide. Detection and OCR cover the image visible in the Viewfinder. Its dashes move and brighten during live Region Inspection. A solid bright frame marks Region Inspection on a frozen image and when reduced motion is enabled. |
| Scanner debug overlay | Region Inspection | `.code_scan_inspecting`, `.code_scan_regions` | Inside the viewfinder | Hold the Scan Button for 500 ms to open the Scan Debug Log and show detected regions during live scanning and review. |
| Processing log | Scan Debug Log | `#code_scan_debug` | Inside the viewfinder | Shows elapsed times for camera startup, detection, OCR and each processed frame. |
| Keyboard button | Typing | `#code_scan_type_instead` | Below the viewfinder | Stops the camera and opens Label Edit View with empty fields and focus on Word 1. |
| Scanned or typed label editor | Label Edit View | `#code_scan_heading`, `#code_scan_review`, `showCodeScanReview()` | Within Wolo Code Scan Dialog | Edits the city, three Wolo words and optional address details. Blank OCR rows are skipped, so the first readable address paragraph fills Address line 1. A captured or gallery image stays in the viewfinder with zoom controls. Typing hides the viewfinder and zoom controls. Rescan returns to capture, Go opens the address, and Save adds a bookmark. |
| Scanner close control | Close | `#code_scan_close` | Top right of the Wolo Code Scan Dialog | Dismisses the scanner. |
| Review back button | Rescan | `#code_scan_rescan` | Top left of Label Edit View, aligned with Close | Shows a plain back arrow after capture or Typing and returns to live scanning. |
| Review action row | Bottom Controls Panel | `#code_scan_review_actions` | Bottom of Label Edit View | Keeps Save on the left, Address Details in the center, and Go on the right while the fields scroll. Save and Go sit 24 px in from the dialog edges. |
| Review details toggle | Address Details | `#code_scan_details_toggle` | Center of the Bottom Controls Panel | Expands or collapses the optional label fields. |
| Review bookmark button | Save | `#code_scan_save` | Left end of the Bottom Controls Panel | Saves the reviewed address and keeps the dialog open. |
| Review next button | Go | `#code_scan_apply_crop` | Right end of the Bottom Controls Panel | The disc and arrow follow the active theme for scanned and typed labels. Go opens the reviewed address when the code is valid. |
| Review zoom | Zoom Controls | `.code_scan_zoom_group` | Below the Viewfinder | Zoom Out, Reset Zoom and Zoom In share a horizontal row. Reset Zoom shows a magnifying glass at 100% and the current percentage at higher zoom levels. Press it to return to 100%. |
| Scanner feedback | Scanner Status Message | `#code_scan_status`, `#code_scan_review_validity` | Over the bottom of the frozen viewfinder, or above the controls when the viewfinder is live or hidden | Shows progress, word validation and save feedback. On the frozen Viewfinder it uses theme-aware frosted glass and says “Please verify the code below” after a successful read. The privacy message uses two lines, and longer messages wrap into balanced lines. |
| Page progress bar | Top Bar Loader | `#wait_loader` | Top edge of the app | Shows loading progress and stays visible through the Input Icon Guide’s full closing fade. |
| Icon caption overlay | Input Icon Guide | `body.decode-icon-guide`, `#decode_icon_guide_scrim`, `#map_icon_guide_dim`, `.decode_icon_caption`, `DecodeIconGuide.js`, `requestDecodeIconGuide()` | Vertically centered with the input cluster on Wolo Code Input View; chrome captions sit by Account, Info, Locate, Map, Wolo Code (right of icon on Map View), Switch map, Search, Go, and D-pad (left of the camera control) | Names each unlabeled icon on Wolo Code Input View for the first two launches (`localStorage` `wolo-decode-icon-guide-launches`). Light mode keeps the input-view background behind the labels; dark mode adds an 80% dark scrim. On Map View the same overlay auto-shows for the first two Map View openings (`wolo-map-icon-guide-launches`). A map-local dimmer keeps the complete camera D-pad and its caption above the overlay, draws `World-map.svg` over the input-view fill (teal land in light mode, brand-accent land in dark mode), and places `Wolo-infocard-sample.svg` as a sample Location Wolo Label View with leader-line callouts (larger title plus italic description) for City, Wolo Code, Address, Open, and Label; those lines stop short of the indicated spots in each direction. After an automatic Map View guide closes, `#notification_bottom` tells the user they can open it again from Info (i), then Show guide; that toast is skipped when Info Modal View launched the guide directly. Search and Go are lifted above the page scrim so they stay visible as solid themed fields, without an extra accent ring. OSM still uses the input-view fill rather than an 80% dark wash. Captions follow the shared control layout, and the Camera D-pad caption sits beside the guide copy aligned to the live control. Search and Wolo Code input carets are hidden while the guide is showing. The Top Bar Loader stays visible until the Input Icon Guide finishes fading out. A tap anywhere, including the map, or any key press dismisses it, and it also fades out after `icon_guide_timeout` seconds from `Vars.tsv` (4). Holding the Wolo Code Proceed Button (Go) dismisses the guide without submitting. Holding decode Go or the Search Map Button stores `wolo-icon-guide-skip` to disable automatic showing on both views. Hidden while a modal overlay is open, and held back on first launch until Info Intro Proceed. Info Modal View can reopen it with **show guide** on the current view. The Input Icon Guide keeps the Input City Hint, Input City Source Controls, Input Box and Wolo Code Proceed Button in their live positions in Wolo Code Input View. The Account Button and Camera D-pad also keep their positions when the guide opens or fades out. |
| Map search controls | Map Search Cluster | `#map_search_cluster` | Top-left on wide and narrow map views | The Map Search Cluster uses one responsive position in the live map and Input Icon Guide, including the top safe-area inset. The Place Search Input, Map Previous City Button, Map Scan Button and Map Proceed Button keep their positions as the guide fades out. |
| Previous city popup | Input Previous City Popup | `#decode_city_history_message`, `#decode_city_history_message_list` | Center overlay when opened | Lists previously used cities cached from Wolo Code input, decoded/encoded cities, or geolocation-derived city selection. A tap selects a city; an 'x' on the right side removes it from the list directly, while a long-press also offers Remove. |
| Input suggestions | Wolo Code Suggestions | `#decode_input_suggestion_result` | Above or near centered Wolo Code Input | Shows suggested Wolo Code tokens and resizes the input as needed. |
| Submit control | Wolo Code Proceed Button | `#decode_input_button` | Immediately right of Wolo Code Input | Starts decode from the input page. Pressing Enter in the Wolo Code Input runs the same action. When **Input City Status** appears, the button dims and blocks taps and Enter until the code or reference changes. Holding Go disables automatic showing of the Input Icon Guide and dismisses it if visible. Otherwise, a hold can decode valid words using the GPS city center or an unambiguous match for the IP city and country. The **Location Wolo Label View** shows the detected city and entered words. |
| Unrecognized input dialog | Unrecognized Code Dialog | `#invalid_code_message`, `showInvalidCodeDialog()` | Overlay | Explains that decode did not recognize a Wolo Code, DIGIPIN, or plus code. Centers the typed value and shows padded, matching primary-accent Edit code (reverse-play) and Search map (play) buttons. Full codes and direct links with three valid Wolo words show **City not found** or **Region not found** when the corresponding city or indexed region cannot be resolved. Search map opens Map View and the Address Panel. |
| Map search action | Search Map Button | `#invalid_code_search` | Right side of Unrecognized Code Dialog | Searches for the typed value. Holding the button also disables automatic showing of the Input Icon Guide. |
| Terrain map control | Terrain Map View Button | `#decode_map_view_button`, `toggleDecodeView()` | Bottom-right | Always shows the terrain SVG. Switches from Wolo Code Input View to the affixed default map source (Google terrain, OSM, Apple Maps, Esri, or Microsoft Maps). |

## Terrain Map View

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Map canvas | Terrain Map Canvas | `#map`, Google Maps `ROADMAP` | Full viewport | Standard map surface for selection, pan, zoom, and place context. |
| Search field | Place Search Input | `#pac-input` | Top-left, inside `#map_search_bar` | Accepts place names and Wolo Codes while in the map flow and stays focused so typing can begin immediately, except during Input Icon Guide, when the field is blurred and the caret is hidden. CSS shows DIGIPIN and plus-code values in uppercase while the field is `:valid`; other input stays lowercase. |
| Previous city control | Map Previous City Button | `#map_city_history_toggle`, `#map_search_cluster` | Immediately left of Place Search Input, outside the search field, flush with no gap | Opens the same Input Previous City Popup used on Wolo Code Input View. On Map View the control is a 5px-rounded rectangle. Remains enabled without previous cities so city and region search stay available. Choosing a city sets decode city context, zooms out to the viewport-fill overview if needed, then pans to that city center and animates zoom-in to city-scope (the ~32.8 km encode coverage). |
| Label scanner control | Map Scan Button | `#map_code_scan_button` | Inside the right edge of Place Search Input | Opens Wolo Code Scan Dialog from the map. |
| Search affordance | Search Icon | `#search_icon` | Inside left edge of Place Search Input | Visual cue for the map search field before input focus. |
| Search suggestions | Map Input Suggestions | `#map_input_suggestion_result` | Top-left, above or near Place Search Input | Shows suggestions for the map search field. |
| Place autocomplete | Google Places Suggestions | `.pac-container` | Below **Place Search Input** or **City Place Search Input** | Shows Google Places predictions. Dark mode uses dark result rows and a highlighted hover or keyboard selection. The Google attribution stays legible in its footer. |
| Submit control | Map Proceed Button | `#decode_button` | Immediately right of Place Search Input | Resolves the current map search or code input. Holding Go adds a card and preserves existing map cards. |
| Multiple markers | Places List | `#map_places_toggle`, `#map_places_panel` | Beside Go, with the list below the search row | Appears for multiple place markers, including search results and retained cards. Shift-click, Shift+Enter, and Shift-click Go keep an existing map card open when selecting a new location. The list focuses markers, reorders stops with up and down buttons, and opens Google Maps directions in that order. |
| Location control | Locate Button | `#location_button` | Bottom-center | Starts or retries user location detection. |
| Map type control | Map Type Button | `#map_type_button`, `toggleMapViewType()` | Bottom-right corner when shown | Cycles to the next enabled map layer. The icon and tooltip both show that next layer (Google Satellite view after Google Maps). |
| Result marker | Location Marker | `marker`, `focus___()`, `encode()` | On selected map point | Marks the selected or decoded location. For a new point selected online, the default Wolo Code uses the containing city identified by Google when its Wolo grid covers the point. |
| Code result popup | Wolo Code Info Window | `infoWindow`, `setInfoWindowText()` | Above Location Marker | Shows the generated Wolo Code and result actions with consistent right and bottom padding. |

## Google Satellite View

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Map canvas | Google Satellite Map Canvas | `#map`, Google Maps `SATELLITE` | Full viewport | Imagery map surface for selection, pan, zoom, and place context. |
| Search field | Place Search Input | `#pac-input` | Top-left | Same search and code entry field used in Terrain Map View. |
| Previous city control | Map Previous City Button | `#map_city_history_toggle` | Immediately left of Place Search Input, outside the search field | Same previous-city list control used in Terrain Map View. |
| Search suggestions | Map Input Suggestions | `#map_input_suggestion_result` | Top-left, above or near Place Search Input | Same suggestion surface used by the map search field. |
| Submit control | Map Proceed Button | `#decode_button` | Immediately right of Place Search Input | Resolves the current map search or code input. Holding Go adds a card and preserves existing map cards. |
| Location control | Locate Button | `#location_button` | Bottom-center | Starts or retries user location detection. |
| Map type control | Map Type Button | `#map_type_button`, `toggleMapViewType()` | Bottom-right corner when shown | Cycles from Google Satellite View to the next enabled map layer. |
| Result marker | Location Marker | `marker`, `focus___()`, `encode()` | On selected map point | Marks the selected or decoded location. |
| Code result popup | Wolo Code Info Window | `infoWindow`, `setInfoWindowText()` | Above Location Marker | Shows the generated Wolo Code and result actions with consistent right and bottom padding. |

## Location Flow Views

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Permission dialog | Location Access Prompt | `#locate_right_message` | Center overlay | Asks whether the app may use automatic location detection after the Locate Button is clicked. |
| Permission title | Location Access Title | `#locate_right_message h2` | Top of Location Access Prompt | Shows `Location access`. |
| Permission explanation | Location Access Copy | `.message_dialog_body` inside `#locate_right_message` | Middle of Location Access Prompt | Explains that the user can grant location access or pick a location manually. |
| Permission approve action | Location Access Yes Button | `#locate_right_message_yes` | Bottom of Location Access Prompt | Continues into automatic location detection. |
| Permission deny action | Location Access No Button | `#locate_right_message_no` | Bottom of Location Access Prompt | Closes the prompt and leaves manual map selection available. |
| Permission reminder option | Location Access Do-Not-Ask Option | `#locate_right_message_dnd`, `#locate_right_message_dnd_input` | Bottom of Location Access Prompt when shown | Lets the user avoid repeated app-level location prompts. |
| Accuracy strip | Location Accuracy Indicator | `#accuracy_container`, `#wait_loader` | Inside `#map_bottom_stack`, above the Address Panel when both are open | Shows active location accuracy feedback while geolocation is running. The top bar loader stays continuous across initial bootstrap and IP-city retry attempts, and during location work it shows until the first GPS fix before hiding as the map zooms to the accuracy circle. Locate alone skips the shared final bounds correction so later fixes do not cause another camera bounce. |
| Accuracy value | Location Accuracy Meter | `#accuracy_meter`, `#accuracy_meter_unit` | Inside Location Accuracy Indicator | Shares an inset shimmer with the Location Proceed Button while waiting for the first GPS fix, then shows accuracy as `nnn m` or `99+ m`. |
| Accuracy status dot | Location Accuracy Dot | `#accuracy_indicator` | Left side of Location Accuracy Indicator | Blinks and changes color based on current accuracy. |
| Locate proceed control | Location Proceed Button | `#proceed_button` | Right side of Location Accuracy Indicator, flush with the pill | Shares a non-interactive shimmer with the Location Accuracy Meter while waiting for the first GPS fix, then lets the user proceed with the current fix. The control is vertically centered in the 32px pill, flattened onto the strip (no separate raised layer), and leaves a very faint, non-interactive FF silhouette at 18% opacity in the same slot when pressed or when geolocation completes automatically. The silhouette stays visible with the resulting Wolo Code. While the meter is `99+`, locate samples once per second and auto-proceeds after five consecutive samples unless long-press locate override is on (`locate_button_pressed`). |
| Locate progress bar | Location Proceed Progress | `#proceed_progress` | Inside Location Proceed Button | Shows the remaining automatic locate duration. |
| Accuracy circle | Location Accuracy Circle | `accuCircle` | Around current location on map | Visualizes the geolocation accuracy radius. |
| Current location dot | Current Location Dot | `myLocDot` | On detected location | Shows the live device location point. |
| Location marker | Location Wolo Marker | `marker` | On selected location | Marks the point used to encode the Wolo Code. |
| Wolo label popup | Location Wolo Label View | `infoWindow`, `#infowindow_code` | Above Location Wolo Marker | Shows the city and Wolo Code for the selected location; scrollbars do not appear unless the screen size can barely fit it on extremely tiny screens. DIGIPIN and plus code are shown on the Address Panel instead. |
| Wolo label actions | Location Wolo Label Actions | `#infowindow_actions` | Bottom of Location Wolo Label View | Hosts address, external-map launch, and QR label actions. Wolo links and QR labels require a published reference. For a result decoded with a detected city, the address and external-map actions open the decoded location. |
| Address action | Wolo Label Address Action | `#show_address_button` | Left action in Location Wolo Label View | Opens or shares the selected address details. |
| External map action | Wolo Label External Action | `#external_launch_button` | Center action in Location Wolo Label View | Opens the location in the platform map app. For web maps, browser Back returns to the selected Wolo location. |
| QR label action | Wolo Label QR Action | `#share_qr_button` | Right action in Location Wolo Label View | Opens QR Label View; long press downloads a minimal QR label. |

## QR Label View

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| QR overlay dialog | QR Label View | `#qr_container` | Center overlay | Shows the printable/shareable Wolo Code label editor. Clicking the dimmed overlay outside the dialog closes it. |
| External map preference | External Map Selector | `.external-map-select` | Account and sign-in settings | Saves Automatic, Google Maps, or Apple Maps for external navigation. |
| Trailing-slash redirect | External Map Redirect (Address Preview mode) | `#external_message`, `#wait_loader`, `#redirect_cancel` | Center overlay on Map View, with the page loader above it | Shows the code and destination during startup when the preview helpers are available. Stop keeps the location open in Wolo. |
| Standard and satellite direct links | Address Preview | `#external_message`, `#external_close`, `#external_address_loader` | Center overlay on Map View | Shows the Wolo Code as soon as the preview helpers are available. The three grid words stay on one line and shrink only as needed. The address and its 36 px loading spinner are vertically centered in the four-line area between the down arrow and Go. Longer addresses scroll in place. The modal has slightly rounded corners and a faint translucent Close button centered 20 px below it. |
| Trailing-period direct links | Location Wolo Marker and Location Wolo Label View | `parseWoloLinkPath()`, `marker`, `infoWindow` | At the decoded point in Map View | Opens the marker and code label directly. |
| QR title | QR Label Title | `#qr_container h2` | Top of QR Label View | Labels the dialog as `Label`. |
| QR save control | QR Label Save Button | `#qr_save` | Just above the upper-left edge of QR Label View | White circular bookmark button that saves the current title, segment, and address for the signed-in user and confirms with `Address saved` above the overlay. |
| QR close control | QR Label Close Button | `#qr_close` | Just above the upper-right edge of QR Label View | Faint translucent circular button that closes the QR label overlay. |
| QR label surface | QR Label Surface | `#qr_label` | Main body of QR Label View | Contains the composed label preview. |
| QR brand area | QR Label Brand | `#logo_qr`, `#logo_wolo_qr`, `#logo_codes_qr` | Top of QR Label Surface | Identifies the label as Wolo Code. |
| QR title inputs | QR Label Title Fields | `#qr_title_main`, `#qr_title_segment` | Below QR brand area | Lets the user edit title and segment text, with `Title – e.g. Home` and `Segment – e.g. Main gate` hints. |
| QR code text | QR Label Wolo Code | `#qr_wcode`, `#qr_wcode_city`, `#qr_wcode_code` | Middle of QR Label Surface | Shows the encoded city above the three-word code; when space permits, the horizontal midline of the words aligns with the horizontal midline of the bordered region. |
| QR address field | QR Label Address | `#qr_address` | Below QR code text | Prefills the saved or edited address when available, otherwise the resolved Google address. The user can edit the address, and bookmark status refreshes on activation and input. |
| QR app URL | QR Label App URL | `#qr_webapp_url` | Bottom of QR Label Surface | Shows the app URL for the label. |
| QR controls | QR Label Controls | `#qr_controls` | Bottom of QR Label View | Hosts preview, download, and print actions. |
| QR preview action | QR Preview Button | `#qr_preview` | Left control in QR Label Controls | Toggles the printable preview state with an eye-only icon. |
| QR download action | QR Download Button | `#qr_download` | Center control in QR Label Controls | Downloads the label. |
| QR print action | QR Print Button | `#qr_print` | Right control in QR Label Controls | Opens the print-oriented QR label mode. |

## Account Address Book View

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Account overlay dialog | Account Address Book View | `#account_dialog_container`, `#account_dialog` | Center overlay | Shows the logged-in account profile and saved Wolo Code address tools. |
| Account title | Account Dialog Title | `#account_dialog_label` | Top of dialog | Shows `Account`. |
| Account close control | Account Dialog Close Button | `#account_dialog_close` | Top-right of dialog, inset equally from the dialog edge | Closes the account dialog. |
| Profile summary | Account Profile Summary | `#account_dialog_main`, `#account_dialog_profile` | Top section of dialog | Groups the signed-in user's photo, display name, and email. The logout icon appears when hovering or focusing this block (always visible on touch). Stays visible when the saved list is expanded or scrolled. |
| Account prefs | Account Prefs Section | `#account_dialog_prefs` | Under the profile row | Holds Appearance, Map source, and the divider. Folds away while the saved address list is open. |
| Display name | Account Display Name | `#account_dialog_display_name` | Top profile summary | Shows the signed-in user's name. |
| Email address | Account Email | `#account_dialog_email` | Under display name | Shows the signed-in user's email address. |
| Profile photo | Account Profile Photo | `#account_dialog_avatar`, `#account_dialog_user_image`, `#account_dialog_default_image` | Left of name and email | Shows the signed-in user's photo, or the default account icon. |
| Appearance selector | Account Theme Selector | `.theme-selector` | Profile summary, inside `#account_dialog_prefs` | Sets light, dark, or system theme. Tiles have extra space between them. Icons stay large until hover or focus, then shrink so System/Light/Dark labels can appear. The selected theme keeps its label visible in the primary accent. Native tooltips stay off. Light-mode icons stay gray instead of using the primary accent; dark-mode hover uses a white/gray highlight instead of a filled primary-accent button. Folds with Map source when the saved list is expanded. |
| Section heading | Account Section Label | `.dialog-sub-label` | Above Appearance, Map source, and Saved | Uses the muted dialog label color, not the primary accent. |
| Map source selector | Account Map Source Selector | `.map-source-selector`, `Map_source_selector.php` | Under Appearance, inside `#account_dialog_prefs` | Each map source has a default inbound arrow before an enable/disable toggle beside its label. Only the active default inbound arrow stays visible; an inactive inbound arrow appears when that row is hovered or focused. Extra padding sits below the last row. The default source label uses the primary accent. Folds with Appearance when the saved list is expanded. |
| Logout control | Account Logout Button | `#account_dialog_logout_button`, `Logout.svg` | Right of name and email, shown on hover or focus of Account Profile Summary | Signs the user out. |
| Saved heading | Saved Addresses Heading | `#account_dialog_saved_heading` | Above saved tools | Hosts the Saved label plus expand and add controls. |
| Saved list hit area | Saved List Hit Area | `#account_dialog_saves_hit` | Saved label through the caret | Clicking Saved, the empty space, or the caret expands or collapses the saved address list. |
| Add address control | Saved Add Toggle | `#account_dialog_add_toggle`, `Plus.svg` | Far right of Saved Addresses Heading | Expands the add-current-address form. |
| Saved list control | Saved List Toggle | `#account_dialog_saves_toggle`, `Caret.svg` | Left of the add control | Expands or collapses the saved address list. The list starts collapsed. Expanding the list folds `#account_dialog_prefs` (Appearance and Map source) so the profile row stays visible. |
| Add address section | Current Address Section | `#account_dialog_options` | Under Saved heading when add is expanded | Lets the user save the current Wolo Code address. Title, segment, and address fields share the same left inset as saved tiles. |
| Current title field | Save Title Field | `#save_title_main` | Current Address Section | Captures the saved address title. Hint placeholder is `e.g. Home`. |
| Current segment field | Save Segment Field | `#save_title_segment` | Current Address Section | Captures the optional saved address segment. Hint placeholder is `e.g. Main gate`. |
| Current address field | Save Address Field | `#save_address` | Current Address Section | Captures or edits the address text for the current Wolo Code. |
| Cancel save control | Cancel Address Button | `#account_dialog_cancel_button`, `onAccountDialogCancel()` | Left side under Save Address Field | Closes the add/edit form without saving. |
| Save control | Save Address Button | `#account_dialog_save_button` | Right side under Save Address Field | Saves the current Wolo Code address to the signed-in user's data. Requires a located or decoded Wolo Code. |
| Saved section | Saved Addresses Section | `#account_dialog_save_list_container` under `Saved` | Lower section of dialog, hidden until the list caret is expanded | Lists the user's saved Wolo Code addresses. This region scrolls with the scrollbar in the tile inset and matching left space so tiles stay centered and keep a stable width; the scrollbar follows light/dark theme. Account details above it stay in place. |
| Saved loader | Saved Addresses Loader | `#account_dialog_save_list_loader` | Saved Addresses Section | Shows loading state while saved addresses are fetched. |
| Saved empty state | Saved Addresses Empty State | `#account_dialog_save_list_placeholder` | Saved Addresses Section | Remains blank when no bookmarks are saved. |
| Saved address list | Saved Address List | `#account_dialog_save_list` | Saved Addresses Section | Contains saved address rows. |
| Saved address row | Saved Address Row | generated row in `#account_dialog_save_list` | Saved Address List | Collapsed rounded tile showing saved title and indented segment; expands on press with an animated height change. |
| Saved row header | Saved Address Header | `.row-header`, `.row-title`, `.row-segment`, `.row-menu-toggle` | Top of Saved Address Row | Shows the title as the parent line and an indented segment as the child, with a three-dot menu on the top right that appears on hover (or always on touch). In dark mode the menu uses the primary background and white dots. |
| Saved row address | Saved Address Text | `.row-address` | Expanded Saved Address Row, under the Wolo Code | Shows the saved street address with the same Roboto, left-aligned gray treatment as the map Address Panel. |
| Saved row code | Saved Address Wolo Code | `.row-code` | First block of expanded Saved Address Row | Shows the saved Wolo Code as `\ city` on the first line and `word-1 word-2 word-3 /` on the second. |
| Saved row controls | Saved Address Controls | `.row-controls` | Right side of expanded Saved Address Row | Hosts the open/process action. |
| Saved row menu | Saved Address Menu | `#account_dialog_row_menu`, `.row-menu-toggle`, `More.svg` | Top-right of Saved Address Header | Overflow menu with Edit and Delete. The three-dot control is hidden until the tile is hovered, the control is focused, or the menu is open. |
| Saved edit action | Saved Address Edit Action | `.row-edit`, `editSaveEntry()` | Saved Address Menu | Opens the add form with the saved title, segment, and street text so the existing record can be updated. |
| Saved delete action | Saved Address Delete Action | `.row-delete`, `deleteSaveEntry()` | Saved Address Menu | Deletes the saved address. |
| Saved open action | Saved Address Open Action | `.row-process`, `processSaveEntry()` | Saved Address Controls | Opens the saved Wolo Code on the map. Long press uses the external maps flow. |

## Info Modal View

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Info overlay dialog | Info Modal View | `#info_message` | Vertically and horizontally centered overlay | Shows app information, introductory consent copy, format guidance, and links. Hidden overlay siblings do not occupy layout, so the visible card can sit in the middle of the scrim. |
| Info close control | Info Close Button | `#info_message_close` | Top-right of Info Modal View when full/links view is active | Closes the Info modal. |
| Info brand area | Info Brand | `#logo_info`, `#logo_wolo_info`, `#logo_codes_info` | Top of Info Modal View | Shows Wolo Code branding inside the dialog. Light-mode logo links keep a faint outline; dark mode uses no outline. |
| Info headline | Info Headline | `Info_common.html` `h1` | Below Info Brand | Shows **digital words address** and links to **About**. |
| Intro view | Info Intro View | `#info_intro` | Main body when intro is active | Shows cookie/privacy notice and the intro proceed control. |
| Intro policy link | Info Intro Policy Link | `/policy` link inside `#info_intro` | Inside Info Intro View copy | Opens cookie and privacy policies. |
| Intro proceed control | Info Intro Proceed Button | `#info_intro_close_button` | Bottom of Info Intro View | Closes the intro prompt and continues into the app. First-run Input Icon Guide starts only after this click. |
| Full explanation view | Info Full View | `#info_full`, `#info_format_tabs` | Main body when full info is active | **City** and **Region** tabs show the two plain-text formats. In light mode, both labels have extra padding and use accent text, as does the pipe. The selected label is bold and the other label uses a lighter weight. A centered pipe separates the equal-width tabs, and the fading rule marks the selected tab. Both examples use inline “e.g.”, and the Region tab places “Mt. Everest” below its example, aligned with the right end of the fading rule. Shared panel sizing keeps the usage steps in place when switching tabs. |
| Shared explanation | Info Code Reference Note | `#info_code_reference_note` | Below the City and Region format panels | Explains that city and region names serve as geographic references, that their use implies no position on political boundaries or sovereignty, and that one location can have multiple valid codes. |
| Icon labels control | Info Icon Labels Button | `#info_show_icon_labels`, `showInfoIconGuide()` | Bottom-left of Info Modal View | **show guide** closes Info Modal View and shows Input Icon Guide overlay labels on the current view (Wolo Code Input View or Map View). Hover and keyboard focus do not underline the label. Hidden during Info Intro View and Info Links View; shown on Info Full View. |
| Version indicator | Info Version Indicator | `#info_version_indicator`, `.info_version_under`, `toggleInfoVersionDisplay()` | Bottom-right of Info Modal View | Shows `v` plus the three-part `version` from `Vars.tsv` on the same bottom line as **show guide**. Hover or keyboard focus expands the label to `version.build` and shows elapsed time since the bake under the version. Hovering that stamp shows the UTC timestamp. A tap keeps the full version visible and shows local time under the version; hovering that stamp shows UTC. Times overlay below that line so the version stays put. Hidden on Info Links View. |
| Wolo Code format line | Info Wolo Code Format | `#wcode_format` | Top of Info Full View | Shows `\ City Word 1 Word 2 Word 3 /`. |
| Wolo Code example line | Info Wolo Code Example | `#wcode_example` | Under Info Wolo Code Format | Shows `e.g. \ Bengaluru cat apple tomato /`. |
| Address explanation | Info Address Parts Explanation | ordered list inside `#info_full` | Middle of Info Full View | Explains that an address has a city part and three-word location part. |
| City explanation | Info City Explanation | first ordered-list item inside `#info_full` | Address Parts Explanation | Explains that the city identifies the distinct city and can be omitted within the same city. |
| Three-word explanation | Info Three Words Explanation | second ordered-list item inside `#info_full` | Address Parts Explanation | Explains that the last three words specify where in the city and come from the word list. |
| Word list link | Info Word List Link | `https://wcodes.org/wordlist` link | Inside Three-word explanation | Opens the limited list of 1,024 words. |
| Steps section | Info Steps Section | `#info_full h2` and following `ul` | Lower part of Info Full View | Explains entering a Wolo Code, switching map modes, searching, pointing, or using current location. |
| Language list | Supported Languages | `#info_supported_languages` | Below **Info Steps Section** | Remains visible across both format tabs and presents supported languages as **Supported Language Tags**. |
| Language tags | Supported Language Tags | `#info_supported_languages li` | Under the **Supported Languages** heading | Subtle, rounded labels with a light tint in both themes. English is the current language of the web interface and Wolo Code word list. |
| Full view back control | Info Full Back Button | `#info_full_close_button` | Bottom of Info Full View | Closes the Info modal and restores full-info state for next open. |
| About link | Info About Link | `#wolo_about` | Bottom of Info Full View | Opens the Wolo Code about page. |
| Links view | Info Links View | `#info_links` | Main body when links view is active | Shows about, terms, privacy, contact (`support@wolo.codes`, crawl-proof), source, social, app, and map/data credits. Does not show **show guide**, a version number, or an updated timestamp. |
| Links table | Info Links Table | table inside `#info_links` | Top of Info Links View | Lists about, terms, privacy, contact, and source code links. The first column stays on one line. |
| Social links | Info Social Links | `#social-links` | Middle of Info Links View | Links to Twitter, Facebook, and YouTube. |
| App download link | Info App Download Link | `#download-unified-url`, `#download-android-bottom` | Lower Info Links View | Links to app download routes and Google Play. |
| Credits link | Info Credits Link | `#credits` | Lower Info Links View | Intro copy stays left; the `wolo.codes/credits` URL sits on its own centered line. |
| Map data credits | Info Map Data Credits | `#map_data_credits` | Lower Info Links View | Credits OpenStreetMap, Esri, Microsoft, Apple Maps, and Google Maps, plus DIGIPIN and plus codes. The first column stays on one line. |
| Info author credit | Info Author Credit | `#info_agency` | Bottom of Info Modal View | Shows the creator credit. Visible on the first-run intro with the version number; on narrow viewports a right inset keeps a small gap between the name and the version. |

## Shared App Parts

| Part | Use this name | Current implementation signal | Typical position | Purpose |
| --- | --- | --- | --- | --- |
| Brand lockup | App Logo | `#logo`, `#logo_surface`, `#logo_wolo`, `#logo_codes` | Top-right | Persistent brand link visible across the app views. `#logo_surface` draws an 8px padded frosted rectangle around the Wolo + CODE lockup on map views, Wolo Code Input View, and the World-map icon-guide overlay, in light and dark mode. |
| Account entry | Account Button | `#account` | Wolo Code Input View: top-left; map views desktop: top-right beside App Logo; mobile: top-right | Opens sign-in, account, and saved-address flows. The sign-in widget requires both the default Firebase app and FirebaseUI to be ready. |
| Bottom-left chrome host | Action Menu | `#action_menu` | Bottom-left | Hosts the Info Action on Wolo Code Input View, and both Info Action and Wolo Code Input Action on map views (Info first). The expandable radial menu is withdrawn. |
| About/help action | Info Action | `#action_menu_info`, `showInfo()` | Bottom-left on Wolo Code Input View; immediately before Wolo Code Input Action on map views | Opens app information and related links. |
| View toggle action | Wolo Code Input Action | `#action_menu_decode`, `toggleDecodeView()` | Bottom-left on map views, after Info Action | Switches from map views to Wolo Code Input View. Hidden on Wolo Code Input View; use Terrain Map View Button instead. |
| Map-type action | Map Type Button | `#map_type_button`, `toggleMapViewType()` | Bottom-right on map views | Cycles enabled map layers. Hidden on Wolo Code Input View and when only one map layer is available. Native `title` tooltips and icons both name the next map. |
| Notifications | Notification Bars | `#notification_top`, `#notification_bottom` | Top-center and in `#map_bottom_stack` above the Address Panel | Shows short guidance, errors, and flow feedback. The bottom bar stacks with the Address Panel and Location Accuracy Indicator; the top bar stays below search. Choosing **Try: Bengaluru, India** zooms out first when already zoomed in, then pans and animates zoom-in to the sample Wolo Code. |
| Address panel | Address Panel | `#address_text` and Address fragment | Bottom of `#map_bottom_stack`, above Locate/footer | Shows and copies the resolved address for a selected Wolo Code. DIGIPIN (India) and plus code rows keep labels on the left and values on the right; plus code is encoded locally if geocoding omits it. Theme follows light/dark mode. Drag-selected text copies only the selection. Steering with a DIGIPIN or plus code keeps the panel open. Locate hides the panel. Small QR icons sit after the street address (bottom-right) and after each DIGIPIN and plus code (to the right) and open Code QR View. |
| Address loader | Address Lookup Loader | `#address_text_loader` | Street address area of the Address Panel | Shows a circular loader while reverse geocoding is pending and no address text is available. |
| Modal layer | Overlay Layer | `#overlay`, `onOverlayBackdropClick()` | Full viewport | Hosts info, redirects, city selection, add city, QR, account, crash, and browser-support dialogs. A click on the dimmed overlay outside the open dialog closes it, except Unexpected Error Dialog. |
| Add city dialog | Add City Modal View | `#no_city_message`, `#no_city_message_prompt`, `#no_city_message_wait` | Center overlay | Accepts a city proposal, saves it for review, and opens an email draft with its request ID. A confirmation and fallback email link replace the submission spinner. Clicking the backdrop closes the dialog. |
| Unexpected error dialog | Unexpected Error Dialog | `#exception_message`, `#exception_message_title`, `#exception_log`, `#exception_log_copy`, `#exception_message_support` | Center overlay | Blocking crash prompt with a warning icon and `Oops an error occured!` title. The first prompt in a tab offers **Clear cache & reload** and **Crash Reload Countdown**. After a recovery attempt, another crash leaves the dialog open with the support contact and manual reload. Press and hold the title to inspect the stack trace, copy it, or continue. Injected `WebViewJavascriptBridge` lookup errors do not open this dialog. |
| Reload timer | Crash Reload Countdown | `#exception_reload_countdown` | Above **Clear cache & reload** | Starts at five seconds when the first crash prompt becomes visible, then clears browser caches and reloads once. A manual reload or opening the stack trace stops the countdown. If the browser blocks saving the recovery attempt, manual reload remains available. |
| Info dialog | Info Modal View | `#info_message`, `#info_show_icon_labels` | Center overlay | Explains Wolo Code format, usage steps, and policy/contact details. The bottom-left **show guide** button closes the dialog and shows Input Icon Guide overlay labels on the current view. Clicking the dimmed overlay outside the dialog also closes it. |
| QR label dialog | QR Label View | `#qr_container` | Center overlay | Builds, previews, downloads, and prints a Wolo Code label. |
| Code QR dialog | Code QR View | `#code_qr_message`, `showCodeQR()` | Center overlay | Shows a QR for the Address Panel street address, DIGIPIN, or plus code, with that value under the code. Clicking the dimmed overlay outside the dialog closes it. |
| Account dialog | Account Address Book View | `#account_dialog_container`, `#account_dialog` | Center overlay | Shows profile, logout, appearance, map source prefs, and saved addresses. Clicking the dimmed overlay outside the dialog closes it. |
| Footer credit | Footer Credit | `#footer-content-container`, `#footer-content` | Bottom-center | Shows the license year and author credit. The year uses muted gray text on the shared, theme-aware footer background in map view. |
| Map source credit | Map Source Attribution | `.map_attribution`, `.map_attribution_toggle`, MapKit logo on `#apple_map` | Bottom-left, close to the bottom edge after a gap from the bottom-left chrome; one line on widescreen. On mobile, a short credit at the bottom-left corner below the action icons sits on a fading gradient and expands to the full line on a dark bar. | Credits OSM, Esri, or Microsoft for non-Google map tiles. Apple Maps uses MapKit’s logo only (no extra Apple text). |
| Bottom info-card dock | Map Bottom Stack | `#map_bottom_stack` | Bottom-center, `80px` above Locate/footer (`128px`/`140px` on Console) | Flex column that stacks the bottom notification, Location Accuracy Indicator, and Address Panel with an 8px gap so variable-height cards do not overlap. Overlay dialogs and `#notification_top` are not in this dock. Bottom notifications fade out when they expire. |

## Responsive Placement Notes

| Element | Desktop placement | Mobile placement | Current implementation signal |
| --- | --- | --- | --- |
| App Logo | Top-right in desktop map views | Top-center, horizontal lockup | `#logo`, `Base.css`, `Base_narrow.css` |
| Account Button | Top-left in Wolo Code Input View; top-right beside App Logo in desktop map views | Top-right | `#account`, `.decode #account`, `Base_narrow.css` |
| Place Search Input | Top-left | Lower than desktop, near top with width `calc(100vw - 16px)` for the search cluster | `#pac-input`, `#map_search_cluster`, `Base_narrow.css` |
| Map Previous City Button | Left of Place Search Input, outside the field | Same row, left of the mobile search field | `#map_city_history_toggle` |
| Map Proceed Button | Right of Place Search Input | Top-right beside mobile Place Search Input | `#decode_button`, `Base_narrow.css` |
| Search Icon | Inside Place Search Input | Moves with mobile Place Search Input | `#search_icon`, `Base_narrow.css` |
| Notification Top Bar | Top-center below desktop search/logo area | Lower top-center, below mobile search row | `#notification_top`, `Base_narrow.css` |
| Map Bottom Stack | Bottom-center above Locate Button | Same band; Console uses a higher dock offset | `#map_bottom_stack`, `Base.css` |
| Footer Credit | Bottom-center | Bottom-center with smaller text | `#footer-content-container`, `Base_narrow.css` |
| Map Source Attribution | Bottom-left, close to the bottom edge after a gap from the bottom-left chrome; one line on widescreen | Bottom-left corner below the action icons; short credit on a fading gradient expands to the full line on a dark bar | `.map_attribution`, `Root_narrow.css`, `initMapAttribution()` |
| Info Action | Bottom-left on Wolo Code Input View; before Wolo Code Input Action on map views | Bottom-left on Wolo Code Input View; before Wolo Code Input Action on map views | `#action_menu_info` |
| Wolo Code Input Action | Bottom-left on map views, after Info Action | Bottom-left on map views, after Info Action | `#action_menu_decode` |
| Map Type Button | Bottom-right corner | Bottom-right corner | `#map_type_button` |
| Locate Button | Bottom-center | Bottom-center | `#location_button` |
| Camera D-pad | Bottom-right, same 39px disc as Map Type Button, with a small gap to its left | Bottom-right, same 39px disc as Map Type Button, with a small gap to its left | `#map gmp-internal-camera-control`, `#map_camera_label` |

Chrome icon controls (Account, Go, Locate, Map Type, Info Action, Wolo Code Input Action, and city-source buttons) show a native tooltip from `title`. The first two launches also show those icon captions on Wolo Code Input View after Info Intro Proceed, over an 80% dark scrim; a tap, any key press, or the `icon_guide_timeout` from `Vars.tsv` (4 seconds) fades the overlay away. The first two Map View openings show the Map View guide; closing an automatic showing leaves a bottom toast that the guide is available from Info (i), then Show guide. Info Modal View can show that overlay again with **show guide**, including on Map View. Appearance theme buttons omit native tooltips; hovering or focusing shrinks the icon so the System/Light/Dark label can appear. Light-mode theme icons stay gray instead of using the primary accent; dark-mode hover uses a white/gray highlight instead of a filled primary-accent button.

Related naming:

- `Terrain Map View` is the preferred product name for the current `body.map` roadmap state.
- `Google Satellite View` is a full view, not just a skin, because it has its own `body.satellite` state and theme background.
- `Wolo Code Input View` replaces the older `Decode View` wording in product-facing docs. Use `decode` only when referring to implementation state or functions.
- Table positions describe the default desktop layout unless a row explicitly calls out mobile behavior.
- Use `Responsive Placement Notes` when documenting controls whose positions change between desktop and mobile layouts.

Installed iOS layout: the logo, Account control, map search row, suggestions, top notifications, and offline indicators include the device's top safe-area inset so they remain below the status bar and Dynamic Island. Browser layouts with a zero inset retain their existing spacing.

Installed app canvas: standalone/fullscreen mode uses `height: 100vh` on html/body and anchors absolute controls to that full-height page, painting the map/input background through both screen edges. Do not override this with `100dvh`, `100svh`, or `-webkit-fill-available`: WebKit bug #254868 documents installed `viewport-fit=cover` heights excluding safe areas and recommends `vh` (https://bugs.webkit.org/show_bug.cgi?id=254868). iOS installation declares Apple web-app capability and keeps the translucent status bar plus `viewport-fit=cover`.


Decode navigation: Saved opens a dedicated modal using the account dialog design, with saved addresses expanded and existing add/edit/delete actions. Account retains profile and preferences. Info and Map sit at bottom left; Camera sits beside Bookmarks at bottom right. The bookmark modal has no empty-list placeholder text. Profile retains its original position. Bookmarks opens without sign-in; signed-out saves persist in this browser with a notice that they are not saved to the cloud. Local bookmarks remain visible after sign-in, are labeled “On this device”, and support editing, deleting and reopening. Signed-in new saves retain cloud storage. Clearing browser data removes local bookmarks.

Scanner continuity: Capture, adjustment and recognition share a stable viewfinder and control area. The dotted guide uses a golden-ratio width/height and fills up to 94% of the available viewfinder. Captured and gallery images remain fully visible at fit zoom; OCR crop scanning leaves the original preview intact, so users can reframe repeatedly. Review fields fade in with reduced-motion support; review crops use the intersection of the Viewfinder and the photo.

During photo review, the plain Rescan arrow sits level with Close. The scanner title has a small gap before the Viewfinder. The no-match adjustment instruction is omitted.


Offline release manifest: Native publishing generates the precache list from each final merged environment bundle, including its current hashed script and scanner audio. The service-worker cache uses v3. Manifest tests write isolated temporary fixtures and do not change real publish outputs.

Flashlight joins Gallery and Typing in the live control row on supported cameras. In Label Edit View, Rescan sits at the top left and the Bottom Controls Panel keeps Save on the left, Address Details in the center, and Go on the right while the fields scroll. Scanner Status Message overlays the frozen Viewfinder and appears above the controls during live capture and manual entry. The camera artwork fills more of its circular button, and Bookmarks uses the matching dark-mode disc background.

Scanner review: A List icon button to the left of the editable city opens recognized, recent, IP and selected city choices; selecting a city updates the scanner review only. City and Word labels use a faded accent, recognized values use larger type, and Address details and bookmark Save sit below the label fields.

The city chooser icon sits inside the left edge of the city input.

Scanner compact controls: City input is centered at 75% width, with an anchored city-choice popup that dismisses on selection, outside click, or Escape. Wolo Code Input View orders city-source controls as Previous city, IP globe, then GPS.


Scanner City label sits just outside the input's left edge with an 8px gap, preserving the city field and embedded chooser positions.

Scanner city choices open in a centered modal popup when the city icon is clicked, above the scanner with a dimmed backdrop. Selection updates the review city and dismisses the popup; Escape or backdrop click also dismisses it.

Service-worker partial responses: Range requests pass directly to the network. HTTP 206 responses are never cached, and background cache-write failures do not interrupt successful network responses.

Scanner city chooser: The city-list icon has no persistent circle in either theme. Pressing it shows a circle that fades over 450 ms after release.

Scanner city choices appear as a vertical list of full-width, left-aligned rows with subtle separators in both themes. Selecting a row fills the review city and closes the chooser.

City-list icon placement: The scanner review icon sits 4 px higher. In Map View, the previous-city icon sits inside the left edge of the search input with space reserved for text; it has no square background and shows a circle on press that fades over 450 ms after release in both themes.

The previous-city popup shares the city and region picker styling: standard dialog surface, rounded boxed rows with subtle border, matching hover and focus feedback, and highlighted active selection.



Scanner review validation: All three words must match the Wolo word list, ignoring case and surrounding spaces. Empty and possible word prefixes stay neutral gray. A nonempty entry with no matching word prefix turns red and shakes; a three-second popup names the wrong word when it first becomes impossible. There is no persistent inline error message. Go and Save stay disabled until all three words are complete and valid. City uses the same underline as the three word fields.

The scan camera disc is styled on its image wrapper, with an unclipped SVG inside, so its lower corners retain the same rounding as its upper corners.

Camera, Saved, Account, Locate, Info, Map, map switching, and Go share a smooth 240ms icon growth transition on mouse hover and keyboard focus. Only the artwork scales; hit areas and guide captions stay fixed. Touch avoids sticky hover growth, and reduced-motion preferences disable the transition.

The Bookmarks control uses inline SVG artwork in Root/HTML/Component/Root/Index.php, scaled to 95% around its center within the unchanged circular button.

Scanner: the capture control is 20% larger. Live recognition searches the full viewfinder for the code frame and reads exactly three words inside it. One high-confidence read or two matching three-word reads in the same region open Label Edit View, with one missed frame allowed between the reads.

Scanner detection adds 10% padding around recognized text. Live capture immediately populates the review fields using the detected code. Zoom and pan rerun OCR on the photo pixels visible in the Viewfinder after 350 ms of inactivity. Live zoom requests fresh detection.

Scanner gallery: selected photos preserve their original pixel dimensions for preview, zoom, pan and OCR, without the former 1600px width reduction.

Scanner spatial recognition: detect the printed rectangle or rounded rectangle before reading three Wolo words inside it. Read only the nearest city row above the words within the same box; preserve its spelling. Optional readable title/segment above and address below are kept in match metadata. Core review fields remain city plus three words; the Address icon expands the optional fields. Blue container, gold city and green code outlines follow capture, crop, zoom and pan.

Label and city chooser sizing: the bordered Wolo Code region in QR Label View uses a golden width-to-height ratio (1.618:1) with vertically centered content. Its Save action uses a bookmark icon. Choose City dialogs, including previous cities and scanner choices, expand naturally up to 80% of the viewport height before scrolling.

QR Label View: city and code are vertically centered as one group within the golden-ratio rectangle. The save bookmark fills for a saved city/code and shows an asterisk when its address differs from every matching bookmark; editing and bookmark updates refresh the status. The brand lockup has no text caret or extra tab stop. Preview, Download and Print use circular backgrounds.

QR Label View layout: the code rectangle has an explicit 172px height at its 278px width so the code group centers consistently in the modal and raster export. The three circular footer actions have 44px gaps. The code container and footer controls use their own horizontal centering instead of the framework center class, whose important block display overrides flex. The column flex layout vertically centers the city/code group, and the footer flex layout applies the button gaps.

QR Label Wolo Code uses 20px of outer padding on all sides above 480px. At 480px and below, it keeps 28px above the frame, no bottom padding, and adaptive side padding capped at 40px per side.

QR Label View brand placement shares the Info modal logo styles: bottom-aligned two-column grid, 50px Wolo mark, and the cropped 62px-wide Codes mark with a 6px bottom offset. Both hide logo outlines in dark mode. The label and Info modal logo groups share a 12px right offset with the centered main-page logo. The desktop main-page logo keeps a 10px gap from the right screen edge.

Map View places Scan inside the right end of the search field, before Go, with text padding reserved for its camera icon. On wide screens, Bookmarks is a 42px by 42px button joined without a gap to the left edge of the search bar; on narrow screens it remains in the top-left corner above the search bar. Bottom controls are Info and Wolo Code at left, Locate in the center, and Switch map at right, with the map D-pad beside it. Controls in Map View (Place Search Input, Bookmarks, Account, Info, Wolo Code, Locate, Switch map, and Camera D-pad) replicate the transparent background effect of the Go button (#decode_button, using rgb(255 255 255 / 50%) in light mode and rgb(34 34 68 / 50%) in dark mode with frosted glass blur). Wolo Code Input View keeps Camera and Bookmarks at bottom right. Both Scan controls open the same scanner.

Guide captions: the decode scanner and its parent stay above the guide overlay. In **Wolo Code Input View**, the **Input Icon Guide** displays “Input mode” below the **Input Mode Button**. Scan and Saved captions appear above their decode buttons; the map Saved caption appears below its bookmark button. Previous stays enabled during the guide even when city history is empty; its normal availability returns after dismissal. Static copyright footer text hides the browser caret without affecting input cursors.

The Map View scanner and search artwork use the primary accent (#69B7CF).

The profile artwork (default icon and signed-in avatar) is 42px with a padded tap target. Narrow Map View centers the bookmark and profile horizontally in the spaces beside the logo and vertically in the header. The logo fits between the reserved control spaces.

QR Label View adds 5px of horizontal padding on each side, increasing the label modal width by 10px.

Info Modal View and the footer Details (Info Links View) share rounded corners. The top-right #info_message_close is a native button labeled Close information, with a 44px hit area and an elevated stacking order.

Saved-address navigation and the info-window Address action use the same Address Panel renderer. Both preserve the separator between saved address lines and show the address QR button whenever the address has nonempty text. The QR payload retains both lines in order.

Scanner card and optional details: detect the inner Wolo code box and the whole card against its background separately. The dashed Scan Frame guides alignment. Live recognition reads the visible camera image. Review zoom and pan define the visible photo crop for detection and OCR. The Address icon expands optional Title and Segment fields above the city/words section and Address line 1 and Address line 2 below it, matching the card. The existing Go arrow opens the reviewed address; there is no duplicate caret action. Close dismisses the scanner. The Bottom Controls Panel keeps Address Details, Save, and Go visible. The modal grows with its content up to the viewport height with a gap above and below to reveal its extent before its body scrolls. A bookmark Save action saves the reviewed city, words and optional details directly while keeping the scanner open; Title is required for saving, and signed-out saves stay on the device. Title and Segment are separate rows above the inner box; both address parts are below it inside the card, line 1 first with blank-paragraph spacing before line 2. Wrapped rows stay in their paragraph. Edited values survive recognition of the same card and flow into the decoded location and its label/save editors on Use address. If Address details are expanded when Use address is chosen, the Address Panel opens immediately on decode with the recognized or edited address and stays open after reverse geocoding; collapsed details retain the normal closed panel behavior. The core code remains usable when the card or optional text is unreadable. Region inspection adds a purple whole-card outline for landscape cards independently of the guide.

Scanner review uses an outlined card icon with two horizontal lines starting from 30% width for Address details; the city chooser retains its two-line List icon so the actions have distinct silhouettes.

An existing live match opens review immediately with its city and words. The same worker can then read optional detail bands from the full-resolution frame in the background and fill blank fields while preserving edits. Address details remain collapsed initially; the Address card icon can expand or collapse the fields. Manual edits and the chosen expanded state survive re-reading the same card. The redundant bottom-right Close action is removed.

## Map and location lifecycle

Location Wolo Label View remains open across background service-worker updates. New page assets apply on the next navigation or manual refresh. Completed/superseded Location Accuracy Indicator sessions ignore queued geolocation callbacks. Entering Wolo Code Input View or another map source hides the Apple Maps stage, including when MapKit finishes loading later. Hidden Google POIs do not replace coordinate-selected results on non-Google maps.

Map touch hold: press and hold a map point for 500ms to add a marker there while retaining existing markers and cards, matching Shift-click on the map and Shift-click Go. Repeat to add more points. Moving more than 10px, panning, pinching, or cancelling the touch cancels the pending hold. Controls and cards do not add markers; releasing a completed hold does not trigger a replacement tap.

Map gesture isolation: Go, its icon and caption, the entire map search cluster, suggestions, and custom controls are excluded from map taps and touch holds so their actions cannot place a marker underneath.

Go touch hold: holding Go on Map View adds the entered location as another marker and keeps all existing markers and cards, just like Shift-click Go. A normal Go tap keeps its existing replacement behavior.

Multi-marker input framing: adding a location with Go hold, Shift-click Go, or Shift+Enter fits all retained markers with map padding instead of zooming in to the newest marker. Ordinary single-location input and map taps retain their normal focus behavior.

Label logos use compact sizing and white borders; the info modal retains its original logo sizing and border color.

The label code panel has four blue corner brackets with open gaps along each edge; minimal labels remain frameless.
