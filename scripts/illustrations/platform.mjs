import {
  captions,
  brass,
  ivory,
  teal,
  slate,
  many,
  group,
  line,
  shape,
  box,
  dot,
  label,
  key,
  mark,
  trace,
  light,
  glass,
  chip,
  check,
  slab,
  port,
  track,
  plate,
} from './art.mjs';

function foundation(lang) {
  const t = captions(lang);
  const grain = many(18, (i) =>
    line(`M${-220 + i * 66} 0l-710 310m0 -310l710 310`, '#8bd6d3', 0.8, 0.075),
  );
  const layers =
    slab(362, 194, 228, 14, 'sea') +
    slab(362, 162, 228, 12, 'ice') +
    many(12, (i) =>
      line(`M${312 + i * 9} ${151 + i * 3.87}l44 -19`, teal, 1, 0.44),
    ) +
    many(2, (i) => trace(`M${316 + i * 90} 109v66`, teal)) +
    slab(362, 112, 228, 13, 'sea') +
    mark('azure', 362, 81, 91) +
    many(4, (i) => light(265 + i * 7, 126 + i * 3, teal, 1.65));
  const apps =
    trace('M438 172L578 114', teal) +
    trace('M448 188L595 127', teal) +
    slab(584, 157, 150, 22, 'gold') +
    mark('azure-aca', 584, 100, 120) +
    light(584, 199, brass, 2.4);
  return plate(
    grain +
      trace('M97 105l110 47 51-23') +
      trace('M142 184l112 47 47-20') +
      chip(97, 96, 'github-actions', 62) +
      label(97, 149, 'GitHub Actions', 20) +
      chip(174, 184, 'terraform', 65) +
      label(174, 241, 'Terraform', 21) +
      apps +
      layers +
      label(362, 281, 'Azure', 22) +
      label(
        583,
        254,
        t('Production apps', 'Aplicaciones', 'Applications en ligne'),
        22,
      ),
  );
}
function manifest(lang) {
  const t = captions(lang);
  const sheet = group(
    131,
    146,
    glass(-84, -101, 168, 202) +
      key(0, -69, t('Manifest', 'Manifiesto', 'Manifeste'), brass, 'middle') +
      line('M-65 -50H65', slate, 1, 0.5) +
      many(
        5,
        (i) =>
          line(
            `M${-63 + (i % 3) * 10} ${-27 + i * 16}h${[54, 23, 42, 38, 19][i]}`,
            i === 0 ? teal : brass,
            5,
            0.88,
          ) +
          line(
            `M${[1, -19, 7, -13, -23][i]} ${-27 + i * 16}h${[40, 66, 30, 44, 55][i]}`,
            slate,
            5,
            0.54,
          ),
      ) +
      label(-64, 81, 'YAML', 21, ivory, 'start') +
      check(49, 72),
  );
  return plate(
    trace('M211 148H495') +
      trace('M286 148C330 148 310 94 352 94H399C440 94 424 148 472 148') +
      port(286, 148) +
      light(352, 94) +
      port(398, 94) +
      check(465, 148, 15) +
      label(
        369,
        62,
        t('Pull request', 'Revisión del código', 'Revue de code'),
        20,
      ) +
      chip(369, 205, 'terraform', 55) +
      line('M369 149v28', teal, 1.4) +
      label(369, 260, 'Terraform', 21) +
      sheet +
      track(473, 507, 148) +
      slab(583, 180, 167, 18, 'sea') +
      slab(583, 158, 167, 13, 'sea') +
      mark('azure-aca', 583, 101, 133) +
      label(583, 261, 'Container Apps', 20),
    '#233b48',
  );
}
function gateway(lang) {
  const t = captions(lang);
  const origin = many(3, (i) =>
    group(
      101,
      65 + i * 79,
      slab(0, 0, 90, 13, i === 1 ? 'gold' : 'sea') + light(0, 24, teal, 2),
    ),
  );
  const flow = many(11, (i) => {
    const dy = (i - 5) * 12;
    return line(
      `M136 ${148 + dy * 1.35}C222 ${148 + dy * 1.5} 237 ${148 + dy * 0.16} 334 ${148 + dy * 0.16}S480 ${148 + dy * 0.85} 565 ${148 + dy * 0.85}`,
      i % 3 === 0 ? teal : brass,
      i % 5 === 0 ? 2.1 : 1,
      0.3 + (i % 3) * 0.22,
    );
  });
  const targets = group(
    598,
    148,
    dot(0, 0, 66, '#122733', '#8db2bf') +
      many(
        7,
        (i) =>
          `<ellipse rx="${10 + i * 8}" ry="66" fill="none" stroke="#84aeae" stroke-width=".92" opacity=".8"/>`,
      ) +
      many(
        5,
        (i) =>
          `<ellipse rx="66" ry="${12 + i * 11}" fill="none" stroke="#84aeae" opacity=".65"/>`,
      ) +
      dot(0, 0, 34, '#0c1720', teal) +
      label(0, 9, t('EU', 'UE', 'UE'), 27, ivory) +
      label(0, 100, t('Inference', 'Inferencia', 'Inférence'), 20),
  );
  return plate(
    flow +
      origin +
      targets +
      dot(353, 149, 112, 'url(#lit)') +
      dot(353, 149, 80, '#12242d', brass) +
      dot(
        353,
        149,
        71,
        'none',
        brass,
        'stroke-dasharray="1 6" stroke-width="4"',
      ) +
      mark('litellm', 353, 149, 93) +
      label(353, 261, 'LiteLLM', 22) +
      light(273, 149) +
      light(433, 149) +
      key(
        353,
        48,
        t('Per-app budgets', 'Presupuesto por app', 'Budget par application'),
        brass,
        'middle',
      ),
  );
}
// Port markers and weekly traces are schematic. No route, date or price
// series comes from the operator's data.
function freight(lang) {
  const t = captions(lang);
  const container = (x, y, color, edge) =>
    group(
      x,
      y,
      box(0, 0, 38, 19, 1, color, edge) +
        many(7, (i) => line(`M${4 + i * 5} 3v13`, edge, 1, 0.56)),
    );
  const ship = group(
    188,
    152,
    shape(
      'M-108 -1H54L70 -12H116L97 24Q92 33 78 33H-82Q-98 32-101 20Z',
      'url(#sea)',
      teal,
      1.8,
    ) +
      shape(
        'M-103 15H102L96 26Q91 32 78 32H-82Q-97 32-101 20Z',
        'url(#gold)',
        brass,
        1.4,
      ) +
      line('M-91 8H83', slate, 1.35) +
      dot(91, 5, 4, '#132428', teal) +
      shape('M-92-2V-24H-97V-40H-62V-24H-67V-2Z', 'url(#glass)', ivory, 1.65) +
      line('M-90-33h7m6 0h8M-81-40V-55M-81-53H-70', ivory, 2) +
      line('M-105-2V-16m209 3V-26', teal, 1.5) +
      container(-57, -23, 'url(#gold)', brass) +
      container(-15, -23, 'url(#sea)', teal) +
      container(27, -23, 'url(#ice)', '#8bc2ef') +
      container(-15, -45, 'url(#ice)', '#8bc2ef') +
      container(27, -45, 'url(#gold)', brass),
  );
  const journey =
    line('M49 103Q180 -12 332 99', brass, 2, 1, 'stroke-dasharray="4 7"') +
    line('M205 40l12 9-14 3', brass, 2.4) +
    port(49, 103) +
    port(332, 99) +
    many(3, (i) =>
      group(
        40 + i * 18,
        189 + i * 10,
        many(5, (i) => line(`M${i * 57} 0q14-6 28 0t29 0`, teal, 1.7, 0.6)),
      ),
    );
  const chart = group(
    389,
    48,
    glass(0, 0, 284, 169, 18) +
      many(5, (i) =>
        line(
          `M${28 + i * 57} 20V151`,
          slate,
          1,
          0.29,
          'stroke-dasharray="2 6"',
        ),
      ) +
      many(3, (i) => line(`M18 ${43 + i * 43}H264`, slate, 1, 0.15)) +
      trace(
        'M28 119C56 117 64 79 85 81S118 88 142 62S181 38 199 52S230 76 256 38',
        brass,
      ) +
      trace(
        'M28 86C46 82 62 119 85 112S120 72 142 91S176 139 199 121S225 84 256 96',
        teal,
      ) +
      light(85, 81, brass) +
      light(199, 52, brass) +
      light(85, 112, teal) +
      light(199, 121, teal),
  );
  return plate(
    journey +
      ship +
      chart +
      label(
        190,
        258,
        t('Freight by port', 'Flete por puerto', 'Tarifs par port'),
        22,
      ) +
      label(
        531,
        258,
        t('Weekly comparison', 'Comparativa semanal', 'Évolution par semaine'),
        22,
      ),
    '#1d3d4d',
  );
}

