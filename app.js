'use strict';
const $ = id => document.getElementById(id);
const query = $('query');
// Links identify a built-in example only. Never copy a document, query,
// local path or the URL from the address bar into a share link.
const demos = ['luggage', 'refund', 'pets', 'supper'];
function publicDemo() {
  return !$('ideas').hidden && demos.includes(query.value) ? query.value : null;
}
$('shareDemo').onclick = async () => {
  const demo = publicDemo();
  if (!demo) return;
  const link = 'https://wll4188.github.io/almostgrep/#' + demo;
  try {
    await navigator.clipboard.writeText(link);
    $('shareDemo').textContent = 'Link copied';
  } catch {
    window.prompt('Copy this example link', link);
  }
};
let model, sample, documentIndex, active, literal = false, timer;
let hits = [];

async function readFiles() {
  // The downloadable HTML includes the model and example so file:// works
  // without a local server. The hosted copy only requests two static files.
  if ($('weights')) {
    const bytes = Uint8Array.from(atob($('weights').textContent), c => c.charCodeAt(0));
    return [bytes.buffer, $('sample').textContent];
  }
  const [weights, notes] = await Promise.all([fetch('potion.bin'), fetch('example.txt')]);
  if (!weights.ok || !notes.ok) throw Error('Model or example unavailable');
  return [await weights.arrayBuffer(), await notes.text()];
}

function show(text, name) {
  if (!text.trim()) throw Error('The document is empty.');
  const next = AlmostGrep.index(text, model);
  const fragment = document.createDocumentFragment();
  for (const [i, line] of next.lines.entries()) {
    const row = document.createElement('div');
    row.dataset.line = i + 1;
    row.textContent = line;
    fragment.append(row);
  }
  documentIndex = next;
  $('name').textContent = name;
  $('doc').replaceChildren(fragment);
  $('doc').scrollTop = 0;
  $('ideas').hidden = text !== sample;
  refresh();
}

function select(line, button, jump) {
  const pane = $('doc');
  active?.classList.remove('hit');
  active = line ? pane.children[line - 1] : null;
  $('copy').disabled = !line;
  $('copy').textContent = 'Copy line';
  $('position').textContent = (line ? 'Line ' + line + ' of ' : '') + documentIndex.lines.length + (line ? '' : ' lines');
  for (const child of $('matches').children) child.setAttribute('aria-current', child === button);
  if (!active) return;
  active.classList.add('hit');
  // Keep the page still while typing; scroll the source panel independently.
  const box = pane.getBoundingClientRect(), target = active.getBoundingClientRect();
  if (target.top < box.top || target.bottom > box.bottom) {
    pane.scrollTop += target.top - box.top - pane.clientHeight / 3;
  }
  if (jump && window.matchMedia('(max-width:850px)').matches) pane.scrollIntoView({block:'center'});
}

function refresh() {
  if (!documentIndex) return;
  $('matches').replaceChildren();
  select(null);
  $('note').hidden = literal;
  $('literal').setAttribute('aria-pressed', literal);
  $('semantic').setAttribute('aria-pressed', !literal);
  $('sampleTip').hidden = !publicDemo() || !!$('include').value || !!$('exclude').value || !!$('minimum').value;
  $('shareDemo').textContent = 'Copy example link';
  $('comparison').textContent = literal ? 'Switch to Meaning to find the line.' : 'Literal search finds no matches.';
  let results;
  try {
    $('save').hidden = true;
    $('minimum').disabled = literal;
    if (!literal && !$('minimum').validity.valid) throw Error('Use a score from -1 to 1.');
    const minimum = literal || !$('minimum').value ? -1 : Number($('minimum').value);
    results = documentIndex.search(query.value, Number($('limit').value), literal, {
      minimum, include:$('include').value, exclude:$('exclude').value, unique:$('unique').checked
    });
    hits = results;
    $('save').hidden = !hits.length;
  } catch (error) {
    $('count').textContent = error.message;
    return;
  }
  $('count').textContent = !query.value.trim() ? 'Enter a query' : results.length ?
    (literal ? 'Showing ' : 'Top ') + results.length : 'No matches';
  for (const {text, line, score} of results) {
    const button = document.createElement('button');
    const number = document.createElement('span'), value = document.createElement('span');
    number.textContent = 'L' + line;
    value.textContent = literal ? '' : score.toFixed(2);
    button.append(number, document.createTextNode(text.length > 155 ? text.slice(0, 155) + '…' : text), value);
    button.onclick = () => select(line, button, true);
    $('matches').append(button);
  }
  if (results.length) select(results[0].line, $('matches').firstChild);
}

