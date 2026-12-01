'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..', '..');

function read(relativePath) {
	return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('published icon globals are var assignments emitted before the UMB include', () => {
	const icons = read('Root/JS/SVGs.php');
	const component = read('Root/Framework/JS/Component.php');
	for (const name of ['svg_address', 'svg_copy', 'svg_label', 'svg_link', 'svg_launch', 'svg_front']) {
		assert.match(icons, new RegExp(`var ${name} = `));
		assert.doesNotMatch(icons, new RegExp(`const ${name} = `));
	}
	const svgRequire = component.indexOf("require '../../JS/SVGs.php'");
	const umbRequire = component.indexOf("require $umbScript");
	assert.ok(svgRequire > -1);
	assert.ok(umbRequire > svgRequire);
	assert.match(icons, /require_once __DIR__\.'\/\.\.\/Framework\/API\/IncludeSVG\.php'/);
	assert.match(component, /is_file\(\$umbScript\) && is_file\(\$umbLibrary\)/);
	assert.doesNotMatch(component, /require '\.\.\/\.\.\/Modules\/umb-wrapper\/Script\.php'/);
});

test('every svg icon read by the app is declared for the published bundle', () => {
	const declared = new Set();
	for (const match of read('Root/JS/SVGs.php').matchAll(/var (svg_[A-Za-z0-9_]+) = /g))
		declared.add(match[1]);
	const root = path.join(repoRoot, 'Root/JS');
	const used = new Set();
	function walk(directory) {
		for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
			const fullPath = path.join(directory, entry.name);
			if (entry.isDirectory()) {
				walk(fullPath);
				continue;
			}
			if (!entry.name.endsWith('.js') || fullPath.endsWith(`${path.sep}SVGs.php`))
				continue;
			const source = fs.readFileSync(fullPath, 'utf8');
			for (const match of source.matchAll(/\bsvg_[A-Za-z0-9_]+\b/g))
				used.add(match[1] ? match[1] : match[0]);
		}
	}
	walk(root);
	assert.ok(used.has('svg_address'));
	for (const name of used)
		assert.ok(declared.has(name), `${name} is read without a published declaration`);
});

test('print still runs when the browser-warning library is absent', () => {
	const context = {
		printed: 0,
		window: { print() { context.printed += 1; } },
		beforeQRprint() { throw new Error('safari print path'); },
		afterQRprint() { throw new Error('safari print path'); }
	};
	vm.createContext(context);
	vm.runInContext(read('Root/JS/Component/Root/QR.js'), context);
	context.printQR();
	assert.equal(context.printed, 1);
});

test('icon data URIs resolve from this file, including differently cased SVG names', () => {
	const loader = read('Root/Framework/API/IncludeSVG.php');
	assert.match(loader, /__DIR__\s*\.\s*'\/\.\.\/\.\.\/Resource'/);
	assert.match(loader, /strtolower\(\$file\s*\.\s*'\.svg'\)/);
	assert.match(loader, /\$contents === false/);
});
