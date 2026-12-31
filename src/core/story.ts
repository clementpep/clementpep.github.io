import { currentLanguage, say } from "../language";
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
import { readingMode } from "../paths";
import { build, chapters, number, parts } from "./structure";
import { sound } from "./audio";
import { gestures } from "./gestures";
import type { scene } from "./scene";

const root = document.documentElement;
const get = (id: string) => document.getElementById(id)!;
const route = () => {
  const aliases: Record<string, string> = {
    notes: "certifications",
    approach: "work",
    contact: "profile",
    snetor: "work",
    wavestone: "track-record",
    hackathons: "side-projects",
    github: "activity",
    azure: "infra",
  };
  const key = location.hash.slice(1);
  if (key.startsWith("case-")) return get(key)?.closest("section")?.id ?? "top";
  return Object.hasOwn(aliases, key) ? aliases[key]! : key || "top";
};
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
    motion.title = paused
      ? say("Play animation", "Reanudar animación", "Reprendre l’animation")
      : say("Pause animation", "Pausar animación", "Pause de l’animation");
    motion.textContent = paused
      ? say("Play", "Reanudar", "Reprendre")
      : say("Pause", "Pausa", "Pause");
    motion.setAttribute("aria-label", motion.title);
  };
  sync();
  document.addEventListener("portfolio:language", sync);
  motion.hidden = false;
  motion.onclick = () => {
    paused = !paused;
    sync();
  };
  function fallback(restore = true) {
    root.classList.remove("core-active", "assembling");
    root.classList.add("no-core");
    motion.hidden = true;
    root.removeAttribute("data-view");
    document.querySelector<HTMLDialogElement>("#how[open]")?.close();
    get("main").inert = false;
    get("main").removeAttribute("tabindex");
    const skip = document.querySelector<HTMLAnchorElement>(".skip-link")!;
    skip.href = "#main";
    skip.textContent = say(
      "Skip to content",
      "Saltar al contenido",
      "Aller au contenu",
    );
    if (restore)
      requestAnimationFrame(() => {
        const key = location.hash.slice(1);
        const target = get(key) ?? get(route());
        // Let the browser restore the position of a continuous reading session.
        if (key && target) target.scrollIntoView({ behavior: "instant" });
      });
  }
  const params = new URLSearchParams(
    import.meta.env.DEV ? location.search : "",
  );
  if (readingMode() || params.has("off")) {
    fallback();
    return;
  }
  if (
    !canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    })
  ) {
    root.classList.add("no-webgl");
    fallback();
    return;
  }
  import("./scene")
    .then(({ scene }) => {
      // A late scene must never take over once the static page is visible.
      if (!root.classList.contains("assembling") && !params.has("capture")) {
        fallback(false);
        return;
      }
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
      fallback(root.classList.contains("assembling"));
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
    const projects = get("project-index") as HTMLDialogElement;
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
    // In the local inspection mode the clock and pointer can be isolated.
    const still = () => paused || (freeze && !params.has("sense"));
    const lift = new Spring();
    const dayTurn = new Spring(),
      dayLight = new Spring();
    function releaseDay() {
      dayTurn.target = dayLight.target = 0;
    }
    main.addEventListener(
      "portfolio:day",
      (e) => {
        if (chapters[section]?.id !== "activity" || still()) return;
        const selection = (
          e as CustomEvent<{ bearing: number; intensity: number } | null>
        ).detail;
        dayTurn.target = selection?.bearing ?? 0;
        dayLight.target = selection?.intensity ?? 0;
        wake();
      },
      { signal },
    );
    document.addEventListener("portfolio:language", releaseDay, { signal });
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
          if (open) unfold();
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
          lift.target < 0.49
            ? say(
                "Lift to unfold",
                "Desliza para abrir",
                "Glissez vers le haut",
              )
            : say(
                "Release to explore",
                "Suelta para explorar",
                "Relâchez pour explorer",
              );
        wake();
      },
      () => view.atlas,
    );
    const music = sound(stage, signal, engine.threadAt);
    function wake() {
      if (!raf && !lost && !document.hidden) raf = requestAnimationFrame(draw);
    }
    const title = (i: number) =>
      rows[i]?.querySelector("h3")?.textContent ?? "";
    function describe(i: number) {
      caption.textContent = group && i >= 0 ? number(i) + " / " + title(i) : "";
    }
    function select(i: number) {
      active = i;
      rows.forEach((row, n) => row.toggleAttribute("data-active", i === n));
      targets.forEach((b, n) => {
        b.toggleAttribute("data-active", i === n);
        b.setAttribute("aria-pressed", String(i === n));
      });
      describe(i);
      wake();
    }
    function rememberCase(i: number) {
      const id = rows[i]?.id;
      if (!id || location.hash === "#" + id) return;
      history.replaceState(history.state, "", "#" + id);
      document.dispatchEvent(new Event("portfolio:route"));
    }
    function choose(i: number, direct = false) {
      const row = rows[i];
      if (!row) return;
      select(i);
      rememberCase(i);
      // Preserve the current wave when another entry is picked mid-pulse.
      if (!still() && !impulse) impulse = 1;
      pickLock = performance.now() + 900;
      const details = row.querySelector("details");
      if (details) details.open = true;
      const top =
        row.getBoundingClientRect().top -
        main.getBoundingClientRect().top +
        main.scrollTop;
      // Keep the chapter figures in view if the expanded result also fits.
      const showHeading =
        !i &&
        (row.dataset.case === "balance" ||
          row.dataset.case === "procurement" ||
          top + row.offsetHeight + 20 <= main.clientHeight);
      main.scrollTo({
        top: showHeading ? 0 : top - 15,
        behavior: direct || still() ? "instant" : "smooth",
      });
    }
    function linkedCase() {
      const i = rows.findIndex((row) => "#" + row.id === location.hash);
      if (i !== -1) choose(i, true);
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
        btn.setAttribute("aria-label", number(i) + " · " + title(i));
        btn.setAttribute("aria-pressed", "false");
        btn.title = title(i);
        btn.onclick = () => {
          music.hit(group!.ids[i]!, btn, true);
          choose(i);
        };
        btn.onpointerenter = btn.onfocus = () => {
          hovered = i;
          describe(i);
          wake();
        };
        btn.onpointerleave = btn.onblur = () => {
          hovered = -1;
          describe(active);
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
    function enter(key: string, instant = false, focus = !instant) {
      previewing = false;
      root.removeAttribute("data-lifting");
      const previous = section;
      releaseDay();
      const usingKeys = document.activeElement?.matches(":focus-visible");
      section = chapters.findIndex((c) => c.id === key);
      const c = chapters[section];
      mode = c ? "chapter" : key === "core" ? "atlas" : "seed";
      root.dataset.view = mode;
      if (mode === "chapter") instrument.dataset.explored = "";
      music.reading(!!c);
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
      skip.textContent = c
        ? say("Skip to chapter", "Saltar al capítulo", "Aller au chapitre")
        : say(
            "Skip to sculpture",
            "Saltar a la escultura",
            "Aller à la sculpture",
          );
      main.inert = !c;
      if (c) {
        pickLock = 0;
        main.scrollTop = 0;
      }
      main.setAttribute(
        "aria-label",
        c?.[currentLanguage()] ?? say("Portfolio", "Portafolio", "Portfolio"),
      );
      if (c)
        main.setAttribute(
          "aria-labelledby",
          c.id === "profile" ? "bio-title" : c.id + "-title",
        );
      else main.removeAttribute("aria-labelledby");
      back.querySelector("span")!.textContent = c
        ? say("All facets", "Todas las facetas", "Toutes les facettes")
        : say("Close core", "Cerrar núcleo", "Refermer le cœur");
      if (c || !view.page) prepare(key);
      if (c) linkedCase();
      table.inert = mode !== "atlas" || progress < 1;
      cells.inert = mode !== "chapter" || progress < 1;
      if (focus && (usingKeys || mode !== "atlas")) {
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
          ? say(
              "Hold and lift",
              "Mantén y desliza",
              "Maintenez et glissez vers le haut",
            )
          : coarse
            ? say("Tap to open", "Toca para abrir", "Touchez pour ouvrir")
            : say(
                "Click to open",
                "Haz clic para abrir",
                "Cliquez pour ouvrir",
              );
    }
    function go(key: string, instant = false) {
      if (lost) return;
      if (location.hash !== "#" + key) {
        history.pushState({ core: true }, "", "#" + key);
        document.dispatchEvent(new Event("portfolio:route"));
      }
      const destination = route();
      if (chapters[section]?.id === destination && key.startsWith("case-")) {
        linkedCase();
        main.focus({ preventScroll: true });
      } else enter(destination, instant, true);
    }
    // Project shortcuts are real anchors, including when WebGL is unavailable.
    document.addEventListener(
      "click",
      (e) => {
        const link = (e.target as Element).closest<HTMLAnchorElement>(
          'a[href^="#case-"], a[href="#profile"]',
        );
        if (
          !link ||
          lost ||
          e.defaultPrevented ||
          e.metaKey ||
          e.ctrlKey ||
          e.altKey ||
          e.shiftKey ||
          e.button !== 0
        )
          return;
        e.preventDefault();
        go(link.hash.slice(1), true);
      },
      { signal },
    );
    get("direct-contact").onclick = () => go("profile", true);
    function readingLink() {
      (get("reading-mode") as HTMLAnchorElement).href =
        "?view=read" + location.hash;
    }
    readingLink();
    document.addEventListener("portfolio:route", readingLink, { signal });
    window.addEventListener("hashchange", readingLink, { signal });
    function leave() {
      if (mode !== "seed") go(mode === "chapter" ? "core" : "top");
    }
    function unfold() {
      music.hit(0, heart);
      go("core");
    }
    get("invitation").onclick = heart.onclick = unfold;
    shortcuts.forEach((btn, i) => {
      btn.onclick = () => {
        music.hit(chapters[i]!.stone, btn);
        go(chapters[i]!.id);
      };
      btn.onfocus = btn.onpointerenter = () => {
        facet = chapters[i]!.stone;
        wake();
      };
      btn.onblur = btn.onpointerleave = () => {
        facet = -1;
        wake();
      };
    });
    back.onclick = leave;
    central.onclick = () => {
      music.hit(0, central);
      leave();
    };
    get("near").onclick = () => input.zoomBy(1.15);
    get("far").onclick = () => input.zoomBy(1 / 1.15);
    readout.onclick = input.home;
    get("guide").onclick = () => {
      input.proximity.reset();
      help.showModal();
      wake();
    };
    projects.onclose = help.onclose = () => {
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
        if (
          !lost &&
          e.key === "Escape" &&
          !document.querySelector("dialog[open]")
        )
          leave();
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
    // A translated entry can change both path and fragment on traversal.
    // Browsers need not fire hashchange in that case. Coalesce both events.
    function restoreRoute() {
      if (lost) return;
      const previous =
        chapters[section]?.id ?? (mode === "atlas" ? "core" : "top");
      const next = route();
      if (next !== previous) enter(next);
      else if (location.hash.startsWith("#case-")) linkedCase();
      else if (mode === "chapter") main.scrollTop = 0;
    }
    window.addEventListener("hashchange", restoreRoute, { signal });
    window.addEventListener("popstate", restoreRoute, { signal });
    history.scrollRestoration = "manual";
    function change() {
      sync();
      updateHint();
      last = 0;
      if (!lost) engine.resize(paused ? "high" : detail, true, readingArea);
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
          if (index !== active) {
            select(index);
            rememberCase(index);
          }
          return;
        }
        const frame = main.getBoundingClientRect();
        const cut = frame.top + frame.height * 0.385;
        const i = rows.findIndex((row) => {
          const r = row.getBoundingClientRect();
          return r.top <= cut && r.bottom > cut;
        });
        if (i >= 0 && i !== active) {
          select(i);
          rememberCase(i);
        }
      },
      { signal, passive: true },
    );
    function bindRows() {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>(".feature"),
      );
      for (const node of nodes)
        node.addEventListener(
          "click",
          (event) => {
            const i = rows.indexOf(node);
            if (i < 0) return;
            select(i);
            rememberCase(i);
            // A summary at the foot of the reader can open entirely below
            // the fold. Reveal the new copy without moving keyboard focus.
            const summary = (event.target as Element).closest("summary");
            const details = summary?.closest("details");
            if (!details || details.open) return;
            requestAnimationFrame(() => {
              if (!details.open || !node.isConnected || rows[i] !== node)
                return;
              const bounds = main.getBoundingClientRect();
              const opened = details.getBoundingClientRect();
              const shift = Math.min(
                opened.bottom - bounds.bottom + 28,
                opened.top - bounds.top - 16,
              );
              if (shift > 0) {
                pickLock = performance.now() + 700;
                main.scrollBy({
                  top: shift,
                  behavior: still() ? "instant" : "smooth",
                });
              }
            });
          },
          { signal },
        );
    }
    bindRows();
    document.addEventListener(
      "portfolio:language",
      () => {
        bindRows();
        const c = chapters[section];
        const index = active;
        main.setAttribute(
          "aria-label",
          c?.[currentLanguage()] ?? say("Portfolio", "Portafolio", "Portfolio"),
        );
        if (c) {
          prepare(c.id);
          if (index >= 0) select(index);
        }
        back.querySelector("span")!.textContent = c
          ? say("All facets", "Todas las facetas", "Toutes les facettes")
          : say("Close core", "Cerrar núcleo", "Refermer le cœur");
        skip.textContent = c
          ? say("Skip to chapter", "Saltar al capítulo", "Aller au chapitre")
          : say(
              "Skip to sculpture",
              "Saltar a la escultura",
              "Aller à la sculpture",
            );
        updateHint();
        wake();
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
          const a = chapters[i]!.stone ? project(chapters[i]!.stone) : core;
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
        if (chapters[section]?.id === "track-record") {
          const x =
            (i < 3 ? -1 : 1) * (1.12 + Math.abs(i < 3 ? 2 - i : i - 3) * 0.42);
          const k =
            (height * engine.camera.projectionMatrix.elements[5]! * 0.5) /
            engine.camera.position.length();
          return { x: core.x + x * k, y: core.y - x * 0.26 * k, hit: 0 };
        }
        const q = project(id),
          dir = chapters[section]?.id === "work" || q.y > core.y ? 1 : -1;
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
          // On phones CSS anchors the rail to the top of the reading area.
          rail ? (portrait.matches ? 0 : height * 0.825) : a.y,
          Math.min(22, (width - lo) / (targets.length * 2)),
        );
        b.style.setProperty("--lead", (rail ? 0 : Math.abs(a.hit)) + "px");
        b.toggleAttribute("data-below", a.hit < 0);
      });
    }
    let readingArea = false;
    let width = 0,
      height = 0;
    function resize() {
      // A quality change resizes the backing buffer only. A pointer
      // already on the canvas must keep its influence across that change.
      if (width !== canvas.clientWidth || height !== canvas.clientHeight)
        input.proximity.reset();
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (lost || !width || !height) return;
      engine.resize(paused ? "high" : detail, true, readingArea);
      wake();
    }
    // Give the reader and its mask different windows on the same camera
    // motion. No timeouts or CSS animation clocks to drift on interruption.
    let lastPage = -1;
    function cameraUI() {
      const page = view.page;
      if (page === lastPage) return;
      lastPage = page;
      // The scissor must only be active under the fully opaque reader.
      const covered = page >= 0.8;
      if (covered !== readingArea) {
        readingArea = covered;
        if (!paused && detail !== "high") resize();
      }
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
      music.mount(false);
      fallback();
    }
    function draw(now: number) {
      raf = 0;
      if (lost || document.hidden || help.open || projects.open) return;
      const delta = last ? Math.max(0, now - last) : 0;
      const dt = Math.min(0.066, delta * 0.001);
      last = now;
      if (!still()) {
        if (!freeze) time += dt;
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
      if (still()) {
        dayTurn.set(0);
        dayLight.set(0);
      } else {
        dayTurn.follow(dt, 10);
        dayLight.follow(dt, 9);
      }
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
        passage.advance(still() ? Infinity : delta * 0.001);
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
        input.turn.value +
        0.98 * dayTurn.value +
        view.atlas * 0.21 * Math.sin(input.roll.value);
      const elevation = input.tilt.value * (1 - 0.76 * view.atlas);
      const zoom = input.zoom.value;
      stage.toggleAttribute("data-close", zoom > 1.17 && !previewing);
      const position = params.has("p") ? Number(params.get("p")) : view.p;
      try {
        engine.frame(
          position,
          time,
          Number(params.get("camera") ?? 0),
          focus,
          still() ? 0 : delta,
          yaw,
          elevation,
          {
            ...view,
            zoom,
            spin: input.roll.value,
            velocity: input.velocity,
            activity: dayLight.value,
            proximity: input.proximity,
            impulse,
          },
        );
        place();
      } catch (e) {
        console.error(e);
        fail();
        return;
      }
      // Retire each hint on first use, including keyboard and touch gestures.
      if (
        !instrument.hasAttribute("data-turned") &&
        Math.abs(input.turn.target) +
          Math.abs(input.roll.target) +
          Math.abs(input.tilt.target) >
          0.08
      )
        instrument.dataset.turned = "";
      if (Math.abs(zoom - 1) > 0.045 && !instrument.hasAttribute("data-zoomed"))
        instrument.dataset.zoomed = "";
      const text = Math.round(zoom * 100) + "%";
      if (text !== readout.textContent) {
        readout.textContent = text;
        readout.setAttribute(
          "aria-label",
          text +
            say(
              ", reset rotation and zoom",
              ", restablecer giro y zoom",
              ", réinitialiser la rotation et le zoom",
            ),
        );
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
      const hiddenScene =
        portrait.matches && height <= 620 && view.page === 1 && progress === 1;
      if (!still() && !hiddenScene) wake();
    }
    function mount() {
      lost = false;
      music.mount(true);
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
        input.proximity.reset();
        wake();
      },
      { signal },
    );
    window.addEventListener("blur", () => input.proximity.leave(), { signal });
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
