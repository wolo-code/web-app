<?php
	function svgResourcePath($path, $file) {
		$dir = __DIR__ . '/../../Resource/' . ($path === '' || $path === null ? '' : $path . '/');
		$target = $file . '.svg';
		$direct = $dir . $target;
		if(is_file($direct))
			return $direct;
		if(!is_dir($dir))
			return null;
		$entries = scandir($dir);
		if($entries === false)
			return null;
		foreach($entries as $entry) {
			if(strcasecmp($entry, $target) === 0 && is_file($dir . $entry))
				return $dir . $entry;
		}
		return null;
	}

	function svgDataUri($path, $file) {
		$svgPath = svgResourcePath($path, $file);
		if($svgPath === null)
			return '';
		$contents = file_get_contents($svgPath);
		if($contents === false)
			return '';
		$collapsed = preg_replace('!\s+!', ' ', $contents);
		if(!is_string($collapsed))
			return '';
		return 'data:image/svg+xml;base64,' . base64_encode($collapsed);
	}

	function includeSVG($path, $file) {
		$svgPath = svgResourcePath($path, $file);
		if($svgPath !== null)
			echo file_get_contents($svgPath);
	}

	function getSVG($path, $file) {
		echo svgDataUri($path, $file);
	}
?>
