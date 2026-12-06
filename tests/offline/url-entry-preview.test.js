const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function catchClauses(source) {
	const clauses = [];
	const re = /(?:^|[^\w.])catch\s*\(\s*([A-Za-z_$][\w$]*)\s*\)\s*\{/g;
	let match;
	while((match = re.exec(source))) {
		const name = match[1];
		let index = match.index + match[0].length;
		let depth = 1;
		let body = '';
		while(index < source.length && depth > 0) {
			const char = source[index];
			if(char === '{')
				depth++;
			else if(char === '}')
				depth--;
			if(depth > 0)
				body += char;
			index++;
		}
		clauses.push({name, body});
	}
	return clauses;
}

test('direct-link preview calls stay defined when the base script cannot use optional catch', () => {
	const index = fs.readFileSync('Root/HTML/Component/Root/Index.php', 'utf8');
	assert.match(index, /typeof prepareInitialWoloLinkView == 'function' \? prepareInitialWoloLinkView\(\) : null/);
	assert.match(index, /typeof showInitialWoloLinkPreview == 'function'\) showInitialWoloLinkPreview\(initialWoloLink\)/);
	assert.doesNotMatch(index, /<script>\s*showInitialWoloLinkPreview\(initialWoloLink\)\s*<\/script>/);

	const published = [
		'Root/HTML/Template/Base.php',
		'Root/JS/Base',
		'Root/Framework/JS/Base',
		'Root/JS/Component/Root/Base'
	];
	const files = [];
	for(const entry of published) {
		const stat = fs.statSync(entry);
		if(stat.isDirectory()) {
			for(const name of fs.readdirSync(entry)) {
				if(name.endsWith('.js'))
					files.push(path.join(entry, name));
			}
		}
		else
			files.push(entry);
	}
	const unused = [];
	for(const file of files) {
		for(const clause of catchClauses(fs.readFileSync(file, 'utf8'))) {
			const mentioned = new RegExp('\\b' + clause.name + '\\b').test(clause.body);
			if(!mentioned)
				unused.push(file + ' catch(' + clause.name + ')');
		}
	}
	assert.deepEqual(unused, []);
});

