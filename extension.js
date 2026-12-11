// @ts-check
'use strict';

const vscode = require('vscode');

const CONFIG_SECTION = 'markdownInlineYellow';

const DEFAULTS = Object.freeze({
	enabled: true,
	color: '#f5d278',
	background: '#252526',
	fontSize: '92%',
	fontWeight: ''
});

const COLOR_RE = /^[#a-zA-Z0-9(),.%\s/_-]+$/;
const SIZE_RE = /^[0-9.]+(%|px|em|rem)$/;
const WEIGHT_RE = /^(normal|bold|bolder|lighter|inherit|[1-9]00)$/;

/**
 * Validate and trim a CSS setting value to prevent CSS/HTML injection.
 * @param {unknown} value
 * @param {RegExp} allowedPattern
 * @returns {string}
 */
function sanitize(value, allowedPattern) {
	if (typeof value !== 'string') {
		return '';
	}
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > 64 || /url\s*\(|expression\s*\(/i.test(trimmed)) {
		return '';
	}
	return allowedPattern.test(trimmed) ? trimmed : '';
}

function buildStyleTag() {
	const cfg = vscode.workspace.getConfiguration(CONFIG_SECTION, null);
	if (!cfg.get('enabled', DEFAULTS.enabled)) {
		return '';
	}

	const color = sanitize(cfg.get('color', DEFAULTS.color), COLOR_RE);
	const background = sanitize(cfg.get('background', DEFAULTS.background), COLOR_RE);
	const fontSize = sanitize(cfg.get('fontSize', DEFAULTS.fontSize), SIZE_RE);
	const fontWeight = sanitize(cfg.get('fontWeight', DEFAULTS.fontWeight), WEIGHT_RE);

	const decls = [];
	if (color) decls.push(`color: ${color};`);
	if (background) decls.push(`background-color: ${background};`);
	if (fontSize) decls.push(`font-size: ${fontSize};`);
	if (fontWeight) decls.push(`font-weight: ${fontWeight};`);

	if (decls.length === 0) {
		return '';
	}

	const bodyRule = decls.join(' ');
	const linkReset = color
		? `
.vscode-dark .github-markdown-body:not([data-color-mode="light"]) a code,
.github-markdown-body[data-color-mode="dark"] a code,
body.vscode-dark:not(:has(.github-markdown-body[data-color-mode="light"])) a code {
	color: inherit;
}
@media (prefers-color-scheme: dark) {
	.github-markdown-body[data-color-mode="system"] a code {
		color: inherit;
	}
}`
		: '';

	const boldPreserve =
		fontWeight &&
		fontWeight !== 'bold' &&
		fontWeight !== '700' &&
		fontWeight !== '800' &&
		fontWeight !== '900' &&
		fontWeight !== 'inherit'
			? `
.vscode-dark .github-markdown-body:not([data-color-mode="light"]) strong code,
.github-markdown-body[data-color-mode="dark"] strong code,
body.vscode-dark:not(:has(.github-markdown-body[data-color-mode="light"])) strong code {
	font-weight: 700;
}
@media (prefers-color-scheme: dark) {
	.github-markdown-body[data-color-mode="system"] strong code {
		font-weight: 700;
	}
}`
			: '';

	return `<style id="md-inline-yellow-style">
.vscode-dark .github-markdown-body:not([data-color-mode="light"]) :not(pre) > code,
.github-markdown-body[data-color-mode="dark"] :not(pre) > code,
body.vscode-dark:not(:has(.github-markdown-body[data-color-mode="light"])) :not(pre) > code {
	${bodyRule}
}
@media (prefers-color-scheme: dark) {
	.github-markdown-body[data-color-mode="system"] :not(pre) > code {
		${bodyRule}
	}
}${linkReset}${boldPreserve}
</style>`;
}

/**
 * @param {vscode.ExtensionContext} ctx
 */
exports.activate = function (ctx) {
	ctx.subscriptions.push(
		vscode.workspace.onDidChangeConfiguration(e => {
			if (e.affectsConfiguration(CONFIG_SECTION)) {
				vscode.commands.executeCommand('markdown.preview.refresh');
			}
		})
	);

	return {
		/**
		 * @param {any} md
		 */
		extendMarkdownIt(md) {
			const render = md.renderer.render;
			md.renderer.render = (...args) => {
				const html = render.apply(md.renderer, args);
				const styleTag = buildStyleTag();
				return styleTag ? `${html}\n${styleTag}` : html;
			};
			return md;
		}
	};
};

exports._test = { DEFAULTS, sanitize, buildStyleTag };
