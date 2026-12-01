#!/usr/bin/env node
// Genera index.html a partir de data/cv.json (fuente única del CV). Sin dependencias.
// Uso: node scripts/build.mjs            → escribe index.html
//      node scripts/build.mjs --check    → falla si index.html no coincide con los datos
// BUILD_DATE=AAAA-MM fija el mes «actual» (para pruebas reproducibles); por defecto, el mes en curso.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const cv = JSON.parse(readFileSync(join(ROOT, 'data/cv.json'), 'utf8'));
const CSS_VERSION = '20261130-precision-4';
const JS_VERSION = '20261201-data-1';

// ---------- utilidades ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const years = String(cv.person.yearsOfExperience);
const fill = s => s.replaceAll('{years}', years);
/** Atributos data-en/data-es + contenido en inglés (el JS cambia de idioma). */
const bi = (o, extra = '') => `${extra}data-en="${esc(fill(o.en))}" data-es="${esc(fill(o.es))}">${esc(fill(o.en))}`;
const errors = [];
const fail = msg => errors.push(msg);

const now = (() => {
  const env = process.env.BUILD_DATE;
  if (env && !/^\d{4}-\d{2}$/.test(env)) throw new Error('BUILD_DATE debe tener formato AAAA-MM');
  const d = new Date();
  return env || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
})();
const isYm = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const monthIndex = ym => { const [y, m] = ym.split('-').map(Number); return y * 12 + m - 1; };
const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
};
const monthLabel = (ym, lang) => `${MONTHS[lang][Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;

// ---------- validación y datos derivados ----------
const categories = new Map(cv.categories.map(c => [c.key, c]));
const institutions = cv.institutions.map((inst, mark) => ({ ...inst, mark }));
const instByName = new Map(institutions.map(i => [i.name, i]));
const skillByName = new Map(cv.skills.map(s => [s.en, s]));
const requireSkill = (name, where) => { if (!skillByName.has(name)) fail(`${where}: la competencia «${name}» no existe en "skills"`); };

const credentials = cv.credentials
  .map((c, i) => ({ ...c, i }))
  .sort((a, b) => b.date.localeCompare(a.date) || a.i - b.i);
for (const c of credentials) {
  const where = `Credencial «${c.title}»`;
  if (!isYm(c.date)) fail(`${where}: fecha «${c.date}» no es AAAA-MM`);
  if (!categories.has(c.category)) fail(`${where}: categoría «${c.category}» no está en "categories"`);
  if (!instByName.has(c.institution)) fail(`${where}: institución «${c.institution}» no está en "institutions"`);
  for (const s of c.skills || []) requireSkill(s, where);
}
if (new Set(credentials.map(c => c.title)).size !== credentials.length) fail('Hay credenciales con el mismo título');

const roles = cv.roles
  .map((r, i) => ({ ...r, i }))
  .sort((a, b) => b.start.localeCompare(a.start) || a.i - b.i);
for (const r of roles) {
  const where = `Puesto «${r.id}»`;
  if (!/^[a-z0-9-]+$/.test(r.id)) fail(`${where}: el id solo admite minúsculas, números y guiones`);
  if (!isYm(r.start)) fail(`${where}: inicio «${r.start}» no es AAAA-MM`);
  if (r.end !== undefined && (!isYm(r.end) || r.end < r.start)) fail(`${where}: fin «${r.end}» no es AAAA-MM posterior al inicio`);
  for (const s of r.skills) requireSkill(s, where);
}
if (new Set(roles.map(r => r.id)).size !== roles.length) fail('Hay puestos con el mismo id');

const tagSkill = t => (typeof t === 'string' ? { skill: t } : t);
for (const t of [...cv.coreExpertise, ...cv.topSkills].map(tagSkill)) requireSkill(t.skill, 'Competencias destacadas');
const listed = [...cv.skillGroups.flatMap(g => g.skills), ...cv.additionalSkills];
for (const s of listed) requireSkill(s, 'Directorio de competencias');
for (const s of cv.skills) if (!listed.includes(s.en)) fail(`La competencia «${s.en}» no aparece en ningún grupo ni en "additionalSkills"`);
for (const c of cv.credentials) if (c.featured && !c.title) fail('Credencial destacada sin título');

if (errors.length) {
  console.error('Errores en data/cv.json:\n- ' + errors.join('\n- '));
  process.exit(1);
}

const skillsForSite = cv.skills.map(s => ({
  en: s.en, es: s.es, kind: s.kind,
  roles: roles.filter(r => r.skills.includes(s.en)).map(r => r.id),
  courses: credentials.filter(c => (c.skills || []).includes(s.en)).map(c => c.title),
  source: s.source,
  ...(s.reportedRoles ? { reportedRoles: s.reportedRoles } : {}),
}));

const institutionsShown = [...new Set(credentials.map(c => c.institution))].map(n => instByName.get(n));
const categoryOrder = [...new Set(credentials.map(c => c.category))];
const total = credentials.length;
const institutionTotal = institutionsShown.length + 1; // + universidad del grado
const careerStart = roles.reduce((m, r) => (r.start < m ? r.start : m), roles[0].start);
const startYear = Number(careerStart.slice(0, 4));
const nowYear = Number(now.slice(0, 4));
const currentRoles = roles.filter(r => !r.end).sort((a, b) => a.start.localeCompare(b.start));

// ---------- fragmentos ----------
const skillTag = (t, sep = '') => {
  const { skill, label } = tagSkill(t);
  const s = skillByName.get(skill);
  const lbl = label ? { en: typeof label === 'string' ? label : label.en, es: typeof label === 'string' ? s.es : label.es } : s;
  return `${sep}<button type="button" class="skill-tag skill-${s.kind}" data-skill="${esc(s.en)}" ${bi(lbl)}</button>`;
};
const tagList = list => list.map(t => skillTag(t)).join('\n');

const credentialCard = c => {
  const inst = instByName.get(c.institution);
  return `<article class="credential" data-category="${esc(c.category)}"><div class="credential-heading"><span class="institution-mark mark-${inst.mark}" aria-hidden="true"></span><small>${esc(c.category)} · <time datetime="${c.date}">${c.date}</time></small></div><h3>${esc(c.title)}</h3><p>${esc(c.institution)}</p></article>`;
};

const institutionButton = i => `<button type="button" data-institution="${esc(i.name)}"><span class="institution-mark mark-${i.mark}" aria-hidden="true"></span><span class="institution-name">${esc(i.name)}</span></button>`;

const counts = new Map(cv.categories.map(c => [c.key, credentials.filter(x => x.category === c.key).length]));
const maxCount = Math.max(1, ...counts.values());
const learningArea = (c, i) => `<button class="learning-area tone-${c.tone}" type="button" data-area="${esc(c.key)}"><span class="area-art" aria-hidden="true"><svg viewBox="0 0 80 80">${c.icon}</svg></span><span class="area-index">${String(i + 1).padStart(2, '0')}</span><span class="area-main"><span class="area-name" ${bi({ en: c.key, es: c.es })}</span><span class="area-meter" aria-hidden="true"><i style="--fraction:${counts.get(c.key) / maxCount}"></i></span></span><strong class="area-count">${counts.get(c.key)}</strong><span class="area-arrow" aria-hidden="true">↗</span></button>`;

// Cronología: desde enero del primer año hasta enero del año siguiente al actual.
const axisStart = startYear * 12;
const axisSpan = (nowYear + 1) * 12 - axisStart;
const pct = ym => `${((monthIndex(ym) - axisStart) / axisSpan * 100).toFixed(1)}%`;
const chartRow = r => `<li><a href="#role-${r.id}"><span class="chart-label">${esc(r.chartLabel)}</span><span class="chart-track"><i style="--s:${pct(r.start)};--e:${pct(r.end || now)}"></i></span></a></li>`;
const ticks = [];
for (let y = startYear; y <= nowYear; y += 2) ticks.push(`<span style="--p:${(y - startYear) * 12 / axisSpan * 100}%">${y}</span>`);

const roleDates = r => ({
  en: `${monthLabel(r.start, 'en')} - ${r.end ? monthLabel(r.end, 'en') : 'Present'}`,
  es: `${monthLabel(r.start, 'es')} - ${r.end ? monthLabel(r.end, 'es') : 'Actualidad'}`,
});
const roleEntry = r => `<article id="role-${r.id}" class="career-entry tone-${r.tone}"><div class="career-date"><span ${bi(roleDates(r))}</span><i aria-hidden="true"></i></div><details class="career-card" open><summary><span class="company-mark" aria-hidden="true"><img src="${esc(r.logo.src)}" width="${r.logo.width}" height="${r.logo.height}" alt="" loading="lazy" decoding="async"></span><span class="career-summary"><span class="company">${esc(r.company)}</span><strong class="role-title" ${bi(r.title)}</strong><span class="role-location" ${bi(r.location)}</span><span class="role-type" ${bi(r.type)}</span></span><span class="role-chevron" aria-hidden="true">+</span></summary>${r.description ? `<p class="role-description" ${bi(r.description)}</p>` : ''}${r.bullets.length ? `<ul>${r.bullets.map(b => `<li ${bi(b)}</li>`).join('')}</ul>` : ''}${r.skills.length ? `<div class="role-skills">${tagList(r.skills)}</div>` : ''}</details></article>`;

const skillGroup = g => `<article class="skill-group skill-domain-${g.domain}"><div class="skill-group-heading"><span class="skill-icon" aria-hidden="true">${esc(g.icon)}</span><h4 ${bi(g.title)}</h4></div><div class="skill-tags">${tagList(g.skills)}</div></article>`;

const language = l => `<div class="language-entry"><strong ${bi(l.name)}</strong><span class="language-level" ${bi(l.level)}</span></div>`;

const project = (p, i) => {
  const n = String(i + 1).padStart(2, '0');
  const img = `<img${p.personal ? ' class="plate-mark"' : ''} src="${esc(p.image.src)}" alt="" width="${p.image.width}" height="${p.image.height}" loading="lazy" decoding="async">`;
  const titleId = `${p.id.replace(/-project$/, '')}-title`;
  return `<article class="venture-card${p.personal ? ' personal-project-card' : ''}" id="${esc(p.id)}"${p.personal ? ` aria-labelledby="${titleId}"` : ''}><div class="${p.personal ? 'personal-project-art' : 'venture-art'} project-plate" aria-hidden="true"><span class="plate-label">${esc(p.figure)}</span>${img}<span class="plate-meta">${esc(p.domain)}</span></div><div class="venture-copy"><p class="eyebrow" ${bi(p.eyebrow)}</p>${p.personal ? `<h3 id="${titleId}" ${bi({ en: p.name, es: p.name })}</h3>` : `<h3>${esc(p.name)}</h3>`}<p ${bi(p.description)}</p><div class="venture-tags">${p.tags.map(t => `<span ${bi(t)}</span>`).join('')}</div><a class="cta" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" ${bi(p.cta)}</a></div></article>`;
};
const projectIndex = cv.projects.map((p, i) => `<a href="#${esc(p.id)}"><span>${String(i + 1).padStart(2, '0')}</span><b>${esc(p.name)}</b><small>${esc(p.domain)}</small></a>`).join('');

