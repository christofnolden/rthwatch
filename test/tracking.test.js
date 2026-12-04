import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { favoriteIcaos, safeTrackingUrl, stationIcaos, trackingUrl, validIcao } from '../public/assets/tracking.js';

const stations = [
  { id: 1, callsign: 'Christoph Europa 1', category: 'RTH', operator: 'ADAC', icao: '3E0F5F' },
  { id: 2, callsign: 'Christoph 10', category: 'Dual Use', operator: 'DRF', icao: '3ddc04' },
  { id: 3, callsign: 'Christoph 20', icao: '3e0f5f' },
  { id: 4, callsign: 'Christoph 30', icao: 'invalid' },
  { id: 5, callsign: 'Christoph 40', icao: null },
  { id: 6, callsign: 'Christoph 50', category: 'ITH', icao: 'ab1234' },
  { id: 7, callsign: 'Lifeliner 3', category: 'Ausland', icao: '484001' },
  { id: 8, callsign: 'Air Rescue 1', category: 'Ausland', icao: '4d0101' },
  { id: 9, callsign: 'Christoph 60' }
];

test('individual provider links use validated six-digit ICAO codes', () => {
  assert.equal(validIcao('3E0F5F'), '3e0f5f');
  assert.equal(trackingUrl('adsb', ['3E0F5F']), 'https://globe.adsbexchange.com/?icao=3e0f5f');
  assert.equal(trackingUrl('airplanes', ['3E0F5F']), 'https://globe.airplanes.live/?icao=3e0f5f');
  for (const invalid of [null, '', '3e0f5', '3e0f5g', '3e0f5f,123456', ' 3e0f5f']) {
    assert.equal(trackingUrl('adsb', [invalid]), null);
  }
  assert.equal(trackingUrl('unknown', ['3e0f5f']), null);
});

test('bulk tracking uses all stored favorites, irrespective of a filtered view', () => {
  const favorites = new Set([1, 2, 3, 4, 5]);
  const filteredView = stations.filter(station => station.id === 2);
  assert.equal(filteredView.length, 1);
  const icaos = favoriteIcaos(stations, favorites);
  assert.deepEqual(icaos, ['3e0f5f', '3ddc04']);
  assert.equal(trackingUrl('adsb', icaos), 'https://globe.adsbexchange.com/?icao=3e0f5f,3ddc04');
  assert.equal(trackingUrl('airplanes', icaos), 'https://globe.airplanes.live/?icao=3e0f5f,3ddc04');
  assert.deepEqual(favoriteIcaos(stations, new Set([6])), ['ab1234']);
  assert.equal(trackingUrl('airplanes', favoriteIcaos(stations, new Set([6]))), 'https://globe.airplanes.live/?icao=ab1234');
  assert.deepEqual(favoriteIcaos(stations, new Set([4, 5])), []);
  assert.deepEqual(favoriteIcaos(stations, new Set()), []);
  assert.equal(trackingUrl('adsb', []), null);
});

test('tracking URL validation rejects unsafe or foreign destinations', () => {
  for (const provider of ['adsb', 'airplanes']) {
    const link = trackingUrl(provider, ['3e0f5f', '3ddc04']);
    assert.equal(safeTrackingUrl(link), link);
  }
  for (const link of [
    'http://globe.adsbexchange.com/?icao=3e0f5f',
    'https://globe.adsbexchange.com.evil.test/?icao=3e0f5f',
    'https://globe.airplanes.live/other?icao=3e0f5f',
    'https://globe.airplanes.live/?icao=3e0f5f&x=1',
    'https://globe.airplanes.live/?icao=3e0f5f%2c3ddc04',
    'https://globe.airplanes.live/?icao=3e0f5f#fragment',
    'https://user@globe.airplanes.live/?icao=3e0f5f'
  ]) assert.equal(safeTrackingUrl(link), null);
});

test('station ICAOs include every category in first-occurrence order', () => {
  assert.deepEqual(stationIcaos(stations), ['3e0f5f', '3ddc04', 'ab1234', '484001', '4d0101']);
  assert.deepEqual(stationIcaos([stations[0]]), ['3e0f5f']);
  for (const provider of ['adsb', 'airplanes']) {
    assert.equal(trackingUrl(provider, stationIcaos([])), null);
    assert.equal(trackingUrl(provider, stationIcaos([stations[3], stations[4], stations[8]])), null);
  }
});

test('a directory with more than 100 stations produces complete, safe URLs for both providers', () => {
  const expected = Array.from({ length: 108 }, (_, index) => (0x3e0000 + index).toString(16));
  const directory = expected.map((icao, index) => ({
    id: index + 10,
    category: ['RTH', 'Dual Use', 'ITH', 'Ausland'][index % 4],
    icao: icao.toUpperCase()
  }));
  directory.push({ id: 118, icao: expected[0] }, { id: 119 }, { id: 120, icao: 'bad' });

  const icaos = stationIcaos(directory);
  for (const [provider, host] of [['adsb', 'globe.adsbexchange.com'], ['airplanes', 'globe.airplanes.live']]) {
    const url = trackingUrl(provider, icaos);
    assert.equal(url, `https://${host}/?icao=${expected.join(',')}`);
    assert.equal(safeTrackingUrl(url), url);
  }
});

