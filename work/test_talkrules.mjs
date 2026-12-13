// talk combination rules (step dialog), no browser: node test_talkrules.mjs page.html [talks]   (exit 1 on a failed check)
// Runs the page's own dialog code and talk pools in Node with stub globals, over random town states (hour, date, weather,
// place, news, who talks), and checks every talk against the blocks' own conditions and tags.
import fs from 'fs';

const matchEnd = (s, i) => {
  let d = 0, str = false;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') { if (--d === 0) return j + 1; }
  }
  throw new Error('unbalanced');
};
const slice = (h, a, b) => { const i = h.indexOf(a); if (i < 0) throw new Error('missing ' + a); const j = h.indexOf(b, i); if (j < 0) throw new Error('missing ' + b); return [i, j]; };

// the page's dialog code in a closure; set(S) puts a town state into its globals
export function load(file) {
  const h = fs.readFileSync(file, 'utf8');
  const da = slice(h, 'const DIALOG=', ';')[0], db = slice(h, '\nfunction dialogTalk(', '\n  return out;}')[1] + 15;
  const [ta] = slice(h, 'const TALKS=[', ']'), tb = h.indexOf(';', h.indexOf('TALK_HM=[', ta)) + 1;
  const sa = h.indexOf('const STREETS=') + 14, streets = h.slice(sa, matchEnd(h, sa));
  const push = h.slice(...slice(h, 'TALKS.push(...STREETS.flatMap', '\n'));
  const helpers = ['const talkKid=', 'const talkComp='].map(k => h.slice(...slice(h, k, '\n'))).join('\n');
  const NOW = { v: 0 }, R = globalThis.Date;
  class FakeDate extends R { constructor(...a) { a.length ? super(...a) : super(NOW.v); } }
  const body = `let tod=0,weather={},pedClock=0,player={mode:'walk',x:0,z:0},heat=0,STAR=0,toast=()=>{},runOver=()=>{},talkVoice=()=>0,voiceInfo=()=>null,voiceData=null;
const MONTH_T=[-4,-4,0,7,13,16,18,17,12,7,2,-2],peds=[],hash=()=>.5,pick=a=>a[Math.floor(Math.random()*a.length)],stars=()=>STAR;
let bus={at:[]},world={labels:[],street:()=>0},CENTRE=[1e6,1e6],club={x:1e6,z:1e6},STREET_SLUG=[];
${h.slice(ta, tb)}
const STREETS=${streets};
${push}
${helpers}
${h.slice(da, db)}
dlgInit();
return {dialogTalk,dlgFacts,dlgHas,DLG,STREETS,set(S){tod=S.T;weather={kind:S.kind,temp:S.temp};NOW.v=S.date;pedClock=S.clock;STAR=S.wanted?1:0;
  world={labels:S.shop?[{text:'Maxima',x:0,z:0}]:[],street:()=>0};bus={at:S.stop?[{st:{x:0,z:0}}]:[]};CENTRE=S.center?[0,0]:[1e6,1e6];club=S.club?{x:0,z:0}:{x:1e6,z:1e6};STREET_SLUG=[S.slug];
  DLG.ev=S.ev.map(e=>({k:e.k,t:S.clock,x:e.near?0:300,z:0}));}};`;
  const P = new Function('Date', 'NOW', body)(FakeDate, NOW);
  // one talk: the script plus the blocks it was built from, each with the member who said its A lines; the facts as they
  // were before it (a block's set: changes them), from page Q when another page's rules judge it
  P.talk = (S, mem, Q = P) => {
    Q.set(S);Q.DLG.flags = P.DLG.flags;
    const F = Q.dlgFacts(mem, 0, 0);
    P.set(S);
    const before = P.DLG.recent, out = P.dialogTalk(mem, 0, 0), now = P.DLG.recent;
    let n = 0;
    while (n < now.length && !(before.length && now.slice(n, n + 5).every((b, i) => b === before[i]))) n++;
    if (!before.length) n = now.length;
    const blocks = now.slice(0, n).reverse(), parts = [];
    let j = 0;
    for (const b of blocks) {
      while (j < out.length && out[j][0] > 1) j++;
      parts.push({ b, a: out[j][0], at: j });
      for (let k = 0; k < b.l.length; k++) { while (out[j][0] > 1) j++; j++; }
    }
    return { out, parts, F };
  };
  return P;
}

