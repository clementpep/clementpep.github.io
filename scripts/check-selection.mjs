/** Validate what Vite actually ships, including unlinked files in public/. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { catalogue, engieLink } from '../src/data/briefs.ts';
import { escape } from '../src/sections/briefs.ts';
import { buildRange, rangeIds } from '../src/data/activity.ts';
import { renderBody } from '../src/sections/render.ts';

const dist = new URL('../dist/', import.meta.url);
const read = async (dir) => (await readdir(new URL(dir + '/', dist))).sort();
const sentinel = 'https://github.com/clementpep/sentinelone-hf-hackathon';
const sources = {
  sentinel,
  hackathon: sentinel + '#readme',
  'engie-team': engieLink,
  engie: engieLink,
};
const photos = {
  sentinel: ['gradio.jpg'],
  'engie-team': ['engie-team.jpg', 'engie-meet.jpg'],
};

const denied =
  /yeu-bar-fishing|yeu-(?:plot|gauge|guide)|amap-app|bar d.yeu|clementpep\/litellm|\b(?:game|games|fishing|juegos?|pesca|jeux?|pêche|crm|twenty)\b|\d{4}-\d{2}-\d{2}|776k|776[,. ]000|170 sales|80[,. ]000|6[,. ]000 consult|270\+|98% less/i;

function checkCopy(text, file) {
  const found = denied.exec(text);
  if (found)
    throw Error(
      'Unexpected public content in ' + file + ' at offset ' + found.index,
    );
}

export function figures(html) {
  return [...html.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]+)<\/dd>/g)].map(
    ([, label, value]) => ({ label, value }),
  );
}

// Run the same check in node:test on the renderer and after Vite on each page.
export function checkSelection(html, lang) {
  checkCopy(html, lang);
  if (/\b(?:notes|notas)\b/i.test(html))
    throw Error('Unexpected public content in ' + lang);
  assert.match(html, /class="headshot" src="\/profile\/clement-peponnet.jpg"/);
  assert.ok(
    html.includes(
      'href="mailto:clement.peponnet@gmail.com">clement.peponnet@gmail.com',
    ),
  );
  const { deliveries, platform, hackathon, infrastructure } = catalogue(lang);
  const stories = [...deliveries, ...platform, ...hackathon, ...infrastructure];
  const articles = [
    ...html.matchAll(
      /<article\b[^>]*data-case="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g,
    ),
  ];
  const overview = articles.slice(deliveries.length, deliveries.length + 3);
  assert.deepEqual(
    overview.map((m) => m[1]),
    ['balance', 'audit', 'fde'],
    lang,
  );
  const cards = articles.filter((m) => !overview.includes(m));
  assert.equal(cards.length, 16, lang);
  assert.match(overview[0][2], /Microsoft Fabric/);
  assert.match(overview[1][2], /AI Champions/);
  assert.match(overview[2][2], /MVP/);
  // The invoice comparison is the only numeric exception in the assessment.
  const invoiceTimes =
    '<time datetime="PT2H">2 h</time> → <time datetime="PT15M">15 min</time>';
  assert.ok(overview[2][2].includes(invoiceTimes), lang);
  const print = html.match(/<p class="work-print">([\s\S]*?)<\/p>/)[1];
  assert.ok(print.includes(invoiceTimes), lang);
  assert.match(print, /\b150\b/, lang);
  assert.doesNotMatch(
    print.replace(invoiceTimes, '').replace('150', ''),
    /[0-9%€]/,
    lang,
  );
  for (const [, key, body] of overview) {
    const copy = (key === 'fde' ? body.replace(invoiceTimes, '') : body)
      .replace(
        /<span class="folio" aria-hidden="true">0[123] \/ 07<\/span>/,
        '',
      )
      .replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(copy, /[0-9%€]/, lang);
  }
  assert.deepEqual(
    figures(
      html.match(/<section [^>]+id="work"[^>]*>([\s\S]*?)<\/section>/)[1],
    ).map((item) => item.value),
    ['0 → 150', '≈50'],
  );
  assert.deepEqual(
    cards.map((m) => m[1]),
    stories.map((b) => b.key),
    lang,
  );
  assert.deepEqual(
    hackathon.map((b) => b.key),
    Object.keys(sources),
    lang,
  );
  const directory = lang === 'en' ? 'studies' : 'studies/' + lang;
  const drawings = [];
  for (const [i, [, key, card]] of cards.entries()) {
    const brief = stories[i];
    const label = lang + '/' + key;
    assert.equal(card.match(/class="evidence"/g)?.length, 1, label);
    if (key === 'ai-hub')
      assert.match(card, /<p class="trained"><strong>150\+<\/strong>/, label);
    for (const fragment of [
      `<h3>${escape(brief.title)}</h3>`,
      `<p class="result">${escape(brief.result)}</p>`,
      `<p>${escape(brief.detail)}</p>`,
      `alt="${escape(brief.alt)}"`,
    ]) {
      assert.ok(card.includes(fragment), label + ' mismatched localized copy');
    }
    for (const [, alt] of card.matchAll(/\balt="([^"]*)"/g)) {
      assert.doesNotMatch(alt.replace('Microsoft 365', ''), /\d|%|€/, label);
    }
    const images = photos[key]?.map((name) => '/events/' + name) ?? [
      '/' + directory + '/' + key + '.svg',
    ];
    if (!photos[key]) drawings.push(key + '.svg');
    assert.deepEqual(
      [...card.matchAll(/src="(\/(?:events|studies)\/[^"]+)"/g)].map(
        (m) => m[1],
      ),
      images,
      label,
    );
    assert.deepEqual(
      [...card.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]),
      sources[key] ? [sources[key]] : [],
      label,
    );

    // Event-wide counts are public. Keep them out of company stories and alt text.
    let detail = brief.detail;
    if (key === 'sentinel') detail = detail.replace(/\b600\b/, '');
    if (key === 'engie-team') detail = detail.replace(/\b80\b/, '');
    // The global staffing baseline is the only approved figure in this summary.
    let result = brief.result;
    if (key === 'procurement') {
      const baseline = { en: '80 FTEs', fr: '80 ETP', es: '80 ETC' }[lang];
      assert.ok(result.includes(baseline), label);
      result = result.replace(baseline, '');
      assert.deepEqual(
        [...card.matchAll(/<time datetime="([^"]+)">([^<]+?)\s*</g)].map(
          ([, duration, text]) => [duration, text],
        ),
        [
          ['PT1H', '1 h'],
          ['PT5M', '5 min'],
        ],
        label,
      );
      assert.doesNotMatch(
        card,
        /alstom|engie|totalenergies|bnp[ -]paribas/i,
        label,
      );
    }
    const copy = [brief.title, result, brief.alt, detail, ...brief.stack]
      .join(' ')
      .replace('Microsoft 365', '');
    assert.doesNotMatch(copy, /\d|%|€/, label);
  }
  assert.deepEqual(
    [
      ...html.matchAll(/href="(https:\/\/github\.com\/clementpep\/[^"]*)"/g),
    ].map((m) => m[1]),
    [sentinel, sentinel + '#readme'],
    lang,
  );
  // The GitHub exception is limited to the public day grid. Do not
  // publish commit contents, repositories or dates in company narratives.
  const calendars = [
    ...html.matchAll(
      /data-range="([^"]+)" data-start="(\d+)" data-counts="([0-9,]+)"/g,
    ),
  ];
  assert.deepEqual(
    calendars.map((c) => c[1]),
    rangeIds().map((r) => r.id),
    lang,
  );
  for (const [, id, start, counts] of calendars) {
    const { days } = buildRange(id);
    assert.equal(Number(start), Date.parse(days[0].date));
    assert.deepEqual(
      counts.split(',').map(Number),
      days.map((d) => d.count),
    );
  }
  const badges = [...html.matchAll(/src="\/badges\/([^"]+\.png)"/g)].map(
    (m) => m[1],
  );
  assert.ok(badges.length > 0, lang);
  return { directory, drawings: drawings.sort(), badges: badges.sort() };
}

async function checkBuild() {
  assert.ok(
    !(await read('.')).includes('screens'),
    'Retired screenshots in dist',
  );
  assert.ok(!(await read('logos')).includes('twenty.png'), 'Retired asset');
  assert.deepEqual(await read('profile'), ['clement-peponnet.jpg']);
  assert.deepEqual(await read('events'), Object.values(photos).flat().sort());
  for (const lang of ['en', 'es', 'fr']) {
    const file = lang === 'en' ? 'index.html' : lang + '/index.html';
    const html = await readFile(new URL(file, dist), 'utf8');
    assert.ok(html.includes('<html lang="' + lang + '"'), file);
    const { directory, drawings, badges } = checkSelection(html, lang);
    for (const course of ['Claude Code 101', 'Claude Code in Action']) {
      assert.equal(html.split(course).length, 2, lang + ' · ' + course);
    }
    const base = 'https://clementpep.github.io/';
    for (const code of ['en', 'es', 'fr']) {
      const href = base + (code === 'en' ? '' : code + '/');
      assert.ok(
        html.includes('hreflang="' + code + '" href="' + href + '"'),
        file,
      );
      if (lang === code)
        assert.ok(html.includes('rel="canonical" href="' + href + '"'), file);
    }
    assert.deepEqual(figures(html), figures(renderBody(lang)), file);
    assert.deepEqual(await read('badges'), badges, file);
    assert.deepEqual(
      await read(directory),
      lang === 'en' ? [...drawings, 'es', 'fr'].sort() : drawings,
      file,
    );
    for (const name of drawings) {
      const path = directory + '/' + name;
      const svg = await readFile(new URL(path, dist), 'utf8');
      const copy = [
        ...svg.matchAll(
          /<(?:text|desc|title)\b[^>]*>([\s\S]*?)<\/(?:text|desc|title)>/g,
        ),
      ]
        .map((m) => m[1].replace(/<[^>]*>/g, ''))
        .join(' ');
      checkCopy(copy, path);
      assert.doesNotMatch(copy, /\d|%|€/, path);
      assert.doesNotMatch(
        svg,
        /<script\b|\bhref=["'](?!data:image\/|#)/i,
        path,
      );
    }
  }
  for (const name of await read('assets')) {
    if (name.endsWith('.js')) {
      const file = 'assets/' + name;
      checkCopy(await readFile(new URL(file, dist), 'utf8'), file);
    }
  }
  console.log(
    'Verified three languages, the Snetor assessment, 16 stories, two hackathons and local media. Daily GitHub counts match the public snapshot. Company figures remain limited to the approved set.',
  );
}

if (import.meta.main) await checkBuild();
