// One quiet system for every image in this profile.
//
// Colour: black and white only. Greys for everything, and full black (light mode)
// or full white (dark mode) for the one thing that should stand out.
// Contrast on GitHub's backgrounds (#0d1117 dark, #ffffff light):
//   ink 16.2 / 18.4   muted 6.8 / 6.4   (both pass AA for text)
//   faint, line   borders and empty cells only, never text
//
// Type: three families, three jobs. Inter Tight for names, Inter for reading,
// JetBrains Mono for labels and numbers. Subset and embedded so they render everywhere.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

export const themes = {
  dark: {
    ink: '#EDEDED',
    muted: '#9B9B9B',
    faint: '#4B4B4B',
    line: '#262626',
    accent: '#FFFFFF',
    ramp: ['#1C1C1C', '#3D3D3D', '#6E6E6E', '#A6A6A6', '#EDEDED'],
  },
  light: {
    ink: '#141414',
    muted: '#5F5F5F',
    faint: '#B3B3B3',
    line: '#E7E7E7',
    accent: '#000000',
    ramp: ['#EEEEEE', '#C8C8C8', '#919191', '#575757', '#141414'],
  },
};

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

// Base CSS every image shares. Animations only ever fade or draw in, and stay still
// for anyone whose system asks for less motion.
export const baseCSS = (t) =>
  `.mono{font-family:${stacks.mono};letter-spacing:.06em}` +
  `.fade{animation:fade .6s ease-out both}@keyframes fade{from{opacity:0}to{opacity:1}}` +
  `@media (prefers-reduced-motion: reduce){*{animation:none!important}}`;

export function svg({ w, h, title, desc = '', css = '', body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t${desc ? ' d' : ''}">
<title id="t">${esc(title)}</title>${desc ? `\n<desc id="d">${esc(desc)}</desc>` : ''}
<style>${css}</style>
${body}
</svg>
`;
}
