'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repoRoot = path.resolve(__dirname, '..', '..');

function read(filePath) {
	return fs.readFileSync(path.join(repoRoot, filePath), 'utf8');
}

test('component bundle emits SVG constants before the optional browser-warning script', () => {
	const source = read('Root/Framework/JS/Component.php');
	const svgAt = source.indexOf("require __DIR__ . '/../../JS/SVGs.php'");
	const umbAt = source.indexOf("require __DIR__ . '/../../Modules/umb-wrapper/Script.php'");
	assert.ok(svgAt > -1, 'SVG constants are required from the component bundle');
	assert.ok(umbAt > svgAt, 'browser-warning script is included after the SVG constants');
	assert.match(source, /if\s*\(\s*is_file\(\$umbJs\)\s*\)/);
	assert.doesNotMatch(source, /require\s+['"]\.\.\/\.\.\/Modules\/umb-wrapper\/Script\.php['"]/);
});

test('SVG lookup is relative to the helper and case-insensitive', () => {
	const source = read('Root/Framework/API/IncludeSVG.php');
	assert.match(source, /__DIR__\s*\.\s*'\/\.\.\/\.\.\/Resource\//);
	assert.match(source, /strcasecmp\(\$entry,\s*\$target\)/);
	assert.doesNotMatch(source, /file_get_contents\(\s*['"]\.\.\/\.\.\/Resource\//);
});
