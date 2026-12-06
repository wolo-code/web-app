const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function harness() {
 const fields = {};
 const storage = new Map();
 const notices = [];
 let focused;
 for (const id of ['save_address', 'save_address_line_2', 'save_address_split_toggle', 'save_title_main', 'save_title_segment', 'qr_address', 'qr_address_line_2', 'qr_address_split_toggle', 'qr_address_preview', 'qr_address_fields', 'qr_preview', 'qr_title_main', 'qr_title_segment']) {
  const classes = new Set();
  fields[id] = { value: '', innerText: '', attributes: {}, classList: { toggle() {}, add(name) { classes.add(name); }, remove(name) { classes.delete(name); }, contains(name) { return classes.has(name); } }, setAttribute(k, v) { this.attributes[k] = v; }, focus() { focused = id; } };
 }
 const context = {
  window: { addEventListener() {}, removeEventListener() {} }, NOTIFICATION_DURATION_LONG: 1, saveList: {},
  document: { getElementById: id => fields[id] || null },
  localStorage: { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(k, v) },
  current_address_lines: null, current_address: '', locating: false,
  addClassIfPresent: (node, name) => node && node.classList.add(name),
  removeClassIfPresent: (node, name) => node && node.classList.remove(name),
  getCodeCity: () => ({ id: 'city-1', name: 'City' }), getCodeWCode: () => ['a', 'b', 'c'],
  showNotification: text => notices.push(text), isOfflineMode: () => false, setTimeout
 };
 vm.createContext(context);
 for (const file of ['Account.js', 'Base/OfflineQueue.js', 'QR.js', 'CodeQR.js', 'Address.js'])
  vm.runInContext(fs.readFileSync('Root/JS/Component/Root/' + file, 'utf8'), context);
 context.renderSaveList = entries => { context.saveList = entries; };
 return { context, fields, storage, notices, focused: () => focused };
}

const lines = { address_line_1: '12 MG Road', address_line_2: 'Flat 4B, second floor' };
const plain = value => JSON.parse(JSON.stringify(value));

test('split/merge remembers boundaries, but merged saves only line 1', () => {
 const { context: c, fields, focused } = harness();
 c.setAccountDialogAddressFields(lines);
 assert.equal(c.saveAddressSplit, true);
 c.toggleAccountDialogAddressSplit();
 assert.equal(fields.save_address.value, '12 MG Road, Flat 4B, second floor');
 assert.equal(fields.save_address_line_2.hidden, true);
 assert.equal(fields.save_address_line_2.disabled, true);
 assert.deepEqual(plain(c.getAccountDialogSaveAddressLines()), { address_line_1: '12 MG Road, Flat 4B, second floor', address_line_2: '' });
 c.toggleAccountDialogAddressSplit();
 assert.deepEqual(plain(c.getAccountDialogSaveAddressLines()), lines);
 assert.equal(focused(), 'save_address_line_2');
 assert.equal(fields.save_address_split_toggle.attributes['aria-expanded'], 'true');
 assert.match(fields.save_address.placeholder, /12 MG Road/);
});

test('editing merged text invalidates the remembered split even if text is restored', () => {
 const { context: c, fields } = harness();
 c.setAccountDialogAddressFields(lines); c.toggleAccountDialogAddressSplit();
 c.onMergedAddressInput();
 c.toggleAccountDialogAddressSplit();
 assert.equal(fields.save_address_line_2.value, '');
 assert.equal(fields.save_address.value, '12 MG Road, Flat 4B, second floor');
 c.toggleAccountDialogAddressSplit(); fields.save_address.value = 'New address'; c.onMergedAddressInput();
 c.toggleAccountDialogAddressSplit();
 assert.deepEqual(plain(c.getAccountDialogSaveAddressLines()), { address_line_1: 'New address', address_line_2: '' });
});

