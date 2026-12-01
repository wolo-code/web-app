<?php
	require_once '../API/API.php';
	require_once '../API/IncludeDir.php';

	header('Content-Type: text/javascript');

	includeDir('../JS/', $INCLUDE_TYPE_JS, $INCLUDE_MODE_EMBED, 'base');
	includeDir('../../JS/', $INCLUDE_TYPE_JS, $INCLUDE_MODE_EMBED, 'base');
	$component_id = getOrigCallComponent();
	includeDir('../../JS/Component/'.$component_id.'/', $INCLUDE_TYPE_JS, $INCLUDE_MODE_EMBED, 'base');
	// Emit icon globals before the browser-warning submodule. A missing nested
	// UMB file used to fatal here and end the response, so published root.js
	// called svg_address without defining it.
	require '../../JS/SVGs.php';
	$umbScript = '../../Modules/umb-wrapper/Script.php';
	$umbLibrary = '../../Modules/umb-wrapper/update-my-browser/private/application/modules/umb/res/js/umb.js';
	if(is_file($umbScript) && is_file($umbLibrary))
		require $umbScript;
?>
