import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('page IDs are unique and all application element references exist', () => {
  const html=fs.readFileSync('public/index.html','utf8');
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  const app=fs.readFileSync('public/app.js','utf8') + fs.readFileSync('public/play.js','utf8');
  for (const match of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(match[1]),match[1]);
});
test('all files in the offline shell exist and are inside the app scope', () => {
  const sw=fs.readFileSync('public/sw.js','utf8');
  for (const match of sw.matchAll(/'\.\/([^']+)'/g)) assert.ok(fs.existsSync('public/'+match[1].split('?')[0]),match[1]);
  assert.ok(sw.includes("url.pathname.indexOf(scope.pathname) !== 0"));
});

test('illustrations and fonts are available offline for every pack', () => {
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  for (const file of ['icon.svg', 'fun.svg', 'icons.svg', 'instruments.svg', 'fredoka.woff2', 'nunito.woff2']) {
    assert.ok(sw.includes("'./" + file + "'"), file);
  }
  const instruments = fs.readFileSync('public/instruments.svg', 'utf8');
  for (const pack of ['arcade', 'drums']) {
    for (let i = 0; i < 12; i++) assert.ok(instruments.includes('id="' + pack + i + '"'));
  }
  assert.equal(fs.readFileSync('public/fun.svg', 'utf8').match(/<symbol /g).length, 12);
});
