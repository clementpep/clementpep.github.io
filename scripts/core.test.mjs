import { test } from "node:test";
import assert from "node:assert/strict";
import { pose, stops } from "../src/core/pose.ts";
import { hero, projects, timeline } from "../src/data/content.ts";
import { destinations } from "../src/data/navigation.ts";
test("all seven persistent shards return to their cut and stay continuous", () => {
  for (let i = 0; i < 8; i++) {
    const path = Array.from({ length: 1001 }, (_, j) => pose(j / 1000, i));
    for (let j = 1000; j >= 0; j--) {
      const state = pose(j / 1000, i);
      assert.deepEqual(state, path[j]);
      for (const key of ["x", "y", "z", "size"]) {
        assert.ok(Number.isFinite(state[key]));
        if (j) assert.ok(Math.abs(state[key] - path[j - 1][key]) < 0.04);
        assert.ok(Math.abs(path[0][key] - path[1000][key]) < 1e-8);
      }
    }
  }
});
test("the seven network nodes stay separate through the cut", () => {
  assert.equal(stops.length, 6);
  for (let i = 1; i <= 7; i++)
    for (let j = 0; j < i; j++) {
      const a = pose(0.62, i),
        b = pose(0.62, j);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0.75);
    }
});
import { cameraPose } from "../src/core/pose.ts";
import { paths, leaves, cameraTrack } from "../src/core/tracks.ts";
import { Quaternion, Euler } from "three";
test("Blender bake preserves channel lengths, positive scales and camera roll", () => {
  assert.equal(cameraTrack.length, 101 * 4);
  assert.equal(leaves.length, 8);
  assert.equal(paths.length, 14);
  for (const path of paths) {
    assert.ok(path.length >= 4);
    for (const point of path) assert.equal(point.length, 9);
  }
  assert.ok(Math.abs(cameraPose(0.27).roll) > 0.1);
  assert.deepEqual(cameraPose(0), cameraPose(1));
  for (const [i, track] of leaves.entries()) {
    assert.equal(track.length, 808);
    const orientation = (v) =>
      new Quaternion().setFromEuler(new Euler(v.rx, v.ry, v.rz, "ZYX"));
    let previous = orientation(pose(0, i));
    for (let k = 1; k <= 1000; k++) {
      const state = pose(k / 1000, i);
      assert.ok(state.size > 0 && state.depth > 0);
      const current = orientation(state);
      assert.ok(previous.angleTo(current) < 0.15);
      previous = current;
    }
    assert.ok(previous.angleTo(orientation(pose(0, i))) < 0.00003);
  }
});
import { weavePose } from "../src/core/pose.ts";
import { pacing } from "../src/core/pacing.ts";
test("spokes stay bound through the iris and the transfer travels forward", () => {
  let last = weavePose(0);
  for (let k = 1; k <= 1000; k++) {
    const p = k / 1000;
    const w = weavePose(p);
    for (const [key, value] of Object.entries(w)) {
      assert.ok(value >= 0 && value <= 1);
      assert.ok(Math.abs(value - last[key]) < 0.033);
    }
    assert.ok(w.transfer >= last.transfer);
    if (p >= 0.34 && p <= 0.91) assert.equal(w.binding, 1);
    last = w;
  }
  assert.ok(weavePose(0.9).curl > 0.85);
  assert.equal(weavePose(1).binding, 0);
  assert.equal(weavePose(1).curl, 0);
  assert.equal(weavePose(1).transfer, 1);
  for (let i = 1; i <= 7; i++) {
    const { x, y } = pose(0.9, i);
    assert.ok(Math.hypot(x, y) > 1);
  }
});
test("resolution changes require sustained pressure and upgrades wait for rest", () => {
  const update = pacing();
  let low = false;
  low = update(214, false, low);
  assert.equal(low, false);
  for (let i = 0; i < 30; i++) low = update(16, false, low);
  for (let i = 0; i < 10; i++) low = update(33, true, low);
  assert.equal(low, true);
  for (let i = 0; i < 1500; i++) low = update(16, true, low);
  assert.equal(low, true);
  for (let i = 0; i < 160; i++) low = update(16, false, low);
  assert.equal(low, false);
});
test("the braid exchanges depth before the ember is revealed", () => {
  const braid = weavePose(0.5);
  assert.equal(weavePose(0.38).twine, 0);
  assert.equal(braid.twine, 1);
  assert.equal(weavePose(0.62).twine, 0);
  assert.equal(braid.ember, 0);
  assert.ok(weavePose(1).ember > 0.75);
  const a = pose(0.38, 3),
    b = pose(0.38, 6);
  assert.ok(a.z < b.z && pose(0.5, 3).z > pose(0.5, 6).z + 1);
});
import { Spring, transition, seed, atlas } from "../src/core/motion.ts";
test("the same gesture converges at 30, 60 and 120 fps", () => {
  const values = [30, 60, 120].map((hz) => {
    const cam = new Spring(-1.6);
    cam.target = 1.5;
    cam.speed = 2.8;
    for (let i = 0; i < hz / 2; i++) cam.follow(1 / hz, 9.6);
    return cam.value;
  });
  assert.ok(Math.max(...values) - Math.min(...values) < 1e-10);
});
test("lifting is reversible and interruptions start at the current pose", () => {
  let last = seed;
  for (let i = 0; i <= 1000; i++) {
    const pose = transition(seed, atlas, i / 1000);
    assert.ok(pose.p >= last.p && pose.atlas >= last.atlas);
    assert.ok(pose.p - last.p < 0.001);
    assert.deepEqual(transition(pose, seed, 0), pose);
    last = pose;
  }
  assert.deepEqual(last, atlas);
});

