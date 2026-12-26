import { detailControl, type Detail } from "./pacing";
import {
  atlas,
  clamp,
  seed,
  Spring,
  Passage,
  smooth,
  type View,
} from "./motion";
import { build, chapters, number, parts } from "./structure";
import { gestures } from "./gestures";
import type { scene } from "./scene";

const root = document.documentElement;
const get = (id: string) => document.getElementById(id)!;
const route = () => location.hash.slice(1) || "top";
type Mode = "seed" | "atlas" | "chapter";

export function start() {
  const menu = get("menu"),
    bar = menu.parentElement!,
    motion = get("motion");
  const stage = get("stage"),
    canvas = stage.querySelector("canvas")!;
  const pref = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = pref.matches;
  function showMenu(on: boolean) {
    bar.classList.toggle("open", on);
    menu.setAttribute("aria-expanded", String(on));
    if (on) get("sections").querySelector("a")?.focus();
  }
  menu.hidden = false;
  menu.onclick = () => showMenu(!bar.classList.contains("open"));
  get("sections").onclick = () => showMenu(false);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bar.classList.contains("open")) {
      showMenu(false);
      menu.focus();
    }
  });
  const sync = () => {
    root.toggleAttribute("data-paused", paused);
    motion.title = paused ? "Play animation" : "Pause animation";
    motion.textContent = paused ? "Play" : "Pause";
    motion.setAttribute("aria-label", motion.title);
  };
  sync();
  motion.hidden = false;
  motion.onclick = () => {
    paused = !paused;
    sync();
  };
  function fallback() {
    root.classList.remove("core-active", "assembling");
    root.classList.add("no-core");
    root.removeAttribute("data-view");
    document.querySelector<HTMLDialogElement>("#how[open]")?.close();
    get("main").inert = false;
    get("main").removeAttribute("tabindex");
    const skip = document.querySelector<HTMLAnchorElement>(".skip-link")!;
    skip.href = "#main";
    skip.textContent = "Skip to content";
    requestAnimationFrame(() =>
      document.getElementById(route())?.scrollIntoView({ behavior: "instant" }),
    );
  }
  const params = new URLSearchParams(
    import.meta.env.DEV ? location.search : "",
  );
  if (
    params.has("off") ||
    !canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    })
  ) {
    fallback();
    return;
  }
  import("./scene")
    .then(({ scene }) => {
      const engine = scene(canvas, Number(params.get("seed") ?? 63));
      if (import.meta.env.DEV && params.has("capture")) {
        root.classList.remove("assembling");
        Object.assign(stage.style, { width: "57vw", height: "88vh" });
        canvas.style.setProperty("--lens", "1");
        engine.resize();
        Object.assign(window, {
          capture: (p: number) => {
            engine.frame(p, 2);
            return canvas.toDataURL();
          },
        });
        return;
      }
      build(stage);
      run(engine);
    })
    .catch((e) => {
      console.error(e);
      fallback();
    });

  function run(engine: ReturnType<typeof scene>) {
    const controller = new AbortController(),
      { signal } = controller;
    const main = get("main"),
      home = get("top"),
      back = get("back"),
      heart = get("seed"),
      table = get("atlas"),
      cells = get("stones"),
      central = get("return-core"),
      instrument = get("instrument"),
      caption = get("entry-name"),
      readout = get("origin");
    const help = get("how") as HTMLDialogElement;
    const portrait = matchMedia("(max-width:860px) and (orientation:portrait)");
    const shortcuts = Array.from(table.querySelectorAll("button"));
    const sections = chapters.map((c) =>
      get(c.id === "profile" ? "top" : c.id),
    );
    const skip = document.querySelector<HTMLAnchorElement>(".skip-link")!;
    main.prepend(home);
    // The scrollable chapter must remain reachable even without links or controls.
    main.tabIndex = 0;
    const geometry = engine.shards;
    const point = geometry[0]!.position.clone();
    const adaptive = detailControl();
    const freeze = params.has("time");
    let time = Number(params.get("time") ?? 0);
    let last = 0,
      raf = 0,
      lost = false,
      detail: Detail =
        params.get("q") === "low"
          ? "low"
          : params.get("q") === "balanced"
            ? "balanced"
            : "high";
    const passage = new Passage();
    let mode: Mode = "seed",
      section = -1,
      view: View = seed,
      progress = 1,
      impulse = 0;
    let active = -1,
      hovered = -1,
      facet = -1;
    let group: (typeof parts)[keyof typeof parts] | undefined;
    let rows: HTMLElement[] = [],
      targets: HTMLButtonElement[] = [];
    const still = () => paused || freeze;
    const lift = new Spring();
    const dragHint = get("lift-hint");
    let previewing = false;
    const input = gestures(
      stage,
      () => mode,
      still,
      wake,
      signal,
      (amount, cancelled) => {
        if (mode !== "seed" || lost) return;
        if (amount === null) {
          // A press that began during a fold has no preview of its own.
          if (!previewing) return;
          const open = !cancelled && lift.target >= 0.49;
          previewing = false;
          root.removeAttribute("data-lifting");
          if (open) go("core");
          else enter("top");
          return;
        }
        if (!previewing) {
          if (progress < 1) return;
          previewing = true;
          lift.set(0);
          root.setAttribute("data-lifting", "");
          input.home();
        }
        lift.target = clamp(0.19 + amount * 0.81, 0, 1);
        dragHint.textContent =
          lift.target < 0.49 ? "Lift to unfold" : "Release to explore";
        wake();
      },
      () => view.atlas,
    );
    function wake() {
      if (!raf && !lost && !document.hidden) raf = requestAnimationFrame(draw);
    }
    function select(i: number) {
      active = i;
      rows.forEach((row, n) => row.toggleAttribute("data-active", i === n));
      targets.forEach((b, n) => {
        b.toggleAttribute("data-active", i === n);
        b.setAttribute("aria-pressed", String(i === n));
      });
      caption.textContent =
        group && i >= 0 ? number(i) + " / " + group.labels[i] : "";
      wake();
    }
    function choose(i: number) {
      const row = rows[i];
      if (!row) return;
      select(i);
      // Preserve the current wave when another entry is picked mid-pulse.
      if (!still() && !impulse) impulse = 1;
      pickLock = performance.now() + 900;
      const details = row.querySelector("details");
      if (details) details.open = true;
      const top =
        row.getBoundingClientRect().top -
        main.getBoundingClientRect().top +
        main.scrollTop;
      main.scrollTo({
        top: top - 10,
        behavior: still() ? "instant" : "smooth",
      });
    }
    function prepare(key: string) {
      group = parts[key as keyof typeof parts];
      hovered = -1;
      select(-1);
      rows = group ? Array.from(get(key).querySelectorAll(group.selector)) : [];
      targets = rows.map((row, i) => {
        const btn = document.createElement("button");
        btn.textContent = number(i);
        btn.dataset.item = String(i);
        btn.setAttribute("aria-label", number(i) + " · " + group!.labels[i]);
        btn.setAttribute("aria-pressed", "false");
        btn.title = group!.labels[i]!;
        btn.onclick = () => choose(i);
        btn.onpointerenter = btn.onfocus = () => {
          hovered = i;
          wake();
        };
        btn.onpointerleave = btn.onblur = () => {
          hovered = -1;
          wake();
        };
        row.onpointerenter = () => {
          hovered = i;
          wake();
        };
        row.onpointerleave = () => {
          hovered = -1;
          wake();
        };
        row.onfocus = () => select(i);
        return btn;
      });
      cells.replaceChildren(...targets);
      if (rows.length) select(0);
    }
    // Reading stays inside the selected chapter. The history remains a
    // normal list of fragment URLs, including on reload or a deep link.
    function enter(key: string, instant = false) {
      previewing = false;
      root.removeAttribute("data-lifting");
      const previous = section;
      const usingKeys = document.activeElement?.matches(":focus-visible");
      section = chapters.findIndex((c) => c.id === key);
      const c = chapters[section];
      mode = c ? "chapter" : key === "core" ? "atlas" : "seed";
      root.dataset.view = mode;
      updateHint();
      const to = c
        ? { p: c.p, atlas: 0, page: 1 }
        : mode === "atlas"
          ? atlas
          : seed;
      const homeTime = input.home();
      passage.go(to, instant || still(), homeTime);
      progress = passage.progress;
      view = passage.view;
      if (progress === 1) impulse = 0;
      else if (!impulse) impulse = 1;
      facet = -1;
      root.toggleAttribute("data-folding", progress < 1);
      // On return retain the outgoing article and its scroll position until
      // the camera has cleared the reader. It is already inert at this point.
      if (c || !view.page)
        sections.forEach((el, i) =>
          el.toggleAttribute("data-reading", section === i),
        );
      if (c) cameraUI();
      skip.href = c ? "#main" : mode === "atlas" ? "#portrait" : "#seed";
      skip.textContent = c ? "Skip to chapter" : "Skip to sculpture";
      main.inert = !c;
      if (c) main.scrollTop = 0;
      main.setAttribute("aria-label", c?.name ?? "Portfolio");
      if (c)
        main.setAttribute(
          "aria-labelledby",
          c.id === "profile" ? "bio-title" : c.id + "-title",
        );
      else main.removeAttribute("aria-labelledby");
      back.querySelector("span")!.textContent = c ? "All facets" : "Close core";
      if (c || !view.page) prepare(key);
      table.inert = mode !== "atlas" || progress < 1;
      cells.inert = mode !== "chapter" || progress < 1;
      if (!instant && (usingKeys || mode !== "atlas")) {
        const place =
          mode === "seed"
            ? heart
            : mode === "chapter"
              ? main
              : progress === 1
                ? shortcuts[Math.max(0, previous)]!
                : back;
        place.focus({ preventScroll: true });
      }
      wake();
    }
    function updateHint() {
      const action = get("instruction").querySelector("span:last-child>span")!;
      const coarse = matchMedia("(pointer:coarse)").matches;
      action.textContent =
        mode === "seed" && !still()
          ? "Hold and lift"
          : coarse
            ? "Tap to open"
            : "Click to open";
      get("invitation").querySelector("span")!.textContent = coarse
        ? still()
          ? "Tap to unfold"
          : "Tap or hold and lift"
        : "Click to unfold";
    }
    function go(key: string) {
      if (lost || route() === key) return;
      history.pushState({ core: true }, "", "#" + key);
      enter(key);
    }
    function leave() {
      if (mode !== "seed") go(mode === "chapter" ? "core" : "top");
    }
    get("invitation").onclick = heart.onclick = () => go("core");
    shortcuts.forEach((btn, i) => {
      btn.onclick = () => go(chapters[i]!.id);
      btn.onfocus = btn.onpointerenter = () => {
        facet = i === 7 ? 0 : i + 1;
        wake();
      };
      btn.onblur = btn.onpointerleave = () => {
        facet = -1;
        wake();
      };
    });
    back.onclick = central.onclick = leave;
    get("near").onclick = () => input.zoomBy(1.15);
    get("far").onclick = () => input.zoomBy(1 / 1.15);
    readout.onclick = input.home;
    get("guide").onclick = () => {
      help.showModal();
      wake();
    };
    help.onclose = () => {
      last = 0;
      wake();
    };
    help.onclick = (e) => {
      if (e.target !== help) return;
      const r = help.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        help.close();
    };
    document.addEventListener(
      "keydown",
      (e) => {
        if (!lost && e.key === "Escape" && !document.querySelector("dialog[open]")) leave();
      },
      { signal },
    );
    document.querySelector<HTMLAnchorElement>(".topbar__name")!.onclick = (
      e,
    ) => {
      if (lost || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (mode === "seed") input.home();
      else go("top");
    };
    skip.onclick = (e) => {
      e.preventDefault();
      const el = lost
        ? main
        : mode === "seed"
          ? heart
          : mode === "atlas"
            ? get("portrait")
            : main;
      el.focus({ preventScroll: !lost });
    };
    window.addEventListener(
      "hashchange",
      () => {
        if (!lost) enter(route());
      },
      { signal },
    );
    history.scrollRestoration = "manual";
    function change() {
      sync();
      updateHint();
      last = 0;
      if (!lost) engine.resize(paused ? "high" : detail, true);
      if (paused && previewing) enter("top", true);
      wake();
    }
    motion.onclick = () => {
      paused = !paused;
      change();
    };
    pref.addEventListener(
      "change",
      () => {
        paused = pref.matches;
        change();
      },
      { signal },
    );
    let pickLock = 0;
    main.addEventListener(
      "scroll",
      () => {
        if (!group || performance.now() < pickLock) return;
        // The last entry on a wide screen can never reach the reading
        // line. Include both end stops when the reader can actually scroll.
        const end = main.scrollHeight - main.clientHeight;
        if (end > 1 && (main.scrollTop <= 0 || main.scrollTop >= end - 1)) {
          const index = main.scrollTop <= 0 ? 0 : rows.length - 1;
          if (index !== active) select(index);
          return;
        }
        const frame = main.getBoundingClientRect();
        const cut = frame.top + frame.height * 0.385;
        const i = rows.findIndex((row) => {
          const r = row.getBoundingClientRect();
          return r.top <= cut && r.bottom > cut;
        });
        if (i >= 0 && i !== active) select(i);
      },
      { signal, passive: true },
    );
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(".card,.track,.repo"),
    );
    for (const node of nodes)
      node.addEventListener(
        "click",
        () => {
          const i = rows.indexOf(node);
          if (i >= 0) select(i);
        },
        { signal },
      );

    // Project the same world coordinates rendered by the camera. The label
    // remains a real, focusable DOM control even as its crystal revolves.
    function project(index: number) {
      const m = geometry[index]!;
      point.copy(m.position).project(engine.camera);
      const r =
        (height *
          0.5 *
          engine.camera.projectionMatrix.elements[5]! *
          m.scale.x) /
        engine.camera.position.distanceTo(m.position);
      return {
        x: (0.5 + 0.5 * point.x) * width,
        y: (0.5 - 0.5 * point.y) * height,
        r,
      };
    }
    function put(btn: HTMLElement, x: number, y: number, r: number) {
      const d = Math.round(2 * r);
      const transform =
        "translate3d(" +
        x.toFixed(1) +
        "px," +
        y.toFixed(1) +
        "px,0) translate(-50%,-50%)";
      if (btn.style.transform !== transform) btn.style.transform = transform;
      if (btn.style.width !== d + "px")
        btn.style.width = btn.style.height = d + "px";
    }
    function place() {
      const core = project(0);
      if (mode === "seed") {
        put(
          heart,
          core.x,
          core.y,
          Math.max(46, Math.min(width * 0.37, height * 0.3) * input.zoom.value),
        );
        return;
      }
      if (mode === "atlas") {
        shortcuts.forEach((b, i) => {
          const a = i === 7 ? core : project(i + 1);
          const range = clamp(a.r * 1.15, 21, Math.min(width, height) * 0.11);
          put(b, a.x, a.y, range);
          b.style.setProperty(
            "--label-shift",
            (clamp(a.x, 52, width - 52) - a.x).toFixed(1) + "px",
          );
        });
        return;
      }
      put(central, core.x, core.y, Math.max(24, core.r * 1.12));
      if (!group) return;
      const pos = group.ids.map((id, i) => {
        if (section === 0) {
          const x =
            (i < 3 ? -1 : 1) * (1.12 + Math.abs(i < 3 ? 2 - i : i - 3) * 0.42);
          const k =
            (height * engine.camera.projectionMatrix.elements[5]! * 0.5) /
            engine.camera.position.length();
          return { x: core.x + x * k, y: core.y - x * 0.26 * k, hit: 0 };
        }
        const q = project(id),
          dir = section === 1 || q.y > core.y ? 1 : -1;
        const hit = (q.r * 1.17 + 30) * dir;
        return { x: q.x, y: q.y + hit, hit };
      });
      const rail =
        portrait.matches ||
        width < 1060 ||
        height < 600 ||
        pos.some(
          (a, i) =>
            a.x < width * 0.47 ||
            a.x > width - 26 ||
            a.y < 95 ||
            a.y > height * 0.83 ||
            pos.slice(i + 1).some((b) => Math.hypot(a.x - b.x, a.y - b.y) < 46),
        );
      stage.toggleAttribute("data-rail", rail);
      const lo = portrait.matches ? 0 : width * 0.46;
      targets.forEach((b, i) => {
        const a = pos[i]!;
        put(
          b,
          rail ? lo + ((width - lo) * (i + 0.5)) / targets.length : a.x,
          rail ? (portrait.matches ? height * 0.428 : height * 0.825) : a.y,
          Math.min(22, (width - lo) / (targets.length * 2)),
        );
        b.style.setProperty("--lead", (rail ? 0 : Math.abs(a.hit)) + "px");
        b.toggleAttribute("data-below", a.hit < 0);
      });
    }
    let width = 0,
      height = 0;
    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (lost || !width || !height) return;
      engine.resize(paused ? "high" : detail, true);
      wake();
    }
    // Give the reader and its mask different windows on the same camera
    // motion. No timeouts or CSS animation clocks to drift on interruption.
    let lastPage = -1;
    function cameraUI() {
      const page = view.page;
      if (page === lastPage) return;
      lastPage = page;
      // Dock the zoom controls while fully transparent. On return the
      // instructions must wait until the outgoing article has cleared.
      const controls = 1 - smooth(0.035, 0.23, page) + smooth(0.29, 0.53, page);
      instrument.style.opacity = String(controls);
      instrument.toggleAttribute("data-docked", page >= 0.26);
      const text = smooth(0.53, 0.955, page);
      main.style.setProperty("--reading", String(text));
      stage.style.setProperty("--reading", String(text));
      stage.style.setProperty("--veil", String(smooth(0.115, 0.78, page)));
      main.toggleAttribute("data-present", page > 0);
      if (!page && mode !== "chapter") {
        for (const section of sections) section.removeAttribute("data-reading");
        if (group) prepare("top");
      }
    }
    function fail() {
      lost = true;
      fallback();
    }
    function draw(now: number) {
      raf = 0;
      if (lost || document.hidden || help.open) return;
      const delta = last ? Math.max(0, now - last) : 0;
      const dt = Math.min(0.066, delta * 0.001);
      last = now;
      if (!still()) {
        time += dt;
        impulse = Math.max(0, impulse - dt / 1.28);
        if (!params.has("q")) {
          const next = adaptive(delta, progress < 1 || input.busy, detail);
          if (next !== detail) {
            detail = next;
            resize();
          }
        }
      } else impulse = 0;
      input.update(dt);
      if (previewing) {
        // Filter pointer jumps, keeping direct control over position for
        // small moves. Limit how far the spring may look ahead at a time.
        const target = lift.target;
        lift.target = lift.value + clamp(target - lift.value, -0.165, 0.165);
        lift.follow(dt, 14);
        lift.target = target;
        passage.scrub(lift.value, lift.speed);
        view = passage.view;
      } else if (progress < 1) {
        passage.advance(still() ? Infinity : dt);
        progress = passage.progress;
        view = passage.view;
        if (progress === 1) {
          root.removeAttribute("data-folding");
          table.inert = mode !== "atlas";
          cells.inert = mode !== "chapter";
          if (
            mode === "atlas" &&
            document.activeElement === back &&
            back.matches(":focus-visible")
          )
            shortcuts[0]!.focus({ preventScroll: true });
        }
      }
      cameraUI();
      const focus =
        mode === "atlas"
          ? facet
          : mode === "seed"
            ? -1
            : (group?.ids[hovered >= 0 ? hovered : active] ?? -1);
      const yaw =
        input.turn.value + view.atlas * 0.21 * Math.sin(input.roll.value);
      const elevation = input.tilt.value * (1 - 0.76 * view.atlas);
      const zoom = input.zoom.value;
      stage.toggleAttribute("data-close", zoom > 1.17 && !previewing);
      const position = params.has("p") ? Number(params.get("p")) : view.p;
      try {
        engine.frame(
          position,
          time,
          Number(params.get("camera") ?? input.pointer.value * 0.48),
          focus,
          still() ? 0 : delta,
          yaw,
          elevation,
          {
            ...view,
            zoom,
            spin: input.roll.value,
            velocity: input.velocity,
            impulse,
          },
        );
        place();
      } catch (e) {
        console.error(e);
        fail();
        return;
      }
      const text = Math.round(zoom * 100) + "%";
      if (text !== readout.textContent) {
        readout.textContent = text;
        readout.setAttribute("aria-label", text + ", reset rotation and zoom");
      }
      if (import.meta.env.DEV)
        Object.assign(window, {
          coreStats: {
            p: position,
            progress,
            page: view.page,
            atlas: view.atlas,
            travel: passage.distance,
            speed: passage.speed,
            low: detail === "low",
            detail,
            calls: engine.renderer.info.render.calls,
          },
        });
      if (!still()) wake();
    }
    function mount() {
      lost = false;
      root.classList.remove("assembling", "no-core");
      root.classList.add("core-active");
      get("top").querySelector("h1")!.id = "bio-title";
      window.scrollTo({ top: 0, behavior: "instant" });
      enter(route(), true);
      resize();
    }
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        fail();
      },
      { signal },
    );
    canvas.addEventListener("webglcontextrestored", mount, { signal });
    document.addEventListener(
      "visibilitychange",
      () => {
        last = 0;
        wake();
      },
      { signal },
    );
    window.addEventListener("resize", resize, { signal });
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener(
      "pagehide",
      (e) => {
        if (e.persisted) return;
        controller.abort();
        observer.disconnect();
        cancelAnimationFrame(raf);
        engine.dispose();
      },
      { signal },
    );
    mount();
  }
}