test('legacy multiline addresses stay wholly in line 1; structured blank fields take precedence', () => {
 const { context: c } = harness();
 c.setAccountDialogAddressFields({ address: 'Old\naddress' });
 assert.equal(c.saveAddressSplit, false);
 assert.deepEqual(plain(c.getAccountDialogSaveAddressLines()), { address_line_1: 'Old\naddress', address_line_2: '' });
 assert.deepEqual(plain(c.readSavedAddressLines({ address: 'stale', address_line_1: '', address_line_2: '' })), { address_line_1: '', address_line_2: '' });
 c.setAccountDialogAddressFields({ address_line_2: 'Only second' });
 assert.equal(c.formatSavedAddress(c.getAccountDialogSaveAddressLines()), 'Only second');
 c.clearAccountDialogSaveForm();
 assert.equal(c.saveAddressSplit, false);
 assert.equal(c.formatSavedAddress(c.getAccountDialogSaveAddressLines()), '');
});

test('local save/reload and merged edit persist new fields and remove stale address', () => {
 const { context: c, storage } = harness();
 c.saveAddress('Home', '', lines);
 const key = Object.keys(c.readLocalBookmarks())[0];
 assert.equal(JSON.parse(storage.get(c.LOCAL_BOOKMARKS_KEY))[key].address_line_2, lines.address_line_2);
 const old = c.readLocalBookmarks(); old[key].address = 'stale'; c.writeLocalBookmarks(old);
 c.setAccountDialogAddressFields(lines); c.toggleAccountDialogAddressSplit();
 c.updateSavedAddress(key, 'Home', '', c.getAccountDialogSaveAddressLines());
 assert.equal(c.readLocalBookmarks()[key].address_line_2, '');
 assert.equal(c.readLocalBookmarks()[key].address, undefined);
 assert.equal(c.readLocalBookmarks()[key].address_line_1, '12 MG Road, Flat 4B, second floor');
});

test('cloud update clears legacy field and writes explicit blank line 2', () => {
 const { context: c } = harness(); let payload;
 c.firebase = { auth: () => ({ currentUser: { uid: 'u' } }), database: () => ({ ref: () => ({ update: (p, cb) => { payload = p; cb(null); } }) }) };
 c.updateSavedAddress('key', 'Home', '', { address_line_1: 'Merged', address_line_2: '' });
 assert.equal(payload.address, null);
 assert.equal(payload.address_line_1, 'Merged');
 assert.equal(payload.address_line_2, '');
});

test('failed modal save retains draft and split state; successful save clears it', () => {
 const { context: c, fields } = harness();
 fields.save_title_main.value = 'Home'; c.setAccountDialogAddressFields(lines);
 c.saveAddress = () => {};
 c.onAccountDialogSave();
 assert.deepEqual(plain(c.getAccountDialogSaveAddressLines()), lines);
 assert.equal(c.saveAddressSplit, true);
 c.setAccountDialogAddOpen = () => {}; c.setAccountDialogSavesOpen = () => {};
 c.saveAddress = (title, segment, address, cb) => cb();
 c.onAccountDialogSave();
 assert.equal(fields.save_address.value, ''); assert.equal(c.saveAddressSplit, false);
});

test('offline cloud push normalizes legacy queue items and carries both structured lines', async () => {
 const { context: c } = harness(); const writes = [];
 c.firebase = { database: Object.assign(() => ({ ref: () => ({ push: (p, cb) => { writes.push(p); cb(null); } }) }), { ServerValue: { TIMESTAMP: 1 } }) };
 await c.pushOfflineSave({ uid: 'u', ...lines });
 await c.pushOfflineSave({ uid: 'u', address: 'Old\ntext' });
 assert.equal(writes[0].address_line_2, lines.address_line_2);
 assert.equal(writes[1].address_line_1, 'Old\ntext');
 assert.equal(writes[1].address_line_2, '');
 assert.equal(writes[0].address, undefined);
});

test('offline enqueue and local-to-cloud sync retain structured address lines', async () => {
 const { context: c } = harness(); let queued, synced;
 c.firebase = { auth: () => ({ currentUser: { uid: 'u' } }), database: Object.assign(() => ({ ref: () => ({ set: (p, cb) => { synced = p; cb(null); } }) }), { ServerValue: { TIMESTAMP: 1 } }) };
 c.isOfflineMode = () => true;
 c.putOfflineSaveQueueItem = item => { queued = item; return Promise.resolve(); };
 c.getOfflineSaveQueue = () => Promise.resolve([]);
 c.saveAddress('Home', '', lines);
 await Promise.resolve();
 assert.equal(queued.payload.address_line_2, lines.address_line_2);
 c.isOfflineMode = () => false;
 c.writeLocalBookmarks({ local_test: { city_id: 'city-1', code: ['a','b','c'], ...lines } });
 assert.equal(await c.syncLocalBookmark('local_test'), true);
 assert.equal(synced.address_line_1, lines.address_line_1);
 assert.equal(synced.address_line_2, lines.address_line_2);
 assert.equal(synced.address, undefined);
 assert.equal(c.readLocalBookmarks().local_test, undefined);
});

