// Draws the last 12 months of contributions as an audio waveform, one bar per week.
// The GitHub Action runs it every day with its own token. Locally:
//   GITHUB_TOKEN=... node scripts/activity.mjs      real data
//   node scripts/activity.mjs --sample              made-up data, to check the layout
import { mkdirSync, writeFileSync } from 'node:fs';
import { themes, fontCSS, stacks, reducedMotion } from './brand.mjs';

const login = process.env.PROFILE_LOGIN || process.env.GITHUB_REPOSITORY_OWNER || 'IAN-QHAMAU';
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function fetchDays() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not set (use --sample to draw made-up data)');
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-activity' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub answered ${res.status}: ${JSON.stringify(json.errors || json)}`);
  return json.data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
  );
}

function sampleDays() {
  const days = [];
  const end = new Date();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - i);
    const season = 0.5 + 0.5 * Math.sin(i / 40);
    days.push({ date: d.toISOString().slice(0, 10), count: rnd() < 0.3 ? 0 : Math.round(rnd() * 12 * season) });
  }
  return days;
}

function summarise(days) {
  const total = days.reduce((s, d) => s + d.count, 0);
  let longest = 0, run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Today may simply not have started yet, so a streak that ended yesterday still counts.
  let i = days.length - 1;
  if (days[i].count === 0) i--;
  let current = 0;
  while (i >= 0 && days[i].count > 0) current++, i--;
  const perWeekday = Array(7).fill(0);
  for (const d of days) perWeekday[new Date(d.date + 'T00:00:00Z').getUTCDay()] += d.count;
  const busiest = DAYS[perWeekday.indexOf(Math.max(...perWeekday))];

  const weeks = [];
  for (let w = 0; w < days.length; w += 7) {
    const slice = days.slice(w, w + 7);
    weeks.push({ start: slice[0].date, count: slice.reduce((s, d) => s + d.count, 0) });
  }
  return { total, longest, current, busiest: total ? busiest : '-', weeks };
}

function draw(s, t, updated) {
  const W = 1280, H = 410, left = 56, right = 1224, mid = 166, amp = 74;
  const n = s.weeks.length;
  const slot = (right - left) / n;
  const barW = Math.max(4, slot * 0.56);
  const max = Math.max(1, ...s.weeks.map((w) => w.count));
  const top = s.weeks.reduce((b, w, i) => (w.count > s.weeks[b].count ? i : b), 0);

  const bars = s.weeks
    .map((w, i) => {
      const h = w.count ? Math.max(5, Math.sqrt(w.count / max) * amp) : 1.5;
      const x = left + i * slot + (slot - barW) / 2;
      const fill = i === top && w.count ? t.wineText : w.count ? t.mint : t.faint;
      return `<rect class="b" style="animation-delay:${(0.4 + i * 0.045).toFixed(3)}s" x="${x.toFixed(1)}" y="${(mid - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${(h * 2).toFixed(1)}" rx="${(barW / 2).toFixed(1)}" fill="${fill}"/>`;
    })
    .join('');

  const topX = left + top * slot + slot / 2;
  const topH = Math.max(5, Math.sqrt(s.weeks[top].count / max) * amp);
  const topLabel = s.weeks[top].count
    ? `<text x="${Math.min(Math.max(topX, left + 90), right - 90)}" y="${(mid - topH - 14).toFixed(1)}" text-anchor="middle" class="mono" font-size="12" fill="${t.wineText}">BUSIEST WEEK · ${s.weeks[top].count}</text>`
    : '';

  const months = s.weeks
    .map((w, i) => {
      const d = new Date(w.start + 'T00:00:00Z');
      const prev = i ? new Date(s.weeks[i - 1].start + 'T00:00:00Z') : null;
      if (i < 1 || d.getUTCMonth() === prev.getUTCMonth()) return '';
      const x = left + i * slot;
      return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="262" y2="270" stroke="${t.faint}" stroke-width="1.2"/><text x="${(x + 4).toFixed(1)}" y="290" class="mono" font-size="11" fill="${t.faint}">${MONTHS[d.getUTCMonth()]}</text>`;
    })
    .join('');

  const stat = (x, value, label, color = t.text) =>
    `<text x="${x}" y="356" font-family="${stacks.heading}" font-weight="600" font-size="36" letter-spacing="-.5" fill="${color}">${value}</text>` +
    `<text x="${x}" y="382" class="mono" font-size="12" fill="${t.muted}">${label}</text>`;
  const days = (v) => `${v} ${v === 1 ? 'DAY' : 'DAYS'}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">The last 12 months of contributions, drawn as a waveform</title>
<desc id="d">${s.total} contributions. Longest streak ${s.longest} days, current streak ${s.current} days. Busiest weekday: ${s.busiest}.</desc>
<style>${fontCSS('heading', 'mono')}
.mono{font-family:${stacks.mono};letter-spacing:.08em}
.b{animation:show .45s ease-out both}
.track{stroke-dasharray:1170;animation:play 2.6s ease-in-out .4s both}
.head{animation:show .3s ease-out 2.9s both}
@keyframes play{from{stroke-dashoffset:1170}to{stroke-dashoffset:0}}
@keyframes show{from{opacity:0}to{opacity:1}}
${reducedMotion}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>
<text x="${left}" y="58" class="mono" font-size="14" fill="${t.muted}">THE LAST 12 MONTHS, PLAYED BACK</text>
<text x="${right}" y="58" text-anchor="end" class="mono" font-size="12" fill="${t.faint}">ONE BAR PER WEEK · UPDATED ${updated}</text>
<line x1="${left}" x2="${right}" y1="${mid}" y2="${mid}" stroke="${t.line}" stroke-width="1"/>
${bars}
${topLabel}
<line x1="${left}" x2="${right}" y1="262" y2="262" stroke="${t.line}" stroke-width="3" stroke-linecap="round"/>
<line class="track" x1="${left}" x2="${right}" y1="262" y2="262" stroke="${t.mint}" stroke-width="3" stroke-linecap="round"/>
<circle class="head" cx="${right}" cy="262" r="7" fill="${t.mint}"/>
${months}
${stat(left, s.total.toLocaleString('en-US'), 'CONTRIBUTIONS')}
${stat(356, s.longest, `${days(s.longest).split(' ')[1]} · LONGEST STREAK`)}
${stat(656, s.current, `${days(s.current).split(' ')[1]} · CURRENT STREAK`, s.current ? t.mint : t.text)}
${stat(956, s.busiest, 'BUSIEST WEEKDAY')}
</svg>`;
}

const days = process.argv.includes('--sample') ? sampleDays() : await fetchDays();
const summary = summarise(days);
const now = new Date();
const updated = process.argv.includes('--sample')
  ? 'NEVER (SAMPLE DATA)'
  : `${now.getUTCDate()} ${MONTHS[now.getUTCMonth()]} ${now.getUTCFullYear()}`;
mkdirSync('assets/generated', { recursive: true });
for (const [name, t] of Object.entries(themes)) writeFileSync(`assets/generated/activity-${name}.svg`, draw(summary, t, updated) + '\n');
console.log(`${login}: ${summary.total} contributions, longest streak ${summary.longest}, current ${summary.current}`);
