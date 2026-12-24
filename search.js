/* The CLI and the page share this implementation. No network or DOM calls. */
'use strict';

const AlmostGrep = (() => {
  const rows = 29528, dims = 256;

  function load(buffer) {
    // The packed file starts with row scales, then contiguous signed int8
    // weights. Vocabulary order is significant; zero is a special token.
    const view = new DataView(buffer);
    const scale = Float32Array.from({length: rows}, (_, i) => view.getFloat32(i * 4, true));
    const weights = new Int8Array(buffer, rows * 4, rows * dims);
    const tokens = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, rows * (dims + 4))));
    if (tokens.length !== rows) throw new Error('Unexpected model size');
    const vocab = new Map(tokens.map((s, i) => [s, i]));

    // Greedy WordPiece for English. Skip a word as a unit if any suffix is
    // unknown, instead of letting a partial match skew the whole sentence.
    function pieces(word) {
      if (word.length > 100) return [];
      const ids = [];
      let start = 0;
      while (start < word.length) {
        let end = word.length;
        for (; end > start; end--) {
          const id = vocab.get((start ? '##' : '') + word.slice(start, end));
          if (id !== undefined) {
            ids.push(id);
            break;
          }
        }
        if (end === start) return [];
        start = end;
      }
      return ids;
    }

    function embed(input) {
      const v = new Float32Array(dims);
      const text = input.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      for (const word of text.match(/[a-z0-9]+|[!-\x2f:-@\x5b-\x60{-~]/g) || []) {
        for (const id of pieces(word)) {
          const base = id * dims;
          for (let j = 0; j < dims; j++) v[j] += weights[base + j] * scale[id];
        }
      }
      // Unit length makes the dot product a cosine. Averaging first would
      // yield the same direction since the count is a positive scalar.
      const length = Math.hypot(...v);
      if (!length) return null;
      for (let j = 0; j < dims; j++) v[j] /= length;
      return v;
    }
    return {embed};
  }

  function index(text, model) {
    const lines = text.split(/\r\n?|\n/);
    if (lines.length > 20000 || text.length > 2000000) {
      throw new Error('Use up to 20,000 lines and 2 million characters per document.');
    }
    const records = [];
    for (const [i, original] of lines.entries()) {
      const line = original.trim();
      if (line) records.push({line: i + 1, text: line, vector: model ? model.embed(line) : null});
    }
    function search(query, limit = 5, literal = false, filters = {}) {
      const include = (filters.include || '').toLowerCase();
      const exclude = (filters.exclude || '').toLowerCase();
      const unique = filters.unique ? new Set() : null;
      const lower = query.trim().toLowerCase();
      if (!lower) return [];
      const target = literal ? null : model.embed(lower);
      if (!literal && !target) throw new Error('Try English words or switch to Literal.');
      const matches = [];
      for (const {line, text, vector} of records) {
        const key = text.toLowerCase();
        if (include && !key.includes(include) || exclude && key.includes(exclude)) continue;
        let score = 0;
        if (literal) {
          if (!text.toLowerCase().includes(lower)) continue;
          score = 1;
        } else {
          if (!vector) continue;
          for (let i = 0; i < dims; i++) score += vector[i] * target[i];
          score = Math.max(-1, Math.min(1, score));
        }
        if (score < (filters.minimum ?? -1) || unique?.has(key)) continue;
        unique?.add(key);
        matches.push({line, text, score});
      }
      return matches.sort((a, b) => b.score - a.score || a.line - b.line).slice(0, limit);
    }
    // Keep the original spacing and empty lines in the surrounding passage.
    function context(line, radius) {
      return {before: lines.slice(Math.max(0, line - radius - 1), line - 1),
              after: lines.slice(line, line + radius)};
    }
    return {lines, search, context};
  }
  return {load, index};
})();
if (typeof module !== 'undefined') module.exports = AlmostGrep;