test('opening the label prefills the resolved address and preserves saved address lines', () => {
 const { context: c, fields } = harness();
 fields.qr_wcode_city = {};
 fields.qr_wcode_code = {};
 c.current_title = c.current_segment = '';
 c.code_city = c.getCodeCity();
 c.code_wcode = c.getCodeWCode();
 c.getProperCityAccent = city => city.name;
 c.hideOverlay = c.showOverlay = () => {};
 c.address = '12 MG Road, Bengaluru';

 c.showQR();
 assert.equal(fields.qr_address.innerText, c.address);
 assert.equal(fields.qr_address_line_2.hidden, true);

 c.current_address_lines = lines;
 c.showQR();
 assert.deepEqual(plain(c.getQRDialogAddressLines()), lines);
});

test('QR fields preserve address boundaries and compare formatted bookmarks', () => {
 const { context: c } = harness();
 c.current_address_lines = { address_line_1: '', address_line_2: 'Second only' };
 c.setQRAddressFields(c.current_address_lines);
 assert.deepEqual(plain(c.getQRDialogAddressLines()), { address_line_1: '', address_line_2: 'Second only' });
 c.current_address_lines = lines;
 assert.equal(c.getCodeQRValue('address'), '12 MG Road\nFlat 4B, second floor');
 const state = c.getQRBookmarkState({ key: { city_id: 'city-1', code: ['a','b','c'], ...lines } }, { id: 'city-1' }, ['a','b','c'], c.formatSavedAddress(lines));
 assert.equal(state.saved, true); assert.equal(state.changed, false);
});

test('opening a saved address carries both lines to the map panel, reopened form, and address QR', () => {
 const { context: c, fields } = harness();
 fields.address_text_content = { innerText: '', get textContent() { return this.innerText; }, set textContent(v) { this.innerText = v; } };
 c.address_text_content = fields.address_text_content;
 c.getAddressPanel = () => ({ classList: { remove() {} } });
 c.setAddressPanelHeading = () => {};
 c.refreshAddressCodes = () => {};
 c.getCityCenterFromId = (city, cb) => cb(city);
 c.decode_continue = () => {};
 c.saveList = { key: { title: 'Home', segment: 'Gate', code: ['a','b','c'], ...lines } };
 c.processSaveEntry_continue({ data_city: { id: 'city-1' }, data_key: 'key' });
 c.address = 'Geocoded address';
 c.showAddress();
 assert.equal(fields.address_text_content.innerText, '12 MG Road\nFlat 4B, second floor');
 assert.equal(c.getCodeQRValue('address'), fields.address_text_content.innerText);
 c.syncAccountDialogSaveForm();
 assert.equal(c.saveAddressSplit, true);
 assert.deepEqual(plain(c.getAccountDialogSaveAddressLines()), lines);
});

function addressLookupHarness() {
 const { context: c, fields } = harness();
 const requests = [];
 const timers = new Map();
 for (const id of ['address_text', 'address_text_content', 'address_text_loader', 'external_message', 'external_address', 'external_address_loader', 'external_wcode_city', 'external_wcode_code', 'external_wcode_precision']) {
  const classes = new Set();
  fields[id] = {
   textContent: '',
   classList: {
    contains: name => classes.has(name),
    remove: name => classes.delete(name),
    toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name)
   }
  };
 }
 Object.assign(c, {
  address: null, latLng_p: null, code_plus_code: null,
  current_title: '', current_segment: '', keepAddressPanelOpen: false,
  initWCode_jump_ask: true, initWCode_jumpToMap: false, mapSelectionVersion: 0,
  google: { maps: { Geocoder: class { geocode(_query, callback) { requests.push(callback); } } } },
  setTimeout: callback => { const id = Symbol(); timers.set(id, callback); return id; },
  clearTimeout: id => timers.delete(id),
  focus__() {}, showOverlay() {}, getCity_by_address_list() {}, getCityGpId() {},
  setCurrentCity_status() {}, extractPlusCodeFromGeocode() {}, getPlusCodeForPosition() {}
 });
 c.document.body = { classList: { add() {} } };
 vm.runInContext(fs.readFileSync('Root/JS/Base/Base.js', 'utf8'), c);
 for (const file of ['External.js', 'Code/Code.js'])
  vm.runInContext(fs.readFileSync('Root/JS/Component/Root/' + file, 'utf8'), c);
 return { c, fields, requests, timers };
}