class TestElement extends EventTarget {
  children = [];
  dataset = {};
  value = '';

  constructor(tagName) {
    super();
    this.tagName = tagName;
  }

  get childElementCount() { return this.children.length; }
  get options() { return this.children; }
  append(...children) { this.children.push(...children); }
  remove(index) { this.children.splice(index, 1); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this[name] = value; }
}

test('dashboard renders global tracking from the loaded snapshot and updates on reload', async t => {
  const ids = ['directory-bulk', 'favorites-bulk', 'favorites-grid', 'notification', 'metric-total',
    'metric-mapped', 'metric-favorites', 'metric-updated', 'top-clock', 'section-count', 'table-count', 'table-body'];
  const elements = new Map(ids.map(id => [id, new TestElement('div')]));
  elements.set('refresh-btn', new TestElement('button'));
  elements.set('search', new TestElement('input'));
  for (const id of ['category', 'operator']) {
    const select = new TestElement('select');
    select.append(new TestElement('option'));
    elements.set(id, select);
  }

  const document = Object.assign(new EventTarget(), {
    baseURI: 'https://dashboard.test/rthwatch/',
    getElementById: id => elements.get(id),
    createElement: tagName => new TestElement(tagName),
    createDocumentFragment: () => new TestElement('fragment'),
    createTextNode: text => text
  });
  let storedFavorites = '[2]';
  for (const [key, value] of Object.entries({
    document,
    window: new EventTarget(),
    localStorage: { getItem: () => storedFavorites, setItem: (_key, value) => { storedFavorites = value; } }
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  let payloadStations = [stations[4], stations[8]];
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.pathname, '/rthwatch/data/stations.json');
    return { ok: true, json: async () => ({ stations: payloadStations, status: {} }) };
  });
  const timers = new Map();
  t.mock.method(globalThis, 'setInterval', (callback, delay) => timers.set(delay, callback));

  const actions = elements.get('directory-bulk');
  const favoriteActions = elements.get('favorites-bulk');
  const assertLinks = expected => {
    assert.deepEqual(actions.children.map(link => link.textContent),
      ['Alle RTH bei ADS-B Exchange', 'Alle RTH bei Airplanes.live']);
    assert.deepEqual(actions.children.map(link => link.href),
      [`https://globe.adsbexchange.com/?icao=${expected}`, `https://globe.airplanes.live/?icao=${expected}`]);
    for (const link of actions.children) {
      assert.equal(link.tagName, 'a');
      assert.equal(link.target, '_blank');
      assert.equal(link.rel, 'noopener noreferrer');
    }
  };
  const refresh = async () => {
    elements.get('refresh-btn').dispatchEvent(new Event('click'));
    await setImmediate();
  };
  await import('../public/assets/app.js');
  await setImmediate();
  assert.equal(actions.children.length, 2);
  for (const action of actions.children) {
    assert.equal(action.tagName, 'button');
    assert.equal(action.disabled, true);
    assert.equal(action.href, undefined);
  }

  payloadStations = stations;
  await refresh();
  const all = '3e0f5f,3ddc04,ab1234,484001,4d0101';
  assertLinks(all);
  assert.equal(favoriteActions.children[0].href, 'https://globe.adsbexchange.com/?icao=3ddc04');
  assert.equal(favoriteActions.children[0].textContent, 'Alle bei ADS-B Exchange (1) ↗');

  for (const [id, event, value] of [['search', 'input', 'Europa'], ['category', 'change', 'RTH'], ['operator', 'change', 'ADAC']]) {
    const field = elements.get(id);
    field.value = value;
    field.dispatchEvent(new Event(event));
    assertLinks(all);
  }
  assert.equal(elements.get('table-count').textContent, '1 von 9 Stationen angezeigt');
  assert.equal(elements.get('section-count').textContent, 9);
  const visibleRow = elements.get('table-body').children[0].children[0];
  visibleRow.children[0].children[0].dispatchEvent(new Event('click'));
  assert.equal(favoriteActions.children[0].href, 'https://globe.adsbexchange.com/?icao=3ddc04,3e0f5f');
  assertLinks(all);

  payloadStations = [{ ...stations[0], icao: '3E1234' }];
  timers.get(60000)();
  await setImmediate();
  assertLinks('3e1234');
  assert.equal(actions.children[0].title, '1 Luftfahrzeug mit gültiger ICAO-Adresse');
  assert.equal(fetch.mock.callCount(), 3);
});
