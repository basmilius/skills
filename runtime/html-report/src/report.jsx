/*
 * The building blocks of a report, on @adecore/ui and @adecore/charts. Rendered to HTML when the report is built and
 * hydrated in the browser, so nothing here may touch the DOM outside an effect.
 */
import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useRef, useState } from 'react';
import i18next from 'i18next';
import { Banner, CopyButton, PanelHeader, Pill, SegmentBar as AdecoreSegmentBar, Segmented, Separator } from '@adecore/ui';
import { ProviderLogo as AdecoreProviderLogo } from '@adecore/agents-react/providers';
import { formatNumber, formatPercent, setFormatSource } from '@adecore/ui/format';
import { Chart, CHARTS_NAMESPACE, CHARTS_RESOURCES } from '@adecore/charts';
import {
    Check as CheckIcon,
    CircleAlert,
    CircleDot,
    FileCode,
    GitCommitHorizontal,
    GitMerge,
    GitPullRequest,
    GitPullRequestClosed,
    GitPullRequestDraft,
    Info,
    Monitor,
    Moon,
    Sparkles,
    Sun,
    TriangleAlert,
    X
} from 'lucide-react';
import { hasIcon, pascalCase, staticIcon } from './icons.jsx';
import { PROVIDER_LOGOS } from './providers.js';

export { Chart, createChart, Heatmap, SeriesLegend, Sparkline, Timeline, useChart } from '@adecore/charts';
export { Banner, CopyButton, Kbd, KeyCap, Keys, KeyValueList, Meter, MiddleTruncate, Pill, Segmented, Separator, Tabs, Tooltip, Wipe } from '@adecore/ui';
export {
    formatBytes,
    formatDay,
    formatDayWithYear,
    formatDecimal,
    formatDuration,
    formatMoney,
    formatNumber,
    formatPercent,
    formatRounded
} from '@adecore/ui/format';

/* Language */

/* Whole locales, the same on every machine, so the build and the browser write numbers and dates alike. */
const REGIONS = { nl: 'nl-NL', en: 'en-US' };

export const i18n = i18next.createInstance();

i18n.init({
    lng: 'nl',
    fallbackLng: 'en',
    resources: Object.fromEntries(Object.entries(CHARTS_RESOURCES).map(([language, words]) => [language, { [CHARTS_NAMESPACE]: words }])),
    interpolation: { escapeValue: false },
    initAsync: false
});

/* Numbers, dates and chart axes follow the language of the report. */
export const formatSource = {
    language: () => i18n.language,
    region: () => REGIONS[i18n.language] ?? 'en-US',
    subscribe(onChange) {
        i18n.on('languageChanged', onChange);

        return () => i18n.off('languageChanged', onChange);
    }
};

/* At once, not only through `UIProvider`: a report formats its numbers while its elements are created, before anything renders. */
setFormatSource(formatSource);

const listOf = (words, and) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words.at(-1)}`);

const WORDS = {
    nl: {
        contents: 'Op deze pagina',
        theme: 'Thema',
        system: 'Systeem',
        light: 'Licht',
        dark: 'Donker',
        values: 'Waarden',
        writtenBy: 'Geschreven door',
        model: 'Model',
        provider: 'Provider',
        built: 'Gebouwd',
        doneWhen: 'Klaar als',
        checks: { done: 'Gedaan', failed: 'Mislukt', skipped: 'Overgeslagen' },
        states: { done: 'Klaar', review: 'Na te kijken', active: 'Bezig', blocked: 'Geblokkeerd', planned: 'Gepland', skipped: 'Niet nu' },
        progress: (done, total) => `${done} van ${total} klaar`,
        before: 'Voor',
        after: 'Na',
        unchanged: 'Gelijk',
        withinNoise: 'Binnen ruis',
        value: 'Waarde',
        effort: 'Werk',
        fix: 'Oplossing.',
        advice: 'Advies',
        blocks: 'Wacht hierop.',
        answerHint: 'Kies hierboven, of antwoord met nummer en letter, zoals',
        yourAnswer: 'Jouw antwoord:',
        copyAnswer: 'Kopieer antwoord',
        order: 'Volgorde',
        maybe: 'Twijfel',
        ready: 'Kan nu',
        waitsFor: (numbers) => `Na ${listOf(numbers, 'en')}`,
        skippedPhases: (count) => `${count} bewust niet`,
        enlarge: 'Vergroot',
        open: 'Openen',
        total: 'Totaal',
        marks: { yes: 'Ja', partial: 'Deels', no: 'Nee', unknown: 'Onbekend' },
        pulls: { open: 'Open', merged: 'Gemerged', closed: 'Gesloten', draft: 'Concept' }
    },
    en: {
        contents: 'On this page',
        theme: 'Theme',
        system: 'System',
        light: 'Light',
        dark: 'Dark',
        values: 'Values',
        writtenBy: 'Written by',
        model: 'Model',
        provider: 'Provider',
        built: 'Built',
        doneWhen: 'Done when',
        checks: { done: 'Done', failed: 'Failed', skipped: 'Skipped' },
        states: { done: 'Done', review: 'In review', active: 'In progress', blocked: 'Blocked', planned: 'Planned', skipped: 'Not now' },
        progress: (done, total) => `${done} of ${total} done`,
        before: 'Before',
        after: 'After',
        unchanged: 'Unchanged',
        withinNoise: 'Within noise',
        value: 'Value',
        effort: 'Effort',
        fix: 'Fix.',
        advice: 'Advice',
        blocks: 'Waits for this.',
        answerHint: 'Pick above, or answer with a number and a letter, such as',
        yourAnswer: 'Your answer:',
        copyAnswer: 'Copy answer',
        order: 'Order',
        maybe: 'In doubt',
        ready: 'Can start',
        waitsFor: (numbers) => `After ${listOf(numbers, 'and')}`,
        skippedPhases: (count) => `${count} left out on purpose`,
        enlarge: 'Enlarge',
        open: 'Open',
        total: 'Total',
        marks: { yes: 'Yes', partial: 'Partly', no: 'No', unknown: 'Unknown' },
        pulls: { open: 'Open', merged: 'Merged', closed: 'Closed', draft: 'Draft' }
    }
};

const wordsOf = (lang) => WORDS[lang] ?? WORDS.en;

/* Brand color */

const toLinear = (channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
const toGamma = (channel) => (channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055);

function hexToRgb(hex) {
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());

    if (match === null) {
        return null;
    }

    const digits = match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join('') : match[1];

    return [0, 2, 4].map((offset) => parseInt(digits.slice(offset, offset + 2), 16) / 255);
}

function rgbToOklch([r, g, b]) {
    const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), Math.atan2(bb, a)];
}

function oklchToRgb([lightness, chroma, hue]) {
    const a = chroma * Math.cos(hue);
    const b = chroma * Math.sin(hue);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

    return [
        toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
    ];
}

/* Lowers the chroma until the color fits in sRGB, so the hue survives a lightness the brand never had. */
function fit(lightness, chroma, hue) {
    for (let step = chroma; step > 0; step -= 0.005) {
        const rgb = oklchToRgb([lightness, step, hue]);

        if (rgb.every((channel) => channel >= -0.0001 && channel <= 1.0001)) {
            return rgb;
        }
    }

    return oklchToRgb([lightness, 0, hue]);
}

const channels = (rgb) => rgb.map((channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255)).join(' ');

/* Pins the lightness per theme, so any brand color keeps its contrast: dark enough for white text in light mode, light enough to read on the dark ground. */
function accentTokens(color) {
    const [lightness, chroma, hue] = rgbToOklch(hexToRgb(color) ?? hexToRgb('#155dfc'));
    const light = channels(fit(Math.min(Math.max(lightness, 0.38), 0.55), chroma, hue));
    const dark = channels(fit(Math.max(lightness, 0.72), chroma, hue));

    return [
        `:root, [data-theme="light"] { --accent: rgb(${light}); --accent-rgb: ${light}; --accent-text: #ffffff; }`,
        `[data-theme="dark"] { --accent: rgb(${dark}); --accent-rgb: ${dark}; --accent-text: #0d0d10; }`
    ].join('\n');
}

