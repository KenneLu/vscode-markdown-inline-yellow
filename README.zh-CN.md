# vscode-markdown-inline-yellow

[English](README.md) | **简体中文**

一个轻量、零依赖的 VS Code 扩展，为深色模式下的 Markdown 预览提供**可自定义暖黄色行内代码（`` `code` ``）高亮**——完全不碰多行代码块，也不修改第三方样式插件。

## 为什么做这个插件？

搭配 [Markdown Preview Github Styling](https://marketplace.visualstudio.com/items?itemName=bierner.markdown-preview-github-styles)（`dark` / `dark_dimmed` / `dark_high_contrast`）阅读长文档时，行内代码默认继承正文灰白/纯白色（`code { color: inherit; }`），和普通文字混在一起不够醒目。

本插件以最小侵入方式解决该痛点：

- **独立共存、不改第三方源码**：与 `bierner.markdown-preview-github-styles` 及 VS Code 原生 Markdown 预览无缝叠加，对方升级不会被覆盖。
- **严格隔离代码块**：选择器严格限定 `:not(pre) > code`，多行代码块（`<pre><code>`，无论带语言语法高亮还是纯文本 `text`）**100% 不受影响**。
- **保留链接与加粗语义**：超链接内的 `<a><code>` 保持链接蓝色；调整字重时 `<strong><code>` 依然保留加粗层次。
- **`settings.json` 实时微调 + 跨设备同步**：支持自定义文字色、胶囊底色、字号、字重，修改后按 `Ctrl+S` 立即刷新预览，并跟随 VS Code Settings Sync 跨设备同步。
- **100% 离线构建与安装**：零外部依赖，自带纯 Python 标准库打包脚本，无需 `npm install` 或 `vsce`。

## 安装方式

### 方式一：直接从 Releases 下载 `.vsix`（推荐）

1. 前往 [Releases](https://github.com/KenneLu/vscode-markdown-inline-yellow/releases/latest) 下载 `kennelu.markdown-inline-yellow-<version>.vsix`。
2. 在 VS Code 扩展面板右上角点 `...` → **从 VSIX 安装...**，或命令行执行：
   ```bash
   code --install-extension ./kennelu.markdown-inline-yellow-1.0.0.vsix
   ```
   > **Remote SSH 用户注意**：如本机与远端都需使用，在本地窗口与 SSH 远端窗口各安装一次同一 `.vsix` 即可。

### 方式二：从源码本地离线打包

仅需 **Python 3.8+**（无需安装 npm / vsce）：

```bash
git clone https://github.com/KenneLu/vscode-markdown-inline-yellow.git
cd vscode-markdown-inline-yellow
python3 scripts/build_vsix.py --verify
```

构建产物输出在 `dist/`：

- `dist/kennelu.markdown-inline-yellow-1.0.0.vsix`
- `dist/kennelu.markdown-inline-yellow-1.0.0.vsix.sha256`

## 配置项（`settings.json`）

所有配置项在 `settings.json` 保存（`Ctrl+S`）后**立即刷新预览**。在 `settings.json` 文本视图中，`markdownInlineYellow.color` 和 `markdownInlineYellow.background` 的色值左侧会自动显示**实时色块**，点击即可呼出 VS Code 原生调色板（填写 `""` 留空同样合法，无校验警告）：

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `markdownInlineYellow.enabled` | `true` | 总开关（设为 `false` 立即恢复主题原样） |
| `markdownInlineYellow.color` | `"#f5d278"` | 深色模式行内代码文字色（填 `""` 沿用主题默认） |
| `markdownInlineYellow.background` | `"#252526"` | 深色模式行内代码胶囊底色（消除冷蓝底对黄色的中和；填 `""` 沿用原装底色） |
| `markdownInlineYellow.fontSize` | `"92%"` | 行内代码字号（比 GitHub 默认 `85%` 更清晰；填 `""` 沿用默认） |
| `markdownInlineYellow.fontWeight` | `""` | 行内代码字重（留空继承普通/加粗；填 `"500"` 可让常规行内代码更饱满） |

### `settings.json` 常用配置模板（注释切换即可）

```jsonc
	"//":
	[
		"Markdown Inline Code Yellow Highlight 自定义高亮插件"
	],
	"markdownInlineYellow.enabled": true,                           // 总开关（false 立刻还原原样）
	// 行内代码文字颜色（每次仅取消注释其中一行，Ctrl+S 保存即实时刷新预览）
	// "markdownInlineYellow.color": "#ebc97a",                     // 亮暖金黄（偏柔和）
	"markdownInlineYellow.color": "#f5d278",                        // 明亮暖金（默认，更醒目）
	// "markdownInlineYellow.color": "#ffd866",                     // 高亮琥珀黄（Monokai 风格）
	// "markdownInlineYellow.color": "#caaf76",                     // Antigravity 原始色值（偏柔和）

	// 行内代码胶囊底色（消除蓝灰底对黄色的中和；填 "" 则沿用主题原装底色）
	"markdownInlineYellow.background": "#252526",                   // 中性深炭灰（贴近 Antigravity）
	// "markdownInlineYellow.background": "",                       // 沿用 GitHub 主题原装底色

	// 行内代码字号与字重（填 "" 则沿用主题原装）
	"markdownInlineYellow.fontSize": "92%",                         // 比原装 85% 更清晰饱满
	"markdownInlineYellow.fontWeight": "",                          // 留空保留普通/加粗层次；填 "500" 可让常规行内代码更亮
```

## 测试与自动发版

```bash
# 运行离线单测（需 Node.js）
node tests/test_extension.js

# 打包并校验 VSIX 完整性
python3 scripts/build_vsix.py --verify
```

推送版本标签（如 `git tag v1.0.0 && git push origin v1.0.0`）会自动触发 [`.github/workflows/release.yml`](.github/workflows/release.yml)，运行单测、构建 `.vsix` 与 `.sha256` 并自动发布到 GitHub Releases。

## 许可证

[MIT](LICENSE)
