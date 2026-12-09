import JSON5 from 'json5';
import renderAny from '../node_modules/wavedrom/lib/render-any.js';
import stringify from '../node_modules/onml/stringify.js';
import skinDefault from 'wavedrom/skins/default.js';
import skinNarrow from 'wavedrom/skins/narrow.js';
import skinNarrower from 'wavedrom/skins/narrower.js';
import skinNarrowerer from 'wavedrom/skins/narrowerer.js';
import skinLowkey from 'wavedrom/skins/lowkey.js';
import skinDark from 'wavedrom/skins/dark.js';

type Onml = unknown[];
type Attrs = Record<string, unknown>;

const RAW_SKINS: Record<string, Onml> = {
    ...skinDefault, ...skinNarrow, ...skinNarrower, ...skinNarrowerer, ...skinLowkey, ...skinDark
};

export const SKIN_NAMES = Object.keys(RAW_SKINS);

const ID = '\uE000';
const STYLE_SLOT = '\uE001';
const DEFS_SLOT = '\uE002';
const PRIVATE_RE = /[\uE000-\uE002]/g;

const URL_REF_RE = /url\(#([^)]+)\)/g;

export interface RenderOptions {
    skin: string;
    transparent: boolean;
}

export interface RenderResult {
    parts: string[] | null;
    kind: 'signal' | 'assign' | 'reg' | null;
    error: string | null;
}

const scopedCssCache = new Map<string, string>();

function scopeCss(css: string, scope: string): string {
    const key = scope + '\n' + css;
    let res = scopedCssCache.get(key);
    if (res === undefined) {
        const scopeSelector = (sel: string) => {
            sel = sel.trim();
            const scoped = sel.replace(/\.[\w-]+/, m => m + '.' + scope);
            return scoped !== sel ? scoped : '.' + scope + ' ' + sel;
        };
        res = css.replace(/([^{}]+)\{([^{}]*)\}/g, (_m, sel: string, body: string) =>
            sel.split(',').map(scopeSelector).join(',') + '{' + body + '}');
        scopedCssCache.set(key, res);
    }
    return res;
}

const isAttrs = (o: unknown): o is Attrs =>
    o !== null && typeof o === 'object' && !Array.isArray(o);

const isNode = (o: unknown): o is Onml => Array.isArray(o);

const asText = (o: unknown): string =>
    typeof o === 'string' ? o : typeof o === 'number' ? String(o) : '';

function collectRefs(node: Onml, refs: Set<string>): void {
    for (let i = 1; i < node.length; i++) {
        const e = node[i];
        if (isNode(e)) {
            collectRefs(e, refs);
        } else if (i === 1 && isAttrs(e)) {
            for (const key in e) {
                const val = e[key];
                if (typeof val !== 'string') { continue; }
                if (key === 'xlink:href' || key === 'href') {
                    if (val.charCodeAt(0) === 35) { refs.add(val.slice(1)); }
                } else if (val.indexOf('url(#') !== -1) {
                    URL_REF_RE.lastIndex = 0;
                    let m;
                    while ((m = URL_REF_RE.exec(val)) !== null) { refs.add(m[1]); }
                }
            }
        }
    }
}

function rewrite(node: Onml, refs: Set<string> | null, scope: string): void {
    const isStyle = node[0] === 'style';
    for (let i = 1; i < node.length; i++) {
        const e = node[i];
        if (isNode(e)) {
            rewrite(e, refs, scope);
        } else if (i === 1 && isAttrs(e)) {
            for (const key in e) {
                const val = e[key];
                if (key === 'id') {
                    if (refs === null || refs.has(asText(val))) {
                        e.id = ID + asText(val);
                    } else {
                        delete e.id;
                    }
                } else if (key === 'class') {
                    e.class = (isNode(val) ? val.join(' ') : asText(val)) + ' ' + scope;
                } else if (typeof val === 'string') {
                    if (key === 'xlink:href' || key === 'href') {
                        if (val.charCodeAt(0) === 35) { e[key] = '#' + ID + val.slice(1); }
                    } else if (val.indexOf('url(#') !== -1) {
                        e[key] = val.replace(/url\(#/g, 'url(#' + ID);
                    }
                }
            }
        } else if (isStyle && typeof e === 'string') {
            node[i] = scopeCss(e, scope);
        }
    }
}

interface SkinPack {
    stub: Onml;
    scope: string;
    css: string;
    defs: Map<string, string>;
}

const packs = new Map<string, SkinPack>();

function getPack(name: string): SkinPack {
    let pack = packs.get(name);
    if (pack === undefined) {
        const skin = RAW_SKINS[name];
        const scope = 'wavedrom-skin-' + name;
        const defs = new Map<string, string>();
        const style = skin[2];
        const src = isNode(skin[3]) ? skin[3] : [];
        for (let i = 1; i < src.length; i++) {
            const def = src[i];
            if (!isNode(def) || !isAttrs(def[1]) || def[1].id === undefined) { continue; }
            const id = asText(def[1].id);
            const copy = JSON.parse(JSON.stringify(def)) as Onml;
            rewrite(copy, null, scope);
            defs.set(id, stringify(copy));
        }
        pack = {
            stub: [skin[0], skin[1], ['style', STYLE_SLOT], ['defs', src[1]], ['g']],
            scope,
            css: scopeCss(isNode(style) ? asText(style[2]) : '', scope),
            defs
        };
        packs.set(name, pack);
    }
    return pack;
}

function parse(text: string): unknown {
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return JSON5.parse<unknown>(text);
    }
}

function fail(error: string): RenderResult {
    return { parts: null, kind: null, error };
}

function renderUncached(text: string, opts: RenderOptions): RenderResult {
    text = text.replace(PRIVATE_RE, '');
    if (text.trim() === '') {
        return fail('Empty WaveDrom block');
    }

    let source: unknown;
    try {
        source = parse(text);
    } catch (e) {
        return fail('WaveJSON syntax error: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (!isAttrs(source)) {
        return fail('WaveJSON must be an object');
    }

    const kind = source.signal ? 'signal' : source.assign ? 'assign' : source.reg ? 'reg' : null;
    if (kind === null) {
        return fail('WaveJSON needs one of: "signal", "assign" or "reg"');
    }

    try {
        let skinName = '';
        let waveSkin: Record<string, Onml> = {};
        if (kind === 'signal') {
            const wanted = isAttrs(source.config) ? source.config.skin : undefined;
            skinName = (typeof wanted === 'string' && RAW_SKINS[wanted]) ? wanted
                : RAW_SKINS[opts.skin] ? opts.skin : 'default';
            source.config = Object.assign({}, source.config, { skin: skinName });
            waveSkin = { [skinName]: getPack(skinName).stub };
        }

        const tree = renderAny(0, source, waveSkin, false, false);
        const root = tree[1];
        if (tree[0] !== 'svg' || !isAttrs(root)) {
            return fail('WaveDrom produced no diagram');
        }

        const scope = 'wavedrom-skin-' + (kind === 'signal' ? skinName : kind);
        root.class = 'WaveDrom wavedrom-' + kind;

        if (kind === 'signal') {
            tree[3] = ['defs', DEFS_SLOT];
            if (opts.transparent) {
                const body = tree[tree.length - 1];
                const bg = isNode(body) ? body[2] : undefined;
                if (isNode(bg) && bg[0] === 'rect' && isAttrs(bg[1])) {
                    bg[1].style = 'stroke:none;fill:none';
                }
            }
        }

        const refs = new Set<string>();
        collectRefs(tree, refs);
        rewrite(tree, refs, scope);

        let svg = stringify(tree);
        if (kind === 'signal') {
            const pack = getPack(skinName);
            let defs = '';
            refs.forEach(id => {
                const d = pack.defs.get(id);
                if (d !== undefined) { defs += d; }
            });
            svg = svg.replace(STYLE_SLOT, () => pack.css).replace(DEFS_SLOT, () => defs);
        }
        return { parts: svg.split(ID), kind, error: null };
    } catch (e) {
        return fail('WaveDrom render error: ' + (e instanceof Error ? e.message : String(e)));
    }
}

const CACHE_LIMIT = 256;
const cache = new Map<string, RenderResult>();

export function render(text: string, opts: RenderOptions): RenderResult {
    const key = opts.skin + (opts.transparent ? '\u0001' : '\u0002') + text;
    let res = cache.get(key);
    if (res !== undefined) {
        cache.delete(key);
    } else {
        res = renderUncached(text, opts);
        if (cache.size >= CACHE_LIMIT) {
            cache.delete(cache.keys().next().value as string);
        }
    }
    cache.set(key, res);
    return res;
}

let instance = 0;

export function toSvg(res: RenderResult): string {
    return res.parts === null ? '' : res.parts.join('wavedrom-' + (instance++).toString(36) + '-');
}

export function clearCache(): void {
    cache.clear();
}
