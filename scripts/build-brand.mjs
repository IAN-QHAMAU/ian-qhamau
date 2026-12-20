// Builds the header, the project cards and the footer, in a dark and a light version.
// Run with: node scripts/build-brand.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { themes, fontCSS, stacks, esc, reducedMotion } from './brand.mjs';

const out = (path, svg) => {
  mkdirSync(path.split('/').slice(0, -1).join('/'), { recursive: true });
  writeFileSync(path, svg.replace(/\n\s*/g, '\n').trim() + '\n');
};

/* ---------------------------------------------------------------- header */
// A stave whose notes climb like a line chart: design, build, measure.
function header(t) {
  const W = 1280, H = 360;
  const staffTop = 120, gap = 25, x0 = 760, x1 = 1216;
  const steps = [1, 3, 2, 5, 4, 6, 5, 8, 9]; // positions on the stave, counted up from the bottom line
  const notes = steps.map((s, i) => ({ x: 800 + i * 47.5, y: staffTop + 4 * gap - s * (gap / 2), up: s < 4 }));
  const last = notes.length - 1;

  const staff = [0, 1, 2, 3, 4]
    .map((i) => `<line x1="${x0}" x2="${x1}" y1="${staffTop + i * gap}" y2="${staffTop + i * gap}" stroke="${t.line}" stroke-width="1.5"/>`)
    .join('');
  const line = notes.map((n) => `${n.x},${n.y}`).join(' ');
  const heads = notes
    .map((n, i) => {
      const stem = n.up
        ? `<line x1="${n.x + 10}" x2="${n.x + 10}" y1="${n.y - 2}" y2="${n.y - 58}" stroke="${t.text}" stroke-width="2"/>`
        : `<line x1="${n.x - 10}" x2="${n.x - 10}" y1="${n.y + 2}" y2="${n.y + 58}" stroke="${t.text}" stroke-width="2"/>`;
      const fill = i === last ? t.mint : t.text;
      return `<g class="n" style="animation-delay:${0.5 + i * 0.22}s">${stem}<ellipse cx="${n.x}" cy="${n.y}" rx="11" ry="8" transform="rotate(-20 ${n.x} ${n.y})" fill="${fill}"/></g>`;
    })
    .join('');
  const tag = (i, word, color) =>
    `<text x="${notes[i].x}" y="300" text-anchor="middle" class="mono" fill="${color}" font-size="14">${word}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">Ian Kamau</title>
<desc id="d">Designer, developer and data scientist in Nairobi. I design it. I build it. I measure what it does.</desc>
<style>${fontCSS('display', 'heading', 'mono')}
.mono{font-family:${stacks.mono};letter-spacing:.08em}
.chart{stroke-dasharray:700;animation:draw 2.4s cubic-bezier(.6,0,.2,1) .4s both}
.n{animation:pop .5s ease-out both}
.glow{transform-box:fill-box;transform-origin:center;animation:glow 3.2s ease-in-out 3s infinite;opacity:0}
@keyframes draw{from{stroke-dashoffset:700}to{stroke-dashoffset:0}}
@keyframes pop{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes glow{0%,100%{opacity:0;transform:scale(.6)}50%{opacity:.35;transform:scale(1.4)}}
${reducedMotion}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>
<text x="64" y="80" class="mono" fill="${t.muted}" font-size="15">NAIROBI · DESIGNER, DEVELOPER &amp; DATA SCIENTIST</text>
<text x="1216" y="80" text-anchor="end" class="mono" fill="${t.faint}" font-size="15">A4 = 440 Hz</text>
<text x="58" y="196" font-family="${stacks.display}" font-weight="800" font-size="112" letter-spacing="-3" fill="${t.text}">Ian Kamau</text>
<text x="64" y="252" font-family="${stacks.heading}" font-weight="600" font-size="27" fill="${t.muted}">I design it. I build it. I <tspan fill="${t.mint}">measure</tspan> what it does.</text>
<text x="64" y="300" class="mono" fill="${t.faint}" font-size="14">BSc DATA SCIENCE · UNIVERSITY OF NAIROBI</text>
${staff}
<polyline class="chart" points="${line}" fill="none" stroke="${t.mint}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>
<circle class="glow" cx="${notes[last].x}" cy="${notes[last].y}" r="18" fill="${t.mint}"/>
${heads}
${tag(0, 'design', t.muted)}${tag(4, 'build', t.muted)}${tag(last, 'measure', t.mint)}
</svg>`;
}

