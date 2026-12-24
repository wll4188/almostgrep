# The train has power sockets. Does it have showers?

[中文](#车上有插座有淋浴吗) · [Open the example](https://wll4188.github.io/almostgrep/#refund) · [Read all 17 lines](example.txt)

Start with `refund`. The word doesn't appear anywhere on the train notice. The closest line is the right one.

> If you cancel by noon, we return the full fare to your card.

Now try charging your phone. These are the first results from the same file, using the default model and no filters.

| Query | Line | Cosine | What came back |
|---|---:|---:|---|
| refund | 15 | 0.427 | A full refund if you cancel by noon |
| charging a phone | 16 | 0.271 | The lost property office |
| where can I plug in my laptop | 13 | 0.230 | Power sockets beside every bed |
| showers | 5 | 0.295 | Two bunks and a sink |

The sink is a better match for *showers* than the power sockets are for *where can I plug in my laptop*, according to the scores. The notice never mentions a shower.

Try setting **Refine results → Minimum score** to 0.25. The line about the sockets disappears. The sink stays.

That's the problem with picking a cutoff from one good example. I’d keep the original text beside the results, read the neighboring lines and try another word before ruling anything out.

These are four hand-picked examples, including misses. To reproduce them with the bundled weights, run `node check-example.js` in this repository. [Search implementation](search.js) · [Training and model details from MinishLab](https://huggingface.co/minishlab/potion-base-8M)

## 车上有插座，有淋浴吗

[打开列车须知](https://wll4188.github.io/almostgrep/#refund)，先搜 `refund`。原文里一次也没出现这个词，但排第一的第 15 行正好讲退票。

再搜 `charging a phone`，第一条竟然是失物招领。换成 `where can I plug in my laptop`，才找到「每张床边都有插座」那行，得分 0.230。

有意思的是，搜 `showers`，第一条是「两张床和一个洗手池」，得分 0.295。整份须知没说能不能洗澡。

把最低分设成 0.25，插座那行消失了，洗手池还在。想靠一条分数线把这两次搜索分对，怎么调都做不到。

所以页面右边一直留着原文。点一下结果，顺便看看前后两行。表里的四个词是特意挑出来对照的。要复现，克隆仓库后执行 `node check-example.js`，用的就是网页里那份模型。
