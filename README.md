# vscode-markdown-inline-yellow

**English** | [简体中文](README.zh-CN.md)

A lightweight, zero-dependency VS Code extension that adds customizable warm-yellow highlighting to inline `` `code` `` in dark-mode Markdown Preview — without touching fenced code blocks or modifying third-party styling extensions.

## Why This Extension?

When using [Markdown Preview Github Styling](https://marketplace.visualstudio.com/items?itemName=bierner.markdown-preview-github-styles) (`dark`, `dark_dimmed`, `dark_high_contrast`), inline `` `code` `` inherits plain white/gray body text color (`code { color: inherit; }`), making inline identifiers blend into paragraphs.

This extension solves that cleanly:

- **Non-invasive**: Runs alongside `bierner.markdown-preview-github-styles` (and native VS Code Markdown Preview) without editing any third-party extension files.
- **Strict DOM isolation**: Uses `:not(pre) > code` so multi-line fenced/indented code blocks (`<pre><code>`, both syntax-highlighted and plain `text`) are **never affected**.
- **Link & bold aware**: Preserves hyperlink color for `<a><code>` and bold weight for `<strong><code>`.
- **Live-customizable via `settings.json`**: Tweak text color, pill background, font size, and font weight in `settings.json` — changes refresh immediately on `Ctrl+S` and sync across devices via VS Code Settings Sync.
- **100% offline & zero-dependency**: Pure CommonJS extension + standard-library Python VSIX packager. No `npm install` or `vsce` needed to build.

## Installation

### Option 1: Download Prebuilt `.vsix` from Releases (Recommended)

1. Go to [Releases](https://github.com/KenneLu/vscode-markdown-inline-yellow/releases/latest) and download `kennelu.markdown-inline-yellow-<version>.vsix`.
2. Install via VS Code UI (**Extensions** → `...` → **Install from VSIX...**) or CLI:
   ```bash
   code --install-extension ./kennelu.markdown-inline-yellow-1.1.0.vsix
   ```
   > **Remote SSH users**: Install the same `.vsix` on both your local VS Code (for local files) and your SSH remote window (for remote workspaces).

### Option 2: Build `.vsix` Locally from Source (Offline)

Requires only **Python 3.8+** (no Node/npm build tools needed):

```bash
git clone https://github.com/KenneLu/vscode-markdown-inline-yellow.git
cd vscode-markdown-inline-yellow
python3 scripts/build_vsix.py --verify
```

The package and its checksum are written to `dist/`:

- `dist/kennelu.markdown-inline-yellow-1.1.0.vsix`
- `dist/kennelu.markdown-inline-yellow-1.1.0.vsix.sha256`

## Configuration (`settings.json`)

All settings take effect immediately on save (`Ctrl+S`). In `settings.json`, `markdownInlineYellow.color` and `markdownInlineYellow.background` display an inline color swatch — click it to open VS Code's native interactive Color Picker (empty string `""` is also accepted without schema warnings):

| Setting | Default | Description |
|---|---|---|
| `markdownInlineYellow.enabled` | `true` | Master toggle (`false` disables all injected styles immediately). |
| `markdownInlineYellow.color` | `"#f5d278"` | Inline code text color in dark mode (`""` keeps theme default). |
| `markdownInlineYellow.background` | `"#252526"` | Neutral dark pill background (`""` keeps theme default). |
| `markdownInlineYellow.fontSize` | `"92%"` | Inline code font size (`""` keeps GitHub Styling default `85%`). |
| `markdownInlineYellow.fontWeight` | `""` | Optional weight such as `"500"` (`""` inherits normal/bold). |

### Example `settings.json` Snippet

```jsonc
	// Markdown Inline Code Yellow Highlight (uncomment one color preset and press Ctrl+S)
	"markdownInlineYellow.enabled": true,
	// "markdownInlineYellow.color": "#ebc97a",       // Soft warm gold
	"markdownInlineYellow.color": "#f5d278",          // Bright warm gold (default)
	// "markdownInlineYellow.color": "#ffd866",       // Vivid amber (Monokai style)
	// "markdownInlineYellow.color": "#caaf76",       // Muted Antigravity original tone

	"markdownInlineYellow.background": "#252526",     // Neutral charcoal (set "" to keep theme default)
	"markdownInlineYellow.fontSize": "92%",           // Crisper than default 85%
	"markdownInlineYellow.fontWeight": "",            // Set "500" for slightly heavier regular strokes
```

## Development & Release

```bash
# Run offline unit tests (requires Node.js)
node tests/test_extension.js

# Build & verify reproducible VSIX
python3 scripts/build_vsix.py --verify
```

Pushing a version tag (`v*`, e.g., `git tag v1.1.0 && git push origin v1.1.0`) triggers [`.github/workflows/release.yml`](.github/workflows/release.yml), which runs all tests, packages the deterministic `.vsix` + `.sha256`, and publishes a GitHub Release automatically.

## License

[MIT](LICENSE)
