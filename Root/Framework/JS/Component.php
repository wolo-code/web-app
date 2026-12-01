<?php
	require_once '../API/API.php';
	require_once '../API/IncludeDir.php';

	header('Content-Type: text/javascript');

	includeDir('../JS/', $INCLUDE_TYPE_JS, $INCLUDE_MODE_EMBED, 'base');
	includeDir('../../JS/', $INCLUDE_TYPE_JS, $INCLUDE_MODE_EMBED, 'base');
	$component_id = getOrigCallComponent();
	includeDir('../../JS/Component/'.$component_id.'/', $INCLUDE_TYPE_JS, $INCLUDE_MODE_EMBED, 'base');
	// Icon constants must be emitted before the browser-warning script. That
	// script fatals when its nested update-my-browser checkout is absent, and
	// headers are already sent, so Apache still returns 200. Closure then
	// publishes a bundle that uses svg_front without declaring it.
	require __DIR__ . '/../../JS/SVGs.php';
	$umbJs = __DIR__ . '/../../Modules/umb-wrapper/update-my-browser/private/application/modules/umb/res/js/umb.js';
	if(is_file($umbJs))
		require __DIR__ . '/../../Modules/umb-wrapper/Script.php';
?>
