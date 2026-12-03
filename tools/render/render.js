// Render di un carosello da content/posts/NN-slug.json -> PNG (IG 1080x1350, TikTok 1080x1920)
// Uso: node render.js <slug-file-senza-estensione>   (es. 01-crema-di-zucca-e-castagne)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const FONTS = path.join(__dirname, 'node_modules', '@fontsource');
const slug = process.argv[2];
if (!slug) { console.error('manca slug'); process.exit(1); }
const post = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'posts', slug + '.json'), 'utf8'));
const GEN = path.join(ROOT, 'assets', 'generated', slug);
const OUT = path.join(ROOT, 'output', slug);
const BUILD = path.join(__dirname, 'build', slug);
fs.mkdirSync(BUILD, { recursive: true });

const C = { olive: '#566B3A', cream: '#F2E6CE', mustard: '#E8A838', dark: '#384725' };
const F = (fam, w, st) => `@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};src:url('file://${FONTS}/${fam.toLowerCase().replace(' ', '-')}/files/${fam.toLowerCase().replace(' ', '-')}-latin-${w}-${st}.woff2') format('woff2');}`;
const fontCss = [['Playfair Display', 400, 'normal'], ['Playfair Display', 700, 'normal'], ['Playfair Display', 900, 'normal'], ['Playfair Display', 700, 'italic'], ['Playfair Display', 900, 'italic'],
  ['Montserrat', 400, 'normal'], ['Montserrat', 700, 'normal'], ['Montserrat', 900, 'normal']].map(a => F(...a)).join('\n');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const img = f => 'file://' + path.join(GEN, f);
const logo = 'file://' + path.join(ROOT, 'assets', 'logo-badge.png');
const TOTAL = post.slides.length;