/* A logo file often sets only `width` and `height`; without a `viewBox` it would not scale down to the mark. */
function scalableSvg(svg) {
    if (/\sviewBox=/.test(svg)) {
        return svg;
    }

    const width = /\swidth="([\d.]+)"/.exec(svg)?.[1];
    const height = /\sheight="([\d.]+)"/.exec(svg)?.[1];

    return width === undefined || height === undefined ? svg : svg.replace('<svg', `<svg viewBox="0 0 ${width} ${height}"`);
}

function BrandMark({ name, icon: given }) {
    /* A logo file the build read, by the path the report names it with. */
    const icon = globalThis.__HTML_REPORT_ASSETS__?.[given] ?? given;

    /* A file saved by an editor often opens with an XML declaration or a comment before the `<svg>`. */
    const svg = typeof icon === 'string' ? icon.replace(/^\s*(<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|\s)*/i, '') : '';

    if (svg.startsWith('<svg')) {
        return <span className="report-mark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: scalableSvg(svg) }} />;
    }

    if (typeof icon === 'string' && /^(data:|https?:|\.{0,2}\/)/.test(icon)) {
        return <img className="report-mark" src={icon} alt="" />;
    }

    if (typeof icon === 'string' && icon.length > 1 && hasIcon(pascalCase(icon))) {
        const Icon = staticIcon(pascalCase(icon));

        return (
            <span className="report-mark report-mark-icon" aria-hidden="true">
                <Icon />
            </span>
        );
    }

    /* Without a logo or an icon, the first letter on the accent stands in for one. */
    return (
        <span className="report-mark report-mark-letter" aria-hidden="true">
            {(icon ?? name.charAt(0)).toUpperCase()}
        </span>
    );
}

/* Theme */

const storageKey = () => `html-report-theme:${location.pathname}`;

/* A host that embeds the report, such as a chat, sets `--background` to the color behind the frame. */
function hostBackground() {
    const value = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();

    return value === '' ? null : value;
}

function isDarkColor(color) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;

    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

function readPreference() {
    try {
        const stored = localStorage.getItem(storageKey());

        return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
        return 'system';
    }
}

function applyTheme(preference) {
    const root = document.documentElement;
    const host = preference === 'system' ? hostBackground() : null;
    const dark = preference === 'system' ? (host === null ? matchMedia('(prefers-color-scheme: dark)').matches : isDarkColor(host)) : preference === 'dark';

    root.dataset.theme = dark ? 'dark' : 'light';
    root.toggleAttribute('data-host-background', host !== null);
}

/* Starts at `system` on the server and in the first render alike, and reads the stored choice once hydrated. */
function useTheme() {
    const [preference, setPreference] = useState(null);
    const current = preference ?? 'system';

    useEffect(() => {
        if (preference === null) {
            setPreference(readPreference());

            return;
        }

        const media = matchMedia('(prefers-color-scheme: dark)');
        const update = () => applyTheme(preference);
        const onMessage = (event) => {
            if (event.data?.method === 'ui/notifications/host-context-changed') {
                requestAnimationFrame(update);
            }
        };
        const beforePrint = () => {
            document.documentElement.dataset.theme = 'light';
            document.documentElement.removeAttribute('data-host-background');
        };

        update();
        media.addEventListener('change', update);
        window.addEventListener('message', onMessage);
        window.addEventListener('beforeprint', beforePrint);
        window.addEventListener('afterprint', update);

        return () => {
            media.removeEventListener('change', update);
            window.removeEventListener('message', onMessage);
            window.removeEventListener('beforeprint', beforePrint);
            window.removeEventListener('afterprint', update);
        };
    }, [preference]);

    const choose = (next) => {
        try {
            localStorage.setItem(storageKey(), next);
        } catch {
            // Storage is off in a sandboxed frame; the choice then lasts until reload.
        }

        setPreference(next);
    };

    return [current, choose];
}

/* Model */

const PROVIDERS = [
    [/claude|anthropic/i, 'Anthropic'],
    [/gpt|codex|openai|\bo[1-9]\b/i, 'OpenAI'],
    [/gemini|gemma|google/i, 'Google'],
    [/mistral|codestral|devstral/i, 'Mistral AI'],
    [/deepseek/i, 'DeepSeek'],
    [/qwen/i, 'Alibaba'],
    [/kimi|moonshot/i, 'Moonshot AI'],
    [/llama|meta/i, 'Meta'],
    [/grok|xai/i, 'xAI'],
    [/copilot/i, 'GitHub']
];

const providerOf = (model) => PROVIDERS.find(([pattern]) => pattern.test(model))?.[1];

/* The providers whose mark adecore draws, by the id it knows them under. */
const ADECORE_PROVIDERS = { Anthropic: 'claude', OpenAI: 'codex', xAI: 'grok', GitHub: 'copilot' };

function ProviderLogo({ provider }) {
    const path = PROVIDER_LOGOS[provider];

    if (ADECORE_PROVIDERS[provider] !== undefined) {
        return <AdecoreProviderLogo provider={ADECORE_PROVIDERS[provider]} size={16} className="report-provider-logo" />;
    }

    if (path === undefined) {
        return <Sparkles className="report-provider-logo" aria-hidden="true" />;
    }

    return (
        <svg className="report-provider-logo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={path} />
        </svg>
    );
}

/* When the report was built, written by the build in the language of the report, so the server and the browser show the same text. */
const builtAt = () => globalThis.__HTML_REPORT_BUILT__;

/** The model that wrote the report, its provider and when the report was built. */
function ModelDetails({ model, provider, words }) {
    const company = provider ?? providerOf(model);
    const built = builtAt();

    return (
        <details className="report-model">
            <summary>
                <ProviderLogo provider={company} />
                <span>
                    <small>{words.writtenBy}</small>
                    {model}
                </span>
            </summary>
            <dl>
                <dt>{words.model}</dt>
                <dd>{model}</dd>
                {company !== undefined && (
                    <>
                        <dt>{words.provider}</dt>
                        <dd>{company}</dd>
                    </>
                )}
                {built !== undefined && (
                    <>
                        <dt>{words.built}</dt>
                        <dd>{built}</dd>
                    </>
                )}
            </dl>
        </details>
    );
}

/* Report */

const ReportContext = createContext({ layout: 'narrow', lang: 'nl' });

export const useLayout = () => useContext(ReportContext).layout;

