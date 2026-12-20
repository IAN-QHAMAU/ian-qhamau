// Builds the images that only change when I change them: the header, the toolkit and the
// selected-work rows, each in a dark and a light version.
// Run with: node scripts/build-brand.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { themes, fontCSS, stacks, esc, baseCSS, svg } from './brand.mjs';

const icons = JSON.parse(readFileSync(new URL('./icons.json', import.meta.url)));
const save = (path, text) => {
  mkdirSync(path.split('/').slice(0, -1).join('/'), { recursive: true });
  writeFileSync(path, text);
};

/* ---------------------------------------------------------------- header */
// A line that starts as noise and settles into one clean note: A4, 440 Hz.
function wave(x0, x1, mid) {
  const pts = [];
  for (let x = 0; x <= x1 - x0; x += 2) {
    const p = x / (x1 - x0);
    const settle = p * p * (3 - 2 * p);
    const noise = (1 - settle) ** 1.4 * (11 * Math.sin(x / 6.1) + 8 * Math.sin(x / 2.9 + 1.3) + 6 * Math.sin(x / 11.7 + 2.1));
    const tone = 24 * settle * Math.sin((2 * Math.PI * x) / 38);
    pts.push(`${(x0 + x).toFixed(1)},${(mid + noise + tone).toFixed(1)}`);
  }
  return 'M' + pts.join('L');
}

function header(t) {
  const W = 1280, H = 250;
  return svg({
    w: W, h: H,
    title: 'Ian Kamau',
    desc: 'Designer and developer in Nairobi. I build websites and systems that do real work.',
    css: fontCSS('display', 'body', 'mono') + baseCSS(t) +
      '.wave{stroke-dasharray:1;animation:draw 3.2s cubic-bezier(.5,0,.2,1) .3s both}@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}',
    body: `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${t.faint}" stop-opacity=".5"/><stop offset=".55" stop-color="${t.faint}"/><stop offset="1" stop-color="${t.accent}"/></linearGradient></defs>
<text x="4" y="58" class="mono" font-size="15" fill="${t.muted}">DESIGNER &amp; DEVELOPER · NAIROBI</text>
<text x="0" y="158" font-family="${stacks.display}" font-weight="800" font-size="104" letter-spacing="-3" fill="${t.ink}">Ian Kamau</text>
<text x="4" y="212" font-family="${stacks.body}" font-size="26" fill="${t.muted}">I build websites and systems that do real work.</text>
<path class="wave" pathLength="1" d="${wave(760, 1276, 118)}" fill="none" stroke="url(#g)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<text x="1276" y="176" text-anchor="end" class="mono fade" style="animation-delay:3.2s" font-size="14" fill="${t.accent}">A4 · 440 Hz</text>`,
  });
}

/* --------------------------------------------------------------- toolkit */
// Seven tools in the order a project moves through them, from the first screen to launch.
const kit = [
  ['Figma', 'Figma', 'DESIGN'],
  ['JavaScript', 'HTML, CSS, JS', 'LIGHT SITES'],
  ['TypeScript', 'TypeScript', 'APPS'],
  ['Next.js', 'Next.js', 'APPS'],
  ['Supabase', 'Supabase', 'DATA + AUTH'],
  ['pay', 'Paystack, M-Pesa', 'PAYMENTS'],
  ['Vercel', 'Vercel', 'LAUNCH'],
];
// No logo exists for mobile money, so a phone with a tick stands in for it.
const payIcon = (c) =>
  `<rect x="6" y="1.5" width="12" height="21" rx="2.6" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M9 12.2l2.2 2.2L15.2 10" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="19.2" r=".9" fill="${c}"/>`;

function toolkit(t) {
  const W = 1280, H = 176, col = W / kit.length, size = 40;
  const cells = kit
    .map(([icon, name, role], i) => {
      const cx = col * i + col / 2;
      const glyph = icon === 'pay' ? payIcon(t.ink) : `<path d="${icons[icon]}" fill="${t.ink}"/>`;
      const s = size / 24;
      const arrow = i < kit.length - 1
        ? `<path d="M${col * (i + 1) - 3} 44l6 6-6 6" fill="none" stroke="${t.faint}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
        : '';
      return `<g class="fade" style="animation-delay:${(i * 0.12).toFixed(2)}s"><g transform="translate(${cx - size / 2} ${30}) scale(${s})">${glyph}</g>
<text x="${cx}" y="116" text-anchor="middle" font-family="${stacks.body}" font-size="19" fill="${t.ink}">${esc(name)}</text>
<text x="${cx}" y="144" text-anchor="middle" class="mono" font-size="13" fill="${t.muted}">${role}</text></g>${arrow}`;
    })
    .join('\n');
  return svg({
    w: W, h: H,
    title: 'Toolkit',
    desc: kit.map(([, n, r]) => `${n} for ${r.toLowerCase()}`).join(', ') + '.',
    css: fontCSS('body', 'mono') + baseCSS(t),
    body: cells,
  });
}

/* ------------------------------------------------------------ work rows */
const work = [
  ['shee-digital', 'Shee Digital', 'Bookings, payment and confirmation emails, with nobody in the loop.', 'CLIENT · 2025'],
  ['bibos-crafts', 'Bibo’s Crafts', 'A crochet shop where you choose the yarn for every part of the piece.', 'CLIENT · 2026'],
  ['the-14', 'THE 14', 'A live quiz for up to 14 phones, run by one Game Master.', 'REAL-TIME · 2026'],
  ['finwise', 'FINWISE', 'Personal finance for Kenya: learn it, then test a decision before you make it.', 'PRODUCT · 2026'],
  ['dev-playbook', 'dev-playbook', 'How I build, written down: 33 skills drawn from 53 of my own repos.', 'HOW I WORK'],
];

function row([, title, desc, kind], i, t) {
  const W = 1280, H = 124;
  return svg({
    w: W, h: H,
    title,
    desc,
    css: fontCSS('heading', 'body', 'mono') + baseCSS(t),
    body: `<line x1="0" x2="${W}" y1="1" y2="1" stroke="${t.line}" stroke-width="2"/>
<text x="0" y="62" class="mono" font-size="18" fill="${t.accent}">${String(i + 1).padStart(2, '0')}</text>
<text x="64" y="62" font-family="${stacks.heading}" font-weight="600" font-size="32" letter-spacing="-.3" fill="${t.ink}">${esc(title)}</text>
<text x="64" y="100" font-family="${stacks.body}" font-size="21" fill="${t.muted}">${esc(desc)}</text>
<text x="${W}" y="60" text-anchor="end" class="mono" font-size="14" fill="${t.muted}">${esc(kind)}</text>`,
  });
}

rmSync('assets/work', { recursive: true, force: true });
for (const [name, t] of Object.entries(themes)) {
  save(`assets/brand/header-${name}.svg`, header(t));
  save(`assets/brand/toolkit-${name}.svg`, toolkit(t));
  work.forEach((w, i) => save(`assets/work/${String(i + 1).padStart(2, '0')}-${w[0]}-${name}.svg`, row(w, i, t)));
}
console.log('built header, toolkit and', work.length, 'work rows, dark and light');