// seeded random numbers; Math.random is the page's own source of chance
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const MONTH_T = [-4, -4, 0, 7, 13, 16, 18, 17, 12, 7, 2, -2], EVS = ['theft', 'busted', 'escaped', 'redlight', 'runover', 'fight', 'clubfight', 'sunk'];

// a random state of the town and who talks in it, as the game would make it; one in 20 has the weather the Y key forced
export function randomState(r, slugs, clock) {
  const day = Math.floor(r() * 730), date = new Date(2026, 0, 1 + day), mo = date.getMonth(), T = Math.floor(r() * 96) / 4;
  const temp = MONTH_T[mo] + 4 * Math.sin((T - 9) / 24 * 2 * Math.PI) + 3 * (2 * r() - 1);
  const kind = r() < .05 ? ['clear', 'rain', 'snow'][Math.floor(r() * 3)] : r() < .35 ? (temp < .5 ? 'snow' : 'rain') : 'clear';
  date.setHours(Math.floor(T), Math.round(T % 1 * 60));
  const ev = r() < .08 ? [{ k: EVS[Math.floor(r() * EVS.length)], near: r() < .5 }] : [];
  const type = r() < .7 ? 'meet' : r() < .67 ? 'comp' : 'kid';
  const S = { T, date: +date, temp, kind, clock, ev, stop: r() < .1, shop: r() < .15, center: r() < .15, club: (T > 20 || T < 4) && r() < .3,
    wanted: r() < .05, slug: r() < .7 ? slugs[Math.floor(r() * slugs.length)] : undefined, type };
  const person = () => { const old = r() < .24; return { look: { male: r() < .5, age: old ? 'old' : 'adult', young: !old && r() < .45 } }; };
  const mem = [person(), person()];
  if (type === 'meet' && r() < .35) mem.push(person());
  if (type === 'kid') mem[1].look = { male: r() < .5, age: 'kid', young: false };
  if (type !== 'meet') mem[1].lead = mem[0];
  return { S, mem };
}