/* ----------------------------------------------------------------- cards */
const work = [
  {
    id: 'shee-digital',
    kind: 'CLIENT SYSTEM · 2025',
    status: 'in production',
    title: 'Shee Digital',
    desc: ['Bookings, payment and confirmation emails,', 'with nobody in the loop.'],
    metric: '0',
    note: ['manual steps between', 'booking and confirmation'],
  },
  {
    id: 'roy-ndungu-foundation',
    kind: 'CLIENT WEBSITE · 2025',
    status: 'in production',
    title: 'Roy Ndung’u Foundation',
    desc: ['A home online for a nonprofit that people', 'can trust with a donation.'],
    metric: 'M-Pesa',
    note: ['and card donations,', 'checked on the server'],
  },
  {
    id: 'bibos-crafts',
    kind: 'CLIENT STORE · 2026',
    status: 'in production',
    title: 'Bibo’s Crafts',
    desc: ['A shop for handmade crochet, with a builder', 'that lets you pick the yarn for every part.'],
    metric: '21',
    note: ['yarn colours in the', 'Yarn Bar builder'],
  },
  {
    id: 'finwise',
    kind: 'PRODUCT · 2026',
    status: 'live',
    title: 'FINWISE',
    desc: ['Personal finance for Kenya: see where money', 'goes, and test a decision before making it.'],
    metric: '39',
    note: ['lessons in 12 courses,', 'with Kenyan examples'],
  },
  {
    id: 'the-14',
    kind: 'REAL-TIME APP · 2026',
    status: 'live',
    title: 'THE 14',
    desc: ['A live quiz on up to 14 phones. Answers stay', 'hidden until the Game Master reveals them.'],
    metric: '14',
    note: ['players and one Game Master,', 'scored on the server'],
  },
  {
    id: 'mifugo-ai',
    kind: 'AI · HACKATHON · 2026',
    status: 'live',
    title: 'Mifugo AI',
    desc: ['Livestock triage in Swahili and Sheng.', 'Gemma reads the symptoms, rules decide.'],
    metric: 'Offline',
    note: ['works with no', 'internet at all'],
  },
];

// Rough advance widths for Inter Tight ExtraBold, in em, to place the note beside the big number.
const wide = (s, size) =>
  [...s].reduce((w, c) => w + (/[0-9]/.test(c) ? 0.6 : /[A-Z]/.test(c) ? 0.66 : c === '-' ? 0.4 : 0.5), 0) * size;

function card(c, t) {
  const W = 640, H = 330;
  const metricSize = 68;
  const noteX = 40 + wide(c.metric, metricSize) + 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${esc(c.title)}</title>
<desc id="d">${esc(c.desc.join(' '))} ${esc(c.metric)} ${esc(c.note.join(' '))}.</desc>
<style>${fontCSS('display', 'heading', 'body', 'mono')}
.mono{font-family:${stacks.mono};letter-spacing:.08em}
.dot{animation:blink 2.4s ease-in-out infinite}
@keyframes blink{50%{opacity:.35}}
${reducedMotion}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="24" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>
<text x="40" y="56" class="mono" fill="${t.muted}" font-size="13">${esc(c.kind)}</text>
<text x="${W - 40}" y="56" text-anchor="end" class="mono" fill="${t.mint}" font-size="13">${esc(c.status)}</text>
<circle class="dot" cx="${W - 40 - c.status.length * 8.6 - 14}" cy="51.5" r="4.5" fill="${t.mint}"/>
<text x="38" y="114" font-family="${stacks.heading}" font-weight="600" font-size="38" letter-spacing="-.5" fill="${t.text}">${esc(c.title)}</text>
<text font-family="${stacks.body}" font-size="18" fill="${t.muted}">${c.desc
    .map((l, i) => `<tspan x="40" y="${154 + i * 27}">${esc(l)}</tspan>`)
    .join('')}</text>
<line x1="40" x2="${W - 40}" y1="222" y2="222" stroke="${t.line}" stroke-width="1.5"/>
<text x="37" y="292" font-family="${stacks.display}" font-weight="800" font-size="${metricSize}" letter-spacing="-2" fill="${t.wineText}">${esc(c.metric)}</text>
<text class="mono" font-size="13" fill="${t.muted}">${c.note
    .map((l, i) => `<tspan x="${noteX}" y="${264 + i * 22}">${esc(l)}</tspan>`)
    .join('')}</text>
</svg>`;
}

/* ---------------------------------------------------------------- footer */
// The stave from the header, closed with a final barline.
function footer(t) {
  const W = 1280, H = 132, top = 30, gap = 12, end = 1236;
  const staff = [0, 1, 2, 3, 4]
    .map((i) => `<line x1="44" x2="${end}" y1="${top + i * gap}" y2="${top + i * gap}" stroke="${t.line}" stroke-width="1.2"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="End of page">
<style>${fontCSS('mono')}.mono{font-family:${stacks.mono};letter-spacing:.08em}</style>
${staff}
<rect x="${end - 14}" y="${top}" width="2.5" height="${gap * 4}" fill="${t.muted}"/>
<rect x="${end - 7}" y="${top}" width="7" height="${gap * 4}" fill="${t.muted}"/>
<text x="44" y="${top + gap * 4 + 34}" class="mono" fill="${t.faint}" font-size="14">MADE IN NAIROBI · KEPT IN TUNE BY A GITHUB ACTION</text>
</svg>`;
}

for (const [name, t] of Object.entries(themes)) {
  out(`assets/brand/header-${name}.svg`, header(t));
  out(`assets/brand/footer-${name}.svg`, footer(t));
  for (const c of work) out(`assets/work/${c.id}-${name}.svg`, card(c, t));
}
console.log('built header, footer and', work.length, 'cards, dark and light');
