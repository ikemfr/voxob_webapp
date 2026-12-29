// The look: everything fits in every language and size, colours can be read in every theme, icons are drawn, nothing jumps.
import fs from 'node:fs';
import { open, ok, finish } from './lib.mjs';
const LANGS = ['en', 'ja', 'es', 'pt', 'zh'], phone = { ctx: { hasTouch: true, isMobile: true } };
// buttons whose words are cut off or that stick out of the window
const cut = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).filter((e) => { const b = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1 || t.width > b.width + 2 }).map((e) => (e.id || '') + ' ' + e.textContent.trim().slice(0, 18)), sel);
const desk = async (l) => {
  const { p, ctx, errs } = await open(l, { width: 1280, height: 720 }); const a = await cut(p, '#hd button, .rtabs button, #dock button, #lp > * button, #v3top button'); await p.setViewportSize({ width: 1024, height: 600 }); await p.waitForTimeout(300); const b = await cut(p, '#hd button, .rtabs button, #dock button');
  ok(!a.length && !b.length, `${l}: the header, the tabs and the dock fit at 1280 and 1024 px (${[...a, ...b]})`);
  if (l === 'en') {
    const e = await p.evaluate(() => [...document.querySelectorAll('#hd button, .rtabs button, #dock button, #lp button')].filter((b) => b.checkVisibility() && /\p{Extended_Pictographic}/u.test(b.textContent)).map((b) => b.textContent)); ok(!e.length, `no emoji among the buttons, only drawn icons (${e})`);
    await p.evaluate(async () => { const r = await VoxoBAtlas.build(VoxoBAtlas.frameOf('tokyo'), { n: 64, st: 'nat' }); VoxoBAtlas.place(r) }); await p.waitForTimeout(400); ok(await p.evaluate(() => { const r = $('crd').getBoundingClientRect(); return [.1, .5, .9].every((k) => document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2) === $('crd')) }), 'on a small window nothing covers the credit of the map data');
  }
  ok(!errs.length, `${l}: no page errors (${errs.slice(0, 2)})`); await ctx.close();
};
const pocket = async (l) => {
  const { p, ctx, errs } = await open(l, { width: 360, height: 640 }, phone), out = []; for (const [w, h] of [[360, 640], [320, 568]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); out.push(...(await cut(p, '#hd button, #bnav button, #dock button')).map((s) => w + ': ' + s)) }
  ok(!out.length, `${l}: the bars fit on 360 and 320 px (${out})`); ok(!errs.length, `${l}: no page errors (${errs.slice(0, 2)})`); await ctx.close();
};
const themes = async () => {
  const { p, ctx } = await open(); const r = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }), rgb = (s) => { x.clearRect(0, 0, 1, 1); x.fillStyle = s; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }, L = (q) => q.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0), R = (a, b) => { const [m, n] = [L(rgb(a)), L(rgb(b))].sort((p, q) => q - p); return (m + .05) / (n + .05) };
    const probe = document.createElement('i'); document.body.appendChild(probe); const v = (n) => { probe.style.color = ''; probe.style.color = n; return getComputedStyle(probe).color }, out = [];
    for (const o of $('thSel').options) { setTheme(o.value); await new Promise((r) => setTimeout(r, 30)); for (const [a, b, min] of [['var(--tx)', 'var(--b2)', 7], ['var(--t2)', 'var(--b2)', 4.5], ['var(--t3)', 'var(--b1)', 4.5], ['var(--t3)', 'var(--b2)', 4.5], ['var(--ont)', 'var(--onb)', 7], ['var(--act)', 'var(--ac)', 4.5], ['var(--ax, var(--ac))', 'var(--b2)', 4]]) { const k = R(v(a), v(b)); if (k < min) out.push(`${o.value} ${a} on ${b}: ${k.toFixed(1)}`) } } return { out, n: $('thSel').options.length };
  }); ok(r.n >= 7 && !r.out.length, `letters can be read in all ${r.n} themes (${r.out.join('; ')})`); await ctx.close();
};
const steady = async () => {
  const { p, ctx } = await open('ja', { width: 1280, height: 720 }); await p.evaluate(() => { if (!show2D) tog2D(); setTool('frect') }); await p.waitForTimeout(300); const box = () => p.locator('#c2d').boundingBox(), a = await box(); await p.mouse.click(a.x + 60, a.y + 60); await p.mouse.move(a.x + 180, a.y + 180, { steps: 3 }); await p.waitForTimeout(150); const b = await box();
  ok(await p.isVisible('#cnc2D') && a.y === b.y && a.height === b.height, 'the grid stays where it is when Cancel appears in the middle of a shape'); await p.click('#cnc2D'); ok(await p.evaluate(() => !Object.keys(V()).length) && !(await p.isVisible('#cnc2D')), 'Cancel drops the shape');
  await p.evaluate(() => { if (show2D) tog2D(); VoxoBWorlds.world('keep') }); const at = () => { const v = new THREE.Vector3(W / 2, H * .3, D / 2).project(cam), c = c3.getBoundingClientRect(), l = $('lp').getBoundingClientRect().right, r = $('rp').getBoundingClientRect().left, x = c.left + (v.x + 1) / 2 * c.width, y = (1 - v.y) / 2; return { x, mid: (l + r) / 2, y, ok: Math.abs(x - (l + r) / 2) < 40 && y > .25 && y < .8 } };
  await p.waitForFunction(`(${at})().ok`, null, { timeout: 8000 }).catch(() => { }); const m = await p.evaluate(at); ok(m.ok, `the model stands in the middle of the free space (${Math.round(m.x)} for ${Math.round(m.mid)})`); await ctx.close();
};
{ const bad = fs.readFileSync('index.html', 'utf8').match(/font: ?[^;{}]*\dpx[^;{}]* inherit/g) || []; ok(!bad.length, `no font rule that browsers throw away as a whole (${bad.slice(0, 3)})`) }
{ const n = fs.readFileSync('index.html', 'utf8').match(/buymeacoffee|abtSupp/gi) || []; ok(!n.length, 'no donation button left') }
const jobs = [...LANGS.map((l) => () => desk(l)), ...LANGS.map((l) => () => pocket(l)), themes, steady]; let i = 0;
await Promise.all([0, 1, 2].map(async () => { while (i < jobs.length) await jobs[i++]().catch((e) => ok(false, e.message.slice(0, 300))) })); await finish();
