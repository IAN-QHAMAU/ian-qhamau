// Shared look for every image in this profile: colours and fonts from ianqhamau.vercel.app.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

export const themes = {
  dark: {
    bg: '#0E0C0D',
    surface: '#171214',
    line: '#2E2629',
    text: '#F4F0EB',
    muted: '#A1979A',
    faint: '#5E5558',
    wine: '#6D1A2F',
    wineText: '#E0728C', // wine, lifted so it reads on near-black
    mint: '#7FCB9A',
  },
  light: {
    bg: '#F7F3EE',
    surface: '#FFFFFF',
    line: '#E4DCD5',
    text: '#171214',
    muted: '#6B6265',
    faint: '#B9AFA9',
    wine: '#6D1A2F',
    wineText: '#6D1A2F',
    mint: '#2E8752', // mint, darkened so it reads on cream
  },
};

// Fonts are subset to plain Latin and embedded, so the text looks the same on every machine.
const font = (file) => readFileSync(join(here, 'fonts', file)).toString('base64');
const faces = {
  display: ['Ian Display', 'intertight-800.woff2', 800],
  heading: ['Ian Heading', 'intertight-600.woff2', 600],
  body: ['Ian Body', 'inter-400.woff2', 400],
  mono: ['Ian Mono', 'jbmono-400.woff2', 400],
};

export function fontCSS(...which) {
  return which
    .map((k) => {
      const [family, file, weight] = faces[k];
      return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${font(file)}) format('woff2')}`;
    })
    .join('');
}

export const stacks = {
  display: "'Ian Display','Inter Tight',Inter,system-ui,sans-serif",
  heading: "'Ian Heading','Inter Tight',Inter,system-ui,sans-serif",
  body: "'Ian Body',Inter,system-ui,sans-serif",
  mono: "'Ian Mono','JetBrains Mono',ui-monospace,monospace",
};

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Anything that moves stays still for people who ask their system for less motion.
export const reducedMotion =
  '@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;stroke-dashoffset:0!important;transform:none!important}}';