const age = p => p.look.age === 'kid' ? 'kid' : p.look.age === 'old' ? 'old' : p.look.young ? 'young' : 'adult';
const texts = b => b.l.flatMap(l => typeof l === 'string' ? [l] : Object.values(l));
export const kindOf = c => { c = c.replace(/^!/, '');
  return /^(h:|morning|afternoon|evening|night|day|lunch|workday|weekend|school|mon|tue|wed|thu|fri|sat|sun)$|^h:/.test(c) ? 'time'
    : /^(date:|spring|summer|autumn|winter|easter|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(c) ? 'month'
    : /^[AB]=/.test(c) ? 'age' : /^(rain|snow|cold|warm|clear|frost)$/.test(c) ? 'weather' : 'other'; };

// every rule a finished talk must keep; meta(b) gives the block whose conditions and tags judge b (itself, or its twin in
// another page), P the page whose facts judge them
export function judge(tk, mem, meta, P) {
  const bad = [], said = tk.out.map(o => o[1]), parts = tk.parts.map(p => ({ ...p, m: meta(p.b) }));
  // a block may echo itself (Sveikas. / Sveikas.); a line may not come back from another block or a filler
  const from = said.map((t, i) => tk.out[i][0] > 1 ? 'f' + i : parts.filter(p => p.at <= i).length);
  const dup = said.find((t, i) => said.some((u, j) => u === t && from[j] !== from[i]));
  if (dup) bad.push(['repeat', dup]);
  const main = tk.out.filter(o => o[0] < 2);
  if (!tk.F.has('kid') && main.some((o, i) => i && o[0] === main[i - 1][0])) bad.push(['alternate', main.map(o => o[0]).join('')]);
  const want = tk.F.has('meet') ? ['greet', 'topic', 'bye'] : ['topic', 'go'];
  if (want.join() !== parts.map(p => p.b.k).join()) bad.push(['incomplete', parts.map(p => p.b.k).join('+') || 'nothing']);
  const abouts = parts.map(p => p.m.about).filter(Boolean);
  if (new Set(abouts).size < abouts.length) bad.push(['about', abouts.join(' ')]);
  let job = null, gjob = null;
  for (const p of parts) {
    const { m, a } = p, A = mem[a], B = mem[1 - a];
    if (m.k !== p.b.k) bad.push(['kind', m.k + ' played as ' + p.b.k + ': ' + texts(m)[0]]);
    for (const c of m.w) {
      if (/^!?plan$/.test(c)) { if ((c[0] !== '!') !== !!(job && job[2])) bad.push(['plan', c + ' after ' + (job ? job.join(' ') : 'none') + ': ' + texts(m)[0]]); continue; }
      if (/^!?c:/.test(c)) { if ((c[0] !== '!') !== (job && job[0] === c.replace(/^!?c:/, ''))) bad.push(['concept', c + ' after ' + (job ? job[0] : 'none') + ': ' + texts(m)[0]]); continue; }
      if (/^(meet|comp|kid)$/.test(c)) continue;
      if (!P.dlgHas(c, tk.F, A, B)) bad.push(['window:' + kindOf(c), c + ': ' + texts(m)[0]]);
    }
    if (m.tu && [...m.tu].some(r => age(r === 'A' ? A : B) === 'young' && age(r === 'A' ? B : A) === 'old')) bad.push(['tu', texts(m)[0]]);
    if (m.then) {
      if (m.k === 'greet') gjob = m.then[0];
      else if (gjob && m.then[0] !== gjob) bad.push(['greetTopic', gjob + ' then ' + m.then[0] + ': ' + texts(m)[0]]);
      job = [m.then[0], m.then[1] === 'A' ? a : m.then[1] === 'B' ? 1 - a : -1, m.then[2] === 'plan'];
    }
    if ((m.k === 'bye' || m.k === 'go') && m.by && job && job[1] >= 0 && m.by !== 'any' && a !== (m.by === 'own' ? job[1] : 1 - job[1]))
      bad.push(['closerBy', m.by + ' ' + job[0] + ': ' + texts(m)[0]]);
  }
  return bad;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const [file, n = 4000] = process.argv.slice(2);
  const P = load(file), r = rng(7), slugs = P.STREETS.map(s => s.slug);
  Math.random = rng(20261212);
  const count = {}, ex = {};
  let talks = 0, clock = 1000;
  for (let i = 0; i < n; i++) {
    if (i % 30 === 0) { P.DLG.recent = []; P.DLG.flags = new Map(); }
    const { S, mem } = randomState(r, slugs, clock += 25), tk = P.talk(S, mem);
    talks++;
    for (const [k, v] of judge(tk, mem, b => b, P)) { count[k] = (count[k] || 0) + 1; ex[k] = ex[k] || v; }
  }
  let fails = 0;
  const check = (name, keys) => { const c = keys.reduce((s, k) => s + (count[k] || 0), 0); const ok = c === 0; if (!ok) fails++;
    console.log(name, ok ? 'ok' : 'FAIL', JSON.stringify({ talks, n: c, ex: keys.map(k => ex[k]).filter(Boolean) })); };
  check('noLineTwice', ['repeat']);
  check('oneBlockPerSubject', ['about']);
  check('closerByWhoseErrand', ['closerBy', 'concept']);
  check('greetingNarrowsTopic', ['greetTopic']);
  check('noNowCloserAfterPlan', ['plan']);
  check('blocksInTheirWindows', Object.keys(count).filter(k => k.startsWith('window:')).concat(['kind']));
  check('noTuFromYoungToOld', ['tu']);
  check('greetingTopicCloser', ['incomplete']);
  check('speakersAlternate', ['alternate']);
  if (fails) { console.log(fails, 'failed'); process.exit(1); }
  console.log('all passed');
}