const css = (fmt) => `
${fontCss}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:${fmt.h}px;overflow:hidden;background:${C.olive}}
body{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1;font-family:'Montserrat',sans-serif;color:${C.cream};font-size:38px;line-height:1.38;position:relative}
.bg{position:absolute;inset:0;background:${C.olive}}
.bg::after{content:'';position:absolute;inset:0;opacity:.10;mix-blend-mode:multiply;
 background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")}
.safe{position:absolute;left:0;right:0;top:${fmt.pt}px;bottom:${fmt.pb}px;display:flex;flex-direction:column;padding:0 64px}
.hdr{display:flex;justify-content:space-between;align-items:center;height:132px;flex:none;padding-top:8px}
.hdr img{width:92px;height:92px;border-radius:50%}
.cnt{font-weight:700;font-size:36px;letter-spacing:.12em;color:${C.cream}}
.main{flex:1;min-height:0;display:flex;flex-direction:column;padding:12px 0 64px}
h2{font-family:'Playfair Display',serif;font-weight:900;font-size:84px;line-height:1.05;color:${C.cream}}
.bar{width:120px;height:10px;background:${C.mustard};border-radius:5px;margin:24px 0 36px}
.chip{display:inline-flex;align-items:center;gap:10px;background:${C.mustard};color:${C.dark};font-weight:900;font-size:36px;padding:8px 26px;border-radius:40px;letter-spacing:.04em;white-space:nowrap}
.num{width:84px;height:84px;border-radius:50%;background:${C.mustard};color:${C.dark};font-family:'Playfair Display',serif;font-weight:900;font-size:52px;display:flex;align-items:center;justify-content:center;flex:none}
.card{background:${C.dark};border-radius:36px;padding:34px 36px}
.lbl{font-weight:700;font-size:34px;letter-spacing:.1em;text-transform:uppercase}
/* cover */
.cover .photo{position:absolute;inset:0;background:url('${img('cover.png')}') center 18%/cover}
.cover .shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(56,71,37,.55) 0%,rgba(56,71,37,0) 22%,rgba(56,71,37,0) 38%,rgba(56,71,37,.88) 64%,#384725 100%)}
.cover .main{justify-content:flex-end;padding-bottom:70px}
.cover .hook{font-family:'Playfair Display',serif;font-weight:900;font-size:100px;line-height:1.04;color:${C.cream}}
.cover .hook em{color:${C.mustard};font-style:italic}
.cover .ttl{margin-top:34px;font-weight:700;font-size:40px;letter-spacing:.14em;text-transform:uppercase;color:${C.cream}}
.cover .row{margin-top:34px;display:flex;gap:16px}
.cover .sw{font-weight:700;font-size:36px;letter-spacing:.1em;color:${C.cream};margin-top:26px;text-transform:uppercase}
/* scheda */
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px;flex:1;max-height:900px}
.grid .card{display:flex;flex-direction:column;justify-content:center;gap:10px}
.grid .v{font-family:'Playfair Display',serif;font-weight:900;font-size:64px;line-height:1.05;color:${C.mustard}}
.grid .lbl{color:${C.cream}}
.grid .tot{grid-column:1/3;background:${C.mustard}}
.grid .tot .v{color:${C.dark}} .grid .tot .lbl{color:${C.dark}}
/* ingredienti */
.ing{background:${C.cream};color:${C.dark};border-radius:36px;padding:20px 44px;flex:none}
.ing .r{display:flex;gap:28px;padding:16px 0;border-bottom:2px solid rgba(56,71,37,.2);align-items:baseline}
.ing .r:last-child{border-bottom:0}
.ing .q{font-weight:900;width:190px;flex:none;font-size:40px;white-space:nowrap}
.ing .n{font-weight:400;font-size:38px;line-height:1.25}
.ing.f1 .r{padding:9px 0}.ing.f1 .n,.ing.f1 .q{font-size:36px}.ing.f1 .q{width:170px}
.ing.f2 .r{padding:4px 0}.ing.f2 .n,.ing.f2 .q{font-size:34px}.ing.f2 .q{width:160px}
.ing.f3{display:grid;grid-template-columns:1fr 1fr;column-gap:36px;padding:14px 36px}.ing.f3 .r{flex-direction:column;gap:0;padding:8px 0}.ing.f3 .n,.ing.f3 .q{font-size:34px;width:auto}
.note{margin-top:22px;font-size:34px;font-weight:700}
/* passaggio */
.stp{display:flex;flex-direction:column;gap:28px;flex:1;min-height:0}
.s1{align-items:stretch}
.s1 .pic{width:100%;aspect-ratio:1/1;max-height:640px;border-radius:36px;background-size:cover;background-position:center;flex:none}
.s1 .hd{display:flex;align-items:center;gap:22px;margin-top:10px}
.s1 .tx{font-size:44px;line-height:1.36;font-weight:400;margin-top:6px}
.s2{gap:30px}
.s2 .it{display:flex;gap:30px;flex:1;min-height:0;align-items:stretch}
.s2 .pic{width:400px;height:400px;border-radius:32px;background-size:cover;background-position:center;flex:none;align-self:center}
.s2 .bd{display:flex;flex-direction:column;justify-content:center;gap:16px;min-width:0}
.s2 .hd{display:flex;align-items:center;gap:18px}
.s2 .tx{font-size:40px;line-height:1.34}
/* trucco */
.tr{display:flex;flex-direction:column;gap:26px;flex:1;min-height:0}
.tr .card{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px}
.tr .lbl{color:${C.mustard}}
.tr .tx{font-size:40px;line-height:1.32}
/* cta */
.cta .main{justify-content:center;align-items:center;text-align:center;gap:34px}
.cta .lg{width:360px;height:360px;border-radius:50%}
.cta .big{font-family:'Playfair Display',serif;font-weight:900;font-size:78px;line-height:1.08}
.cta .sm{font-size:42px;font-weight:700;line-height:1.3}
.cta .pill{background:${C.mustard};color:${C.dark};font-weight:900;font-size:44px;padding:16px 38px;border-radius:50px;line-height:1.25}
`;

