// Draws the four GitHub cards from live data: the contribution grid, languages, streaks,
// and what I pushed most recently. The GitHub Action runs this every morning with its own token.
//   GITHUB_TOKEN=... node scripts/github-cards.mjs     real data
//   node scripts/github-cards.mjs --sample             made-up data, to check the layout
import { mkdirSync, writeFileSync } from 'node:fs';
import { themes, fontCSS, stacks, esc, baseCSS, svg } from './brand.mjs';

const login = process.env.PROFILE_LOGIN || process.env.GITHUB_REPOSITORY_OWNER || 'IAN-QHAMAU';
const sample = process.argv.includes('--sample');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => new Date(iso + 'T00:00:00Z');
const short = (iso) => `${day(iso).getUTCDate()} ${MON[day(iso).getUTCMonth()]}`;
// Notebook files are mostly saved output, so they would drown out the code itself.
const SKIP_LANGUAGES = new Set(['Jupyter Notebook']);

/* ------------------------------------------------------------------ data */
async function fetchData() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not set (use --sample to draw made-up data)');
  const query = `query($login:String!){user(login:$login){
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount weekday}}}}
    repositories(first:100,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC,orderBy:{field:PUSHED_AT,direction:DESC}){
      nodes{name description pushedAt primaryLanguage{name}
        languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub answered ${res.status}: ${JSON.stringify(json.errors || json)}`);
  const u = json.data.user;
  return {
    total: u.contributionsCollection.contributionCalendar.totalContributions,
    weeks: u.contributionsCollection.contributionCalendar.weeks.map((w) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, weekday: d.weekday })),
    ),
    repos: u.repositories.nodes.map((r) => ({
      name: r.name,
      // Keep the cards black and white: no emoji from repo descriptions.
      description: (r.description || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim(),
      pushedAt: r.pushedAt,
      language: r.primaryLanguage?.name || '',
      languages: r.languages.edges.map((e) => ({ name: e.node.name, size: e.size })),
    })),
  };
}

function sampleData() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364 - start.getUTCDay());
  const weeks = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() === 0) weeks.push([]);
    const busy = 0.5 + 0.5 * Math.sin(weeks.length / 6);
    weeks.at(-1).push({ date: d.toISOString().slice(0, 10), count: rnd() < 0.35 ? 0 : Math.round(rnd() * 14 * busy), weekday: d.getUTCDay() });
  }
  const ago = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const repos = [
    ['sheedigital', 'Bookings, payments and an admin PWA for a services business', 'JavaScript', 1],
    ['THE-14', 'Real-time party quiz for 14 phones', 'TypeScript', 3],
    ['biboscrafts', 'Crochet shop with a yarn builder', 'JavaScript', 6],
    ['FINWISE', 'Personal finance and literacy for Kenya', 'TypeScript', 12],
  ].map(([name, description, language, d]) => ({
    name, description, language, pushedAt: ago(d),
    languages: [{ name: language, size: 90000 + d * 1000 }, { name: 'CSS', size: 40000 }, { name: 'HTML', size: 22000 }, { name: 'PLpgSQL', size: 9000 }],
  }));
  return { total: weeks.flat().reduce((s, d) => s + d.count, 0), weeks, repos };
}

function summarise({ weeks }) {
  const days = weeks.flat();
  let longest = { n: 0 }, run = { n: 0 };
  for (const d of days) {
    run = d.count > 0 ? { n: run.n + 1, from: run.n ? run.from : d.date, to: d.date } : { n: 0 };
    if (run.n > longest.n) longest = { ...run };
  }
  // Today may simply not have started yet, so a streak that ended yesterday still counts.
  let i = days.length - 1;
  if (days[i].count === 0) i--;
  const current = { n: 0 };
  while (i >= 0 && days[i].count > 0) current.n++, (current.from = days[i].date), i--;
  const best = days.reduce((b, d) => (d.count > b.count ? d : b), days[0]);
  return { longest, current, best };
}

