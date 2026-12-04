import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from 'cheerio';

const root = new URL('../public/', import.meta.url);
test('public assets use repository-relative links (GitHub Project Pages)', () => {
  const html = fs.readFileSync(new URL('index.html', root), 'utf8');
  assert.match(html, /\.\/assets\/style\.css/);
  assert.match(html, /\.\/assets\/app\.js/);
  assert.doesNotMatch(html, /(?:href|src)="\/assets\//);
  assert.match(html, /RTH Watch v2\.3\.0/);
  assert.match(html, /id="favorites-bulk"/);
  assert.match(html, /Airplanes\.live/);
  assert.doesNotMatch(html, /AIR RESCUE INTELLIGENCE|class="eyebrow"|class="breadcrumb"/);
  const javascript = fs.readFileSync(new URL('assets/app.js', root), 'utf8');
  assert.match(javascript, /\.\/data\/stations\.json/);
  assert.match(javascript, /from '\.\/tracking\.js'/);
  assert.match(javascript, /localStorage/);
  assert.match(javascript, /favoriteIcaos\(sortStations\(stations\), favorites\)/);
  assert.doesNotMatch(javascript, /window\.open\(/);
  assert.match(javascript, /noopener noreferrer/);
  assert.doesNotMatch(javascript, /fetch\('\/api\/stations'/);
});

test('directory tracking is disabled in the initial document before JavaScript loads', () => {
  const $ = load(fs.readFileSync(new URL('index.html', root), 'utf8'));
  const actions = $('.dir-head #directory-bulk > button.bulk-action[disabled]');
  assert.deepEqual(actions.map((_index, button) => $(button).text()).get(),
    ['Alle RTH bei ADS-B Exchange', 'Alle RTH bei Airplanes.live']);
  assert.equal($('.dir-head #refresh-btn').length, 1);
  assert.equal($('.dir-head #directory-title #section-count').length, 1);
});
