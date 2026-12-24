# almostgrep

Search for `luggage` in [these train notes](example.txt). The word never appears.

```console
$ node cli.js luggage example.txt | head -1
6  Store large suitcases under the bottom bunk.
```

[Try luggage](https://wll4188.github.io/almostgrep/#luggage) · [Find the refund policy](https://wll4188.github.io/almostgrep/#refund) · [Download the offline HTML](https://github.com/wll4188/almostgrep/releases/latest/download/almostgrep.html) (10.6 MB) · [中文说明](README.zh-CN.md)

[![The luggage search jumps to the line about suitcases](preview.png)](https://wll4188.github.io/almostgrep/)

## In the browser

Open a UTF-8 file or paste text. Use `/` to focus the query. Click a result to read the surrounding lines. Switch to **Literal** when you remember the spelling.

Use **Refine results** to require a phrase, skip noisy lines, hide duplicates or set a score floor. With the query focused, press ↑ or ↓ to browse results. **Save matches** exports the current list as JSON, including matched text.

The hosted page downloads a model and an example from the same site. It processes the file and query in memory. The standalone HTML includes both assets and works with the network off.

## In a terminal

Clone the repo and use Node 18 or later. No install step.

```sh
node cli.js "money back" example.txt
node cli.js --json pets example.txt
node cli.js --literal coffee example.txt
node cli.js -C 2 --limit 1 luggage example.txt
node cli.js --min-score 0.3 --exclude "office" refund example.txt
node cli.js --json --unique --include "train" travel notes.txt journal.txt
git log -100 --format=%s | node cli.js "bug fix" -
```

Give multiple files to rank their lines together. Ties follow file order. `--unique` keeps the first occurrence after trimming and lowercasing. `--include` and `--exclude` are case-insensitive substrings. Use `-C N` for surrounding lines, including blank ones. Literal mode skips loading the model in the terminal.

Results include the original line number. JSON adds a score. The CLI returns 0 for results, 1 for none and 2 for errors.

## Where it misses

[The train has power sockets. Does it have showers?](notes.md) A useful line scores 0.230. A misleading one scores 0.295. Try both queries in the same file.

Each nonblank line gets a vector. The top five are ranked by cosine similarity to the query. A score of 0.44 does **not** mean a 44% chance of being right. Search for `passport` in the example and you'll still get results, though the notes say nothing about passports.

This is a small English model. It loses word order and can easily miss negation. Short lines work best. The limit is 20,000 lines or 2 million UTF-16 code units. Literal search accepts other languages and ignores case.

## Reproducing the build

- Run `node --test test.js` from this folder. The tests use the actual weights.
- Run `node bundle.js` to produce a single HTML file, or serve this directory with `python -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000/).
- [Potion base 8M](https://huggingface.co/minishlab/potion-base-8M/tree/bf8b056651a2c21b8d2565580b8569da283cab23) comes from [Model2Vec](https://github.com/MinishLab/model2vec). To repack it, save `model.safetensors` and `tokenizer.json` from that revision to a separate directory. Run `python pack_model.py path/to/directory` with NumPy installed. The script verifies both files, then quantizes each 256-dimensional row to signed bytes with its own scale. The JS tokenizer handles an English subset of WordPiece and skips unknown words.

[MIT](LICENSE) · [Model notice](MODEL-LICENSE)