const heroHighlight = h => `<span class="viz-tag" style="--x:${h.x};--y:${h.y}"><small ${bi(h.label)}</small>${esc(h.title)}</span>`;

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person', '@id': `${cv.site.url}#person`, name: cv.person.name, url: cv.site.url,
      jobTitle: currentRoles.map(r => r.title.en),
      worksFor: currentRoles.map(r => ({ '@type': 'Organization', name: r.company, ...(r.companyUrl ? { url: r.companyUrl } : {}) })),
      alumniOf: { '@type': 'CollegeOrUniversity', name: cv.degree.institution },
      hasCredential: { '@type': 'EducationalOccupationalCredential', name: cv.degree.credentialName, credentialCategory: 'degree', recognizedBy: { '@type': 'CollegeOrUniversity', name: cv.degree.institution } },
      knowsAbout: cv.person.knowsAbout,
      homeLocation: { '@type': 'Place', name: cv.person.location },
      sameAs: cv.person.sameAs,
    },
    { '@type': 'WebSite', '@id': `${cv.site.url}#website`, url: cv.site.url, name: cv.site.title, inLanguage: ['en', 'es'], author: { '@id': `${cv.site.url}#person` } },
  ],
};
const scriptJson = o => JSON.stringify(o).replace(/</g, '\\u003c');

