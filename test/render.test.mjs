// Smoke test for the render pipeline: `npm test`
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import esbuild from 'esbuild';
import { samples } from './samples.mjs';

const outfile = join(mkdtempSync(join(tmpdir(), 'wavedrom-')), 'renderer.cjs');
await esbuild.build({
    entryPoints: ['src/renderer.ts'], bundle: true, format: 'cjs', platform: 'node', outfile, logLevel: 'warning'
});
const { render, toSvg, SKIN_NAMES } = createRequire(import.meta.url)(outfile);

const opts = { skin: 'default', transparent: false };
const idsOf = svg => [...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);

assert.deepEqual([...SKIN_NAMES].sort(), ['dark', 'default', 'lowkey', 'narrow', 'narrower', 'narrowerer']);

for (const [name, text] of Object.entries(samples)) {
    const res = render(text, opts);
    assert.equal(res.error, null, name);
    const svg = toSvg(res);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), name);
    assert.ok(!/NaN|[\uE000-\uE002]/.test(svg), name + ': broken value in output');

    // every reference resolves inside the same SVG, every id is referenced
    const ids = idsOf(svg);
    const refs = new Set([...svg.matchAll(/(?:href="#|url\(#)([^")]+)/g)].map(m => m[1]));
    assert.equal(new Set(ids).size, ids.length, name + ': duplicate id');
    assert.deepEqual([...refs].sort(), [...ids].sort(), name + ': dangling or unused id');

    // styles never leak: each selector carries the scope class
    for (const [, css] of svg.matchAll(/<style[^>]*>(.*?)<\/style>/gs)) {
        for (const [, sel] of css.matchAll(/([^{}]+)\{/g)) {
            sel.split(',').forEach(s => assert.match(s, /\.wds-[a-z]+/, name + ': unscoped selector ' + s));
        }
    }

    // a second instance of the same diagram shares no id with the first
    const again = idsOf(toSvg(render(text, opts)));
    assert.ok(again.every(id => !ids.includes(id)), name + ': ids reused across instances');
}

// cache: same input -> same result object
assert.equal(render(samples.basic, opts), render(samples.basic, opts));

// default skin option applies only when the diagram does not choose one
assert.match(toSvg(render(samples.basic, { skin: 'dark', transparent: false })), /wds-dark/);
assert.match(toSvg(render(samples.skinNarrow, { skin: 'dark', transparent: false })), /wds-narrow/);
assert.match(toSvg(render(samples.basic, { skin: 'dark', transparent: true })), /stroke:none;fill:none/);

// errors are reported, not thrown
for (const bad of ['', '{signal:', '[1,2]', '{foo: 1}', '{signal: [{wave: 5}]}', '{reg: 3}', '{assign: 1}']) {
    const res = render(bad, opts);
    assert.ok(res.error === null || typeof res.error === 'string');
    assert.ok(res.error !== null || toSvg(res).startsWith('<svg'), JSON.stringify(bad));
}

// script-capable input does not reach the output
const evil = toSvg(render(`{signal:[{name:['tspan',{onclick:'alert(1)'},['script','alert(1)'],'x'],wave:'01'}]}`, opts));
assert.ok(!/onclick|<script/.test(evil));

console.log(`ok - ${Object.keys(samples).length} samples`);
