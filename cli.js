#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {load, index} = require('./search.js');

function main(args) {
  const options = new Set();
  while (args[0]?.startsWith('--')) {
    const flag = args.shift();
    if (flag === '--') break;
    if (!['--json', '--literal', '--help'].includes(flag)) throw Error('Unknown flag ' + flag);
    options.add(flag);
  }
  if (options.has('--help') || args.length !== 2) {
    console.error('Usage: node cli.js [--literal] [--json] "search terms" file.txt\nUse - to read standard input.');
    return options.has('--help') ? 0 : 2;
  }
  const [query, file] = args;
  const weights = fs.readFileSync(path.join(__dirname, 'potion.bin'));
  const model = load(weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength));
  const text = fs.readFileSync(file === '-' ? 0 : file, 'utf8');
  const results = index(text, model).search(query, 5, options.has('--literal'));
  if (options.has('--json')) {
    console.log(JSON.stringify(results));
  } else {
    for (const {line, text} of results) console.log(line + '  ' + text.replace(/[\x00-\x1f\x7f-\x9f]/g, ' '));
  }
  return results.length ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
