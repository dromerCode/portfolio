import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { projectCardHTML } from '../site/js/render.js';
import { radarSVG, radarListHTML, levelValue } from '../site/js/radar.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const html = read('site/index.html');
const json = (p) => JSON.parse(read(p));
const base = { id: 'x', tags: [], repo: null, es: { category: 'C', title: 'T', desc: 'D', learned: 'Aprendí <x>' }, en: { category: 'C', title: 'T', desc: 'D' } };

// 1 · nombre como título
test('full name is the main heading and dromerCode is the alias', () => {
  assert.match(html, /<h1 class="title glow[^"]*"[^>]*>DANIEL ROMERO CÓZAR<\/h1>/);
  assert.match(html, /class="dossier__alias">@dromerCode</);
});

// 3 · Pichaflix contado de forma neutra
test('Pichaflix and homelab texts avoid torrent/indexer wording', () => {
  // El nombre "qBittorrent" se mantiene a petición del dueño; se revisan los textos descriptivos
  const pf = json('site/data/pichaflix.json');
  const texts = [...pf.steps, ...json('site/data/homelab.json').services]
    .flatMap((x) => ['es', 'en'].flatMap((l) => [x[l].title, x[l].text, x[l].role, x[l].desc]));
  const text = texts.filter(Boolean).join(' ') + JSON.stringify(pf.storage);
  assert.doesNotMatch(text, /torrent|indexador|indexer|Prowlarr/i);
});

// 4 · capturas o fragmentos + qué aprendí
test('project cards render an image with alt, lazy loading and size', () => {
  const out = projectCardHTML({ ...base, media: { type: 'img', src: 'assets/img/a.png', es: 'Panel', en: 'Dashboard', width: 1200, height: 750 } }, 'en', 0, 'R');
  assert.match(out, /<img class="proj__media" src="assets\/img\/a\.png" alt="Dashboard" loading="lazy" width="1200" height="750">/);
});

test('project cards render code snippets escaped', () => {
  const out = projectCardHTML({ ...base, media: { type: 'code', text: '$ tabmon <on>' } }, 'es', 0, 'R');
  assert.match(out, /<pre class="proj__media proj__code"><code>\$ tabmon &lt;on&gt;<\/code><\/pre>/);
});

test('project cards show what was learned, escaped, only when present', () => {
  assert.match(projectCardHTML(base, 'es', 0, 'R'), /<p class="proj__learned">Aprendí &lt;x&gt;<\/p>/);
  assert.doesNotMatch(projectCardHTML(base, 'en', 0, 'R'), /proj__learned/);
});

test('every project has media and a learned line in both languages', () => {
  for (const p of json('site/data/projects.json')) {
    assert.ok(['img', 'code', 'video'].includes(p.media?.type), p.id);
    const files = p.media.type === 'img' ? [p.media.src] : p.media.type === 'video' ? [p.media.src, p.media.poster] : [];
    for (const f of files) assert.ok(existsSync(new URL(`../site/${f.replace(/^\//, '')}`, import.meta.url)), f);
    assert.ok(p.es.learned && p.en.learned, p.id);
  }
});

// 6 · radar sin porcentajes
test('radar uses focus levels, not percentages', () => {
  assert.ok(levelValue('main') > levelValue('secondary') && levelValue('secondary') > levelValue('learning'));
  assert.equal(levelValue('nonsense'), 0);
  const skills = json('site/data/profile.json').skills;
  for (const s of skills) assert.ok(['main', 'secondary', 'learning'].includes(s.level), s.es);
  const list = radarListHTML(skills, 'es');
  assert.doesNotMatch(list, /\/100/);
  assert.match(list, /FRONTEND: principal/);
  assert.doesNotMatch(radarSVG(skills, 'en'), /NaN/);
  assert.match(html, /data-i18n="radar\.caption"/);
});

// 6b · ponencia destacada en la columna lateral
test('home features the AI congress talk in the side column', () => {
  assert.match(html, /<div class="box side-box dossier__talk">[\s\S]*?<use href="#i-mic"\/>/);
  assert.match(html, /<symbol id="i-mic"/);
  for (const lang of ['es', 'en']) {
    const d = json(`site/i18n/${lang}.json`);
    for (const k of ['talk.k', 'talk.title', 'talk.text', 'talk.meta']) assert.ok(d[k], `${lang}:${k}`);
    assert.match(d['talk.title'], /ANDALU/);
  }
});

// 7 · bio legible
test('bio is not forced to uppercase', () => {
  const rule = read('site/css/style.css').match(/\.bio \{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /uppercase/);
});

// 8 · vista previa al compartir
test('share preview has a light og:image (1200x630 JPEG under 300 KB), twitter card and locale', () => {
  assert.match(html, /<meta property="og:image" content="https:\/\/portfolio\.pichahouse\.es\/assets\/img\/og\.jpg">/);
  assert.match(html, /<meta property="og:image:type" content="image\/jpeg">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta property="og:locale" content="es_ES">/);
  const jpg = readFileSync(new URL('../site/assets/img/og.jpg', import.meta.url));
  // WhatsApp no muestra la vista previa con imágenes grandes
  assert.ok(jpg.length < 300 * 1024);
  // Tamaño en el marcador SOF0/SOF2 del JPEG
  let i = 2;
  while (i < jpg.length && ![0xc0, 0xc2].includes(jpg[i + 1])) i += 2 + jpg.readUInt16BE(i + 2);
  assert.equal(jpg.readUInt16BE(i + 7), 1200);
  assert.equal(jpg.readUInt16BE(i + 5), 630);
});

// 9 · README del repo
test('repo README describes the project with a screenshot', () => {
  const readme = read('README.md');
  assert.match(readme, /portfolio\.pichahouse\.es/);
  assert.match(readme, /!\[[^\]]*\]\(docs\/screenshot\.png\)/);
  assert.ok(existsSync(new URL('../docs/screenshot.png', import.meta.url)));
  assert.match(readme, /deploy\.sh/);
});

// 10 · proyectos de clase en formación
test('projects are pocketpanel, mangado, subtrack, tabmon and cicd; DAW lists class stack without weak examples', () => {
  assert.deepEqual(json('site/data/projects.json').map((p) => p.id), ['pocketpanel', 'mangado', 'subtrack', 'tabmon', 'cicd']);
  const daw = json('site/data/timeline.json')[0];
  for (const lang of ['es', 'en']) {
    assert.doesNotMatch(daw[lang].detail, /juegoNaves|desde cero|from scratch/);
    assert.match(daw[lang].detail, /PHP \(Symfony\)/);
  }
});