function Contents({ headings, label }) {
    const [current, setCurrent] = useState(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.find((entry) => entry.isIntersecting);

                if (visible !== undefined) {
                    setCurrent(visible.target.id);
                }
            },
            { rootMargin: '0px 0px -70% 0px' }
        );

        for (const heading of headings) {
            const element = document.getElementById(heading.id);

            if (element !== null) {
                observer.observe(element);
            }
        }

        return () => observer.disconnect();
    }, [headings]);

    if (headings.length < 2) {
        return null;
    }

    const active = current ?? headings[0].id;

    return (
        <nav className="report-toc" aria-label={label}>
            <b>{label}</b>
            {headings.map((heading) => (
                <a key={heading.id} href={`#${heading.id}`} aria-current={heading.id === active ? 'location' : undefined}>
                    {heading.label}
                </a>
            ))}
        </nav>
    );
}

/*
 * Puts every `<table>` the report writes in a frame that scrolls sideways, so a wide table never widens the page on
 * a phone. Charts are left alone: their children are parts, and some take a function. A single child stays single,
 * since a component such as `Tooltip` takes exactly one element.
 */
function withScrollingTables(node) {
    if (Array.isArray(node)) {
        return Children.map(node, withScrollingTables);
    }

    if (!isValidElement(node)) {
        return node;
    }

    if (node.type === 'table') {
        return <div className="report-table">{node}</div>;
    }

    if (node.type === Chart.Root || node.props.children === undefined || typeof node.props.children === 'function') {
        return node;
    }

    return cloneElement(node, { children: withScrollingTables(node.props.children) });
}

/**
 * The page: header with the brand and the model that wrote the report, title, meta line, theme switch and contents
 * on the right. `brand` is `{ name, color, icon }`; `icon` is a Lucide name, inline SVG markup or an image URL.
 * `repos` holds the addresses `Ref` links to, by a short name.
 */
export function Report({ title, kind, meta, model, provider, layout = 'narrow', lang = 'nl', brand = {}, repos, children }) {
    const name = brand.name ?? 'Report';
    const words = wordsOf(lang);
    const [preference, setPreference] = useTheme();
    const [headings, setHeadings] = useState([]);
    const content = useRef(null);

    if (i18n.language !== lang) {
        i18n.changeLanguage(lang);
    }

    useEffect(() => {
        const found = [...content.current.querySelectorAll('h2[id]')].map((element) => ({
            id: element.id,
            label: element.dataset.toc ?? element.textContent
        }));

        setHeadings(found);
    }, [children]);

    const themes = [
        { id: 'system', label: words.system, icon: Monitor },
        { id: 'light', label: words.light, icon: Sun },
        { id: 'dark', label: words.dark, icon: Moon }
    ];

    return (
        <ReportContext.Provider value={{ layout, lang, repos }}>
            <style>{accentTokens(brand.color)}</style>
            <PanelHeader className="report-toolbar">
                <BrandMark name={name} icon={brand.icon} />
                <strong>{name}</strong>
                {kind !== undefined && (
                    <>
                        <Separator />
                        <span>{kind}</span>
                    </>
                )}
                <span className="report-toolbar-end">
                    <Segmented value={preference} onValueChange={setPreference} options={themes} label={words.theme} size="sm" iconOnly className="report-theme" />
                </span>
            </PanelHeader>
            <div className={`report report-${layout}`}>
                <main ref={content} className="report-main">
                    <h1 className="report-title">{title}</h1>
                    {meta !== undefined && <p className="report-meta">{meta}</p>}
                    {withScrollingTables(children)}
                    {model !== undefined && (
                        <footer className="report-footer">
                            <ModelDetails model={model} provider={provider} words={words} />
                        </footer>
                    )}
                </main>
                <aside className="report-side">
                    <Contents headings={headings} label={words.contents} />
                    {model !== undefined && <ModelDetails model={model} provider={provider} words={words} />}
                </aside>
            </div>
        </ReportContext.Provider>
    );
}

/* Blocks */

const PILL_TONES = { ok: 'idle', warn: 'needsYou', error: 'error', muted: 'muted', accent: 'accent' };
const CALLOUT_ICONS = { neutral: Info, attention: TriangleAlert, error: CircleAlert };

const slug = (text) =>
    String(text)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

const linesOf = (text) =>
    String(text)
        .replace(/^\n|\n\s*$/g, '')
        .split('\n');

/* Extensions and short names onto the grammar names of Shiki; a name not in here is used as given. */
const LANGUAGES = {
    bash: 'shellscript',
    cjs: 'javascript',
    cts: 'typescript',
    js: 'javascript',
    mjs: 'javascript',
    mts: 'typescript',
    rs: 'rust',
    sh: 'shellscript',
    ts: 'typescript',
    yml: 'yaml',
    zsh: 'shellscript'
};

/** The grammar of a code block: its `lang`, or else the extension of its `file` without a `:line` suffix. */
const languageOf = (lang, file) => {
    if (lang !== undefined) {
        return LANGUAGES[lang] ?? lang;
    }

    const name = String(file ?? '')
        .replace(/:[\d-]+$/, '')
        .split('/')
        .pop();

    if (/^\.env(\.|$)/.test(name)) {
        return 'dotenv';
    }

    const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();

    return extension === undefined ? undefined : (LANGUAGES[extension] ?? extension);
};

/* FNV-1a, so the build and the browser find the tokens of a block under the same short key. */
const hashOf = (text) => {
    let hash = 0x811c9dc5;

    for (let i = 0; i < text.length; i++) {
        hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    }

    return (hash >>> 0).toString(36);
};

let highlighter = null;

/** Set by the build only: turns a language and code into lines of `[text, light, dark]` tokens, or null. */
export function setHighlighter(highlight) {
    highlighter = highlight;
}

/** The tokens of a block: highlighted during the build, then read from what the build wrote into the report. */
const tokensOf = (language, code) => {
    if (language === undefined) {
        return null;
    }

    const store = (globalThis.__HTML_REPORT_CODE__ ??= {});
    const key = `${language}:${hashOf(code)}`;

    if (!(key in store) && highlighter !== null) {
        store[key] = highlighter(language, code);
    }

    return store[key] ?? null;
};

const Tokens = ({ tokens }) =>
    tokens.map(([text, light, dark], index) =>
        light === undefined ? (
            text
        ) : (
            <span key={index} className="report-token" style={{ '--code-light': light, '--code-dark': dark }}>
                {text}
            </span>
        )
    );

/** A section with an `h2` that shows up in the contents. `aside` goes in the margin of a wide report, under the section in a narrow one. */
export function Section({ title, id, toc, aside, children }) {
    const layout = useLayout();
    const body = (
        <div className="report-section-body">
            <h2 id={id ?? slug(title)} data-toc={toc}>
                {title}
            </h2>
            {children}
        </div>
    );

    if (layout === 'wide') {
        return (
            <section className="report-section report-row">
                {body}
                <aside className="report-aside">{aside}</aside>
            </section>
        );
    }

    return (
        <section className="report-section">
            {body}
            {aside !== undefined && <aside className="report-aside">{aside}</aside>}
        </section>
    );
}

/** The opening conclusion, in a larger size. */
export function Lead({ aside, children }) {
    const layout = useLayout();
    const lead = <div className="report-lead">{children}</div>;

    if (layout === 'wide' && aside !== undefined) {
        return (
            <div className="report-row">
                {lead}
                <aside className="report-aside report-aside-lead">{aside}</aside>
            </div>
        );
    }

    return lead;
}

