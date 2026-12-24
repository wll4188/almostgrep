#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {load, index} = require('./search.js');

const help = [
  'Usage: node cli.js [options] "search terms" file.txt [more files...]',
  'Use - for stdin. Results are ranked across all listed files.',
  '--literal      match a substring without loading the model',
  '--limit N      keep the best N matches (default 5, max 1000)',
  '--min-score N  discard results below this cosine score (-1 to 1)',
  '--include STR  require a case-insensitive substring',
  '--exclude STR  skip a case-insensitive substring',
  '--unique       show repeated lines once, ignoring case',
  '-C N           include N surrounding lines on each side (0 to 50)',
  '--json         print a JSON array'
].join('\n');

function main(args) {
  const filters = {};
  let limit = 5, radius = 0, literal = false, json = false;
  function next() {
    const s = args.shift();
    if (!s?.trim()) throw Error('Missing option value');
    return s;
  }
  function integer(min, max) {
    const s = next();
    if (!/^\d+$/.test(s) || +s < min || +s > max) throw Error('Expected an integer from ' + min + ' to ' + max);
    return +s;
  }
  while (args[0]?.startsWith('-') && args[0] !== '-') {
    const flag = args.shift();
    if (flag === '--') break;
    if (flag === '--help') {console.log(help); return 0;}
    if (flag === '--literal') literal = true;
    else if (flag === '--json') json = true;
    else if (flag === '--unique') filters.unique = true;
    else if (flag === '--limit') limit = integer(1,1000);
    else if (flag === '-C' || flag === '--context') radius = integer(0,50);
    else if (flag === '--include') filters.include = next();
    else if (flag === '--exclude') filters.exclude = next();
    else if (flag === '--min-score') {
      filters.minimum = Number(next());
      if (!(Math.abs(filters.minimum) <= 1)) throw Error('Expected a score from -1 to 1');
    } else throw Error('Unknown option ' + flag);
  }
  const [query, ...files] = args;
  if (!query?.trim() || !files.length || files.filter(f => f === '-').length > 1) throw Error(help);
  let model;
  if (!literal) {
    const bytes = fs.readFileSync(path.join(__dirname, 'potion.bin'));
    model = load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  }
  const results = [], seen = new Set();
  for (const file of files) {
    const doc = index(fs.readFileSync(file === '-' ? 0 : file, 'utf8'), model);
    // In unique mode the first N rows of a file may all have appeared in
    // earlier files. Continue until we have N *new* candidates.
    let kept = 0;
    for (const hit of doc.search(query, filters.unique ? doc.lines.length : limit, literal, filters)) {
      const key = hit.text.toLowerCase();
      if (filters.unique && seen.has(key)) continue;
      if (filters.unique) seen.add(key);
      if (files.length > 1) hit.file = file;
      if (radius) Object.assign(hit, doc.context(hit.line, radius));
      results.push(hit);
      if (++kept >= limit) break;
    }
    // A later file can displace low scores, never promote discarded hits.
    results.sort((a,b) => b.score - a.score);
    results.length = Math.min(limit, results.length);
  }
  if (json) console.log(JSON.stringify(results));
  else {
    const clean = str => str.replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
    for (const hit of results) {
      const prefix = hit.file ? clean(hit.file) + ':' : '';
      hit.before?.forEach((s,i) => console.log(prefix + (hit.line-hit.before.length+i) + '- ' + clean(s)));
      console.log(prefix + hit.line + '  ' + clean(hit.text));
      hit.after?.forEach((s,i) => console.log(prefix + (hit.line+i+1) + '- ' + clean(s)));
    }
  }
  return results.length ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
