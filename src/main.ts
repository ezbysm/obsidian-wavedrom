import {
    App, MarkdownPostProcessorContext, MarkdownRenderChild, Menu, Notice, Plugin,
    PluginSettingTab, Setting
} from 'obsidian';
import { render, toSvg, clearCache, RenderOptions, SKIN_NAMES } from './renderer';

interface WaveDromSettings {
    /** 'auto' follows the Obsidian theme, otherwise a WaveDrom skin name. */
    skin: string;
    transparent: boolean;
    fitWidth: boolean;
    invertInDark: boolean;
    align: 'left' | 'center';
}

const DEFAULT_SETTINGS: WaveDromSettings = {
    skin: 'auto',
    transparent: false,
    fitWidth: true,
    invertInDark: true,
    align: 'center'
};

const isDark = () => document.body.classList.contains('theme-dark');

class Diagram extends MarkdownRenderChild {
    constructor(private plugin: WaveDromPlugin, el: HTMLElement, private source: string) {
        super(el);
    }

    onload(): void {
        this.plugin.diagrams.add(this);
    }

    onunload(): void {
        this.plugin.diagrams.delete(this);
    }

    draw(): void {
        const { plugin, containerEl: el } = this;
        const s = plugin.settings;
        const res = render(this.source, plugin.renderOptions);

        el.className = 'wavedrom-diagram'
            + (s.fitWidth ? ' wd-fit' : '')
            + (s.invertInDark ? ' wd-invert' : '')
            + (s.align === 'left' ? ' wd-left' : '');

        if (res.error !== null) {
            const pre = el.ownerDocument.createElement('pre');
            pre.className = 'wavedrom-error';
            pre.textContent = res.error;
            el.replaceChildren(pre);
            return;
        }
        // Markup comes from the WaveDrom engine, which sanitizes its output.
        el.replaceChildren(el.ownerDocument.createRange().createContextualFragment(toSvg(res)));
    }
}

export default class WaveDromPlugin extends Plugin {
    settings: WaveDromSettings = DEFAULT_SETTINGS;
    renderOptions: RenderOptions = { skin: 'default', transparent: false };
    diagrams = new Set<Diagram>();

    async onload(): Promise<void> {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
        this.updateRenderOptions();

        this.registerMarkdownCodeBlockProcessor('wavedrom',
            (source: string, el: HTMLElement, ctx: MarkdownPostProcessorContext) => {
                const diagram = new Diagram(this, el, source);
                diagram.draw();
                ctx.addChild(diagram);
                el.addEventListener('contextmenu', evt => this.showMenu(evt, el));
            });

        // 'auto' skin follows light/dark theme switches
        this.registerEvent(this.app.workspace.on('css-change', () => {
            if (this.updateRenderOptions()) {
                this.redrawAll();
            }
        }));

        this.addSettingTab(new WaveDromSettingTab(this.app, this));
    }

    onunload(): void {
        clearCache();
    }

    /** @returns true when the options changed */
    updateRenderOptions(): boolean {
        const s = this.settings;
        const skin = s.skin === 'auto' ? (isDark() ? 'dark' : 'default') : s.skin;
        const prev = this.renderOptions;
        this.renderOptions = { skin, transparent: s.transparent };
        return prev.skin !== skin || prev.transparent !== s.transparent;
    }

    redrawAll(): void {
        this.diagrams.forEach(d => d.draw());
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
        this.updateRenderOptions();
        this.redrawAll();
    }

    private showMenu(evt: MouseEvent, el: HTMLElement): void {
        const svg = el.querySelector('svg');
        if (svg === null) { return; }
        evt.preventDefault();
        const menu = new Menu();
        menu.addItem(item => item.setTitle('Copy diagram as SVG').setIcon('code')
            .onClick(() => copy(() => navigator.clipboard.writeText(serialize(svg)))));
        menu.addItem(item => item.setTitle('Copy diagram as PNG').setIcon('image')
            .onClick(() => copy(async () => {
                const blob = await toPng(svg);
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            })));
        menu.showAtMouseEvent(evt);
    }
}

async function copy(action: () => Promise<void>): Promise<void> {
    try {
        await action();
        new Notice('WaveDrom diagram copied');
    } catch (e) {
        new Notice('WaveDrom copy failed: ' + (e as Error).message);
    }
}

function serialize(svg: SVGElement): string {
    return new XMLSerializer().serializeToString(svg);
}

function toPng(svg: SVGSVGElement, scale = 2): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const width = svg.width.baseVal.value;
        const height = svg.height.baseVal.value;
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(width * scale);
            canvas.height = Math.ceil(height * scale);
            const ctx = canvas.getContext('2d');
            if (ctx === null) { reject(new Error('no canvas')); return; }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
        };
        img.onerror = () => reject(new Error('SVG could not be rasterized'));
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(serialize(svg));
    });
}

class WaveDromSettingTab extends PluginSettingTab {
    constructor(app: App, private plugin: WaveDromPlugin) {
        super(app, plugin);
    }

    display(): void {
        const { containerEl, plugin } = this;
        const s = plugin.settings;
        containerEl.empty();

        const toggle = (name: string, desc: string, key: 'transparent' | 'fitWidth' | 'invertInDark') =>
            new Setting(containerEl).setName(name).setDesc(desc)
                .addToggle(t => t.setValue(s[key]).onChange(async v => {
                    s[key] = v;
                    await plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Default skin')
            .setDesc('Skin for timing diagrams that do not set config.skin. '
                + '"Auto" uses "default" in light themes and "dark" in dark themes.')
            .addDropdown(d => {
                d.addOption('auto', 'Auto (follow theme)');
                SKIN_NAMES.forEach(n => d.addOption(n, n));
                d.setValue(s.skin).onChange(async v => {
                    s.skin = v;
                    await plugin.saveSettings();
                });
            });

        toggle('Transparent background',
            'Drop the solid background of timing diagrams.', 'transparent');
        toggle('Fit to note width',
            'Shrink wide diagrams to the note width instead of scrolling horizontally.', 'fitWidth');
        toggle('Invert register and logic diagrams in dark themes',
            'reg and assign diagrams have no dark skin; invert their colors when a dark theme is active.',
            'invertInDark');

        new Setting(containerEl)
            .setName('Alignment')
            .addDropdown(d => d
                .addOption('center', 'Center')
                .addOption('left', 'Left')
                .setValue(s.align)
                .onChange(async v => {
                    s.align = v as WaveDromSettings['align'];
                    await plugin.saveSettings();
                }));
    }
}
