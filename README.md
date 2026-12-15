<p align="center">
  <a href="https://www.bilibili.com/video/BV1sTC9zJEV5/"><img src="docs/media/cover.jpg" width="100%" alt="春嵐 — john feat. 初音ミク"></a>
</p>

<h1 align="center">春嵐　<span>SHUNRAN</span></h1>

<p align="center"><b>初音未来同人 PV 制作工程</b><br>
john feat. 初音ミク　／　02:34　／　4,624 frames　／　30 fps</p>

<p align="center"><b>简体中文</b>　·　<a href="README.en.md">English</a>　·　<a href="README.ja.md">日本語</a></p>

<p align="center">
  <a href="https://www.bilibili.com/video/BV1sTC9zJEV5/"><img alt="Bilibili" src="https://img.shields.io/badge/Bilibili-WATCH-ed2026?style=for-the-badge"></a>
  <a href="https://www.nicovideo.jp/watch/sm36053074"><img alt="Original" src="https://img.shields.io/badge/john-ORIGINAL-ffdf1a?style=for-the-badge"></a>
  <a href="src/render.cjs"><img alt="Canvas 2D" src="https://img.shields.io/badge/Canvas-2D-00b7c5?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="Code MIT" src="https://img.shields.io/badge/Code-MIT-0947dc?style=for-the-badge"></a>
</p>

蓝玫瑰最早出现在手里，后来别在耳边。白面具裂开时，红色从眼孔中脱落，掠过额发，落进初音的眼睛。

![从翻报纸、裂面到舞台的三个同步播放的片段](docs/media/motion.gif)

<p align="center"><a href="src/render.cjs#L6095">手指与纸页</a>　／　<a href="src/render.cjs#L4393">裂面与红瞳</a>　／　<a href="src/render.cjs#L6560">舞台转身</a></p>

## 从一张原画开始

制作在 **Codex** 内完成。用 **GPT-6.3 Astra** 的原生音频输入听原唱，标记起音、停顿和重音。用 **GPT Image** 参考角色设定和同一镜头的定稿画出不同姿势。每帧由 Canvas 2D 合成，FFmpeg 编码。没有使用视频生成模型或 Live2D 软件。

| [角色三视图](docs/design/model.png) | [裂面三视图](docs/design/mask.png) |
|:--:|:--:|
| ![正面、侧面和背面](docs/design/model.png) | ![裂面不同角度](docs/design/mask.png) |
| [蓝玫瑰耳麦](docs/design/headset.png) | [面具碎片](docs/design/shards.png) |

**手部设定**　手部采用偏非人化的造型设计，手指纤细修长，关节轮廓分明，搭配青色长甲，保留原作角色的恶魔感。这一设计贯穿[持花](assets/lastFinger.png)、[翻报纸](src/render.cjs#L5967)、[握瓶](assets/sip.png)、[使用手机](assets/handglass.png)等多个镜头。

黑发上的青色发束、红色发框和蓝玫瑰在各个角度都有对应的参考图。想对照原画和成片，可以先打开[侧脸原画](assets/source/profile.png)，再运行下面三行命令。

```sh
npm ci
npm start
npm run clip
```

需要 Node.js 22.12+ 和 FFmpeg，建议用 Node.js 24。第二行生成第 2779 帧 `out/2779.png`。第三行导出人群与手机特写 `out/clip.mp4`。默认无声，无需模型、API 密钥或原片。

## 01　手、眼睛和纸页怎么动

![眼神、手持蓝玫瑰、红瞳、舞台](docs/media/thread.jpg)

| 时间 | 画面 | 代码 |
| --- | --- | --- |
| 0:00 | 睫毛开合时，虹膜和花瓣各自移动 | [眼睑](src/render.cjs#L6707) · [虹膜](src/render.cjs#L6791) |
| 0:20 | 手指捏住折痕，纸角随手腕翻起 | [报纸](src/render.cjs#L6095) · [手部近景](src/render.cjs#L5967) |
| 1:28 | 面具破裂，红色转到瞳孔，歌词印在人物后方 | [画面合成](src/render.cjs#L4393) · [印刷层](src/render.cjs#L139) |
| 1:39 | 人物沿固定高度横移，眨眼、抬头和握手机的手腕单独动 | [行进](src/render.cjs#L4592) · [衣领对位](src/render.cjs#L6522) |
| 2:12 | 身体和头部分层，转头时嘴和耳麦跟随脸部 | [舞台](src/render.cjs#L6560) · [嘴型](src/render.cjs#L1117) |

### 14 帧里，红色从哪里来？

![白面初裂、裂面分离、红色飞出、瞳孔着色](docs/media/mask.jpg)

在第 **2804** 帧，红色离开面具。第 **2807** 帧，它到了额发前。第 **2818** 帧，青瞳变成红瞳。用 `npm run clip -- 2790 2826` 可以单独导出这一秒多的动作。

### 为什么抬头时肩膀不跟着跳？

![侧脸、屏幕、两排人群](docs/media/phone.jpg)

把[低头](assets/handglass.png)和[抬头](assets/crowdHigh.png)两张原画直接切换，肩线会挪动。渲染时保留同一张身体底图，在衣领处接入新的头部。眨眼只替换眼周。队列在 1524 × 1080 画面里每帧移动 6 像素，分成两排后各向相反方向移动 4 像素。

## 02　运行与改编

| 命令 | 输出 |
| --- | --- |
| `npm run frame -- 2994` | 单帧 PNG，帧号从 0 开始 |
| `npm run clip -- 2932 3343` | 从 2932 帧起，到 3343 帧前结束 |
| `npm run film` | `out/film.mp4`，全片 4624 帧 |
| `npm test` | 渲染检查 51 个代表帧 |

[镜头调度](src/render.cjs#L5856) · [92 张渲染素材](assets/) · [角色与道具索引](assets/index.json) · [唱音时间轴](timing/voice.json) · [英文采样时间轴](timing/sample.json) · [逐字显示](src/render.cjs#L57)

**公开工程与成片的差别**　默认使用程序生成的纸纹和系统字体，不附带完整日文歌词。成片部分印字来自原版 PV 的画面。自备素材的读入方式见[本地输入说明](docs/inputs.md)。更换字体和纸纹会改变字形、间距和颜色。

## 03　署名与使用

词曲 **john**，演唱 **初音ミク**。本片为非官方同人作品。代码采用 [MIT](LICENSE)，自制图像和文档的使用范围见 [NOTICE](NOTICE.md)。原曲、歌词及角色权利归各自权利人。

---

<p align="center"><a href="https://github.com/RepressedAlliance/Opus5.5-MeltDown">炉心融解</a>　／　<a href="https://github.com/RepressedAlliance/Fable5.2-Kokoro">ココロ</a>　／　<a href="https://github.com/RepressedAlliance/CurlewCornice-YoungGirlA">少女A</a>　／　<a href="https://github.com/RepressedAlliance/CurlewCornice-LostOnesWeeping">ロストワンの号哭</a></p>