function clearFilters() {
  for (const id of ['include','exclude','minimum']) $(id).value = '';
  $('unique').checked = false;
  $('limit').value = '5';
}
$('filters').oninput = refresh;
$('resetFilters').onclick = () => {clearFilters(); refresh();};
$('save').onclick = () => {
  refresh();
  if ($('save').hidden) return;
  const link = document.createElement('a');
  const blob = new Blob([JSON.stringify(hits,null,2)],{type:'application/json'});
  link.href = URL.createObjectURL(blob);
  link.download = 'matches.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
};
// Keyboard navigation leaves focus in the query for quick corrections.
query.onkeydown = event => {
  if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  if (timer) { clearTimeout(timer); timer = null; refresh(); }
  if ($('save').hidden) return;
  const current = hits.findIndex(h => h.line === Number(active?.dataset.line));
  const i = (current + (event.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
  select(hits[i].line, $('matches').children[i]);
  $('matches').children[i].scrollIntoView({block:'nearest'});
};
function setQuery(text) {
  query.value = text;
  literal = false;
  refresh();
}
$('ideas').onclick = event => {
  if (event.target.tagName === 'BUTTON') setQuery(event.target.textContent);
};
$('semantic').onclick = () => { literal = false; refresh(); };
$('literal').onclick = () => { literal = true; refresh(); };
query.oninput = () => {
  clearTimeout(timer);
  timer = setTimeout(() => {timer = null; refresh();}, 85);
};
document.addEventListener('keydown', event => {
  if (event.key === '/' && !$('paste').open && document.activeElement !== query) {
    event.preventDefault();
    query.focus();
    query.select();
  }
});
$('restore').onclick = () => {
  clearFilters();
  $('filters').open = false;
  setQuery('luggage');
  show(sample, 'night-train.txt');
};
$('edit').onclick = () => {
  $('error').textContent = '';
  $('paste').showModal();
  $('input').focus();
};
$('cancel').onclick = () => $('paste').close();
$('paste').onclose = () => { $('input').value = ''; };
$('use').onclick = () => {
  try {
    show($('input').value, 'Pasted text');
    $('paste').close();
    query.select();
  } catch (error) {
    $('error').textContent = error.message;
  }
};
$('open').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  if (!file) return;
  try {
    if (file.size > 8000000) throw Error('Please choose a smaller text file.');
    const content = await file.text();
    if (content.includes('\0')) throw Error('Please open plain UTF-8 text.');
    show(content, file.name);
    query.select();
  } catch (error) {
    window.alert(error.message);
  } finally {
    $('file').value = '';
  }
};
$('copy').onclick = async () => {
  if (!active) return;
  try {
    await navigator.clipboard.writeText(active.textContent);
    $('copy').textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(active);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $('copy').textContent = 'Press Ctrl/Cmd+C';
  }
};

const controls = [...document.querySelectorAll('button, input')];
controls.forEach(control => { control.disabled = true; });
async function start() {
  $('loadFailure').hidden = true;
  $('model').textContent = 'Loading the English model…';
  try {
    const [buffer, text] = await readFiles();
    model = AlmostGrep.load(buffer);
    sample = text.trimEnd();
    $('model').textContent = 'Potion 8M · English · 7.9 MB';
    $('model').classList.add('ready');
    controls.forEach(control => { control.disabled = false; });
    const key = location.hash.slice(1);
    query.value = demos.includes(key) ? key : 'luggage';
    show(sample, 'night-train.txt');
  } catch {
    $('model').textContent = 'Could not load the English model.';
    $('loadFailure').hidden = false;
    $('retry').disabled = false;
  }
}
$('retry').onclick = start;
start();
