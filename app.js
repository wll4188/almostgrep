'use strict';
const $ = id => document.getElementById(id);
const query = $('query');
let model, sample, documentIndex, active, literal = false, timer;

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
  let results;
  try {
    results = documentIndex.search(query.value, 5, literal);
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
  timer = setTimeout(refresh, 85);
};
document.addEventListener('keydown', event => {
  if (event.key === '/' && !$('paste').open && document.activeElement !== query) {
    event.preventDefault();
    query.focus();
    query.select();
  }
});
$('restore').onclick = () => {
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
readFiles().then(([buffer, text]) => {
  model = AlmostGrep.load(buffer);
  sample = text.trimEnd();
  $('model').textContent = 'Potion 8M · English · 7.9 MB';
  $('model').classList.add('ready');
  controls.forEach(control => { control.disabled = false; });
  show(sample, 'night-train.txt');
}).catch(() => {
  $('model').textContent = 'Could not load the model. Try the offline copy.';
});
