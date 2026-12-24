// Reproduce the train-note examples in notes.md with the shipped model.
'use strict';
const fs = require('node:fs');
const {load, index} = require('./search.js');
const bytes = fs.readFileSync(__dirname + '/potion.bin');
const model = load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const doc = index(fs.readFileSync(__dirname + '/example.txt','utf8'), model);
const queries = ['refund','charging a phone','where can I plug in my laptop','showers'];
for (const query of queries) {
  const top = doc.search(query,1)[0];
  console.log([query,top.line,top.score.toFixed(3),top.text].join('\t'));
}