function hdr(i) {
  return `<div class="hdr"><img src="${logo}"><div class="cnt">${i}/${TOTAL}</div></div>`;
}
function wrap(fmt, cls, i, inner, photo = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css(fmt)}</style></head><body class="${cls}">
<div class="bg"></div>${photo}<div class="safe">${hdr(i)}<div class="main">${inner}</div></div></body></html>`;
}
const emph = t => { const w = t.trim().split(' '); const last = w.pop(); return `${esc(w.join(' '))} <em>${esc(last)}</em>`; };
const timeChip = s => `<span class="chip">⏱ ${esc(s.time)}</span>`;

const LAB = { prep: 'Preparazione', cook: 'Cottura', rest: 'Riposo' };
function slideHtml(fmt, s, i) {
  switch (s.type) {
    case 'cover':
      return wrap(fmt, 'cover', i, `
        <div class="hook">${emph(s.hook)}</div>
        <div class="ttl">${esc(s.title)}</div>
        <div class="row"><span class="chip">${esc(s.badge)}</span></div>
        <div class="sw">Scorri per la ricetta →</div>`, `<div class="photo"></div><div class="shade"></div>`);
    case 'scheda': {
      const it = s.items;
      const cells = [['Preparazione', it.prep]];
      if (it.cook && it.cook !== '0 min') cells.push(['Cottura', it.cook]);
      if (it.rest) cells.push(['Riposo', it.rest]);
      cells.push(['Porzioni', it.servings], ['Difficoltà', it.difficulty]);
      const html = cells.map(([l, v]) => `<div class="card"><div class="lbl">${l}</div><div class="v">${esc(v)}</div></div>`).join('');
      return wrap(fmt, 'scheda', i, `<h2>La scheda</h2><div class="bar"></div><div class="grid">${html}<div class="card tot"><div class="lbl">Tempo totale</div><div class="v">${esc(it.total)}</div></div></div>`);
    }
    case 'ingredienti': {
      const rows = s.items.map(x => `<div class="r"><div class="q">${esc(x.qty)}</div><div class="n">${esc(x.name)}</div></div>`).join('');
      const note = s.note ? `<div class="note">${esc(s.note)}</div>` : '';
      return wrap(fmt, 'ingr', i, `<h2>Ingredienti</h2><div class="bar" style="margin:20px 0 28px"></div><div class="ing">${rows}</div>${note}`);
    }
    case 'passaggio': {
      const its = s.items;
      if (its.length === 1) {
        const x = its[0];
        return wrap(fmt, 'pas', i, `<div class="stp s1"><div class="pic" style="background-image:url('${img('step-' + x.n + '.png')}')"></div>
          <div class="hd"><div class="num">${x.n}</div>${timeChip(x)}</div><div class="tx">${esc(x.text)}</div></div>`);
      }
      const rows = its.map(x => `<div class="it"><div class="pic" style="background-image:url('${img('step-' + x.n + '.png')}')"></div>
        <div class="bd"><div class="hd"><div class="num">${x.n}</div>${timeChip(x)}</div><div class="tx">${esc(x.text)}</div></div></div>`).join('');
      return wrap(fmt, 'pas', i, `<div class="stp s2">${rows}</div>`);
    }
    case 'trucco': {
      const t = s.items;
      return wrap(fmt, 'tr', i, `<h2 style="font-size:72px">Prima di servire</h2><div class="bar" style="margin:16px 0 24px"></div><div class="tr">
        <div class="card"><div class="lbl">💡 Il trucco</div><div class="tx">${esc(t.tip)}</div></div>
        <div class="card"><div class="lbl">⚠️ Da evitare</div><div class="tx">${esc(t.error)}</div></div>
        <div class="card"><div class="lbl">🥡 Conservazione</div><div class="tx">${esc(t.storage)}</div></div></div>`);
    }
    case 'cta': {
      const [a, b, c] = s.items;
      return wrap(fmt, 'cta', i, `<img class="lg" src="${logo}"><div class="big">${esc(a)}</div><div class="sm">${esc(b)}</div><div class="pill">${esc(c)}</div>`);
    }
  }
}

// ---- controlli di qualità (eseguiti nella pagina) ----
const qa = () => {
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const parse = c => (c.match(/[\d.]+/g) || []).map(Number);
  const issues = [];
  const isCover = document.body.classList.contains('cover');
  const main = document.querySelector('.main');
  if (main.scrollHeight > main.clientHeight + 1) issues.push(`overflow main ${main.scrollHeight}>${main.clientHeight}`);
  const safe = document.querySelector('.safe').getBoundingClientRect();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; let minFont = 999;
  while ((n = walker.nextNode())) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize); minFont = Math.min(minFont, fs);
    if (fs < 34) issues.push(`font ${fs}px: ${n.textContent.trim().slice(0, 30)}`);
    const r = el.getBoundingClientRect();
    if (r.bottom > safe.bottom + 1 || r.top < safe.top - 1 || r.right > 1080 - 20 || r.left < 20) issues.push(`fuori area sicura: ${n.textContent.trim().slice(0, 30)}`);
    if (!isCover) {
      let bg = null, e = el;
      while (e && !bg) { const c = parse(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length === 3 || c[3] > .9)) bg = c; e = e.parentElement; }
      bg = bg || [86, 107, 58];
      const fg = parse(cs.color); const L1 = lum(fg), L2 = lum(bg);
      const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
      const large = fs >= 24 && parseInt(cs.fontWeight) >= 700 || fs >= 32;
      if (ratio < (large ? 3 : 4.5)) issues.push(`contrasto ${ratio.toFixed(2)}: ${n.textContent.trim().slice(0, 30)}`);
    }
  }
  return { issues, minFont };
};

(async () => {
  const browser = await chromium.launch();
  const formats = { instagram: { h: 1350, pt: 0, pb: 0 }, tiktok: { h: 1920, pt: 220, pb: 350 } };
  // tiktok: area utile 1920-220-350 = 1350 (stessa composizione dell'IG); 350 < 380 richiesti? vedi sotto
  formats.tiktok.pb = 380; // rispetto del vincolo: 1920-220-380 = 1320 di area utile
  const report = [];
  for (const [name, fmt] of Object.entries(formats)) {
    const dir = path.join(OUT, name); fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1080, height: fmt.h }, deviceScaleFactor: 1 });
    for (let k = 0; k < post.slides.length; k++) {
      const html = slideHtml(fmt, post.slides[k], k + 1);
      const f = path.join(BUILD, `${name}-${String(k + 1).padStart(2, '0')}.html`);
      fs.writeFileSync(f, html);
      await page.goto('file://' + f); await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { const ing = document.querySelector('.ing'); if (!ing) return; const m = document.querySelector('.main'); for (const c of ['f1', 'f2', 'f3']) { if (m.scrollHeight <= m.clientHeight) break; ing.classList.remove('f1', 'f2', 'f3'); ing.classList.add(c); } });
      const r = await page.evaluate(qa);
      report.push({ fmt: name, slide: k + 1, type: post.slides[k].type, ...r });
      await page.screenshot({ path: path.join(dir, `${String(k + 1).padStart(2, '0')}.png`) });
    }
    await page.close();
  }
  // caption
  const cap = `INSTAGRAM\n${post.caption_ig}\n\n${post.hashtags.join(' ')}\n\n---\nTIKTOK\n${post.caption_tiktok}\n\n${post.hashtags.join(' ')}\n`;
  fs.writeFileSync(path.join(OUT, 'caption.txt'), cap);
  // contact sheet
  const grid = (name, w, h) => `<div class="g">${post.slides.map((_, k) => `<img src="file://${OUT}/${name}/${String(k + 1).padStart(2, '0')}.png" width="${w}" height="${h}">`).join('')}</div>`;
  const sheet = `<html><body style="margin:0;background:#222;padding:24px;display:flex;gap:40px;align-items:flex-start;font-family:sans-serif"><style>.g{display:grid;grid-template-columns:repeat(3,400px);gap:12px}</style>
   ${grid('instagram', 400, 500)}${grid('tiktok', 400, 711)}</body></html>`;
  fs.writeFileSync(path.join(BUILD, 'sheet.html'), sheet);
  const sp = await browser.newPage({ viewport: { width: 2600, height: 2300 } });
  await sp.goto('file://' + path.join(BUILD, 'sheet.html'));
  await sp.screenshot({ path: path.join(OUT, 'contact-sheet.png'), fullPage: true });
  await browser.close();
  const bad = report.filter(r => r.issues.length);
  console.log('slide controllati:', report.length, '| font minimo:', Math.min(...report.map(r => r.minFont)));
  bad.forEach(r => console.log('PROBLEMA', r.fmt, r.slide, r.type, r.issues));
  if (!bad.length) console.log('QA ok: nessun overflow, font>=34, contrasto AA');
})();