// Read and write follow distinct paths through the same custom server.
function products(lang) {
  const t = captions(lang);
  const client =
    dot(110, 142, 106, 'url(#lit)') +
    chip(110, 142, 'claude', 102) +
    label(110, 234, 'Claude Enterprise', 21);
  const server =
    dot(360, 142, 56, '#101e25', '#719795') +
    dot(360, 142, 49, 'none', teal, 'stroke-dasharray="1 5" stroke-width="2"') +
    mark('modelcontextprotocol', 360, 142, 57) +
    label(360, 234, t('MCP server', 'Servidor MCP', 'Serveur MCP'), 21);
  const records = group(
    606,
    142,
    slab(0, 15, 139, 14, 'sea', 0.39) +
      slab(0, -7, 139, 12, 'ice', 0.39) +
      slab(0, -29, 139, 13, 'sea', 0.39) +
      shape(
        'M-25 -53L0 -64L25 -53V-28L0 -17L-25 -28Z',
        'url(#gold)',
        brass,
        1.6,
      ) +
      line('M-25 -53L0 -42L25 -53M0 -42V-17', ivory, 1.8) +
      label(0, 92, 'PIM', 23),
  );
  const directions = [0, 1]
    .map((i) => {
      const start = i ? 160 : 552,
        end = i ? 544 : 169,
        h = i ? 157 : 127,
        c = i ? teal : brass;
      return (
        trace(`M${start} ${h}H${end}`, c) +
        [227, 480]
          .map((x) =>
            line(`M${x} ${h - 6}l${i ? 9 : -9} 6 ${i ? -9 : 9} 6`, c, 2.4),
          )
          .join('') +
        label(
          i ? 478 : 228,
          i ? 192 : 106,
          i ? t('Write', 'Escribir', 'Écriture') : t('Read', 'Leer', 'Lecture'),
          21,
          c,
        )
      );
    })
    .join('');
  return plate(directions + client + records + server, '#2b4146');
}

