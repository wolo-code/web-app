'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../../Root/JS/Base/Script.js'), 'utf8');

function node(hidden = false) {
	const classes = new Set(hidden ? ['hide'] : []);
	const events = new Map();
	return {
		classList: {add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name)},
		dataset: {}, textContent: '',
		addEventListener: (event, action) => events.set(event, action),
		click: () => events.get('click')()
	};
}

function runPage({session = new Map(), intro = false, storageDenied = false} = {}) {
	const nodes = {
		exception_message: node(true), exception_message_continue: node(), exception_message_reload: node(),
		exception_reload_countdown: node(true), exception_log: node(), exception_log_frame: node(true),
		exception_prompt_controls: node(), exception_dev_controls: node(true)
	};
	const support = node(true);
	const timers = new Map();
	const events = new Map();
	const actions = [];
	let now = 0;
	let nextTimer = 0;
	const context = vm.createContext({
		document: {
			addEventListener: (event, action) => events.set(event, action),
			getElementById: id => nodes[id], querySelector: () => support
		},
		window: {addEventListener() {}, location: {href: 'https://wolo.local/?zoom=17', replace: url => actions.push(url)}},
		get sessionStorage() {
			if(storageDenied) throw Error('Storage denied');
			return {getItem: key => session.get(key), setItem: (key, value) => session.set(key, value)};
		},
		Date: {now: () => now}, URL, CSS: {supports: () => true},
		setTimeout(action, delay) { timers.set(++nextTimer, {time: now + delay, action}); return nextTimer; },
		clearTimeout: id => timers.delete(id),
		showOverlay(message) { if(!intro) message.classList.remove('hide'); },
		hideOverlay: message => message.classList.add('hide'),
		caches: {keys: async () => ['wolo-shell'], delete: async key => actions.push('delete ' + key)},
		navigator: {serviceWorker: {getRegistrations: async () => [{unregister: async () => actions.push('unregister')}]}}
	});
	vm.runInContext(source, context);
	function advance(ms) {
		const end = now + ms;
		while(timers.size) {
			const [id, timer] = [...timers].sort(([, a], [, b]) => a.time - b.time)[0];
			if(timer.time > end) break;
			now = timer.time;
			timers.delete(id);
			timer.action();
		}
		now = end;
	}
	return {context, nodes, support, actions, advance, ready: events.get('DOMContentLoaded'), acceptIntro() { intro = false; }};
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('the first crash clears cache and reloads at five seconds, then a later startup crash stays put', async () => {
	const session = new Map();
	const first = runPage({session});
	const timer = first.nodes.exception_reload_countdown;
	first.context.showExceptionMessage('startup failure');
	assert.equal(timer.classList.contains('hide'), false);
	assert.match(timer.textContent, /5 seconds$/);
	first.advance(3000);
	first.context.showExceptionMessage('another error during countdown');
	assert.match(timer.textContent, /2 seconds$/);
	first.advance(1999);
	assert.match(timer.textContent, /1 second$/);
	assert.deepEqual(first.actions, []);
	first.advance(1);
	await settle();
	assert.equal(timer.classList.contains('hide'), true);
	assert.deepEqual(first.actions, ['delete wolo-shell', 'unregister', 'https://wolo.local/?zoom=17&_reload=5000']);

	const retry = runPage({session});
	retry.ready();
	retry.context.showExceptionMessage('startup failure after DOM ready');
	retry.advance(10000);
	assert.equal(retry.nodes.exception_reload_countdown.classList.contains('hide'), true);
	assert.equal(retry.support.classList.contains('hide'), false);
	assert.deepEqual(retry.actions, []);
});

test('the countdown waits for the dialog and pauses when the stack trace is opened', () => {
	const page = runPage({intro: true});
	const timer = page.nodes.exception_reload_countdown;
	page.context.showExceptionMessage('error behind intro');
	page.advance(10000);
	assert.equal(timer.classList.contains('hide'), true);
	page.acceptIntro();
	page.context.showExceptionMessage('visible error');
	assert.match(timer.textContent, /5 seconds$/);
	page.advance(1000);
	page.context.showExceptionLog();
	page.context.showExceptionMessage('added to the stack trace');
	page.advance(10000);
	assert.equal(timer.classList.contains('hide'), true);
	assert.equal(page.nodes.exception_log.textContent, 'added to the stack trace');
	assert.equal(page.nodes.exception_log_frame.classList.contains('hide'), false);
	assert.deepEqual(page.actions, []);
});

test('manual crash reload cancels the countdown and records the attempt exactly once', async () => {
	const page = runPage();
	page.context.showExceptionMessage('first error');
	page.advance(2000);
	page.nodes.exception_message_reload.click();
	page.nodes.exception_message_reload.click();
	page.advance(10000);
	await settle();
	assert.equal(page.context.hadExceptionReloadAttempt(), true);
	assert.match(page.actions[2], /_reload=12000$/);
	assert.equal(page.actions.length, 3);
});

test('unavailable session storage leaves manual cache clearing available without an automatic loop', async () => {
	const page = runPage({storageDenied: true});
	page.context.showExceptionMessage('first error');
	page.advance(10000);
	assert.equal(page.nodes.exception_reload_countdown.classList.contains('hide'), true);
	assert.deepEqual(page.actions, []);
	page.nodes.exception_message_reload.click();
	await settle();
	assert.equal(page.actions.length, 3);
});