import { detailControl } from "../src/core/pacing.ts";
test("detail changes progressively and never upgrades during a gesture", () => {
  const update = detailControl();
  let level = "high";
  function advance(count, dt, busy) {
    for (let i = 0; i < count; i++) level = update(dt, busy, level);
  }
  advance(10, 33, true);
  assert.equal(level, "balanced");
  advance(12, 33, true);
  assert.equal(level, "low");
  advance(1500, 16, true);
  assert.equal(level, "low");
  advance(160, 16, false);
  assert.equal(level, "balanced");
  advance(1300, 16, false);
  assert.equal(level, "high");
  advance(5, 65, false);
  assert.equal(level, "low");
});

import { Vector3, FrontSide, DoubleSide } from "three";
import { prism, material } from "../src/core/prism.ts";
import { mineral } from "../src/core/mineral.ts";

test("the complete cut faces outward on both crowns and along the girdle", () => {
  const { geom, planes } = prism();
  const positions = geom.getAttribute("position");
  const normals = geom.getAttribute("normal");
  const read = (index) => new Vector3().fromBufferAttribute(positions, index);
  assert.equal(positions.count, 32 * 3);
  assert.equal(planes.length, 20);
  for (let i = 0; i < positions.count; i += 3) {
    const a = read(i),
      b = read(i + 1),
      c = read(i + 2);
    const n = b.sub(a).cross(c.sub(a)).normalize();
    assert.ok(n.dot(a) > 0);
    assert.ok(n.dot(new Vector3().fromBufferAttribute(normals, i)) > 0.99999);
  }
  assert.equal(material(0, planes).side, FrontSide);
  assert.equal(material(1, planes).side, DoubleSide);
  geom.dispose();
});
test("the solid vein field is deterministic and dependent on its seed", () => {
  const a = mineral(63),
    b = mineral(63),
    c = mineral(62);
  assert.equal(a.image.data.length, 64 ** 3);
  assert.deepEqual(a.image.data, b.image.data);
  assert.notDeepEqual(a.image.data, c.image.data);
  for (const tex of [a, b, c]) tex.dispose();
});

import { leafWave } from "../src/core/motion.ts";
import { fibres } from "../src/core/fibres.ts";

test("the impulse starts and finishes without displacing any leaf", () => {
  for (let i = 0; i < 8; i++) {
    for (const end of [0, 1]) {
      assert.ok(leafWave(end, i) === 0);
      const near = end ? 1 - 1e-6 : 1e-6;
      assert.ok(Math.abs(leafWave(near, i)) / 1e-6 < 0.0002);
    }
    assert.ok(Math.abs(leafWave(0.61, i)) > 0.04);
  }
});