test('a direct decode shows the code and replaces the address loader when the lookup returns', () => {
 const { c, fields, requests } = addressLookupHarness();
 c.setCodeCoord({ name: 'Bengaluru' }, { lat: 12.97, lng: 77.59 }, ['diesel', 'hall', 'planet']);
 c.showAddress();
 assert.equal(fields.external_wcode_city.textContent, 'Bengaluru');
 assert.equal(fields.external_wcode_code.textContent, 'diesel hall planet');
 for (const id of ['external_address_loader', 'address_text_loader'])
  assert.equal(fields[id].classList.contains('hide'), false);
 assert.equal(fields.external_address.classList.contains('hide'), true);
 assert.equal(fields.address_text_content.classList.contains('hide'), true);

 requests[0]([{ formatted_address: '12 MG Road' }], 'OK');
 for (const id of ['external_address_loader', 'address_text_loader'])
  assert.equal(fields[id].classList.contains('hide'), true);
 assert.equal(fields.external_address.textContent, '12 MG Road');
 assert.equal(fields.address_text_content.textContent, '12 MG Road');
 assert.equal(fields.external_address.classList.contains('hide'), false);
 assert.equal(fields.address_text_content.classList.contains('hide'), false);
});

test('an address lookup clears its loader on no results, timeout, and selection change', () => {
 const { c, fields, requests, timers } = addressLookupHarness();
 const point = { lat: 12.97, lng: 77.59 };
 const loader = fields.address_text_loader;
 c.getAddress(point);
 requests[0]([], 'ZERO_RESULTS');
 assert.equal(loader.classList.contains('hide'), true);

 c.getAddress(point);
 timers.values().next().value();
 assert.equal(loader.classList.contains('hide'), true);

 c.getAddress(point);
 c.mapSelectionVersion++;
 c.clearAddress();
 c.getAddress(point);
 requests[2]([{ formatted_address: 'Stale address' }], 'OK');
 assert.equal(loader.classList.contains('hide'), false);
 assert.equal(fields.address_text_content.textContent, '');

 c.current_address_lines = lines;
 c.showAddress();
 assert.equal(loader.classList.contains('hide'), true);
 assert.equal(fields.address_text_content.textContent, '12 MG Road\nFlat 4B, second floor');
});

test('label split/merge remembers boundaries and merged save clears line 2', () => {
 const { context: c, fields, focused } = harness(); let saved;
 c.firebase = { auth: () => ({ currentUser: null }) };
 c.saveAddress = (title, segment, address) => { saved = plain(address); };
 fields.qr_title_main.value = 'Home';
 c.setQRAddressFields(lines);
 c.toggleQRAddressSplit();
 assert.equal(fields.qr_address_line_2.hidden, true);
 assert.equal(fields.qr_address_split_toggle.attributes['aria-label'], 'Split address');
 c.onQRDialogSave();
 assert.deepEqual(saved, { address_line_1: '12 MG Road, Flat 4B, second floor', address_line_2: '' });
 c.toggleQRAddressSplit();
 assert.deepEqual(plain(c.getQRDialogAddressLines()), lines);
 assert.equal(focused(), 'qr_address_line_2');
 c.onQRDialogSave(); assert.deepEqual(saved, lines);
});

