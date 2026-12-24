'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load, index} = require('./search.js');
const bytes = fs.readFileSync('potion.bin');
const model = load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const notes = index(fs.readFileSync('example.txt', 'utf8'), model);
for (const [query, expected] of Object.entries({luggage:6, refund:15, pets:8, supper:10})) {
  test('retrieves a paraphrase for ' + query, () => {
    assert.deepEqual(notes.search(query, 5, true), []);
    assert.equal(notes.search(query)[0].line, expected);
  });
}
test('returns a real line and preserves blank line numbers on Windows', () => {
  const source = index('One\r\n\r\nCoffee\r\nCoffee', model);
  assert.deepEqual(source.search('coffee').map(x => x.line), [3, 4, 1]);
  assert.equal(source.search('coffee', 1)[0].text, 'Coffee');
  assert.equal(source.search('coffee', 1, true).length, 1);
});
test('supports literal UTF-8 even for unknown words', () => {
  const source = index('你好\n中文', model);
  assert.throws(() => source.search('中文'), /Literal/);
  assert.equal(source.search('你好', 2, true)[0].line, 1);
  assert.deepEqual(source.search('  '), []);
});
test('normalization and numeric bounds', () => {
  assert.deepEqual(model.embed('CAFÉ'), model.embed('cafe'));
  assert.ok(notes.search('luggage').every(x => Number.isFinite(x.score) && Math.abs(x.score) <= 1));
  assert.throws(() => index('\n'.repeat(20000), model), /20,000/);
});
test('piped input and stable JSON shape', () => {
  const {spawnSync} = require('node:child_process');
  const result = spawnSync(process.execPath, ['cli.js', '--json', 'suitcase', '-'], {input:'dog\nsuitcases\n'});
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout)[0].line, 2);
});