export function Intro({ children }) {
    return <p className="report-intro">{children}</p>;
}

export function Figures({ children }) {
    return <div className="report-figures">{children}</div>;
}

/** A key number. `trend` ("good" or "bad") colors the `delta`. */
export function Figure({ value, label, delta, trend }) {
    return (
        <div className="report-figure">
            <b>{value}</b>
            <span>
                {label}
                {delta !== undefined && <span className={trend === undefined ? undefined : `report-${trend}`}> {delta}</span>}
            </span>
        </div>
    );
}

/** A label with a tone: ok, warn, error, muted or accent. */
export function Status({ tone = 'muted', children }) {
    return (
        <Pill tone={PILL_TONES[tone] ?? 'muted'} size="sm">
            {children}
        </Pill>
    );
}

export function Rows({ children }) {
    return <ul className="report-rows">{children}</ul>;
}

/** A finding, risk or item: a bold title, something on the right (`end`), details under it. */
export function Row({ title, end, children }) {
    return (
        <li className="report-row-item">
            <div className="report-row-head">
                <strong>{title}</strong>
                {end !== undefined && <span className="report-row-end">{end}</span>}
            </div>
            {children !== undefined && <div className="report-row-body">{children}</div>}
        </li>
    );
}

/** A surface of its own, for the one thing that has to stand apart: a decision, an open question. */
export function Card({ title, children }) {
    return (
        <div className="report-card">
            {title !== undefined && <h3>{title}</h3>}
            {children}
        </div>
    );
}

/** A one-line message with an icon; `tone` is neutral, attention or error. */
export function Callout({ tone = 'neutral', children }) {
    return <Banner icon={CALLOUT_ICONS[tone]} tone={tone} message={children} placement="inline" className="report-callout" />;
}

export function Steps({ children }) {
    return <ol className="report-steps">{children}</ol>;
}

/** An action; `done` says when it counts as finished, after a "Done when" in the report's language. */
export function Step({ title, done, children }) {
    const words = wordsOf(useContext(ReportContext).lang);

    return (
        <li>
            <strong>{title}</strong>
            {done !== undefined && (
                <span className="report-muted">
                    {' '}
                    <span className="report-done">{words.doneWhen}</span> {done}
                </span>
            )}
            {children}
        </li>
    );
}

export function Checks({ children }) {
    return <ul className="report-checks">{children}</ul>;
}

/** A checked item; `status` is done, failed or skipped, also spelled out for a screen reader. */
export function Check({ status = 'done', children }) {
    const words = wordsOf(useContext(ReportContext).lang);

    return (
        <li data-status={status}>
            <span className="report-sr">{words.checks[status] ?? status}: </span>
            {children}
        </li>
    );
}

/* In the order a bar fills; `skipped` stays out of the bar and the count. */
const PROGRESS_STATES = ['done', 'review', 'active', 'blocked', 'planned'];

function progressOf(items) {
    for (const item of items) {
        if (item.state !== 'skipped' && !PROGRESS_STATES.includes(item.state)) {
            throw new Error(`Progress: "${item.label}" has the unknown state "${item.state}"; use ${PROGRESS_STATES.join(', ')} or skipped.`);
        }
    }

    return PROGRESS_STATES.map((state) => ({ state, items: items.filter((item) => item.state === state) })).filter((group) => group.items.length > 0);
}

/**
 * Progress per part, one block per item, colored by its state: done, review, active, blocked, planned or skipped.
 * Each of `parts` is `{ title, items, note }`, each item `{ label, state, note }`. `labels` renames states.
 */
