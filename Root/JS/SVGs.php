<?php require_once __DIR__.'/../Framework/API/IncludeSVG.php' ?>
// Page globals for the map card and saved-place icons. `var` keeps these names
// on the global object when Closure Compiler compiles them into root.js.
var svg_address = "<?php getSVG('', 'address'); ?>";
var svg_copy = "<?php getSVG('', 'copy'); ?>";
var svg_label = "<?php getSVG('', 'label'); ?>";
var svg_link = "<?php getSVG('', 'link'); ?>";
var svg_launch = "<?php getSVG('', 'launch'); ?>";
var svg_front = "<?php getSVG('', 'front'); ?>";
