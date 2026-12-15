<p align="center">
  <a href="https://www.bilibili.com/video/BV1sTC9zJEV5/"><img src="docs/media/cover.jpg" width="100%" alt="春嵐 — john feat. 初音ミク"></a>
</p>

<h1 align="center">春嵐　<span>SHUNRAN</span></h1>

<p align="center"><b>Hatsune Miku · Fan PV production files</b><br>
john feat. 初音ミク　／　02:34　／　4,624 frames　／　30 fps</p>

<p align="center"><a href="README.md">简体中文</a>　·　<b>English</b>　·　<a href="README.ja.md">日本語</a></p>

<p align="center">
  <a href="https://www.bilibili.com/video/BV1sTC9zJEV5/"><img alt="Bilibili" src="https://img.shields.io/badge/Bilibili-WATCH-ed2026?style=for-the-badge"></a>
  <a href="https://www.nicovideo.jp/watch/sm36053074"><img alt="Original" src="https://img.shields.io/badge/john-ORIGINAL-ffdf1a?style=for-the-badge"></a>
  <a href="src/render.cjs"><img alt="Canvas 2D" src="https://img.shields.io/badge/Canvas-2D-00b7c5?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="Code MIT" src="https://img.shields.io/badge/Code-MIT-0947dc?style=for-the-badge"></a>
</p>

A blue rose appears between two fingers, then beside Miku’s ear. When the mask breaks, the red slips out of its eye socket, crosses her fringe and settles in her iris.

![Turning the page, breaking the mask and singing on stage](docs/media/motion.gif)

<p align="center"><a href="src/render.cjs#L6095">Paper</a>　／　<a href="src/render.cjs#L4393">Mask</a>　／　<a href="src/render.cjs#L6560">Stage</a></p>

## From a drawing to a frame

The PV was made in **Codex**. Native audio input in **GPT-6.3 Astra** helped locate vocal onsets, pauses and accents. **GPT Image** used the model sheets and approved drawings as references for the poses. Canvas 2D composites the frames and FFmpeg encodes them. The project uses neither a video generation model nor Live2D software.

| [Miku](docs/design/model.png) | [Broken mask](docs/design/mask.png) |
|:--:|:--:|
| ![Character turnaround](docs/design/model.png) | ![Mask turnaround](docs/design/mask.png) |
| [Rose headset](docs/design/headset.png) | [Fragments](docs/design/shards.png) |

**Hand design**　Long, slender fingers, sharply defined knuckles and long turquoise nails give Miku’s hands a slightly inhuman silhouette, echoing the demonic look of the character in the original video. The same features appear as she [holds the rose](assets/lastFinger.png), [turns the newspaper page](src/render.cjs#L5967), [grips the bottle](assets/sip.png) and [uses her phone](assets/handglass.png).

Install Node.js 22.12+ (24 recommended) and FFmpeg. Run from the project root.

```sh
npm ci
npm start
npm run clip
```

Compare the [profile drawing](assets/source/profile.png) with `out/2779.png`. The last command renders the crowd sequence to `out/clip.mp4`. The default build runs silently without model access, keys or the original video.

## Three cuts to inspect

![Mask fragments and red iris](docs/media/mask.jpg)

**01:33 · A transfer in 14 frames.** Red leaves the mask at frame 2804, passes the hair at 2807 and reaches the eye at 2818. Try `npm run clip -- 2790 2826`. [Scene](src/render.cjs#L4393) · [Ink](src/render.cjs#L139)

![The phone and the two rows](docs/media/phone.jpg)

**01:39 · The crowd.** The [downward](assets/handglass.png) and [upward](assets/crowdHigh.png) poses have different shoulder lines. Each head meets the same torso at the collar. Only the area around the eye changes for a blink. The single row travels six pixels per frame. The two rows move four pixels per frame in opposite directions. [Registration](src/render.cjs#L6522) · [Tracking](src/render.cjs#L4592)

![Eyes, rose and stage](docs/media/thread.jpg)

**02:12 · Stage.** The body and head use separate transforms. The mouth follows the face through the turn. [Stage](src/render.cjs#L6560) · [Mouth](src/render.cjs#L1117) · [Eyelids](src/render.cjs#L6707)

## Render

| Command | Result |
| --- | --- |
| `npm run frame -- 2994` | One zero-based frame |
| `npm run clip -- 2932 3343` | Start inclusive, end exclusive |
| `npm run film` | All 4,624 frames in `out/film.mp4` |
| `npm test` | Render 51 sample frames |

[Shot order](src/render.cjs#L5856) · [Art](assets/) · [Asset index](assets/index.json) · [Voice cues](timing/voice.json) · [Sample cues](timing/sample.json) · [Text reveals](src/render.cjs#L57)

The public build uses procedural paper grain and system fonts. Full Japanese lyrics, music and source video are omitted. See [local inputs](docs/inputs.md) for the optional layers. Fonts and grain affect the resulting image.

Music and lyrics by **john**, vocals by **Hatsune Miku**. Unofficial fan work. [MIT code](LICENSE) · [Artwork and rights](NOTICE.md)

---

<p align="center"><a href="https://github.com/RepressedAlliance/Opus5.5-MeltDown">炉心融解</a>　／　<a href="https://github.com/RepressedAlliance/Fable5.2-Kokoro">ココロ</a>　／　<a href="https://github.com/RepressedAlliance/CurlewCornice-YoungGirlA">少女A</a>　／　<a href="https://github.com/RepressedAlliance/CurlewCornice-LostOnesWeeping">ロストワンの号哭</a></p>