// Feedback travels back from the deployed product to the teams using it.
function improvement(lang) {
  const t = captions(lang);
  const feedback = group(
    105,
    121,
    shape(
      'M-43-42H41Q59-42 59-24V12Q59 30 41 30H-10L-37 49V30H-43Q-59 30-59 13V-25Q-59-42-43-42Z',
      'url(#glass)',
      brass,
      1.8,
    ) + many(3, (i) => dot(-22 + i * 22, -6, 5.5, brass)),
  );
  const deploy = group(
    614,
    123,
    slab(0, 11, 124, 14, 'sea') +
      slab(0, -11, 124, 11, 'sea') +
      dot(0, -42, 30, 'url(#glass)', teal, 'stroke-width="2"') +
      line('M0-29V-55M-12-43L0-55L12-43', teal, 3),
  );
  const agents =
    dot(360, 121, 108, 'url(#lit)') +
    many(3, (i) => {
      const t = (i * Math.PI * 2) / 3 - Math.PI / 2;
      const x = 360 + 69 * Math.cos(t),
        y = 121 + 69 * Math.sin(t);
      return (
        trace(`M${x} ${y}L360 121`) +
        dot(x, y, 11, '#172a30', brass) +
        light(x, y, brass, 3)
      );
    }) +
    dot(360, 121, 46, '#17262d', brass, 'stroke-width="1.6"') +
    line(
      'M343 111l-11 10 11 10 M377 111l11 10-11 10 M365 105l-10 32',
      ivory,
      3,
    );
  return plate(
    trace('M614 162V189Q614 205 591 205H126Q105 205 105 186V174', teal) +
      line('M98 183L105 174L112 183', teal, 2.4) +
      light(360, 205, teal, 3) +
      track(164, 272, 121) +
      track(448, 541, 121) +
      feedback +
      agents +
      deploy +
      label(
        112,
        253,
        t('Bugs &amp; ideas', 'Avisos e ideas', 'Bugs et idées'),
        22,
      ) +
      label(
        360,
        253,
        t('Coding agents', 'Agentes de código', 'Agents développeurs'),
        22,
      ) +
      label(602, 253, t('Deployment', 'Despliegue', 'Déploiement'), 22),
    '#1d333e',
  );
}
function aiHub(lang) {
  const t = captions(lang);
  const book = line(
    'M0 17Q-12 8-24 13V-18Q-12-22 0-13Q12-22 24-18V13Q12 8 0 17ZM0 17V-13',
    teal,
    2.6,
  );
  const ideas = line(
    'M-7 11Q-6 7-11 2A15 15 0 1 1 11 2Q6 7 7 11ZM-6 17H6M-3 22H3',
    brass,
    2.5,
  );
  const lock =
    line('M-3 3L13 19L19 13M4 10L10 4', brass, 3) +
    dot(-10, -5, 11, 'none', brass, 'stroke-width="2.8"');
  const rules =
    shape(
      'M0-22L19-15V-2Q19 13 0 24Q-19 13-19-2V-15Z',
      'url(#sea)',
      teal,
      1.8,
    ) + line('M-7 0l6 6 10-11', ivory, 2.7);
  const relays = [
    [103, 70, book, t('Training', 'Formación', 'Formation')],
    [103, 204, ideas, t('Ideas', 'Ideas', 'Idées')],
    [617, 70, lock, t('Licences', 'Licencias', 'Licences')],
    [617, 204, rules, t('Governance', 'Gobernanza', 'Gouvernance')],
  ]
    .map(([x, y, icon, text], i) => {
      const sign = x < 360 ? 1 : -1;
      const c = i === 0 || i === 3 ? teal : brass;
      const path = `M${x} ${y}h${sign * 74}C${x + 126 * sign} ${y} ${x + 100 * sign} 140 ${x + 167 * sign} 140H360`;
      return (
        trace(path, c) +
        light(x + 74 * sign, y, c, 2.7) +
        glass(x - 36, y - 36, 72, 72, 18) +
        group(x, y, icon) +
        label(x, y + 67, text, 21)
      );
    })
    .join('');
  return plate(
    relays +
      dot(360, 140, 132, 'url(#lit)') +
      dot(
        360,
        140,
        97,
        'none',
        brass,
        'stroke-dasharray="1 6" stroke-width="2"',
      ) +
      dot(360, 140, 87, '#0e2028', brass, 'stroke-width="1.4"') +
      box(293, 92, 134, 48, 13, '#fff') +
      mark('snetor', 360, 116, 117, 35) +
      label(360, 182, 'AI Hub', 29, ivory) +
      light(273, 140, teal) +
      light(447, 140, brass),
    '#244342',
  );
}
export const systems = {
  'landing-zone': foundation,
  'paved-road': manifest,
  gateway,
  pim: products,
  'pim-agents': improvement,
  freight,
  'ai-hub': aiHub,
};
