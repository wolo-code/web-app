<?php
	function svgResourceFile($path, $file) {
		$dir = __DIR__.'/../../Resource';
		if($path !== '')
			$dir .= '/'.$path;
		$direct = $dir.'/'.$file.'.svg';
		if(is_file($direct))
			return $direct;
		if(!is_dir($dir))
			return null;
		$wanted = strtolower($file.'.svg');
		$entries = scandir($dir);
		if($entries === false)
			return null;
		foreach($entries as $entry) {
			if(strtolower($entry) === $wanted && is_file($dir.'/'.$entry))
				return $dir.'/'.$entry;
		}
		return null;
	}

	function includeSVG($path, $file) {
		$svg = svgResourceFile($path, $file);
		if($svg)
			echo file_get_contents($svg);
	}

	function getSVG($path, $file) {
		$svg = svgResourceFile($path, $file);
		$contents = $svg ? file_get_contents($svg) : '';
		if($contents === false)
			$contents = '';
		echo 'data:image/svg+xml;base64,'.base64_encode(preg_replace('!\s+!', ' ', $contents));
	}
?>
