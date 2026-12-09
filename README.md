# WaveDrom Diagrams

Render [WaveDrom](https://wavedrom.com) diagrams from `wavedrom` code blocks in Obsidian:
timing diagrams (`signal`), logic circuits (`assign`) and register / bit-field layouts (`reg`).

## Usage

````markdown
```wavedrom
{ signal: [
  { name: "clk",  wave: "p.....|..." },
  { name: "Data", wave: "x.345x|=.x", data: ["head", "body", "tail", "data"] },
  { name: "Req",  wave: "0.1..0|1.0" },
  {},
  { name: "Ack",  wave: "1.....|01." }
]}
```
````

Diagrams render in reading view and live preview. The syntax is plain WaveJSON, so examples from the
[WaveDrom tutorial](https://wavedrom.com/tutorial.html) can be pasted as they are. Unquoted keys,
single quotes, comments and trailing commas are accepted.

````markdown
```wavedrom
{ reg: [
  { name: "IPO",   bits: 8, attr: "RO" },
  { bits: 7 },
  { name: "BRK",   bits: 5, attr: "RW", type: 4 },
  { name: "CPK",   bits: 1 },
  { name: "Clear", bits: 3, type: 5 },
  { bits: 8 }
]}
```

```wavedrom
{ assign: [
  ["out", ["|", ["&", ["~", "a"], "b"], ["&", ["~", "b"], "a"]]]
]}
```
````

Right-click a diagram to copy it as SVG or PNG.

## Supported features

Layout is done by the official WaveDrom engine (v3.11), so diagrams look the same as in WaveDrom.

- **signal**: all wave characters (`p P n N h l H L 0 1 x z = 2-9 u d . |`), `data`, `period`, `phase`,
  groups (nested arrays), `node` and `edge` arrows with labels, `over` / `under`, piecewise (`pw`) waves,
  `head` / `foot` (`text`, `tick`, `tock`, `every`), rich text via `tspan`,
  `config` (`hscale`, `skin`, `marks`, `hbounds`)
- **skins**: `default`, `narrow`, `narrower`, `narrowerer`, `lowkey`, `dark`
- **assign**: logic gate schematics
- **reg**: bit-field diagrams with all `config` options

One difference from the WaveDrom editor: the source is parsed as data (JSON5) and is never executed as
JavaScript. Sources that contain function calls or expressions are not supported.

## Settings

| Setting | Description |
| --- | --- |
| Default skin | Skin for timing diagrams that do not set `config.skin`. `Auto` picks `default` or `dark` to match the current theme. |
| Transparent background | Remove the solid background of timing diagrams. |
| Fit to note width | Shrink wide diagrams to the note width. When off, wide diagrams scroll horizontally. |
| Invert register and logic diagrams in dark themes | `reg` and `assign` diagrams have no dark skin, so their colors are inverted in dark themes. |
| Alignment | Center or left. |

## Performance

Most of the cost of a WaveDrom diagram is building a large SVG and having the browser construct its DOM.
This plugin keeps the official engine for layout and reduces the work around it:

- **Precompiled skins**: the roughly 220 symbols of a skin are converted to SVG markup once. The engine
  only receives a small stub skin instead of copying and serializing the whole skin for every diagram.
- **Symbol pruning**: only the symbols a diagram references are emitted. Typical output shrinks from
  47-59 KB to 5-21 KB.
- **Cache**: Obsidian calls code block processors repeatedly while editing and scrolling. An unchanged
  source is not rendered again.
- **Synchronous rendering**: no worker and no lazy loading, so the layout does not jump.
- **Isolation**: ids are unique per diagram and the skin CSS is scoped, so several diagrams and skins can
  share a note without affecting each other or the Obsidian theme.

Measurements for an 8-lane diagram with groups, averaged over 200 runs:

| | WaveDrom | This plugin, first render | This plugin, cached |
| --- | --- | --- | --- |
| SVG generation (Node 22) | 1.83 ms | 0.71 ms | 0.007 ms |

The output of the 27 test samples was compared against upstream WaveDrom in Chromium and is pixel-identical.

## Compatibility

This plugin registers the `wavedrom` code block language. Disable other plugins that handle the same
language to avoid conflicts.

## Installation

Download `main.js`, `manifest.json` and `styles.css` from the
[latest release](https://github.com/ezbysm/obsidian-wavedrom/releases/latest), copy them into
`.obsidian/plugins/wavedrom-diagrams/` inside your vault, then enable the plugin under
**Settings → Community plugins**.

## Development

```sh
npm install
npm run build
npm run lint
npm test
```

Run the **Release** workflow from the Actions tab, or push a tag that matches the version in `manifest.json`
(for example `1.0.0`), to create a GitHub release with the plugin files.

## Privacy

The plugin works offline. It makes no network requests, collects no data and only reads the code blocks
it renders. It writes to the system clipboard only when you choose **Copy diagram as SVG** or
**Copy diagram as PNG** from a diagram's context menu, and it never reads the clipboard.

## License

MIT. The bundle includes [WaveDrom](https://github.com/wavedrom/wavedrom),
[logidrom](https://github.com/drom/logidrom), [bit-field](https://github.com/wavedrom/bitfield),
[onml](https://github.com/drom/onml), [tspan](https://github.com/drom/tspan) and
[JSON5](https://github.com/json5/json5), all MIT licensed. Their license texts are in
[THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
