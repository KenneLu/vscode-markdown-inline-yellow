# Changelog

All notable changes to `vscode-markdown-inline-yellow` are documented in this file.

## [1.1.0] - 2026-12-11

### Added
- Native VS Code `color-hex` picker swatches in `settings.json` for `markdownInlineYellow.color` and `markdownInlineYellow.background`, while allowing empty string `""` without JSON Schema warnings.
- Unit test coverage for `color-hex` schema + empty-string compatibility.

## [1.0.0] - 2026-12-11

### Added
- Initial baseline of `vscode-markdown-inline-yellow` (`kennelu.markdown-inline-yellow`).
- Live-customizable `settings.json` options (`markdownInlineYellow.enabled`, `color`, `background`, `fontSize`, `fontWeight`) with automatic `markdown.preview.refresh` on save.
- Strict `:not(pre) > code` dark-mode isolation so fenced/indented `<pre><code>` blocks are never affected; preserves hyperlink color (`a code`) and bold weight (`strong code`).
- Default bright warm-gold `#f5d278` + neutral charcoal pill `#252526` + `92%` font size, with `#ebc97a`, `#ffd866`, and Antigravity `#caaf76` presets.
- Zero-dependency deterministic Python VSIX packager (`scripts/build_vsix.py`), offline Node.js unit tests (`tests/test_extension.js`), and GitHub Actions CI + tag-based Release workflows.
- Bilingual documentation (`README.md` + `README.zh-CN.md`) and MIT license.
