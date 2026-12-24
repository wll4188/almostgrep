/* Build a self-contained file, including the model's MIT notice. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = (name, encoding = 'utf8') => fs.readFileSync(path.join(__dirname, name), encoding);
const page = read('index.html')
  .replace("connect-src 'self'; style-src 'self'; script-src 'self'", "connect-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'")
  .replace('<link rel="stylesheet" href="screen.css">', () => '<style>' + read('screen.css') + '</style>')
  .replace('<script src="search.js"></script>', () => '<script>' + read('search.js') + '</script>')
  .replace('<script src="app.js"></script>', () => [
    '<!--',read('LICENSE'), 'Model: minishlab/potion-base-8M, quantized', read('MODEL-LICENSE'),'-->',
    '<script type="text/plain" id="weights">' + read('potion.bin','base64') + '</script>',
    '<script type="text/plain" id="sample">' + read('example.txt') + '</script>',
    '<script>' + read('app.js') + '</script>'
  ].join('\n'));
fs.writeFileSync(process.argv[2] || 'almostgrep.html', page);