/* ---------------------------------------------------------------- cards */
function calendar(data, t) {
  const W = 1280, left = 52, top = 104, step = (W - left) / data.weeks.length, cell = step - 4.6;
  const nonzero = data.weeks.flat().map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const q = (p) => nonzero[Math.floor(p * (nonzero.length - 1))] || 1;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = (n) => (n === 0 ? 0 : n <= cuts[0] ? 1 : n <= cuts[1] ? 2 : n <= cuts[2] ? 3 : 4);

  const cols = data.weeks
    .map((w, i) => {
      const x = left + i * step;
      const cells = w
        .map((d) => `<rect x="${x.toFixed(1)}" y="${(top + d.weekday * step).toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="4" fill="${t.ramp[level(d.count)]}"><title>${d.count} on ${short(d.date)}</title></rect>`)
        .join('');
      return `<g class="fade" style="animation-delay:${(i * 0.018).toFixed(3)}s">${cells}</g>`;
    })
    .join('\n');
  const months = data.weeks
    .map((w, i) => {
      const first = w.find((d) => day(d.date).getUTCDate() === 1);
      if (!first || i > data.weeks.length - 2) return '';
      return `<text x="${(left + i * step).toFixed(1)}" y="${top - 14}" class="mono" font-size="13" fill="${t.muted}">${MON[day(first.date).getUTCMonth()]}</text>`;
    })
    .join('');
  const weekdays = [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']]
    .map(([r, n]) => `<text x="0" y="${(top + r * step + cell * 0.72).toFixed(1)}" class="mono" font-size="13" fill="${t.muted}">${n}</text>`)
    .join('');
  const legendY = top + 7 * step + 22;
  const legend = t.ramp
    .map((c, i) => `<rect x="${W - 152 + i * 20}" y="${legendY}" width="15" height="15" rx="3.5" fill="${c}"/>`)
    .join('');
  const H = legendY + 18;

  return svg({
    w: W, h: H,
    title: `${data.total} contributions in the last year`,
    desc: 'A grid of contributions for each day of the last 12 months, darker for busier days.',
    css: fontCSS('heading', 'body', 'mono') + baseCSS(t),
    body: `<text x="0" y="44" font-family="${stacks.heading}" font-weight="600" font-size="30" fill="${t.ink}">${data.total.toLocaleString('en-US')}<tspan font-family="${stacks.body}" font-weight="400" font-size="22" fill="${t.muted}"> contributions in the last year</tspan></text>
${months}${weekdays}
${cols}
<text x="${W - 160}" y="${legendY + 12}" text-anchor="end" class="mono" font-size="12" fill="${t.muted}">Less</text>${legend}<text x="${W - 46}" y="${legendY + 12}" class="mono" font-size="12" fill="${t.muted}">More</text>`,
  });
}

function languages(data, t) {
  const W = 620, H = 316;
  // Every repo counts once, split by its own mix of languages, so one repo with a huge
  // generated file (an exported report, a bundled library) can't drown out the rest.
  const sizes = new Map();
  for (const r of data.repos) {
    const langs = r.languages.filter((l) => !SKIP_LANGUAGES.has(l.name));
    const repoTotal = langs.reduce((s, l) => s + l.size, 0);
    for (const l of langs) sizes.set(l.name, (sizes.get(l.name) || 0) + l.size / repoTotal);
  }
  const total = [...sizes.values()].reduce((a, b) => a + b, 0) || 1;
  let list = [...sizes].sort((a, b) => b[1] - a[1]).map(([name, size]) => ({ name, share: size / total }));
  if (list.length > 5) list = [...list.slice(0, 5), { name: 'Other', share: list.slice(5).reduce((s, l) => s + l.share, 0) }];
  const shades = [t.accent, t.ramp[3], t.ramp[2], t.ramp[1], t.faint, t.line];

  let x = 0;
  const bar = list
    .map((l, i) => {
      const w = l.share * W;
      const seg = `<rect x="${x.toFixed(1)}" y="64" width="${Math.max(w - 3, 1).toFixed(1)}" height="12" fill="${shades[i]}"/>`;
      x += w;
      return seg;
    })
    .join('');
  const rows = list
    .map((l, i) => {
      const y = 126 + i * 36;
      return `<circle cx="7" cy="${y - 6}" r="6" fill="${shades[i]}"${i === 5 ? ` stroke="${t.faint}"` : ''}/>
<text x="26" y="${y}" font-family="${stacks.body}" font-size="19" fill="${t.ink}">${esc(l.name)}</text>
<text x="${W}" y="${y}" text-anchor="end" class="mono" font-size="15" fill="${t.muted}">${(l.share * 100).toFixed(1)}%</text>`;
    })
    .join('\n');

  return svg({
    w: W, h: H,
    title: 'Languages across my public repositories, each repository counted once',
    desc: list.map((l) => `${l.name} ${(l.share * 100).toFixed(1)}%`).join(', ') + '.',
    css: fontCSS('body', 'mono') + baseCSS(t),
    body: `<text x="0" y="30" class="mono" font-size="14" fill="${t.muted}">LANGUAGES · EACH REPO COUNTS ONCE</text>
<clipPath id="c"><rect x="0" y="64" width="${W}" height="12" rx="6"/></clipPath>
<g clip-path="url(#c)" class="fade">${bar}</g>
${rows}`,
  });
}

function streaks(s, t) {
  const W = 620, H = 316;
  const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
  const range = (a, b) => (a === b ? short(a) : `${short(a)} – ${short(b)}`);
  const block = (y, big, label, detail, strong) =>
    `<text x="0" y="${y}" font-family="${stacks.heading}" font-weight="600" font-size="40" letter-spacing="-.5" fill="${strong ? t.accent : t.ink}">${big}</text>
<text x="170" y="${y - 18}" font-family="${stacks.body}" font-size="19" fill="${t.ink}">${label}</text>
<text x="170" y="${y + 6}" class="mono" font-size="13" fill="${t.muted}">${detail}</text>`;
  return svg({
    w: W, h: H,
    title: 'Contribution streaks',
    desc: `Current streak ${days(s.current.n)}. Longest streak ${days(s.longest.n)}. Most in one day: ${s.best.count}.`,
    css: fontCSS('heading', 'body', 'mono') + baseCSS(t),
    body: `<text x="0" y="30" class="mono" font-size="14" fill="${t.muted}">STREAKS</text>
<g class="fade">${block(118, s.current.n, 'Current streak', s.current.n ? `since ${short(s.current.from)}`.toUpperCase() : 'STARTS WITH THE NEXT COMMIT', true)}</g>
<line x1="0" x2="${W}" y1="152" y2="152" stroke="${t.line}" stroke-width="1.5"/>
<g class="fade" style="animation-delay:.15s">${block(210, s.longest.n, 'Longest streak', s.longest.n ? range(s.longest.from, s.longest.to).toUpperCase() : '-')}</g>
<line x1="0" x2="${W}" y1="244" y2="244" stroke="${t.line}" stroke-width="1.5"/>
<g class="fade" style="animation-delay:.3s">${block(302, s.best.count, 'Most in one day', short(s.best.date).toUpperCase())}</g>`,
  });
}

function lately(data, t) {
  const W = 1280;
  const ago = (iso) => {
    const d = Math.floor((Date.now() - new Date(iso)) / 864e5);
    return d < 1 ? 'TODAY' : d === 1 ? 'YESTERDAY' : d < 14 ? `${d} DAYS AGO` : d < 60 ? `${Math.round(d / 7)} WEEKS AGO` : `${Math.round(d / 30)} MONTHS AGO`;
  };
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s);
  const repos = data.repos.filter((r) => r.name.toLowerCase() !== login.toLowerCase()).slice(0, 4);
  const rows = repos
    .map((r, i) => {
      const y = 92 + i * 62;
      return `<g class="fade" style="animation-delay:${(i * 0.12).toFixed(2)}s"><line x1="0" x2="${W}" y1="${y - 38}" y2="${y - 38}" stroke="${t.line}" stroke-width="1.5"/>
<text x="0" y="${y}" font-family="${stacks.heading}" font-weight="600" font-size="22" fill="${t.ink}">${esc(cut(r.name, 24))}</text>
<text x="330" y="${y}" font-family="${stacks.body}" font-size="18" fill="${t.muted}">${esc(cut(r.description, 62))}</text>
<text x="${W}" y="${y}" text-anchor="end" class="mono" font-size="13" fill="${t.muted}">${esc((r.language || '').toUpperCase())}${r.language ? ' · ' : ''}${ago(r.pushedAt)}</text></g>`;
    })
    .join('\n');
  const H = 92 + repos.length * 62 - 22;
  return svg({
    w: W, h: H,
    title: 'What I pushed most recently',
    desc: repos.map((r) => r.name).join(', ') + '.',
    css: fontCSS('heading', 'body', 'mono') + baseCSS(t),
    body: `<text x="0" y="30" class="mono" font-size="14" fill="${t.muted}">LATELY · LAST PUSHED</text>
${rows}`,
  });
}

/* ------------------------------------------------------------------ run */
const data = sample ? sampleData() : await fetchData();
const s = summarise(data);
mkdirSync('assets/generated', { recursive: true });
for (const [name, t] of Object.entries(themes)) {
  writeFileSync(`assets/generated/calendar-${name}.svg`, calendar(data, t));
  writeFileSync(`assets/generated/languages-${name}.svg`, languages(data, t));
  writeFileSync(`assets/generated/streaks-${name}.svg`, streaks(s, t));
  writeFileSync(`assets/generated/lately-${name}.svg`, lately(data, t));
}
console.log(`${login}${sample ? ' (sample)' : ''}: ${data.total} contributions, streak ${s.current.n}, longest ${s.longest.n}, ${data.repos.length} repos`);