const siteData = {
  featured: credentials.filter(c => c.featured).map(c => c.title),
  publicLinks: Object.fromEntries(credentials.filter(c => c.publicUrl).map(c => [c.title, c.publicUrl])),
  logos: Object.fromEntries(institutions.filter(i => i.logo).map(i => [`mark-${i.mark}`, i.logo])),
  linkedinCertifications: `${cv.person.linkedin}details/certifications/`,
  skills: skillsForSite,
};

const S = cv.site, P = cv.person, D = cv.degree;
const ogImage = `${S.url}assets/og-image.jpg`;
const credWord = { en: `${total} credentials`, es: `las ${total}` };

// ---------- página ----------
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(S.description)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(S.title)}"><meta property="og:description" content="${esc(S.description)}"><meta property="og:url" content="${esc(S.url)}"><meta name="color-scheme" content="light"><meta property="og:site_name" content="${esc(P.name)}"><meta property="og:locale" content="${S.locale}"><meta property="og:locale:alternate" content="${S.altLocale}"><meta property="og:image" content="${ogImage}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(S.ogImageAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(S.title)}"><meta name="twitter:description" content="${esc(S.description)}"><meta name="twitter:image" content="${ogImage}"><link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png"><link rel="apple-touch-icon" href="assets/apple-touch-icon.png"><meta name="theme-color" content="#FAF8F5"><title>${esc(S.title)}</title><link rel="canonical" href="${esc(S.url)}"><script type="application/ld+json">${scriptJson(jsonLd)}</script><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&amp;family=Sora:wght@300;400;500;600;700&amp;display=swap" rel="stylesheet"><link rel="stylesheet" href="assets/site.css?v=${CSS_VERSION}"></head><body><a class="skip" href="#education">Skip to content</a><header><a class="brand" href="#education" aria-label="Home"><span class="brand-symbol">SP<span>.</span></span><span class="brand-label">${esc(P.name.toUpperCase())}</span></a><nav class="portfolio-nav" aria-label="Main navigation"><a href="#credentials" data-section="education" data-en="Education &amp; credentials" data-es="Títulos y acreditaciones">Education &amp; credentials</a><a href="#experience" data-section="experience" data-en="Experience" data-es="Experiencia">Experience</a><a class="nav-secondary" href="#projects" data-section="projects" data-en="Projects" data-es="Proyectos">Projects</a></nav><span class="header-coords" aria-hidden="true">${esc(P.coords)}</span><button id="language" type="button" aria-label="Switch language">ES</button><div class="reading-progress" aria-hidden="true"><span id="reading-fill"></span></div></header><div class="page-layout"><aside class="section-rail"><nav class="section-index-nav" aria-label="Page sections"><p class="rail-title" data-en="ON THIS PAGE" data-es="EN ESTA PÁGINA">ON THIS PAGE</p><div class="rail-progress" aria-hidden="true"><span id="rail-progress-fill"></span></div><div class="rail-links"><a href="#education" data-rail="education" aria-current="location"><span class="rail-number" aria-hidden="true">01</span><span class="rail-label" data-en="Degree" data-es="Titulación">Degree</span></a>
<a href="#credentials" data-rail="credentials"><span class="rail-number" aria-hidden="true">02</span><span class="rail-label" data-en="Credentials" data-es="Acreditaciones">Credentials</span></a>
<a href="#institutions" data-rail="institutions"><span class="rail-number" aria-hidden="true">03</span><span class="rail-label" data-en="Institutions" data-es="Instituciones">Institutions</span></a>
<a href="#learning-areas" data-rail="learning-areas"><span class="rail-number" aria-hidden="true">04</span><span class="rail-label" data-en="Fields of study" data-es="Áreas de estudio">Fields of study</span></a>
<a href="#experience" data-rail="experience"><span class="rail-number" aria-hidden="true">05</span><span class="rail-label" data-en="Experience" data-es="Experiencia">Experience</span></a>
<a href="#skills" data-rail="skills"><span class="rail-number" aria-hidden="true">06</span><span class="rail-label" data-en="Skills &amp; languages" data-es="Competencias e idiomas">Skills &amp; languages</span></a>
<a href="#projects" data-rail="projects"><span class="rail-number" aria-hidden="true">07</span><span class="rail-label" data-en="Projects" data-es="Proyectos">Projects</span></a></div><p class="rail-current" id="rail-current" aria-hidden="true">Degree</p></nav></aside><main><div id="education-view" class="portfolio-panel"><section class="hero" id="education"><div class="hero-masthead"><div class="hero-overline"><span class="hero-index" aria-hidden="true">01 —</span><span class="eyebrow" data-en="ACADEMIC &amp; PROFESSIONAL CREDENTIALS" data-es="TÍTULOS Y ACREDITACIONES PROFESIONALES">ACADEMIC &amp; PROFESSIONAL CREDENTIALS</span></div><h1>${esc(P.name)}</h1><div class="hero-rule" aria-hidden="true"></div><p class="hero-context" ${bi(P.heroContext)}</p></div><div class="hero-copy"><p class="eyebrow" data-en="University degree" data-es="Titulación universitaria">University degree</p><h2 class="degree" ${bi(D.title)}</h2><p class="lead" ${bi(D.detail)}</p><div class="degree-institution"><div class="degree-seal" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 13 18 5l15 8-15 8L3 13Z"/><path d="M10 17v9c4 5 12 5 16 0v-9M32 14v10"/></svg></div><div>${esc(D.institution)}<br><span>${esc(D.years)}</span></div></div><div class="hero-actions"><a class="cta" href="#credentials" id="browse" data-en="Explore credentials" data-es="Explorar credenciales">Explore credentials</a><a class="hero-secondary" href="#skills" data-en="Explore expertise ↗" data-es="Explorar competencias ↗">Explore expertise ↗</a></div></div><div class="hero-viz" aria-hidden="true"><div class="viz-tracks"><div class="viz-tracks-inner"><svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" fill="none"><line class="viz-axis" x1="0" y1="300" x2="600" y2="300"/><line class="viz-axis" x1="300" y1="0" x2="300" y2="600"/><path class="viz-track primary" d="M-20 360 C 80 200, 180 200, 280 330 S 480 470, 620 300"/><path class="viz-track dashed" d="M-20 250 C 100 420, 220 430, 320 280 S 520 140, 620 250"/><path class="viz-track faint" d="M-20 450 C 120 330, 260 300, 360 420 S 540 540, 620 430"/><path class="viz-link" d="M280 328 L 430 170"/><path class="viz-cross" d="M274 322 l12 12 M286 322 l-12 12"/><rect class="viz-sat accent" x="276" y="324" width="8" height="8" transform="rotate(45 280 328)"/><rect class="viz-sat open" x="426" y="166" width="8" height="8" transform="rotate(45 430 170)"/><rect class="viz-sat" x="160" y="418" width="7" height="7" transform="rotate(45 163 421)"/></svg></div></div><span class="viz-label viz-label-top">${startYear} → ${nowYear}</span><span class="viz-label viz-label-bottom" data-en="Ground track · GNSS" data-es="Traza en tierra · GNSS">Ground track · GNSS</span>${P.heroHighlights.map(heroHighlight).join('')}</div></section><div class="metrics" aria-label="Portfolio at a glance"><div><strong data-count>${years}+</strong><span data-en="Years of experience" data-es="Años de experiencia">Years of experience</span></div><div><strong id="total">${total}</strong><span data-en="Professional credentials" data-es="Credenciales profesionales">Professional credentials</span></div><div><strong id="institution-total">${institutionTotal}</strong><span data-en="Learning institutions" data-es="Instituciones formadoras">Learning institutions</span></div><div><strong id="area-total">${categoryOrder.length}</strong><span data-en="Learning areas" data-es="Áreas de formación">Learning areas</span></div></div><aside class="spotlight" id="spotlight" aria-labelledby="spotlight-label" hidden><div class="spotlight-top"><span id="spotlight-label" class="eyebrow" data-en="Featured credentials" data-es="Acreditaciones destacadas">Featured credentials</span><span id="spot-position"></span></div><button type="button" class="spot-card" id="spot-open"><span id="spot-mark" class="institution-mark" aria-hidden="true"></span><span id="spot-provider" class="spot-provider"></span><span id="spot-title" class="spot-title"></span><span id="spot-date" class="spot-date"></span><span class="spot-link" data-en="View credential ↗" data-es="Ver acreditación ↗">View credential ↗</span></button><div class="spot-controls"><button type="button" id="spot-prev" aria-label="Previous credential">←</button><div id="spot-dots"></div><button type="button" id="spot-next" aria-label="Next credential">→</button><button type="button" id="spot-pause" aria-label="Pause slideshow">Ⅱ</button></div><p class="spot-note" id="spot-pause-note" hidden data-en="Autoplay is off because your device asks for reduced motion. Use the arrows to browse." data-es="La reproducción automática está desactivada porque tu dispositivo pide reducir el movimiento. Usa las flechas para navegar.">Autoplay is off because your device asks for reduced motion. Use the arrows to browse.</p></aside><section id="credentials"><div class="section-index"><span>01</span><span data-en="PROFESSIONAL CREDENTIALS" data-es="ACREDITACIONES PROFESIONALES">PROFESSIONAL CREDENTIALS</span></div><h2 data-en="Education &amp; credentials" data-es="Títulos y acreditaciones">Education &amp; credentials</h2><p data-en="Professional courses and certifications, distinct from the university degree above." data-es="Cursos y certificaciones profesionales, distintos de la titulación universitaria anterior.">Professional courses and certifications, distinct from the university degree above.</p><div class="library-layout"><aside class="library-filters"><h3 data-en="Refine your search" data-es="Filtrar resultados">Refine your search</h3><p class="filter-help" data-en="Search by credential, institution or documented skill." data-es="Busca por acreditación, institución o competencia documentada.">Search by credential, institution or documented skill.</p><div class="controls"><div class="field field-search"><label class="field-label" for="search" data-en="Search" data-es="Buscar">Search</label><input type="search" id="search" placeholder="Search courses or institutions"></div><div class="field"><label class="field-label" for="category" data-en="Category" data-es="Categoría">Category</label><select id="category"><option value="">All categories</option>${categoryOrder.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}</select></div><div class="field"><label class="field-label" for="year" data-en="Year" data-es="Año">Year</label><select id="year"><option value="">All years</option></select></div></div><div class="filterbar"><div id="chips" aria-label="Credential categories"></div><button id="reset" type="button" data-en="Clear filters" data-es="Limpiar filtros">Clear filters</button></div></aside><div class="library-results"><div class="catalogue-toolbar"><p id="count" role="status">${total} credentials</p><div class="view-controls" id="view-controls" hidden><button type="button" id="view-grid" aria-pressed="true" data-en="Cards" data-es="Tarjetas">Cards</button><button type="button" id="view-list" aria-pressed="false" data-en="List" data-es="Lista">List</button></div></div><div class="empty-state" id="empty-results" hidden><p data-en="No credentials match these filters. Try another term or clear the filters to see all ${credWord.en}." data-es="No hay acreditaciones que coincidan con estos filtros. Prueba otro término o limpia los filtros para ver ${credWord.es}.">No credentials match these filters. Try another term or clear the filters to see all ${credWord.en}.</p><button type="button" class="empty-action" data-reset-filters data-en="Clear filters" data-es="Limpiar filtros">Clear filters</button></div><div class="grid" id="catalogue">${credentials.map(credentialCard).join('\n')}</div><button id="more" type="button" class="more" hidden data-en="Show all credentials" data-es="Ver todas las credenciales">Show all credentials</button><p><a href="${esc(siteData.linkedinCertifications)}" data-en="View credential details on LinkedIn" data-es="Consultar detalles de certificaciones en LinkedIn">View credential details on LinkedIn</a></p></div></div></section><section id="institutions" class="institutions" aria-labelledby="institutions-title"><div class="section-index"><span>02</span><span data-en="THE INSTITUTIONS" data-es="LAS INSTITUCIONES">THE INSTITUTIONS</span></div><h2 id="institutions-title" data-en="Where I have learned." data-es="Dónde me he formado.">Where I have learned.</h2><div class="institution-rail-head"><p class="note" data-en="Select an institution to see its credentials here." data-es="Selecciona una institución para ver sus acreditaciones aquí.">Select an institution to see its credentials here.</p><div class="institution-actions"><button type="button" id="institution-toggle" hidden aria-controls="institution-rail" aria-expanded="false" data-en="View all institutions" data-es="Ver todas las instituciones">View all institutions</button><div class="rail-controls" hidden id="rail-controls"><button type="button" id="rail-prev" aria-label="Previous institutions">←</button><button type="button" id="rail-next" aria-label="Next institutions">→</button></div></div></div><div class="institution-grid" id="institution-rail">${institutionsShown.map(institutionButton).join('')}</div><p class="note" data-en="Professional development courses, not academic degrees or institutional endorsements." data-es="Cursos de formación complementaria, no titulaciones ni avales institucionales.">Professional development courses, not academic degrees or institutional endorsements.</p></section><section id="learning-areas" class="learning-section" aria-labelledby="learning-title"><div class="section-index"><span>03</span><span data-en="FIELDS OF STUDY" data-es="ÁREAS DE ESTUDIO">FIELDS OF STUDY</span></div><div class="section-lead"><div><h2 id="learning-title" data-en="A multidisciplinary education" data-es="Una formación multidisciplinar">A multidisciplinary education</h2><p class="note" data-en="Explore the catalogue by field of study." data-es="Explora el catálogo por área de formación.">Explore the catalogue by field of study.</p></div></div><div class="learning-map">${cv.categories.map(learningArea).join('')}</div></section></div><section id="experience" class="portfolio-panel experience-panel" aria-labelledby="experience-title"><div class="page-intro tone-blue"><div><span class="edition-index" data-en="02 / CAREER" data-es="02 / TRAYECTORIA">02 / CAREER</span><p class="eyebrow" data-en="Professional journey" data-es="Trayectoria profesional">Professional journey</p><h2 id="experience-title" data-en="Professional experience" data-es="Experiencia profesional">Professional experience</h2><p class="page-lead" ${bi(P.careerLead)}</p></div><div class="intro-chart"><div class="intro-number"><strong>${startYear}</strong><span data-en="Career beginnings" data-es="Inicio profesional">Career beginnings</span></div><ol class="chart-rows" aria-label="Career timeline, ${startYear} to today">${roles.map(chartRow).join('')}</ol><div class="chart-axis" aria-hidden="true">${ticks.join('')}</div></div></div><div class="linkedin-about"><h3 data-en="About" data-es="Sobre mí">About</h3>${P.about.map(p => `<p ${bi(p)}</p>`).join('')}<div class="expertise-block"><h4 data-en="Core expertise" data-es="Áreas de especialización">Core expertise</h4><div class="skill-tags">${tagList(cv.coreExpertise)}</div><h4 data-en="Top skills" data-es="Competencias destacadas">Top skills</h4><div class="skill-tags">${tagList(cv.topSkills)}</div></div></div><div class="timeline-toolbar"><p class="note" data-en="All responsibilities are listed below. Select a role to collapse its details." data-es="Todas las responsabilidades se muestran a continuación. Selecciona un puesto para contraer sus detalles.">All responsibilities are listed below. Select a role to collapse its details.</p><button type="button" id="expand-roles" hidden data-en="Expand all" data-es="Expandir todo">Expand all</button></div><div class="career-timeline" data-axis="${nowYear} → ${startYear}">${roles.map(roleEntry).join('')}</div><div class="professional-skills" id="skills"><div class="skills-heading"><p class="eyebrow" data-en="EXPERTISE" data-es="ESPECIALIZACIÓN">EXPERTISE</p><h3 data-en="Core skills" data-es="Competencias principales">Core skills</h3><p class="skills-intro" data-en="Explore the connection between what I have studied and where I have applied it." data-es="Explora la relación entre lo que he estudiado y dónde lo he aplicado.">Explore the connection between what I have studied and where I have applied it.</p></div><div class="skill-directory-tools"><label for="skill-search" data-en="Search skills" data-es="Buscar competencias">Search skills</label><input id="skill-search" type="search" placeholder="Search skills…"><span id="skill-count" aria-live="polite"></span></div><div class="empty-state" id="skill-empty" hidden><p data-en="No skills match this search. Try a broader term, such as “GNSS” or “Product”." data-es="Ninguna competencia coincide con la búsqueda. Prueba un término más amplio, como «GNSS» o «Producto».">No skills match this search. Try a broader term, such as “GNSS” or “Product”.</p><button type="button" class="empty-action" data-clear-skills data-en="Clear search" data-es="Limpiar búsqueda">Clear search</button></div><p class="note skill-directory-note" data-en="Select a skill to explore its documented experience and training. LinkedIn associations are shown where identifiable; CV-only skills are listed separately." data-es="Selecciona una competencia para consultar su experiencia y formación documentadas. Se muestran las asociaciones identificables de LinkedIn; las competencias exclusivas del CV se indican aparte.">Select a skill to explore its documented experience and training. LinkedIn associations are shown where identifiable; CV-only skills are listed separately.</p><div class="skill-groups">${cv.skillGroups.map(skillGroup).join('\n')}</div><div class="skill-cv"><h4 data-en="Additional CV skills" data-es="Otras competencias del CV">Additional CV skills</h4><div class="skill-tags">${tagList(cv.additionalSkills)}</div></div><div class="language-group"><h4 data-en="Languages" data-es="Idiomas">Languages</h4><div class="language-grid">${cv.languages.map(language).join('')}</div></div></div><p class="note"><a href="https://commons.wikimedia.org/wiki/File:Akka_baseline_logo-RVB400px.png" target="_blank" rel="noopener noreferrer">AKKA logo</a> © AKKA · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · Original, unmodified.</p><a class="cta" href="${esc(P.linkedin)}" target="_blank" rel="noopener noreferrer" data-en="Full profile on LinkedIn ↗" data-es="Perfil completo en LinkedIn ↗">Full profile on LinkedIn ↗</a></section><section id="projects" class="portfolio-panel projects-panel" aria-labelledby="projects-title"><div class="page-intro tone-lavender"><div><span class="edition-index" data-en="03 / PROJECTS" data-es="03 / PROYECTOS">03 / PROJECTS</span><p class="eyebrow" data-en="Selected work" data-es="Trabajo seleccionado">Selected work</p><h2 id="projects-title" data-en="Projects" data-es="Proyectos">Projects</h2><p class="page-lead" data-en="Turning ideas into useful digital products." data-es="Transformando ideas en productos digitales útiles.">Turning ideas into useful digital products.</p></div><nav class="project-index" aria-label="Projects index">${projectIndex}</nav></div>${cv.projects.map(project).join('')}</section></main></div><dialog id="credential-dialog" aria-labelledby="dialog-title"><div class="dialog-shell"><div class="dialog-top"><button type="button" id="dialog-back" hidden data-en="← Back" data-es="← Volver">← Back</button><span class="dialog-label" data-en="Academic &amp; professional development" data-es="Formación académica y profesional">Academic &amp; professional development</span><button type="button" id="dialog-close" aria-label="Close">×</button></div><div id="dialog-content"></div></div></dialog><dialog id="skill-dialog" aria-labelledby="skill-dialog-title"><div class="dialog-shell"><div class="dialog-top"><span class="dialog-label" data-en="Skill connections" data-es="Competencias relacionadas">Skill connections</span><button type="button" id="skill-close" aria-label="Close">×</button></div><div id="skill-dialog-content"></div></div></dialog><footer><div class="footer-inner"><div><span class="footer-monogram">SP.</span><p>${esc(P.name)}</p><p class="note" data-en="Education · Experience · Projects" data-es="Formación · Experiencia · Proyectos">Education · Experience · Projects</p></div><div class="footer-actions"><a href="logo-credits.html" data-en="Logo credits" data-es="Créditos de logotipos">Logo credits</a><a href="#experience" data-en="Experience" data-es="Experiencia">Experience</a><a href="#projects" data-en="Projects" data-es="Proyectos">Projects</a><a href="${esc(P.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><a href="#education" data-en="Back to home ↑" data-es="Volver al inicio ↑">Back to home ↑</a></div></div></footer><script type="application/json" id="cv-data">${scriptJson(siteData)}</script><script src="assets/site.js?v=${JS_VERSION}" defer></script><script src="assets/motion.js?v=20261130-precision-3" defer></script></body></html>`;

const out = join(ROOT, 'index.html');
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== html) {
    console.error('index.html no está al día con data/cv.json. Ejecuta: node scripts/build.mjs');
    process.exit(1);
  }
  console.log('index.html al día.');
} else {
  writeFileSync(out, html);
  console.log(`index.html generado (${total} credenciales, ${roles.length} puestos, ${cv.skills.length} competencias, mes actual ${now}).`);
}
