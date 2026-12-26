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
  port,
  track,
  plate,
} from './art.mjs';

function consultants() {
  const user = (x, y, tint, c) =>
    group(
      x,
      y,
      shape('M-31 31Q-30 3 0 4Q30 3 31 31Q0 41-31 31Z', tint, c, 1.5) +
        dot(0, -18, 16, tint, c, 'stroke-width="1.5"'),
    );
  const people =
    user(83, 101, 'url(#sea)', teal) +
    user(157, 101, 'url(#sea)', teal) +
    user(120, 146, 'url(#gold)', brass);
  return plate(
    people +
      label(121, 237, 'Consultants', 21) +
      track(210, 257, 119) +
      dot(299, 118, 35, '#193134', teal) +
      label(299, 126, 'SSO', 21) +
      track(340, 383, 119) +
      chip(430, 119, 'litellm', 78) +
      label(430, 201, 'LiteLLM', 21) +
      ['Models', 'Agents', 'MCP tools']
        .map((l, i) => {
          const y = 62 + i * 71;
          return (
            trace(`M470 119C512 119 504 ${y} 555 ${y}`, teal) +
            glass(554, y - 23, 133, 46, 8) +
            label(620, y + 7, l, 20)
          );
        })
        .join('') +
      key(360, 270, 'Enterprise access', slate, 'middle'),
    '#263543',
  );
}
function procurement() {
  const request = group(
    97,
    149,
    box(-46, -67, 92, 134, 3, 'url(#paper)') +
      line('M-30-47H6 M-30-32H28 M-30-18H19', '#32525e', 5) +
      many(3, (i) => line(`M-30 ${6 + i * 17}h32m12 0h15`, '#826952', 4, 0.78)),
  );
  const rules = group(
    394,
    82,
    glass(-119, -32, 238, 64, 7) +
      group(
        -87,
        0,
        line('M-14-6l4 4 7-8 M-14 8l4 4 7-8', teal, 2.2) +
          line('M3-6h14M3 8h14', slate, 2.8),
      ) +
      label(-53, 7, 'Business rules', 21, ivory, 'start'),
  );
  const agents = group(
    394,
    214,
    glass(-119, -32, 238, 64, 7) +
      mark('dataiku', -87, 0, 36) +
      label(-53, 7, 'AI confidence', 21, ivory, 'start'),
  );
  const flow = [82, 214]
    .map(
      (y, i) =>
        trace(`M143 149H176C225 149 198 ${y} 275 ${y}`, i ? teal : brass) +
        trace(`M513 ${y}C593 ${y} 541 149 615 149`, i ? teal : brass),
    )
    .join('');
  return plate(
    flow +
      request +
      port(176, 149) +
      rules +
      agents +
      dot(623, 149, 64, 'url(#lit)') +
      dot(623, 149, 45, '#10232b', brass) +
      line('M601 148l14 15 29-31', teal, 5) +
      label(97, 261, 'Request', 22) +
      label(624, 261, 'Review', 22),
    '#23363d',
  );
}
function hackathon() {
  // A contour study, not a geographical forecast.
  const contour = many(15, (i) => {
    const t = i / 14;
    const d = many(144, (j) => {
      const a = (j / 144) * Math.PI * 2;
      const r =
        25 +
        140 * t +
        Math.sin(4 * a + t * 3) * 11 +
        Math.sin(7 * a + t * 4) * 6;
      return (
        (j ? 'L' : 'M') +
        (122 + Math.cos(a) * r * 0.9).toFixed(1) +
        ' ' +
        (140 + Math.sin(a) * r * 0.7).toFixed(1)
      );
    });
    return line(d + 'Z', i < 4 ? brass : teal, 1.3, 1 - 0.045 * i);
  });
  return plate(
    contour +
      dot(122, 140, 21, '#12282c', brass) +
      light(122, 140, brass, 5) +
      line('M122 120v-14M122 160v14M102 140H88M142 140h14', brass, 1.5) +
      label(127, 277, 'Local risks', 20) +
      track(266, 313, 139) +
      mark('huggingface', 361, 139, 71) +
      label(361, 207, 'Agents', 21) +
      track(405, 467, 139) +
      glass(483, 56, 190, 166) +
      mark('gradio', 520, 95, 35) +
      label(553, 103, 'Gradio', 21, ivory, 'start') +
      line('M504 132h140m-140 20h122m-122 20h81', slate, 5, 0.75) +
      check(642, 190, 13) +
      label(577, 265, 'Guidance', 20),
  );
}
function services() {
  return plate(
    chip(109, 145, 'kubernetes', 95) +
      label(109, 235, 'Kubernetes', 21) +
      many(3, (i) => {
        const y = 62 + i * 87;
        const icon =
          i === 0
            ? mark('modelcontextprotocol', 366, y, 39)
            : i === 1
              ? box(312, y - 17, 108, 34, 4, '#fff') +
                mark('microsoft', 366, y, 95)
              : mark('python', 366, y, 43);
        return (
          trace(`M156 145C254 145 192 ${y} 302 ${y}`, i === 1 ? brass : teal) +
          port(269, y + (i === 0 ? 3 : i === 2 ? -4 : 0)) +
          glass(298, y - 34, 367, 68, 9) +
          icon +
          line(`M432 ${y - 18}v36`, slate, 1, 0.4) +
          label(
            454,
            y + 7,
            ['Web search', 'Reports', 'Python sandbox'][i],
            21,
            ivory,
            'start',
          )
        );
      }),
    '#1c344b',
  );
}
function document(x, y, title, other = false) {
  return group(
    x,
    y,
    box(-83, -99, 166, 210, 2, '#000', 'none', 'opacity=".23"') +
      box(-86, -105, 166, 210, 2, 'url(#paper)') +
      label(-69, -67, title, 22, '#1c3339', 'start', 'letter-spacing=".25"') +
      box(-69, -49, 131, 69, 2, '#245260') +
      shape('M-69 14L-40-29L-11 0L17-21L62 11V20H-69Z', '#5a9899') +
      dot(31, -29, 9, '#ffd098') +
      many(4, (i) =>
        line(
          `M-67 ${39 + i * 13}h${(other ? [119, 125, 108, 76] : [123, 102, 121, 59])[i]}`,
          '#6a6659',
          4,
          0.8,
        ),
      ),
  );
}
function slides() {
  const deck = (x, y, n, art) =>
    group(
      x,
      y,
      box(4, 8, 194, 110, 4, '#070d10') +
        box(
          0,
          0,
          194,
          110,
          4,
          n === 1 ? 'url(#sea)' : 'url(#paper)',
          '#f0d7b6',
        ) +
        art,
    );
  return plate(
    glass(43, 95, 162, 94) +
      mark('modelcontextprotocol', 124, 124, 39) +
      label(124, 168, 'Prompt', 21) +
      track(219, 283, 142) +
      deck(
        443,
        31,
        2,
        box(20, 19, 75, 7, 1, '#334d53') +
          many(5, (i) =>
            line(`M20 ${37 + i * 11}h${100 - i * 4}`, '#637472', 4),
          ) +
          box(132, 18, 42, 66, 2, '#c18255'),
      ) +
      deck(
        370,
        88,
        3,
        box(20, 18, 99, 9, 2, '#243b43') +
          many(3, (i) => box(20 + i * 55, 42, 43, 51, 2, '#58908b')),
      ) +
      deck(
        297,
        146,
        1,
        line('M21 25H76', brass, 2) +
          label(21, 62, 'Proposal', 29, ivory, 'start') +
          line('M21 80H135', slate, 3),
      ) +
      mark('azure', 635, 205, 51) +
      label(635, 257, 'Azure', 20),
    '#2d3840',
  );
}
function translation() {
  return plate(
    document(133, 150, 'Overview') +
      track(232, 306, 151) +
      chip(359, 150, 'mistralai', 74) +
      label(359, 221, 'Mistral', 20) +
      track(411, 487, 151) +
      document(592, 150, 'Synthèse', true),
    '#40352f',
  );
}
export const studies = {
  consultants,
  procurement,
  hackathon,
  mcp: services,
  slides,
  translation,
};
