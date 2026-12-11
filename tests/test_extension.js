'use strict';

const assert = require('assert');
const fs = require('fs');
const Module = require('module');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

let mockCfg = {};
let refreshCount = 0;
let configChangeListener = null;

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
	if (request === 'vscode') {
		return {
			workspace: {
				getConfiguration(section) {
					assert.strictEqual(section, 'markdownInlineYellow');
					return {
						get(key, fallback) {
							return Object.prototype.hasOwnProperty.call(mockCfg, key)
								? mockCfg[key]
								: fallback;
						}
					};
				},
				onDidChangeConfiguration(cb) {
					configChangeListener = cb;
					return { dispose() {} };
				}
			},
			commands: {
				executeCommand(cmd) {
					if (cmd === 'markdown.preview.refresh') {
						refreshCount += 1;
					}
				}
			}
		};
	}
	return origLoad.apply(this, arguments);
};

const ext = require(path.join(REPO_ROOT, 'extension.js'));
const api = ext.activate({ subscriptions: [] });

function renderWith(cfg, inputHtml = '<p><code>inline</code></p><pre><code>block</code></pre>') {
	mockCfg = cfg;
	const md = { renderer: { render: () => inputHtml } };
	api.extendMarkdownIt(md);
	return md.renderer.render();
}

// 1. Package defaults stay strictly aligned with extension.js DEFAULTS
const props = pkg.contributes.configuration.properties;
assert.strictEqual(props['markdownInlineYellow.enabled'].default, ext._test.DEFAULTS.enabled);
assert.strictEqual(props['markdownInlineYellow.color'].default, ext._test.DEFAULTS.color);
assert.strictEqual(props['markdownInlineYellow.background'].default, ext._test.DEFAULTS.background);
assert.strictEqual(props['markdownInlineYellow.fontSize'].default, ext._test.DEFAULTS.fontSize);
assert.strictEqual(props['markdownInlineYellow.fontWeight'].default, ext._test.DEFAULTS.fontWeight);

// 2. Default render emits warm-gold color, charcoal pill bg, 92% font size, and strict :not(pre) > code scope
{
	const out = renderWith({});
	assert.ok(out.includes('<style id="md-inline-yellow-style">'), 'style tag missing');
	assert.ok(out.includes(':not(pre) > code'), 'must strictly scope inline code via :not(pre) > code');
	assert.ok(out.includes('color: #f5d278;'), 'default color missing');
	assert.ok(out.includes('background-color: #252526;'), 'default background missing');
	assert.ok(out.includes('font-size: 92%;'), 'default font size missing');
	assert.ok(!out.includes('font-weight:'), 'empty fontWeight should not emit font-weight');
	assert.ok(out.includes('a code {'), 'link color preservation rule missing');
	assert.ok(!out.includes('strong code {'), 'bold override not needed when fontWeight is empty');
}

// 3. Custom settings (including Antigravity #caaf76, empty bg/size, custom fontWeight=500)
{
	const out = renderWith({
		enabled: true,
		color: '#caaf76',
		background: '',
		fontSize: '',
		fontWeight: '500'
	});
	assert.ok(out.includes('color: #caaf76;'));
	assert.ok(!out.includes('background-color:'));
	assert.ok(!out.includes('font-size:'));
	assert.ok(out.includes('font-weight: 500;'));
	assert.ok(out.includes('strong code {'), 'bold preservation rule must activate for fontWeight=500');
}

// 4. Master toggle off returns raw HTML untouched
{
	const sample = '<p><code>foo</code></p>';
	const out = renderWith({ enabled: false }, sample);
	assert.strictEqual(out, sample);
}

// 5. Sanitization rejects malicious / malformed CSS payloads
{
	const sample = '<p><code>foo</code></p>';
	const out = renderWith(
		{
			enabled: true,
			color: 'red;}</style><script>alert(1)</script>',
			background: 'url(javascript:alert(1))',
			fontSize: '14px; color: red',
			fontWeight: '999'
		},
		sample
	);
	assert.strictEqual(out, sample, 'all invalid values must be rejected');
}

// 6. Configuration change listener triggers markdown.preview.refresh only for our section
{
	assert.ok(typeof configChangeListener === 'function');
	const before = refreshCount;
	configChangeListener({ affectsConfiguration: s => s === 'otherSection' });
	assert.strictEqual(refreshCount, before);
	configChangeListener({ affectsConfiguration: s => s === 'markdownInlineYellow' });
	assert.strictEqual(refreshCount, before + 1);
}

// 7. Color settings expose native VS Code color-hex picker in settings.json while allowing ""
for (const key of ['markdownInlineYellow.color', 'markdownInlineYellow.background']) {
	const schema = props[key];
	assert.strictEqual(schema.type, 'string', `${key} must keep top-level type=string for Settings UI`);
	assert.ok(Array.isArray(schema.anyOf), `${key} must define anyOf`);
	assert.ok(
		schema.anyOf.some(item => item.format === 'color-hex'),
		`${key} must declare format=color-hex for native settings.json color picker`
	);
	assert.ok(
		schema.anyOf.some(item => Array.isArray(item.enum) && item.enum.includes('')),
		`${key} must allow empty string "" without schema warnings`
	);
}

// 8. CHANGELOG contains the current package.json version
{
	const changelog = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
	assert.ok(
		changelog.includes(`## [${pkg.version}]`),
		`CHANGELOG.md must include heading ## [${pkg.version}]`
	);
}

console.log(`PASS: all 8 test suites succeeded for ${pkg.publisher}.${pkg.name}@${pkg.version}`);