test('label merged edits discard remembered split and permit intentional blank addresses', () => {
 const { context: c, fields } = harness();
 c.setQRAddressFields(lines); c.toggleQRAddressSplit();
 fields.qr_address.innerText = 'New address'; c.onQRAddressInput(); c.toggleQRAddressSplit();
 assert.deepEqual(plain(c.getQRDialogAddressLines()), { address_line_1: 'New address', address_line_2: '' });
 fields.qr_address.innerText = ''; c.onQRAddressInput();
 assert.deepEqual(plain(c.getQRDialogAddressLines()), { address_line_1: '', address_line_2: '' });
});

test('label preview hides editors and restores the split draft without changing save mode', () => {
 const { context: c, fields } = harness();
 c.setQRAddressFields(lines); c.previewQR_activate();
 assert.equal(fields.qr_address_fields.classList.contains('hide'), true);
 assert.equal(fields.qr_address_preview.hidden, false);
 assert.equal(fields.qr_address_preview.innerText, '12 MG Road\nFlat 4B, second floor');
 c.previewQR_deactivate();
 assert.equal(fields.qr_address_preview.hidden, true);
 assert.equal(fields.qr_address_fields.classList.contains('hide'), false);
 assert.deepEqual(plain(c.getQRDialogAddressLines()), lines);
 c.toggleQRAddressSplit(); c.previewQR_activate();
 assert.equal(fields.qr_address_preview.innerText, '12 MG Road, Flat 4B, second floor');
 c.previewQR_deactivate(); assert.equal(c.qrAddressSplit, false);
 c.toggleQRAddressSplit(); assert.deepEqual(plain(c.getQRDialogAddressLines()), lines);
});

test('label preview omits empty text; legacy multiline values stay entirely in line 1', () => {
 const { context: c, fields } = harness();
 c.setQRAddressFields({ address: 'Legacy\ntext' });
 assert.equal(c.qrAddressSplit, false);
 assert.equal(c.getQRDialogAddressLines().address_line_1, 'Legacy\ntext');
 c.setQRAddressFields({}); c.previewQR_activate();
 assert.equal(fields.qr_address_preview.hidden, true);
 assert.equal(fields.qr_address_preview.innerText, '');
 c.previewQR_deactivate();
 assert.equal(fields.qr_address_split_toggle.attributes['aria-expanded'], 'false');
});

test('label PNG capture uses text-only preview and restores the split editor', async () => {
 const { context: c, fields } = harness(); let downloaded;
 for (const id of ['overlay', 'qr_close', 'qr_save', 'qr_controls', 'qr_body'])
  fields[id] = { classList: { add() {}, remove() {}, toggle() {} }, offsetWidth: 320, offsetHeight: 480, setAttribute() {}, removeAttribute() {} };
 c.document.querySelector = () => fields.qr_body;
 c.getCodeFull_text = () => 'Sample';
 c.downloadURI = (data, name) => { downloaded = { data, name }; };
 c.html2canvas = async () => {
  assert.equal(fields.qr_address_fields.classList.contains('hide'), true);
  assert.equal(fields.qr_address_preview.innerText, '12 MG Road\nFlat 4B, second floor');
  return { toDataURL: () => 'data:image/png;base64,sample' };
 };
 c.setQRAddressFields(lines); c.mode_preview = false;
 c.downloadQR(); await Promise.resolve();
 assert.equal(downloaded.name, 'Wolo Code - Sample.png');
 assert.equal(fields.qr_address_fields.classList.contains('hide'), false);
 assert.deepEqual(plain(c.getQRDialogAddressLines()), lines);
});

test('label print lifecycle hides address controls and restores editing afterward', () => {
 const { context: c, fields } = harness();
 for (const id of ['overlay', 'qr_close', 'qr_save']) fields[id] = { classList: { add() {}, remove() {} } };
 c.document.body = { classList: { add() {}, remove() {} } };
 c.setQRAddressFields(lines); c.mode_preview = false;
 c.beforeQRprint();
 assert.equal(fields.qr_address_fields.classList.contains('hide'), true);
 assert.equal(fields.qr_address_preview.innerText, '12 MG Road\nFlat 4B, second floor');
 c.afterQRprint();
 assert.equal(fields.qr_address_fields.classList.contains('hide'), false);
 assert.deepEqual(plain(c.getQRDialogAddressLines()), lines);
});
