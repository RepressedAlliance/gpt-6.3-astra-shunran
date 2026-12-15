# 本地输入 · Local inputs · 追加素材

`npm ci` → `npm start` → `npm run clip`

默认可直接输出无声画面。以下文件仅在本机读取，均已排除在 Git 跟踪范围外。使用有权使用的素材。

All inputs are optional and ignored by Git. Use only material you have permission to use.

下記はすべて任意です。利用許諾のある素材を手元に用意してください。

| 文件 / File | 作用 / Purpose / 用途 |
|---|---|
| `local/song.wav` | 从第 0 帧对齐的音轨 · Song starting at frame zero · フレーム 0 に合わせた音源 |
| `local/type.otf` | 可选日文字体 · Optional Japanese font · 日本語書体 |
| `local/lyrics.json` | 自备日文词组 · Your text keyed by cue · キューごとのテキスト |
| `local/reference.mp4` | 原版画面供本地取样 · Local reference for print layers · 印刷レイヤー用の原作映像 |

## 字幕 · Lettering · 文字

根据 [voice.json](../timing/voice.json) 的键填写。每个词组的长度与其 `at` 数组的元素数相同，使用 UTF-16 计数。省略的项留白。下例是测试文字。

Use one UTF-16 code unit per entry in the cue’s `at` array. Missing keys stay blank. The example is dummy text.

各キーの `at` 配列の長さに合わせます。単位は UTF-16 です。省略した項目は空白になります。以下はテスト用です。

```json
{
  "a0": "一二三四五六七",
  "q8": "一二三四"
}
```

## 纸纹与印字 · Paper and ink · 紙と印字

```sh
npm run ink
npm run frame -- 524
```

输入需与原版剪辑一致，1280 × 720，24000/1001 fps。命令将 [26 个取样位置](../src/plates.json) 的画面裁到中央 1016 × 720，写入 `local/ink/`。取样层在部分镜头优先于自备文字。若需恢复默认纸纹，可在本地将 `local/ink/ready` 改名。其他矢量字仍需自备文本。

The reference needs the same edit, 1280 × 720 at 24000/1001 fps. The command extracts 26 center crops into `local/ink/`. Sampled lettering takes precedence in those shots. Rename the `ready` marker to disable the samples. Other text layers still use the supplied phrases.

原作と同じ編集の 1280 × 720、24000/1001 fps の映像から中央の 1016 × 720 を 26 枚切り出します。該当カットではこの印字が優先されます。`local/ink/ready` の名前を変更すると標準の紙に戻ります。ほかの文字レイヤーには別途テキストが必要です。