test("sparks always belong to rendered guides at every level of detail", () => {
  for (const seed of [63, 2, 505]) {
    const { ribbons, motes, quality, silk } = fibres(seed, []);
    const rows = motes.geometry.getAttribute("detail");
    for (const [level, guides, steps] of [
      ["low", 42, 32],
      ["balanced", 84, 80],
      ["high", 140, 80],
    ]) {
      quality(level, 1, 720);
      assert.equal(ribbons.geometry.drawRange.count, guides * steps * 6);
      const n = Math.min(rows.count, motes.geometry.drawRange.count);
      assert.ok(n > 170);
      for (let j = 0; j < n; j++) assert.ok(rows.getX(j) < guides);
      if (level === "balanced") assert.equal(rows.getX(n), guides);
    }
    silk.dispose();
    for (const mesh of [ribbons, motes]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});

import { Passage, travelTime } from "../src/core/motion.ts";

const routes = [
  seed,
  ...[0, 0.18, 0.38, 0.5, 0.62, 0.82, 0.9, 1].map((p) => ({
    p,
    page: 1,
    atlas: 0,
  })),
];
function nearView(actual, expected) {
  for (const key of ["p", "atlas", "page"]) {
    assert.ok(Math.abs(actual[key] - expected[key]) < 1e-8, key);
  }
}

test("reading transitions stay shorter than the opening in both directions", () => {
  const opening = travelTime(seed, atlas);
  assert.ok(opening <= 1.5);
  for (const chapter of routes.slice(1)) {
    const duration = travelTime(atlas, chapter);
    assert.ok(duration > 0 && duration <= 1.1 && duration < opening);
    assert.equal(travelTime(chapter, atlas), duration);
  }
});

test("all nine routes retrace their positions, lens and reader exactly", () => {
  for (const other of routes) {
    for (let i = 0; i <= 240; i++) {
      nearView(
        transition(atlas, other, i / 240),
        transition(other, atlas, 1 - i / 240),
      );
    }
  }
});

test("interactive and sampled routes agree at 30, 60 and 120 Hz", () => {
  for (const other of routes) {
    for (const [from, to] of [
      [atlas, other],
      [other, atlas],
    ]) {
      for (const hz of [30, 60, 120]) {
        const path = new Passage();
        path.go(from, true);
        path.go(to);
        const duration = travelTime(from, to);
        for (let i = 1; i <= Math.ceil(hz * duration); i++) {
          path.advance(1 / hz);
          nearView(path.view, transition(from, to, i / hz / duration));
        }
        path.advance(1 / hz);
        assert.equal(path.progress, 1);
        assert.equal(path.speed, 0);
        assert.deepEqual(path.view, to);
      }
    }
  }
});

test("a lifted crown carries the hand's velocity across release and reversal", () => {
  for (const direction of [-1, 1]) {
    for (const target of [seed, atlas]) {
      for (const at of [0.02, 0.34, 0.51, 0.89, 0.98]) {
        const path = new Passage();
        const velocity = direction * 1.1;
        path.scrub(at, velocity);
        const before = path.view;
        path.go(target);
        assert.deepEqual(path.view, before);
        path.advance(0.000001);
        assert.ok(Math.abs((path.distance - at) * 1e6 - velocity) < 0.00001);
        for (let i = 0; i < 420; i++) {
          path.advance(1 / 120);
          assert.ok(path.distance >= -1e-9 && path.distance <= 1 + 1e-9);
        }
        assert.deepEqual(path.view, target);
        assert.equal(path.speed, 0);
      }
    }
  }
});

test("redirects during braking keep the incoming tangent and settle on the new page", () => {
  const path = new Passage();
  path.go(atlas);
  path.advance(travelTime(seed, atlas) * 0.7);
  for (const endpoint of [routes[3], routes[6], seed, atlas, routes[8]]) {
    const dt = 0.00002;
    const prev = path.view;
    path.advance(dt);
    const start = path.view;
    path.go(endpoint);
    path.advance(dt);
    for (const k of ["p", "atlas", "page"]) {
      const incoming = (start[k] - prev[k]) / dt;
      const outgoing = (path.view[k] - start[k]) / dt;
      assert.ok(Math.abs(incoming - outgoing) < 0.002, k);
    }
    path.advance(0.062);
  }
  path.advance(Infinity);
  assert.deepEqual(path.view, routes[8]);
  assert.equal(path.speed, 0);
});

test("held Blender channels have no overshoot between identical consecutive samples", () => {
  for (const [i, track] of leaves.entries()) {
    for (let n = 0; n < 100; n++) {
      for (const [k, name] of [
        "x",
        "y",
        "z",
        "rx",
        "ry",
        "rz",
        "size",
        "depth",
      ].entries()) {
        const a = track[8 * n + k],
          b = track[8 * n + 8 + k];
        if (a !== b) continue;
        for (const t of [0.125, 0.5, 0.875])
          assert.ok(pose((n + t) / 100, i)[name] === a);
      }
    }
  }
});

import { gestures } from "../src/core/gestures.ts";
test("interrupting a camera reset never winds completed orbits into a fold", () => {
  const stage = { addEventListener() {}, dataset: {} };
  const nothing = () => {};
  const tau = 2 * Math.PI;
  let mode = "atlas",
    expansion = 1;
  const input = gestures(
    stage,
    () => mode,
    () => false,
    nothing,
    new AbortController().signal,
    nothing,
    () => expansion,
  );
  for (const turns of [-3, -1, 1, 3]) {
    mode = "atlas";
    expansion = 1;
    input.roll.set(turns * tau - 0.04);
    input.home();
    for (let n = 0; n < 9; n++) input.update(1 / 60);
    mode = "seed";
    input.home();
    for (let n = 0; n < 100; n++) {
      expansion = transition(atlas, seed, n / 100).atlas;
      input.update(1 / 60);
      assert.ok(Math.abs(input.roll.value) < 0.041);
    }
    assert.equal(Math.abs(input.roll.value), 0);
  }
  // An intermediate pose uses the unwrapped angle multiplied by expansion.
  // Normalizing here would change the actual projected positions.
  expansion = 0.5;
  input.roll.set(tau - 0.1);
  input.roll.speed = 0.6;
  input.home();
  assert.equal(input.roll.value, tau - 0.1);
  input.update(1e-5);
  assert.ok(Math.abs(input.roll.speed - 0.6) < 0.001);
  expansion = 0;
  input.home();
  assert.ok(Math.abs(input.roll.value) < 0.101);
});

import { Proximity } from "../src/core/proximity.ts";

// Advance a fixed amount of wall time, with events at shared tick boundaries.
function advanceHand(hand, seconds, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) hand.update(1 / hz);
}

function assertStillAt(hand, x, y) {
  for (const [spring, value] of [
    [hand.x, x],
    [hand.tailX, x],
    [hand.y, y],
    [hand.tailY, y],
  ]) {
    assert.equal(spring.value, value);
    assert.equal(spring.speed, 0);
  }
}

test("proximity fades in at the pointer without a wake from the origin", () => {
  const hand = new Proximity();
  hand.update(1 / 60);
  assert.equal(hand.presence.value, 0);
  hand.move(930, 285);
  assertStillAt(hand, 930, 285);
  assert.equal(hand.presence.value, 0);
  for (let frame = 0; frame < 12; frame++) {
    const before = hand.presence.value;
    hand.update(1 / 60);
    assert.ok(hand.presence.value > before && hand.presence.value < 1);
    assertStillAt(hand, 930, 285);
  }
  assert.ok(hand.presence.value > 0.8);
});

test("proximity follows the same path and velocity at 30, 60 and 120 fps", () => {
  const run = (hz) => {
    const hand = new Proximity();
    const samples = [];
    for (const point of [[220, 340], [680, 210], [360, 490], null]) {
      if (point) hand.move(...point);
      else hand.leave();
      advanceHand(hand, 0.1, hz);
      for (const spring of [
        hand.x,
        hand.y,
        hand.tailX,
        hand.tailY,
        hand.presence,
      ])
        samples.push(spring.value, spring.speed);
    }
    return samples;
  };
  const expected = run(60);
  for (const hz of [30, 120]) {
    const samples = run(hz);
    for (const [i, value] of samples.entries())
      assert.ok(Math.abs(value - expected[i]) < 1e-8, `${hz} fps, sample ${i}`);
  }
});

test("the wake lags behind both axes and settles while the pointer stays present", () => {
  const hand = new Proximity();
  hand.move(120, 420);
  hand.move(520, 80);
  advanceHand(hand, 0.1);
  assert.ok(hand.x.speed > 0 && hand.y.speed < 0);
  assert.ok(
    120 < hand.tailX.value &&
      hand.tailX.value < hand.x.value &&
      hand.x.value < 520,
  );
  assert.ok(
    420 > hand.tailY.value &&
      hand.tailY.value > hand.y.value &&
      hand.y.value > 80,
  );
  advanceHand(hand, 3);
  assertStillAt(hand, 520, 80);
  assert.equal(hand.presence.value, 1);
});

test("leaving fades out and re-entry after fading or reset starts locally", () => {
  const hand = new Proximity();
  hand.move(800, 360);
  advanceHand(hand, 1);
  hand.leave();
  assert.equal(hand.presence.value, 1);
  advanceHand(hand, 0.1);
  assert.ok(hand.presence.value > 0 && hand.presence.value < 1);
  advanceHand(hand, 2);
  assert.equal(hand.presence.value, 0);
  hand.move(45, 70);
  assertStillAt(hand, 45, 70);
  hand.move(660, 350);
  advanceHand(hand, 0.1);
  hand.reset();
  assert.equal(hand.presence.value, 0);
  assert.equal(hand.presence.speed, 0);
  hand.move(73, 208);
  assertStillAt(hand, 73, 208);
});

import { renderBody } from "../src/sections/render.ts";
import { catalogue } from "../src/data/briefs.ts";
import { buildRange } from "../src/data/activity.ts";
import { checkSelection, figures } from "./check-selection.mjs";

test("six distinct outer stones surround the profile in all three languages", () => {
  assert.deepEqual(
    destinations.map(({ id, en, es }) => [id, en, es]),
    [
      ["track-record", "Wavestone", "Wavestone"],
      ["work", "Snetor", "Snetor"],
      ["side-projects", "Hackathons", "Hackathons"],
      ["certifications", "Certifications", "Certificaciones"],
      ["activity", "GitHub", "GitHub"],
      ["infra", "Azure", "Azure"],
      ["profile", "Profile", "Perfil"],
    ],
  );
  assert.deepEqual(
    destinations.map((d) => d.fr),
    [
      "Wavestone",
      "Snetor",
      "Hackathons",
      "Certifications",
      "GitHub",
      "Azure",
      "Profil",
    ],
  );
  assert.deepEqual(
    destinations.map((d) => d.stone).sort(),
    [0, 1, 2, 3, 4, 5, 6],
  );
  assert.equal(destinations.find((d) => d.id === "profile").stone, 0);
  assert.equal(new Set(destinations.map((d) => d.p)).size, 7);
});

const casesBySection = {
  "track-record": [
    "procurement",
    "consultants",
    "mcp",
    "slides",
    "translation",
  ],
  work: ["balance", "audit", "fde", "ai-hub", "pim", "pim-agents", "freight"],
  "side-projects": ["sentinel", "hackathon", "engie-team", "engie"],
  infra: ["landing-zone", "ci-cd", "claude-code"],
};

for (const lang of ["en", "es", "fr"]) {
  const page = renderBody(lang);
  const sections = Object.fromEntries(
    [
      ...page.matchAll(
        /<section\b[^>]* id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g,
      ),
    ].map(([, id, body]) => [id, body]),
  );

  test(
    lang + " offers six sections, a central profile and a language switch",
    () => {
      const outer = destinations.filter((d) => d.id !== "profile");
      assert.deepEqual(
        Object.keys(sections),
        outer.map((d) => d.id),
      );
      for (const d of outer)
        assert.ok(
          page.includes('href="#' + d.id + '">' + d[lang] + "</a>"),
          d.id,
        );
      const links = [...page.matchAll(/<a data-lang="(en|es|fr)"([^>]+)>/g)];
      assert.equal(links.length, 3);
      for (const [, code, attr] of links) {
        assert.ok(
          attr.includes(
            'href="' + (code === "en" ? "/" : "/" + code + "/") + '"',
          ),
        );
        assert.equal(attr.includes('aria-current="true"'), code === lang);
      }
      assert.ok(sections.certifications.includes("Anthropic"));
      assert.ok(sections.activity.includes("/badges/"));
      assert.ok(!page.includes(">CP<"));
    },
  );

  test(
    lang + " presents hands-on FDE work and labels both catalogue examples",
    () => {
      const profile = page.split("<main")[0];
      const action = {
        en: "design, code and deploy",
        fr: "conçois, code et déploie",
        es: "diseño, programo y despliego",
      }[lang];
      assert.match(profile, /Forward Deployed Engineer <span>\(FDE\)/);
      assert.ok(profile.includes(action));
      assert.match(profile, /MCP/);
      assert.doesNotMatch(profile, /\b(?:encore|still|todavía)\b/i);
      const label = {
        en: "Fictional example",
        fr: "Exemple fictif",
        es: "Ejemplo ficticio",
      }[lang];
      const samples = [
        ...sections.work.matchAll(
          /<aside class="sample" aria-label="([^"]+)">([\s\S]*?)<\/aside>/g,
        ),
      ];
      assert.equal(samples.length, 2);
      assert.equal(new Set(samples.map((s) => s[1])).size, 2);
      for (const [, name, body] of samples) {
        assert.ok(name.startsWith(label + " · "));
        assert.ok(body.includes(">" + label + "<"));
      }
      const diagrams = [
        ...page.matchAll(
          /<button class="enlarge" aria-label="([^"]+)"[^>]*><span>([^<]+)<\/span>/g,
        ),
      ];
      assert.equal(diagrams.length, 7);
      for (const [, name, caption] of diagrams)
        assert.ok(name.startsWith(caption));
    },
  );

  test(
    lang + " separates Wavestone client references from the purchasing project",
    () => {
      const track = sections["track-record"];
      const [intro, projects] = track.split("</header>");
      const marks = [
        ...intro.matchAll(/<img src="\/logos\/[^"]+" alt="([^"]+)"/g),
      ];
      assert.deepEqual(
        marks.map((m) => m[1]),
        ["Alstom", "ENGIE", "TotalEnergies", "BNP Paribas"],
      );
      assert.doesNotMatch(
        projects,
        /alstom|engie|totalenergies|bnp[ -]paribas/i,
      );
      assert.match(intro, /AI Lab/);
      assert.match(intro, /Principal Tech Leads/);
      assert.match(intro, /Senior FDE/);
      assert.match(intro, /50 consult/);
      assert.match(intro, /CAC 40/);
      const first = projects.split("</article>")[0];
      assert.match(first, /data-case="procurement"/);
      assert.match(first, /datetime="PT1H">1 h/);
      assert.match(first, /datetime="PT5M">5 min/);
      assert.ok(
        first.includes({ en: "80 FTEs", es: "80 ETC", fr: "80 ETP" }[lang]),
      );
      assert.doesNotMatch(first, /[%€]|80[, ]000/);
      assert.deepEqual(figures(page.split("<main")[0])[0], figures(intro)[0]);
    },
  );

  test(lang + " links the Snetor assessment, delivery stages and teams", () => {
    const work = sections.work;
    const table = work.match(
      /<table class="comparison">([\s\S]*?)<\/table>/,
    )[1];
    assert.equal((table.match(/<td>/g) ?? []).length, 6);
    for (const brand of ["Entra ID", "Azure", "Microsoft Fabric"])
      assert.ok(table.includes(brand));
    const routes = [
      ...work.matchAll(
        /name="snetor-route" id="([^"]+)" value="([ABC])" aria-describedby="([^"]+)"( checked)?>/g,
      ),
    ];
    assert.deepEqual(
      routes.map((r) => r[2]),
      ["A", "B", "C"],
    );
    for (const [, id, letter, note, checked] of routes) {
      assert.ok(work.includes('<label for="' + id + '">'));
      assert.ok(work.includes('<p id="' + note + '">'));
      assert.equal(Boolean(checked), letter === "B");
    }
    const stages = work.match(/<ol class="delivery-path">([\s\S]*?)<\/ol>/)[1];
    assert.equal((stages.match(/<li>/g) ?? []).length, 4);
    assert.ok(stages.includes("MVP"));
    const tools = work.match(/<ul class="cockpits">([\s\S]*?)<\/ul>/)[1];
    assert.equal((tools.match(/<li>/g) ?? []).length, 3);
    assert.match(tools, /AI Champions/);
    assert.match(work, /<strong>150\+<\/strong>/);
    assert.equal(work.match(/datetime="PT2H">2 h/g)?.length, 2);
    assert.equal(work.match(/datetime="PT15M">15 min/g)?.length, 2);
    assert.throws(() => checkSelection(page.replace("PT2H", "PT3H"), lang));
    assert.throws(() => checkSelection(page.replace("PT15M", "PT10M"), lang));
    assert.equal(
      figures(work)[0].value.split(" → ").at(-1),
      figures(page.split("<main")[0])[1].value,
    );
  });

  test(
    lang + " has three independent, labelled Azure component selectors",
    () => {
      const plans = [
        ...sections.infra.matchAll(
          /<fieldset class="azure-plan">([\s\S]*?)<\/fieldset>/g,
        ),
      ];
      assert.equal(plans.length, 3);
      for (const text of [
        "landing zone",
        "CI/CD",
        "GitHub Actions",
        "backend",
        "frontend",
        "Claude Code",
      ])
        assert.ok(sections.infra.includes(text), text);
      const ids = new Set();
      for (const [, plan] of plans) {
        const nodes = [
          ...plan.matchAll(
            /<input type="radio" name="([^"]+)"[^>]* id="([^"]+)"[^>]*>/g,
          ),
        ];
        assert.equal(nodes.length, 3);
        assert.equal(new Set(nodes.map((n) => n[1])).size, 1);
        assert.equal(nodes.filter((n) => n[0].includes(" checked")).length, 1);
        for (const [markup, , id] of nodes) {
          ids.add(id);
          assert.ok(markup.includes('aria-describedby="' + id + '-note"'));
          assert.ok(plan.includes('<label for="' + id + '">'));
          assert.ok(plan.includes('<p id="' + id + '-note">'));
        }
      }
      assert.equal(ids.size, 9);
    },
  );

  test(
    lang +
      " shows only employer projects and two hackathons, each with a photo and a diagram",
    () => {
      const { drawings } = checkSelection(page, lang);
      assert.equal(drawings.length, 14);
      for (const [id, keys] of Object.entries(casesBySection)) {
        assert.deepEqual(
          [...sections[id].matchAll(/data-case="([^"]+)"/g)].map((m) => m[1]),
          keys,
          id,
        );
      }
      const { deliveries } = catalogue(lang);
      assert.equal(
        deliveries.length,
        timeline.filter((row) => row.org === "wavestone").length,
      );
      for (const b of Object.values(catalogue(lang)).flat()) {
        assert.ok(b.result.trim().split(/\s+/).length <= 15, b.key);
        assert.ok(b.alt.length > 25, b.key);
      }
      for (const item of projects)
        assert.equal(
          page.includes(item.repo),
          item.name === "sentinelone-hf-hackathon",
        );
    },
  );

  test(
    lang +
      " limits chapter figures to public aggregates and carries them into the profile",
    () => {
      const azure =
        Math.floor(parseInt(hero.figures[1].value, 10) / 50) * 50 + "+";
      const expected = {
        "track-record": ["≈10", "4"],
        work: ["0 → 150", "≈50"],
        "side-projects": [
          lang === "fr" ? "2e" : lang === "es" ? "2.º" : "2nd",
          "Top 3",
        ],
        infra: [azure, hero.figures[2].value],
      };
      for (const [key, values] of Object.entries(expected)) {
        const stats = figures(sections[key]);
        assert.deepEqual(
          stats.map((stat) => stat.value),
          values,
          key,
        );
        assert.equal(new Set(stats.map((stat) => stat.label)).size, 2, key);
      }
      const podiums = figures(sections["side-projects"]);
      assert.match(podiums[0].label, /Gradio/i);
      assert.match(podiums[1].label, /ENGIE/i);
      const issuers = sections.certifications.match(
        /<ul class="issuers">([\s\S]*?)<\/ul>/,
      )[1];
      const providers = new Set(
        [...issuers.matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) => m[1]),
      );
      assert.equal(providers.size, 4);
      const courses = [
        ...issuers.matchAll(/<p class="course" lang="en">([^<]+)<\/p>/g),
      ].map((m) => m[1]);
      assert.equal(new Set(courses).size, 5);
      assert.deepEqual(courses.slice(0, 2), [
        "Claude Code 101",
        "Claude Code in Action",
      ]);
      const recent = buildRange("last");
      const profile = figures(page.split("<main")[0]);
      assert.deepEqual(
        profile.map((stat) => stat.value),
        [
          expected["track-record"][0],
          "150",
          String(podiums.length),
          String(courses.length),
          recent.total.toLocaleString(lang),
          azure,
        ],
      );
      assert.equal(new Set(profile.map((stat) => stat.label)).size, 6);
    },
  );
}

