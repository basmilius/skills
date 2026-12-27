/* The build half: the same modules for Bun, the render of a report to the HTML the browser hydrates, and the markup of Lucide icons. */
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { UIProvider } from '@adecore/ui';
import * as lucide from 'lucide-react';
import { createHighlighterCoreSync } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import css from 'shiki/langs/css.mjs';
import dotenv from 'shiki/langs/dotenv.mjs';
import html from 'shiki/langs/html.mjs';
import ini from 'shiki/langs/ini.mjs';
import javascript from 'shiki/langs/javascript.mjs';
import json from 'shiki/langs/json.mjs';
import jsx from 'shiki/langs/jsx.mjs';
import php from 'shiki/langs/php.mjs';
import rust from 'shiki/langs/rust.mjs';
import scss from 'shiki/langs/scss.mjs';
import shellscript from 'shiki/langs/shellscript.mjs';
import sql from 'shiki/langs/sql.mjs';
import toml from 'shiki/langs/toml.mjs';
import tsx from 'shiki/langs/tsx.mjs';
import typescript from 'shiki/langs/typescript.mjs';
import vue from 'shiki/langs/vue.mjs';
import yaml from 'shiki/langs/yaml.mjs';
import githubDark from 'shiki/themes/github-dark-default.mjs';
import githubLight from 'shiki/themes/github-light-default.mjs';
import { registerIcons, staticIcon } from './icons.jsx';
import * as report from './report.jsx';

export { imageKey } from './report.jsx';
export { registerIcons, staticIcon };

const shiki = createHighlighterCoreSync({
    themes: [githubLight, githubDark],
    langs: [css, dotenv, html, ini, javascript, json, jsx, php, rust, scss, shellscript, sql, toml, tsx, typescript, vue, yaml],
    engine: createJavaScriptRegexEngine({ forgiving: true })
});

const languages = new Set(shiki.getLoadedLanguages());
const foreground = { light: shiki.getTheme(githubLight.name).fg.toLowerCase(), dark: shiki.getTheme(githubDark.name).fg.toLowerCase() };
const warned = new Set();

/* A token in the foreground color of both themes stays plain, so it takes the text color of the report. */
report.setHighlighter((language, code) => {
    if (language === 'text') {
        return null;
    }

    if (!languages.has(language)) {
        if (!warned.has(language)) {
            warned.add(language);
            console.warn(`No highlighting for "${language}", so the code shows plain; set a \`lang\` from references/components.md, or lang="text".`);
        }

        return null;
    }

    const lines = shiki.codeToTokensWithThemes(code, { lang: language, themes: { light: githubLight.name, dark: githubDark.name } });

    return lines.map((line) =>
        line.map(({ content, variants }) => {
            const light = variants.light.color?.toLowerCase();
            const dark = variants.dark.color?.toLowerCase();

            return light === foreground.light && dark === foreground.dark ? [content] : [content, light, dark];
        })
    );
});

/** The tokens of the code blocks the last render highlighted, for the browser to hydrate the same markup. */
export function codeTokens() {
    return globalThis.__HTML_REPORT_CODE__ ?? {};
}

export const modules = {
    'html-report': report,
    react: React,
    'react/jsx-runtime': jsxRuntime,
    /* Bun compiles the report's JSX for development; the production React has no `jsxDEV`, so it maps onto `jsx`. */
    'react/jsx-dev-runtime': { Fragment: jsxRuntime.Fragment, jsxDEV: (type, props, key) => jsxRuntime.jsx(type, props, key) }
};

/** The inside of a Lucide icon's `<svg>`, or null when no icon has that name. */
export function iconMarkup(name) {
    const Icon = lucide[name];

    if (Icon === undefined || name === 'createLucideIcon' || name === 'icons') {
        return null;
    }

    return renderToStaticMarkup(<Icon />).replace(/^<svg[^>]*>|<\/svg>$/g, '');
}

/** Sets the language before the report's module runs, so what it formats while creating its elements is in its language. */
export function setLanguage(lang) {
    report.i18n.changeLanguage(lang);
}

export function render(element) {
    return renderToString(
        <UIProvider i18n={report.i18n} formatSource={report.formatSource}>
            {element}
        </UIProvider>
    );
}