export function Progress({ parts, labels }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const labelOf = (state) => labels?.[state] ?? words.states[state];
    const totals = progressOf(parts.flatMap((part) => part.items));

    return (
        <div className="report-progress">
            <ul className="report-legend">
                {totals.map(({ state, items }) => (
                    <li key={state} data-state={state}>
                        {labelOf(state)} <b>{items.length}</b>
                    </li>
                ))}
            </ul>
            <ul className="report-rows">
                {parts.map((part, index) => {
                    const groups = progressOf(part.items);
                    const counted = groups.flatMap((group) => group.items);
                    const skipped = part.items.filter((item) => item.state === 'skipped');
                    const done = counted.filter((item) => item.state === 'done').length;
                    const spoken = groups.map((group) => `${group.items.length} ${labelOf(group.state).toLowerCase()}`).join(', ');

                    return (
                        <li key={index} className="report-row-item">
                            <div className="report-row-head">
                                <strong>{part.title}</strong>
                                <span className="report-progress-count">{words.progress(done, counted.length)}</span>
                            </div>
                            <div className="report-blocks" role="img" aria-label={spoken} data-dense={counted.length > 40 ? '' : undefined}>
                                {counted.map((item, itemIndex) => (
                                    <i key={itemIndex} data-state={item.state} title={`${item.label}: ${labelOf(item.state)}`} />
                                ))}
                            </div>
                            {part.note !== undefined && <div className="report-row-body">{part.note}</div>}
                            <Details title={spoken === '' ? labelOf('skipped') : spoken}>
                                <ul className="report-progress-items">
                                    {[...counted, ...skipped].map((item, itemIndex) => (
                                        <li key={itemIndex} data-state={item.state}>
                                            <span>{item.label}</span> <small>{labelOf(item.state)}</small>
                                            {item.note !== undefined && <div>{item.note}</div>}
                                        </li>
                                    ))}
                                </ul>
                            </Details>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/* What changed, as a percentage and a trend; no trend when the values are equal or differ no more than `noise`. */
function changeOf({ before, after, noise = 0 }, better) {
    if (Math.abs(after - before) <= noise) {
        return { percent: null, trend: undefined };
    }

    const percent = before === 0 ? null : ((after - before) / Math.abs(before)) * 100;

    return {
        percent: percent === null || Math.abs(percent) < 10 ? percent : Math.round(percent),
        trend: after < before === (better === 'lower') ? 'good' : 'bad'
    };
}

/**
 * Two bars per measurement, before and after, each with its value. Each item is `{ label, before, after, note }`, and
 * may set its own `format`, `better` (lower or higher) and `noise`, the difference that still counts as none. A pair
 * scales to its own largest value, or with `shared` to the largest of all.
 */
export function Compare({ items, format = String, better = 'lower', shared = false, beforeLabel, afterLabel, label }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const largest = Math.max(0, ...items.flatMap((item) => [item.before, item.after]));

    return (
        <ul className="report-compare" aria-label={label}>
            {items.map((item, index) => {
                const top = shared ? largest : Math.max(item.before, item.after);
                const write = item.format ?? format;
                const { percent, trend } = changeOf(item, item.better ?? better);

                const bars = [
                    { name: beforeLabel ?? words.before, value: item.before, tone: 'before' },
                    { name: afterLabel ?? words.after, value: item.after, tone: trend ?? 'same' }
                ];

                return (
                    <li key={index}>
                        <div className="report-compare-label">
                            <span>
                                {item.label}
                                {item.note !== undefined && <small>{item.note}</small>}
                            </span>
                            {trend === undefined ? (
                                <span className="report-muted">{item.before === item.after ? words.unchanged : words.withinNoise}</span>
                            ) : (
                                percent !== null && <span className={`report-${trend}`}>{`${percent > 0 ? '+' : ''}${formatPercent(percent)}`}</span>
                            )}
                        </div>
                        <dl>
                            {bars.map((bar) => (
                                <div key={bar.tone}>
                                    <dt>{bar.name}</dt>
                                    <dd>
                                        <i data-tone={bar.tone} style={{ width: `${top > 0 ? Math.max(0, (bar.value / top) * 100) : 0}%` }} />
                                    </dd>
                                    <dd>{write(bar.value)}</dd>
                                </div>
                            ))}
                        </dl>
                    </li>
                );
            })}
        </ul>
    );
}

const EFFORTS = ['XS', 'S', 'M', 'L', 'XL'];

/* Highest value first, then the least effort; what has neither keeps its place at the end. */
function byWorth(left, right) {
    const effortOf = (finding) => (EFFORTS.includes(finding.props.effort) ? EFFORTS.indexOf(finding.props.effort) : EFFORTS.length);

    return (right.props.value ?? 0) - (left.props.value ?? 0) || effortOf(left) - effortOf(right);
}

/** Findings, the most worthwhile first whatever order they are written in. */
export function Findings({ children }) {
    return <ul className="report-rows">{Children.toArray(children).filter(isValidElement).sort(byWorth)}</ul>;
}

/**
 * A finding: `value` from 1 to 5, `effort` as XS, S, M, L or XL, `end` for more labels. `children` say what is wrong,
 * `fix` what solves it, `where` the places in the code, one or a list, as text or as a `Ref`.
 */
export function Finding({ title, value, effort, end, fix, where, children }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const places = where === undefined ? [] : [where].flat();

    return (
        <li className="report-row-item report-finding">
            <div className="report-row-head">
                <strong>{title}</strong>
                <span className="report-row-end">
                    {end}
                    {value !== undefined && <Status tone={value >= 4 ? 'accent' : 'muted'}>{`${words.value} ${value}`}</Status>}
                    {effort !== undefined && <Status>{`${words.effort} ${effort}`}</Status>}
                </span>
            </div>
            <div className="report-row-body">
                {children}
                {fix !== undefined && (
                    <div className="report-fix">
                        <b>{words.fix}</b> {fix}
                    </div>
                )}
                {places.length > 0 && (
                    <div className="report-where">
                        {places.map((place, index) => (
                            isValidElement(place) ? <span key={index}>{place}</span> : <code key={index}>{place}</code>
                        ))}
                    </div>
                )}
            </div>
        </li>
    );
}

/** A block that opens on a click, so a complete report still reads short. `open` shows it from the start. */
export function Details({ title, open, children }) {
    return (
        <details className="report-details" open={open}>
            <summary>{title}</summary>
            <div className="report-details-body">{children}</div>
        </details>
    );
}

export function Events({ children }) {
    return <ol className="report-events">{children}</ol>;
}

/** A moment on a timeline, with a colored dot per `tone`. */
export function Event({ time, title, tone = 'muted', children }) {
    return (
        <li data-tone={tone}>
            <time>{time}</time>
            <div>
                <strong>{title}</strong>
                {children !== undefined && <div className="report-muted">{children}</div>}
            </div>
        </li>
    );
}

export function Columns({ children }) {
    return <div className="report-columns">{children}</div>;
}

export function Column({ title, children }) {
    return (
        <div>
            {title !== undefined && <b className="report-column-title">{title}</b>}
            {children}
        </div>
    );
}

/** A code excerpt. `start` numbers the lines, `highlight` marks lines by that number. `lang` names the grammar; without it the extension of `file` does. */
export function Code({ file, lang, start, highlight = [], children }) {
    const lines = linesOf(children);
    const tokens = tokensOf(languageOf(lang, file), lines.join('\n'));

    return (
        <figure className="report-code">
            {file !== undefined && <figcaption>{file}</figcaption>}
            <pre>
                {lines.map((line, index) => {
                    const number = (start ?? 1) + index;

                    return (
                        <span key={index} data-mark={highlight.includes(number) ? 'hit' : undefined}>
                            {start !== undefined && <span className="report-line-number">{number}</span>}
                            {tokens === null ? line : <Tokens tokens={tokens[index] ?? []} />}
                        </span>
                    );
                })}
            </pre>
        </figure>
    );
}

/** A unified diff: lines that start with `+` or `-` are colored. `start` numbers the lines of the new version; a removed line has no number. `lang` as in `Code`. */
export function Diff({ file, lang, start, children }) {
    const lines = linesOf(children);
    const prefixes = lines.map((line) => (/^[+\- ]/.test(line) ? line[0] : ''));
    const tokens = tokensOf(languageOf(lang, file), lines.map((line, index) => line.slice(prefixes[index].length)).join('\n'));
    let next = start ?? 1;

    return (
        <figure className="report-code">
            {file !== undefined && <figcaption>{file}</figcaption>}
            <pre>
                {lines.map((line, index) => {
                    const removed = prefixes[index] === '-';
                    const number = removed ? '' : next++;

                    return (
                        <span key={index} data-mark={prefixes[index] === '+' ? 'add' : removed ? 'del' : undefined}>
                            {start !== undefined && <span className="report-line-number">{number}</span>}
                            {tokens === null ? (
                                line
                            ) : (
                                <>
                                    {prefixes[index]}
                                    <Tokens tokens={tokens[index] ?? []} />
                                </>
                            )}
                        </span>
                    );
                })}
            </pre>
        </figure>
    );
}

/** A ranked list as horizontal bars: each item a `label`, a `value` and optionally a `tone`, a `color` and a `note` under the label. */
export function Ranking({ items, format = String, max, label }) {
    const top = max ?? Math.max(0, ...items.map((item) => item.value));

    return (
        <table className="report-ranking" aria-label={label}>
            <tbody>
                {items.map((item, index) => (
                    <tr key={index}>
                        <th scope="row">
                            {item.label}
                            {item.note !== undefined && <small>{item.note}</small>}
                        </th>
                        <td className="report-ranking-bar">
                            <span
                                data-tone={item.tone ?? 'accent'}
                                style={{ width: `${top > 0 ? Math.min(100, (item.value / top) * 100) : 0}%`, background: item.color }}
                            />
                        </td>
                        <td data-numeric="">{format(item.value)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

const elementsOf = (children) => Children.toArray(children).filter(isValidElement);

const letterOf = (index) => String.fromCharCode(97 + index);

/** One choice in `Decisions`, which reads these props and draws them. */
export function Decision() {
    return null;
}

/**
 * Choices for the reader, numbered so an answer can be as short as `1b, 2a`; picking options writes that answer. Each
 * `Decision` takes `title`, `options` (`{ title, note }`), `advice` (the title of an option), `blocks` (what waits for
 * it) and `answer` once it is made, which moves it under the open ones.
 */
export function Decisions({ children }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const name = useId();
    const [picked, setPicked] = useState({});
    const decisions = elementsOf(children).map((child) => child.props);
    const open = decisions.filter((decision) => decision.answer === undefined);
    const made = decisions.filter((decision) => decision.answer !== undefined);

    for (const { title, options = [], advice } of open) {
        if (advice !== undefined && !options.some((option) => option.title === advice)) {
            throw new Error(`Decisions: the advice "${advice}" of "${title}" is not the title of one of its options.`);
        }
    }

    const answers = open.flatMap(({ title, options = [] }, index) => {
        const option = options[picked[index]];
        const code = `${index + 1}${letterOf(picked[index])}`;

        return option === undefined ? [] : [{ code, line: `${code}. ${title} ${option.title}` }];
    });

    const example = open.findIndex(({ options = [] }) => options.length > 0);

    return (
        <div className="report-decisions">
            <ol>
                {open.map(({ title, options = [], advice, blocks, children: context }, index) => (
                    <li key={index} className="report-decision">
                        <span className="report-decision-number">{index + 1}</span>
                        <div>
                            <strong>{title}</strong>
                            <div className="report-row-body">
                                {context}
                                {blocks !== undefined && (
                                    <div className="report-fix">
                                        <b>{words.blocks}</b> {blocks}
                                    </div>
                                )}
                            </div>
                            {options.length > 0 && (
                                <fieldset className="report-options" aria-label={typeof title === 'string' ? title : undefined}>
                                    {options.map((option, optionIndex) => (
                                        <label key={optionIndex} className="report-option">
                                            <input
                                                type="radio"
                                                name={`${name}-${index}`}
                                                checked={picked[index] === optionIndex}
                                                onChange={() => setPicked((current) => ({ ...current, [index]: optionIndex }))}
                                            />
                                            <i>{letterOf(optionIndex)}</i>
                                            <span>
                                                {option.title}
                                                {option.note !== undefined && <small>{option.note}</small>}
                                            </span>
                                            {option.title === advice && (
                                                <span className="report-option-advice">
                                                    <Status tone="accent">{words.advice}</Status>
                                                </span>
                                            )}
                                        </label>
                                    ))}
                                </fieldset>
                            )}
                        </div>
                    </li>
                ))}
                {made.map(({ title, answer, children: context }, index) => (
                    <li key={`made-${index}`} className="report-decision">
                        <CheckIcon className="report-decision-made" size={16} aria-hidden="true" />
                        <div>
                            <div className="report-row-head">
                                <strong>{title}</strong>
                                <span className="report-row-end">
                                    <Status tone="ok">{answer}</Status>
                                </span>
                            </div>
                            {context !== undefined && <div className="report-row-body">{context}</div>}
                        </div>
                    </li>
                ))}
            </ol>
            {example !== -1 && (
                <div className="report-decision-answer">
                    <span>
                        {answers.length === 0 ? words.answerHint : words.yourAnswer}{' '}
                        <code>{answers.length === 0 ? `${example + 1}a` : answers.map((answer) => answer.code).join(', ')}</code>
                    </span>
                    <CopyButton text={answers.map((answer) => answer.line).join('\n')} showLabel label={words.copyAnswer} disabled={answers.length === 0} />
                </div>
            )}
        </div>
    );
}

/** One step in `Phases`, which reads these props and draws them. */
export function Phase() {
    return null;
}

/* The phases with their number, what they still wait for, how they look (done, active, ready or waiting) and the wave they can start in. */
function orderOf(phases) {
    const ordered = [];

    for (const phase of phases) {
        if (phase.state !== undefined && phase.state !== 'done' && phase.state !== 'active') {
            throw new Error(`Phases: "${phase.title}" has the unknown state "${phase.state}"; use done or active, or leave it out.`);
        }

        const after = [phase.after ?? []].flat().map((id) => {
            const found = ordered.find((other) => other.id === id);

            if (found === undefined) {
                throw new Error(`Phases: "${phase.title}" comes after "${id}", which is not the id of a phase above it.`);
            }

            return found;
        });

        const waiting = after.filter((other) => other.state !== 'done');
        const number = ordered.length + 1;

        ordered.push({
            ...phase,
            number,
            waiting,
            anchor: `phase-${phase.id ?? (typeof phase.title === 'string' ? slug(phase.title) : number)}`,
            look: phase.state ?? (waiting.length === 0 ? 'ready' : 'waiting'),
            wave: after.length === 0 ? 0 : Math.max(...after.map((other) => other.wave)) + 1
        });
    }

    return ordered;
}

/**
 * The order to build in: which phase waits for which, how much work each is and what can start now. Each `Phase` takes
 * `title`, `id`, `effort`, `after` (one id or a list), `state` (done or active), `verdict` (maybe, or skip to leave it
 * out of the order) and `done`, the condition that finishes it.
 */
export function Phases({ children }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const all = elementsOf(children).map((child) => child.props);
    const phases = orderOf(all.filter((phase) => phase.verdict !== 'skip'));
    const skipped = all.filter((phase) => phase.verdict === 'skip');
    const waves = Array.from({ length: Math.max(0, ...phases.map((phase) => phase.wave + 1)) }, (_, wave) => phases.filter((phase) => phase.wave === wave));

    return (
        <div>
            {waves.length > 1 && (
                <ol className="report-waves" aria-label={words.order}>
                    {waves.map((wave, index) => (
                        <li key={index}>
                            {wave.map((phase) => (
                                <a key={phase.number} className="report-wave" data-state={phase.look} href={`#${phase.anchor}`}>
                                    {phase.look === 'done' ? <CheckIcon size={12} aria-label={words.states.done} /> : <b>{phase.number}</b>}
                                    <span>{phase.title}</span>
                                </a>
                            ))}
                        </li>
                    ))}
                </ol>
            )}
            <ul className="report-rows">
                {phases.map((phase) => (
                    <li key={phase.number} id={phase.anchor} className="report-row-item report-phase" data-state={phase.look}>
                        <b>{phase.number}</b>
                        <div>
                            <div className="report-row-head">
                                <strong>{phase.title}</strong>
                                <span className="report-row-end">
                                    {phase.verdict === 'maybe' && <Status tone="warn">{words.maybe}</Status>}
                                    {phase.look === 'done' && <Status tone="ok">{words.states.done}</Status>}
                                    {phase.look === 'active' && <Status tone="accent">{words.states.active}</Status>}
                                    {phase.look === 'ready' && phase.verdict !== 'maybe' && <Status tone="accent">{words.ready}</Status>}
                                    {phase.look === 'waiting' && <Status>{words.waitsFor(phase.waiting.map((other) => other.number))}</Status>}
                                    {phase.effort !== undefined && <Status>{`${words.effort} ${phase.effort}`}</Status>}
                                </span>
                            </div>
                            <div className="report-row-body">
                                {phase.children}
                                {phase.done !== undefined && phase.look !== 'done' && (
                                    <div className="report-phase-done">
                                        <span className="report-done">{words.doneWhen}</span> {phase.done}
                                    </div>
                                )}
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
            {skipped.length > 0 && (
                <Details title={words.skippedPhases(skipped.length)}>
                    <ul>
                        {skipped.map((phase, index) => (
                            <li key={index}>
                                <strong>{phase.title}.</strong> <span className="report-muted">{phase.children}</span>
                            </li>
                        ))}
                    </ul>
                </Details>
            )}
        </div>
    );
}

/** The key the build stores an image under, by the path the report names it with. */
export const imageKey = (path) => hashOf(path);

/*
 * An image of the report. The build notes its path, puts the file at the end of the HTML and gives its size here, so
 * the text at the top stays readable; a script sets the `src` before the report hydrates.
 */
function ReportImage({ path, alt, className }) {
    if (/^(https?:|data:)/.test(path)) {
        return <img className={className} src={path} alt={alt} />;
    }

    const key = imageKey(path);
    const image = globalThis.__HTML_REPORT_IMAGES__?.[key];

    globalThis.__HTML_REPORT_IMAGE_PATHS__?.add(path);

    return <img className={className} data-image={key} src={image?.src} width={image?.width} height={image?.height} alt={alt} />;
}

/**
 * A screen with a caption: an image that opens large on a click, or a mockup as `children`. With `dark` the theme of
 * the report picks between `src` and `dark`. `frame` is phone or window, `title` the name in the bar of a window,
 * `theme` pins a mockup to light or dark, `width` limits it in pixels and `href` links to the original.
 */
export function Shot({ src, dark, alt, caption, href, frame, title, theme, width, children }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const large = useRef(null);
    const [open, setOpen] = useState(false);
    const name = alt ?? (typeof caption === 'string' ? caption : (title ?? ''));
    const bar = frame === 'window' && title !== undefined && <span className="report-shot-bar">{title}</span>;

    useEffect(() => {
        if (open) {
            large.current.showModal();
        }
    }, [open]);

    const images = src !== undefined && (
        <>
            <ReportImage path={src} alt={name} className={dark === undefined ? undefined : 'report-shot-light'} />
            {dark !== undefined && <ReportImage path={dark} alt={name} className="report-shot-dark" />}
        </>
    );

    return (
        <figure className="report-shot" style={width === undefined ? undefined : { maxWidth: width }}>
            {images === false ? (
                <div className="report-shot-view" data-frame={frame} data-theme={theme}>
                    {bar}
                    {children}
                </div>
            ) : (
                <button type="button" className="report-shot-view" data-frame={frame} aria-label={`${words.enlarge}: ${name}`} onClick={() => setOpen(true)}>
                    {bar}
                    {images}
                </button>
            )}
            {open && (
                <dialog ref={large} className="report-shot-large" aria-label={name} onClick={() => large.current.close()} onClose={() => setOpen(false)}>
                    {images}
                </dialog>
            )}
            {(caption !== undefined || href !== undefined) && (
                <figcaption>
                    {caption}
                    {href !== undefined && (
                        <>
                            {' '}
                            <a href={href}>{words.open}</a>
                        </>
                    )}
                </figcaption>
            )}
        </figure>
    );
}

/** Shots beside each other; a row of phones becomes a strip to swipe on a narrow screen. */
export function Shots({ children }) {
    const phones = elementsOf(children).every((shot) => shot.props.frame === 'phone');

    return (
        <div className="report-shots" data-phones={phones ? '' : undefined}>
            {children}
        </div>
    );
}

const COLUMN_TYPES = ['text', 'number', 'status', 'mark'];

/* A mark that is not filled in is unknown, never a no. */
const markOf = (value) => (value === true ? 'yes' : value === false ? 'no' : value === 'partial' ? 'partial' : 'unknown');

/* What a cell of a mark column holds: the mark alone, or `{ mark, note }`. */
const markCellOf = (value) => (typeof value === 'object' && value !== null ? value : { mark: value });

function Mark({ kind }) {
    if (kind === 'yes') {
        return <CheckIcon className="report-mark-yes" size={15} strokeWidth={2.5} aria-hidden="true" />;
    }

    if (kind === 'no') {
        return <X className="report-mark-no" size={14} aria-hidden="true" />;
    }

    return (
        <span className={`report-mark-${kind}`} aria-hidden="true">
            {kind === 'unknown' ? '?' : undefined}
        </span>
    );
}

function TableCell({ column, value }) {
    const words = wordsOf(useContext(ReportContext).lang);

    if (column.type === 'mark') {
        const { mark, note } = markCellOf(value);
        const kind = markOf(mark);

        return (
            <>
                <span className="report-mark-cell">
                    <Mark kind={kind} />
                    <span className="report-sr">{words.marks[kind]}</span>
                </span>
                {note !== undefined && <small>{note}</small>}
            </>
        );
    }

    if (value === undefined || value === null) {
        return null;
    }

    if (column.type === 'number' && typeof value === 'number') {
        return (column.format ?? formatNumber)(value);
    }

    if (column.type === 'status') {
        return <Status tone={column.tones?.[value]}>{value}</Status>;
    }

    return value;
}

/**
 * A table from data. Each of `columns` is `{ key, label, type, format, tones, own, total }`, with `type` text, number,
 * status or mark; each of `rows` holds a value per key and may have a `note` under its first cell. `groupBy` names the
 * key that splits the rows under headings. On a phone a row folds into a block, except with marks: those keep their
 * columns and scroll beside the first one.
 */
export function Table({ columns, rows, groupBy, label }) {
    const words = wordsOf(useContext(ReportContext).lang);
    const unknown = columns.find((column) => column.type !== undefined && !COLUMN_TYPES.includes(column.type));

    if (unknown !== undefined) {
        throw new Error(`Table: the column "${unknown.key}" has the unknown type "${unknown.type}"; use ${COLUMN_TYPES.join(', ')}.`);
    }

    const marks = columns.filter((column) => column.type === 'mark');
    const kinds = new Set(rows.flatMap((row) => marks.map((column) => markOf(markCellOf(row[column.key]).mark))));
    const groups = groupBy === undefined ? [undefined] : [...new Set(rows.map((row) => row[groupBy]))];
    const hasNotes = !columns.some((column) => column.key === 'note');

    const attributesOf = (column) => ({
        'data-numeric': column.type === 'number' ? '' : undefined,
        'data-mark': column.type === 'mark' ? '' : undefined,
        'data-own': column.own === true ? '' : undefined
    });

    return (
        <>
            <div className="report-grid" data-fold={marks.length === 0 ? '' : undefined}>
                <table aria-label={label}>
                    <thead>
                        <tr>
                            {columns.map((column) => (
                                <th key={column.key} {...attributesOf(column)}>
                                    {column.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    {groups.map((group, groupIndex) => (
                        <tbody key={groupIndex}>
                            {group !== undefined && (
                                <tr data-group="">
                                    <td colSpan={columns.length}>{group}</td>
                                </tr>
                            )}
                            {rows
                                .filter((row) => groupBy === undefined || row[groupBy] === group)
                                .map((row, rowIndex) => (
                                    <tr key={rowIndex}>
                                        {columns.map((column, index) => (
                                            <td key={column.key} data-label={typeof column.label === 'string' ? column.label : undefined} {...attributesOf(column)}>
                                                <TableCell column={column} value={row[column.key]} />
                                                {index === 0 && hasNotes && row.note !== undefined && <small>{row.note}</small>}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                        </tbody>
                    ))}
                    {columns.some((column) => column.total) && (
                        <tfoot>
                            <tr>
                                {columns.map((column, index) => (
                                    <td key={column.key} data-label={typeof column.label === 'string' ? column.label : undefined} {...attributesOf(column)}>
                                        {index === 0 && words.total}
                                        {column.total && (column.format ?? formatNumber)(rows.reduce((sum, row) => sum + (typeof row[column.key] === 'number' ? row[column.key] : 0), 0))}
                                    </td>
                                ))}
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
            {marks.length > 0 && (
                <div className="report-grid-key" aria-hidden="true">
                    {['yes', 'partial', 'no', 'unknown']
                        .filter((kind) => kinds.has(kind))
                        .map((kind) => (
                            <span key={kind} className="report-mark-cell">
                                <Mark kind={kind} /> {words.marks[kind]}
                            </span>
                        ))}
                </div>
            )}
        </>
    );
}

const PULL_ICONS = { open: GitPullRequest, merged: GitMerge, closed: GitPullRequestClosed, draft: GitPullRequestDraft };

/* `src/a.ts:48` and `src/a.ts:48-60` onto the line anchors of GitHub. */
const fileUrl = (file) => file.replace(/:(\d+)(?:-(\d+))?$/, (_, from, to) => `#L${from}${to === undefined ? '' : `-L${to}`}`);

/**
 * A link to a pull request, commit, issue or line of code, written the same everywhere. The address comes from `repos`
 * on `Report`: the one named `repo`, or else the first. `href` replaces it, for a tracker outside the repository.
 */
export function Ref({ pr, commit, issue, file, repo, state, href }) {
    const { lang, repos = {} } = useContext(ReportContext);
    const words = wordsOf(lang);
    const base = repos[repo ?? Object.keys(repos)[0]]?.replace(/\/$/, '');
    const name = pr ?? commit ?? issue ?? file;

    if (name === undefined) {
        throw new Error('Ref: give a pr, commit, issue or file.');
    }

    if (state !== undefined && PULL_ICONS[state] === undefined) {
        throw new Error(`Ref: "${name}" has the unknown state "${state}"; use ${Object.keys(PULL_ICONS).join(', ')}.`);
    }

    const isKey = pr === undefined && commit === undefined && issue !== undefined && !/^\d+$/.test(issue);

    if (href === undefined && (base === undefined || isKey)) {
        throw new Error(isKey ? `Ref: the issue "${issue}" is not a number, so give its address as href.` : `Ref: "${name}" has no address; add ${repo === undefined ? 'repos' : `"${repo}" to repos`} on the Report, or give an href.`);
    }

    const prefix = repo === undefined ? '' : `${repo} `;

    if (pr !== undefined) {
        const Icon = PULL_ICONS[state ?? 'open'];

        return (
            <a className="report-ref" data-state={state} href={href ?? `${base}/pull/${pr}`} title={words.pulls[state]}>
                <Icon size={13} aria-hidden="true" />
                {`${prefix}#${pr}`}
                {state !== undefined && <span className="report-sr"> {words.pulls[state]}</span>}
            </a>
        );
    }

    if (commit !== undefined) {
        return (
            <a className="report-ref" href={href ?? `${base}/commit/${commit}`}>
                <GitCommitHorizontal size={13} aria-hidden="true" />
                <code>{`${prefix}${commit.slice(0, 7)}`}</code>
            </a>
        );
    }

    if (issue !== undefined) {
        return (
            <a className="report-ref" href={href ?? `${base}/issues/${issue}`}>
                <CircleDot size={13} aria-hidden="true" />
                {isKey ? issue : `${prefix}#${issue}`}
            </a>
        );
    }

    return (
        <a className="report-ref report-ref-file" href={href ?? `${base}/blob/HEAD/${fileUrl(file)}`}>
            <FileCode size={13} aria-hidden="true" />
            <code>{`${prefix}${file}`}</code>
        </a>
    );
}

/** The segment bar of adecore, with labels that stay readable on any color; see `.report-segments`. */
export function SegmentBar({ className, ...props }) {
    return <AdecoreSegmentBar {...props} className={`report-segments ${className ?? ''}`} />;
}

/* Values table */

const SERIES = new Set([Chart.Line, Chart.Area, Chart.Bar]);

const read = (row, accessor) => (typeof accessor === 'function' ? accessor(row) : row[accessor]);

/* The series of a chart, also inside `Chart.Bars`, a group or a layer. */
const seriesIn = (children) =>
    Children.toArray(children).flatMap((child) => {
        if (!isValidElement(child) || child.type === Chart.Root) {
            return [];
        }

        return SERIES.has(child.type) ? [child] : seriesIn(child.props.children);
    });

/*
 * Dates as precise as the data: a month when every date is the first at midnight, a day when every one is at
 * midnight, a moment otherwise. Midnight counts in local time or in UTC, as data built with `Date.UTC` is.
 */
function dateFormat(values, lang) {
    const dates = values.filter((value) => value instanceof Date);
    const atMidnight = (utc) => dates.every((date) => (utc ? date.getUTCHours() + date.getUTCMinutes() : date.getHours() + date.getMinutes()) === 0);
    const utc = !atMidnight(false) && atMidnight(true);
    const midnight = utc || atMidnight(false);
    const firsts = midnight && dates.every((date) => (utc ? date.getUTCDate() : date.getDate()) === 1);
    const options = firsts ? { year: 'numeric', month: 'short' } : midnight ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' };

    return (value) => value.toLocaleString(REGIONS[lang] ?? lang, utc ? { ...options, timeZone: 'UTC' } : options);
}

const textOf = (value, formatDate) => (value instanceof Date ? formatDate(value) : value === null || value === undefined ? '' : String(value));

/* The data of a `Chart.Root` among the children, as a header and rows, or null when there is none. */
function chartValues(children, lang, xLabel, xFormat) {
    const root = Children.toArray(children).find((child) => isValidElement(child) && child.type === Chart.Root);

    if (root === undefined || !Array.isArray(root.props.data)) {
        return null;
    }

    const series = seriesIn(root.props.children);

    if (series.length === 0) {
        return null;
    }

    const xs = root.props.data.map((row) => read(row, root.props.x));
    const formatDate = dateFormat(xs, lang);
    const formatX = xFormat ?? ((value) => textOf(value, formatDate));
    const format = root.props.format ?? String;
    const rows = root.props.data.map((row, index) => [
        formatX(xs[index]),
        ...series.map((serie) => {
            const value = read(row, serie.props.value);

            return typeof value === 'number' ? format(value) : textOf(value, formatDate);
        })
    ]);

    return { head: [xLabel ?? (typeof root.props.x === 'string' ? root.props.x : ''), ...series.map((serie) => serie.props.label)], rows };
}

/**
 * A chart or other figure with a caption under it. A chart's values follow as a collapsed table, readable without the
 * chart; `xLabel` heads its first column and `xFormat` writes its values.
 */
export function Plot({ caption, xLabel, xFormat, children }) {
    const { lang } = useContext(ReportContext);
    const values = chartValues(children, lang, xLabel, xFormat);

    return (
        <figure className="report-plot">
            {children}
            {caption !== undefined && <figcaption>{caption}</figcaption>}
            {values !== null && (
                <details className="report-details report-values">
                    <summary>{wordsOf(lang).values}</summary>
                    <div className="report-table">
                    <table>
                        <thead>
                            <tr>
                                {values.head.map((cell, index) => (
                                    <th key={index} data-numeric={index > 0 ? '' : undefined}>
                                        {cell}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {values.rows.map((row, rowIndex) => (
                                <tr key={rowIndex}>
                                    {row.map((cell, index) => (
                                        <td key={index} data-numeric={index > 0 ? '' : undefined}>
                                            {cell}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    </div>
                </details>
            )}
        </figure>
    );
}