test("the selection gate rejects archived content and unrelated ISO dates in all three languages", () => {
  for (const lang of ["en", "es", "fr"]) {
    const page = renderBody(lang);
    for (const term of [
      "CRM",
      "Notes",
      "game",
      "juego",
      "jeu",
      "2025-08-03",
      "776k",
      "270+",
    ]) {
      assert.throws(
        () => checkSelection(page + term, lang),
        /Unexpected public content/,
      );
    }
    for (const [needle, replacement] of [
      ['data-case="pim"', 'data-case="other"'],
      ['class="result">', 'class="result">123 '],
      ['src="/events/engie-team.jpg"', 'src="/events/gradio.jpg"'],
      ['src="/events/gradio.jpg"', 'alt="123" src="/events/gradio.jpg"'],
    ]) {
      assert.throws(() =>
        checkSelection(page.replace(needle, replacement), lang),
      );
    }
  }
});

test("the public daily chart and profile use the same rolling year", () => {
  const range = buildRange("last");
  for (const lang of ["en", "es", "fr"]) {
    const page = renderBody(lang);
    const chart = page.split('id="activity"')[1].split("</section>")[0];
    assert.equal(chart.match(/<rect x="/g).length, range.days.length);
    assert.ok(!chart.includes("monthly-bars"));
    const [_, start, list] = chart.match(
      /data-range="last" data-start="(\d+)" data-counts="([0-9,]+)"/,
    );
    assert.equal(Number(start), Date.parse(range.days[0].date));
    assert.deepEqual(
      list.split(",").map(Number),
      range.days.map((d) => d.count),
    );
    assert.equal(
      chart.match(/data-stat="total">([^<]+)</)[1].replace(/\D/g, ""),
      String(range.total),
    );
    assert.equal(
      chart.match(/<input type="range".*?max="(\d+)"/)[1],
      String(range.days.length - 1),
    );
  }
});

import { spawnSync } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("publication allows the Alstom mark in the client header only", async () => {
  const temp = await mkdtemp(join(tmpdir(), "core-client-"));
  const check = async (html) => {
    await writeFile(join(temp, "index.html"), html);
    const run = spawnSync(
      process.execPath,
      ["scripts/check-confidential.mjs", temp],
      { encoding: "utf8" },
    );
    if (run.error) throw run.error;
    return run;
  };
  try {
    const page = renderBody("fr");
    assert.equal((await check(page)).status, 0);
    for (const html of [
      page.replace('class="client-marks"', 'class="other"'),
      page.replace(
        'class="purchase-time"',
        'class="purchase-time" title="Alstom"',
      ),
      page +
        '<img src="/logos/alstom.svg" alt="Alstom" width="141" height="28">',
    ]) {
      const run = await check(html);
      assert.equal(run.status, 1);
      assert.match(run.stderr, /Non-public client or entity/);
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
