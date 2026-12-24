# almostgrep

[试试搜 refund](https://wll4188.github.io/almostgrep/#refund) · [下载离线版](https://github.com/wll4188/almostgrep/releases/latest/download/almostgrep.html) · [English](README.md)

列车须知里没写 `refund`，只写了「中午前取消，票款原路退回」。点一下 **Literal**，一行也搜不到。切回 **Meaning**，排第一的是第 15 行。

> If you cancel by noon, we return the full fare to your card.

换个词试试。搜 [pets](https://wll4188.github.io/almostgrep/#pets) 会找到牵狗绳的规定，搜 [luggage](https://wll4188.github.io/almostgrep/#luggage) 会找到放行李箱的位置。

[同一份文件里，为什么「洗手池」的分数比「插座」高？](notes.md#车上有插座有淋浴吗) 这四次搜索里有两次容易把人带偏。

## 用自己的文本

点 **Open file** 打开 UTF-8 文本，也可以用 **Paste text** 粘贴。文档按行搜索，适合英文短句、笔记和字幕。用方向键上下切换结果。想过滤不太相关的行，展开 **Refine results**。

语义模式主要支持英文。中文可用 **Literal** 搜原词。搜 `passport` 也会返回一些结果，虽然这份须知根本没提护照。分数表示相似度，不能当作答对的概率。

网页版从同一站点下载约 8 MB 的模型，在当前标签页里算。离线版把模型放进一个 HTML 文件，约 10.6 MB，下载后断网也能打开。**Copy example link** 只复制内置示例地址。导出的 JSON 含命中的原文，分享前请检查内容。

## 在终端里用

仓库自带权重，克隆后用 Node.js 18 或更高版本运行。下面的命令只显示排名第一的结果和前后各两行。

```sh
node cli.js --limit 1 -C 2 refund example.txt
```

用的是 [Model2Vec](https://github.com/MinishLab/model2vec) 的 [Potion base 8M](https://huggingface.co/minishlab/potion-base-8M)。实现和权重转换说明见[英文文档](README.md#reproducing-the-build)。
