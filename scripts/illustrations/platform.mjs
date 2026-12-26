import {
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

function foundation() {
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
      label(583, 254, 'Production apps', 22),
  );
}
function manifest() {
  const sheet = group(
    131,
    146,
    glass(-84, -101, 168, 202) +
      key(0, -69, 'Manifest', brass, 'middle') +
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
      label(369, 62, 'Pull request', 20) +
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
function crm() {
  const screen =
    glass(214, 49, 302, 196, 13) +
    mark('twenty', 244, 79, 35) +
    label(273, 86, 'Twenty', 21, ivory, 'start') +
    line('M215 106H516', slate, 1, 0.35) +
    many(3, (i) => {
      const x = 233 + i * 92;
      return group(
        x,
        126,
        line('M2 0h46', i === 2 ? teal : brass, 4) +
          many(
            [2, 3, 1][i],
            (j) =>
              box(0, 13 + j * 31, 78, 25, 4, '#293943', '#53646c') +
              dot(12, 25 + j * 31, 4, i === 2 ? teal : brass) +
              line(`M25 ${25 + j * 31}h${j % 2 ? 34 : 41}`, slate, 3, 0.75),
          ),
      );
    });
  return plate(
    screen +
      chip(98, 145, 'entra-id', 72) +
      label(98, 214, 'Entra ID', 21) +
      track(142, 207, 146) +
      mark('postgresql', 614, 142, 72) +
      label(614, 214, 'PostgreSQL', 21) +
      track(523, 568, 146, teal) +
      key(363, 272, 'Country access', teal, 'middle'),
    '#2d3741',
  );
}
function gateway() {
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
      label(0, 9, 'EU', 27, ivory) +
      label(0, 100, 'Inference', 20),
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
      key(353, 48, 'Per-app budgets', brass, 'middle'),
  );
}
function products() {
  return plate(
    mark('sap', 86, 134, 92, 55) +
      track(142, 202, 134) +
      mark('microsoft_fabric', 248, 134, 69) +
      track(292, 360, 134) +
      label(85, 207, 'SAP', 20) +
      label(248, 207, 'Fabric', 20) +
      glass(373, 46, 292, 207) +
      mark('azure-sql', 404, 79, 39) +
      label(436, 86, 'Product data', 22, ivory, 'start') +
      line('M374 111H665', slate, 1, 0.45) +
      group(
        396,
        144,
        dot(7, -6, 6, 'none', brass) +
          label(28, 0, 'AI suggestion', 20, brass, 'start') +
          line('M7 3v37m-5 -5 5 5 5 -5', slate, 1.6) +
          label(28, 36, 'Human review', 20, slate, 'start') +
          check(7, 66, 10) +
          label(28, 73, 'Approved field', 20, teal, 'start'),
      ),
    '#23383d',
  );
}
function reports() {
  const mail = group(
    119,
    139,
    glass(-71, -44, 142, 88, 7) +
      shape('M-68-39L0 10L68-39V40H-68Z', '#233943', teal) +
      line('M-68 38l54-38M68 38L14 0', teal, 1.4) +
      shape('M-69-41H69L0 11Z', 'url(#sea)', teal) +
      dot(0, 7, 10, '#153037', teal) +
      line('M-4 7l3 3 6-7', ivory, 2),
  );
  return plate(
    mail +
      label(119, 222, 'Visit email', 21) +
      track(199, 279, 138) +
      dot(327, 138, 88, 'url(#lit)') +
      chip(327, 138, 'azure-function', 79) +
      label(327, 222, 'Agent', 21) +
      many(3, (i) =>
        trace(`M367 138C423 138 418 ${125 + i * 44} 491 ${125 + i * 44}`, teal),
      ) +
      glass(482, 41, 194, 216) +
      mark('twenty', 514, 73, 35) +
      label(544, 80, 'Twenty', 21, ivory, 'start') +
      line('M482 101H675', slate, 1, 0.35) +
      ['Account', 'Visit', 'Opportunity']
        .map(
          (l, i) =>
            check(505, 129 + i * 44, 10) +
            label(526, 136 + i * 44, l, 19, ivory, 'start'),
        )
        .join(''),
  );
}
function governance() {
  const document = group(
    115,
    138,
    glass(-45, -59, 90, 118, 7) +
      line('M-28-38h41 M-28-23h56 M-28-8h45', slate, 4, 0.85) +
      box(-28, 12, 56, 28, 5, '#35281d', brass) +
      line('M-16 26h32', brass, 3),
  );
  const shield = group(
    602,
    136,
    shape('M0-57L53-36V0Q51 40 0 64Q-51 40-53 0V-36Z', 'url(#sea)', teal, 1.8) +
      line('M0-46L43-29V0Q42 35 0 54Q-42 35-43 0V-29Z', teal, 1, 0.65) +
      line('M-19 0l13 13 27-29', ivory, 5),
  );
  const choice = group(
    355,
    137,
    dot(0, 0, 87, 'url(#lit)') +
      dot(0, 0, 61, '#12242d', brass) +
      line(
        'M-40 0H-23 Q-5 0-5-21 Q-5-33 10-33H24 M-23 0H35 M-23 0 Q-5 0-5 21 Q-5 33 10 33H24',
        brass,
        2,
      ) +
      port(25, -33) +
      light(35, 0, teal, 4) +
      port(25, 33) +
      port(-36, 0),
  );
  return plate(
    document +
      track(177, 277, 137) +
      choice +
      track(433, 533, 137, teal) +
      shield +
      label(115, 247, 'Data classification', 22) +
      label(355, 247, 'Deployment path', 22) +
      label(602, 247, 'Release checks', 22),
  );
}
export const systems = {
  'landing-zone': foundation,
  'paved-road': manifest,
  crm,
  gateway,
  pim: products,
  agents: reports,
  governance,
};
