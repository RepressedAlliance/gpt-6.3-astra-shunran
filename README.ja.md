<p align="center">
  <a href="https://www.bilibili.com/video/BV1sTC9zJEV5/"><img src="docs/media/cover.jpg" width="100%" alt="春嵐 — john feat. 初音ミク"></a>
</p>

<h1 align="center">春嵐　<span>SHUNRAN</span></h1>

<p align="center"><b>初音ミク 二次創作 PV 制作データ</b><br>
john feat. 初音ミク　／　02:34　／　4,624 frames　／　30 fps</p>

<p align="center"><a href="README.md">简体中文</a>　·　<a href="README.en.md">English</a>　·　<b>日本語</b></p>

<p align="center">
  <a href="https://www.bilibili.com/video/BV1sTC9zJEV5/"><img alt="Bilibili" src="https://img.shields.io/badge/Bilibili-WATCH-ed2026?style=for-the-badge"></a>
  <a href="https://www.nicovideo.jp/watch/sm36053074"><img alt="Original" src="https://img.shields.io/badge/john-ORIGINAL-ffdf1a?style=for-the-badge"></a>
  <a href="src/render.cjs"><img alt="Canvas 2D" src="https://img.shields.io/badge/Canvas-2D-00b7c5?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="Code MIT" src="https://img.shields.io/badge/Code-MIT-0947dc?style=for-the-badge"></a>
</p>

指先にあった青い薔薇が、ミクの耳もとへ。白い仮面が割れると、目の穴から赤が抜け出し、前髪をかすめて瞳に宿ります。

![紙をめくる指先、割れる仮面、ステージ](docs/media/motion.gif)

<p align="center"><a href="src/render.cjs#L6095">新聞紙</a>　／　<a href="src/render.cjs#L4393">仮面</a>　／　<a href="src/render.cjs#L6560">ステージ</a></p>

## 原画から一コマへ

制作には **Codex** を使用しました。**GPT-6.3 Astra** の音声入力で歌い出し、間、アクセントを確認し、**GPT Image** で設定画と採用済みの原画を参照しながら別のポーズを描きました。各フレームを Canvas 2D で合成し、FFmpeg で書き出します。動画生成モデルと Live2D ソフトウェアは使っていません。

| [初音ミク](docs/design/model.png) | [ひび割れた仮面](docs/design/mask.png) |
|:--:|:--:|
| ![ミクの三面図](docs/design/model.png) | ![仮面の三面図](docs/design/mask.png) |
| [青い薔薇のヘッドセット](docs/design/headset.png) | [破片](docs/design/shards.png) |

**手のデザイン**　原作のキャラクターが持つ悪魔のような雰囲気を残すため、指は細く長く、関節の輪郭はくっきりと描き、青緑色の長い爪を合わせました。[薔薇をつまむ](assets/lastFinger.png)、[新聞をめくる](src/render.cjs#L5967)、[瓶を握る](assets/sip.png)、[スマートフォンを操作する](assets/handglass.png)といった場面に共通する造形です。

Node.js 22.12 以上（24 推奨）と FFmpeg を用意し、プロジェクトのルートで実行します。

```sh
npm ci
npm start
npm run clip
```

[横顔の原画](assets/source/profile.png)と出力された `out/2779.png` を見比べられます。最後のコマンドで群衆のカットを `out/clip.mp4` に書き出します。初期設定では無音です。モデルや API キー、原作映像は不要です。

## 三つのカット

![仮面から瞳へ](docs/media/mask.jpg)

**01:33 · 14 フレームの移動**　2804 コマ目に仮面を離れた赤が、2807 コマ目に前髪をかすめ、2818 コマ目に瞳へ入ります。`npm run clip -- 2790 2826` で確認できます。[合成](src/render.cjs#L4393) · [印刷処理](src/render.cjs#L139)

![スマートフォンと上下の群衆](docs/media/phone.jpg)

**01:39 · 群衆**　[うつむいた原画](assets/handglass.png)と[見上げる原画](assets/crowdHigh.png)では、肩の位置が少し違います。胴体を固定し、襟もとで頭をつなぎ、まばたきでは目の周りだけを差し替えます。一列のときは毎フレーム 6 ピクセル、上下二列では逆方向にそれぞれ 4 ピクセル進みます。[位置合わせ](src/render.cjs#L6522) · [移動](src/render.cjs#L4592)

![瞳、薔薇、ステージ](docs/media/thread.jpg)

**02:12 · ステージ**　胴体と頭を分けて動かし、振り向く顔に合わせて口元を動かします。[ステージ](src/render.cjs#L6560) · [口元](src/render.cjs#L1117) · [まぶた](src/render.cjs#L6707)

## 書き出し

| コマンド | 内容 |
| --- | --- |
| `npm run frame -- 2994` | 指定した一コマを PNG に出力。先頭は 0 |
| `npm run clip -- 2932 3343` | 2932 から 3342 まで |
| `npm run film` | 全 4624 フレームを `out/film.mp4` に出力 |
| `npm test` | 代表 51 フレームの描画テスト |

[カット順](src/render.cjs#L5856) · [原画](assets/) · [素材一覧](assets/index.json) · [歌唱タイミング](timing/voice.json) · [サンプル音声のタイミング](timing/sample.json)

公開版は紙の粒子をコードで生成し、システムフォントを使用します。日本語歌詞の全文、音源、原作映像は含まれません。[追加素材の読み込み方](docs/inputs.md)をご覧ください。紙質や書体により完成映像との差が生じます。

作詞・作曲 **john**、歌唱 **初音ミク**。非公式の二次創作です。[コード MIT](LICENSE) · [画像と権利表記](NOTICE.md)

---

<p align="center"><a href="https://github.com/RepressedAlliance/Opus5.5-MeltDown">炉心融解</a>　／　<a href="https://github.com/RepressedAlliance/Fable5.2-Kokoro">ココロ</a>　／　<a href="https://github.com/RepressedAlliance/CurlewCornice-YoungGirlA">少女A</a>　／　<a href="https://github.com/RepressedAlliance/CurlewCornice-LostOnesWeeping">ロストワンの号哭</a></p>