test('direct-link URL entry Go button starts disabled and styled with grayed-out state', () => {
	const externalPhp = fs.readFileSync('Root/HTML/Fragment/External.php', 'utf8');
	assert.match(externalPhp, /id='external_proceed'[\s\S]*title='Go'/);
	assert.match(externalPhp, /id='external_proceed'[\s\S]*aria-label='Go'/);
	assert.match(externalPhp, /id='external_proceed'[\s\S]*disabled/);

	const externalCss = fs.readFileSync('Root/CSS/Component/Root/Base/External.css', 'utf8');
	assert.match(externalCss, /#external_proceed:disabled[\s\S]*background:\s*#e8e8e8\s*!important/);
	assert.match(externalCss, /#external_proceed:disabled[\s\S]*pointer-events:\s*none/);
	assert.match(externalCss, /#external_proceed:disabled[\s\S]*fill:\s*#a8a8a8\s*!important/);

	const themeCss = fs.readFileSync('Root/CSS/Component/Root/Base/Theme.css', 'utf8');
	assert.match(themeCss, /html\.dark-mode #external_proceed:disabled[\s\S]*background:\s*#252538\s*!important/);
	assert.match(themeCss, /html\.dark-mode #external_proceed:disabled[\s\S]*fill:\s*#555577\s*!important/);
});

test('external URL preview dialog enforces stable width to prevent width layout change', () => {
	const externalCss = fs.readFileSync('Root/CSS/Component/Root/Base/External.css', 'utf8');
	assert.match(externalCss, /#external_message \{[\s\S]*width:\s*min\(300px,\s*calc\(100vw\s*-\s*32px\)\);/);
	assert.match(externalCss, /#external_wcode_container \{[\s\S]*width:\s*100%;/);
	assert.match(externalCss, /#external_address_container \{[\s\S]*width:\s*100%;/);

	const messageDialogCss = fs.readFileSync('Root/CSS/Base/Message_dialog.css', 'utf8');
	assert.match(messageDialogCss, /\.overlay > div:has\(> #external_message:not\(\.hide\)\) \{[\s\S]*width:\s*min\(300px,\s*calc\(100vw\s*-\s*32px\)\);/);
});

test('external URL preview enables Go button and updates address once target data arrives', () => {
	const elements = {
		external_message: { classList: { add() {}, remove() {}, contains: () => false } },
		external_proceed: { disabled: true },
		external_wcode_city: { textContent: '', innerText: '' },
		external_wcode_code: { textContent: '', innerText: '' },
		external_wcode_precision: { textContent: '' },
		external_address: { textContent: '', classList: { add() {}, remove() {}, contains: () => true } },
		external_address_loader: { classList: { add() {}, remove() {}, contains: () => false } },
		overlay: { classList: { add() {}, remove() {}, contains: () => false } },
		external_redirect_status: { textContent: '' }
	};
	const context = {
		document: {
			getElementById: id => elements[id] || null,
			body: { classList: { add() {}, remove() {}, contains: () => false } }
		},
		window: { location: { assign() {}, replace() {} } },
		addClassIfPresent(el, cls) { if(el && el.classList) el.classList.add(cls); },
		removeClassIfPresent(el, cls) { if(el && el.classList) el.classList.remove(cls); },
		getWaitLoader() { return { classList: { add() {}, remove() {} } }; },
		showOverlay() {},
		hideOverlay() {},
		ensureMapViewForLocation() {},
		redirect_isActive() { return false; },
		getIntentURL() { return 'https://maps.google.com'; },
		external_latLng: null,
		external_wolo_code_string: ''
	};
	vm.createContext(context);

	const baseCode = fs.readFileSync('Root/JS/Base/Base.js', 'utf8');
	const externalCode = fs.readFileSync('Root/JS/Component/Root/External.js', 'utf8');
	vm.runInContext(baseCode, context);
	vm.runInContext(externalCode, context);

	// 1. Initial entry from URL - link preview shown, Go is disabled
	context.showInitialWoloLinkPreview({ words: ['nepal', 'kathmandu', 'cat', 'dog', 'tree'], suffix: '' });
	assert.equal(elements.external_proceed.disabled, true);
	assert.equal(elements.external_wcode_city.textContent, 'nepal kathmandu');
	assert.equal(elements.external_wcode_code.textContent, 'cat dog tree');

	// Clicking before data finishes fetching safely guards against navigation
	let assigned = false;
	context.window.location.assign = () => { assigned = true; };
	context.external_proceed_external();
	assert.equal(assigned, false, 'external navigation must not fire without target coordinates');

	// 2. Target data arrives (city and coordinates decoded)
	context.external_show({ lat: 27.7, lng: 85.3 }, 'Kathmandu', 'cat dog tree');
	assert.equal(elements.external_proceed.disabled, false, 'Go button must enable once target coordinates are set');
	assert.equal(elements.external_wcode_city.textContent, 'Kathmandu');

	// Clicking now triggers navigation
	context.external_proceed_external();
	assert.equal(assigned, true, 'external navigation proceeds once coordinates are resolved');
});

test('trailing-dot links enter Map View without previewing before or after decode', () => {
	const position = { lat: 12.94, lng: 77.57 };
	const classes = new Set(['decode']);
	let result;
	const context = {
		document: {
			getElementById: id => assert.fail(`Should not access the startup preview: ${id}`),
			body: { classList: { add: name => classes.add(name), remove: name => classes.delete(name) } }
		},
		window: {
			location: { pathname: '/Bengaluru.leopard.lotus.guitar.', search: '?zoom=17' },
			history: { replaceState(state, title, path) { this.updatedPath = path; } }
		},
		URLSearchParams, map: {}, google: { maps: {} }, pendingPosition: null,
		pushLoader() {}, getAddress() {}, keepAddressPanelOpen: false,
		external_show() { assert.fail('Should not show the preview after decode'); },
		focus__(city, point, words, zoom) { result = { city: city.name, point, words, zoom }; },
		decode(words) { context.setCodeCoord({ name: words[0] }, position, Array.from(words.slice(1))); }
	};
	vm.createContext(context);
	for (const file of ['Base/Base.js', 'Component/Root/Database.js', 'Component/Root/Code/Code.js'])
		vm.runInContext(fs.readFileSync('Root/JS/' + file, 'utf8'), context);

	const link = context.prepareInitialWoloLinkView();
	assert.equal(link.suffix, '.');
	assert.deepEqual([...classes], ['map']);
	context.showInitialWoloLinkPreview(link);
	assert.equal(context.urlDecode(), true);
	assert.equal(context.window.history.updatedPath, '/bengaluru.leopard.lotus.guitar.?zoom=17');
	context.initData();
	assert.equal(context.initWCode_jump_ask, false);
	assert.equal(context.parseWoloLinkPath('/bengaluru.leopard.lotus.guitar..'), null);
	assert.equal(result.city, 'bengaluru');
	assert.equal(result.point, position);
	assert.deepEqual(result.words, ['leopard', 'lotus', 'guitar']);
	assert.equal(result.zoom, 17);
});

test('preview fits long grid words while keeping precision words separate', () => {
	const words = { style: {}, getBoundingClientRect: () => ({ width: words.textContent.length * 10 }) };
	const slash = { getBoundingClientRect: () => ({ width: 6 }) };
	const row = { clientWidth: 240, querySelector: () => slash };
	const precision = {};
	const elements = { external_wcode_right: row, external_wcode_code: words, external_wcode_city: {}, external_wcode_precision: precision };
	const context = vm.createContext({
		document: { getElementById: id => elements[id] },
		window: { getComputedStyle: () => ({ fontSize: '34px', marginInlineStart: '4px' }) }
	});
	vm.runInContext(fs.readFileSync('Root/JS/Base/Base.js', 'utf8'), context);
	context.external_setCode('Bengaluru', 'watermelon strawberry chimpanzee . angle axle dinosaur');
	assert.equal(words.textContent, 'watermelon strawberry chimpanzee');
	assert.equal(precision.textContent, ' . angle axle dinosaur');
	assert.equal(words.style.fontSize, '24.4px');
	context.external_setCode('Bengaluru', 'leopard lotus guitar');
	assert.equal(words.style.fontSize, '');
	assert.equal(precision.textContent, '');
});
