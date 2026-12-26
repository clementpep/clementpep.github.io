import { scene } from "./scene";
import { gestures } from "./gestures";

const get = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector("canvas")!;
const slider = get("frame") as HTMLInputElement;
const speed = get("speed") as HTMLSelectElement;
const quality = get("quality") as HTMLSelectElement;
const keys = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-frame]"),
);
const play = get("play");
const hold = get("still");
const reverse = get("reverse");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function start() {
  const engine = scene(canvas);
  let frame = 0,
    direction = 1,
    last = 0,
    raf = 0,
    active = -1;
  let playing = !reduced.matches;
  let still = false,
    opticalTime = 0;
  let lost = false;
  const controller = new AbortController();
  const input = gestures(
    canvas,
    () => "seed",
    () => !playing || reduced.matches,
    wake,
    controller.signal,
    () => {},
  );

  function wake() {
    if (!lost && !raf && !document.hidden) raf = requestAnimationFrame(tick);
  }

  function paint() {
    const n = Math.round(frame);
    slider.value = String(n);
    get("counter").textContent = String(n).padStart(3, "0");
    const nearest = keys.reduce((a, b) =>
      Math.abs(frame - Number(a.dataset.frame)) <=
      Math.abs(frame - Number(b.dataset.frame))
        ? a
        : b,
    );
    if (keys.indexOf(nearest) !== active) {
      active = keys.indexOf(nearest);
      for (const key of keys)
        key.setAttribute("aria-pressed", String(key === nearest));
      get("current").textContent = nearest.lastChild!.textContent;
    }
    if (engine.camera.zoom !== input.zoom.value) {
      engine.camera.zoom = input.zoom.value;
      engine.camera.updateProjectionMatrix();
    }
    engine.frame(
      frame / 500,
      opticalTime,
      0,
      -1,
      0,
      input.turn.value,
      input.tilt.value,
    );
  }

  function tick(now: number) {
    raf = 0;
    if (lost || document.hidden) return;
    const dt = last ? Math.min(120, now - last) * 0.001 : 0;
    last = now;
    input.update(dt);
    if (playing) {
      const elapsed = dt * Number(speed.value) * direction;
      if (still) opticalTime += elapsed;
      else {
        const previous = frame;
        frame = Math.max(0, Math.min(frame + elapsed * 25, 500));
        opticalTime += (frame - previous) / 25;
        if ((direction > 0 && frame >= 500) || (direction < 0 && frame <= 0))
          run(false);
      }
    }
    paint();
    if (playing) wake();
    else last = 0;
  }

  function run(animate: boolean) {
    if (lost && animate) return;
    cancelAnimationFrame(raf);
    raf = last = 0;
    playing = animate;
    play.textContent = playing ? "Pause" : "Lecture";
    play.toggleAttribute("data-active", playing);
    if (playing && !still) {
      if (frame >= 500 && direction > 0) frame = opticalTime = 0;
      if (frame <= 0 && direction < 0) {
        frame = 500;
        opticalTime = 20;
      }
    }
    wake();
  }

  function seek(n: number) {
    if (!still) run(false);
    frame = Math.max(0, Math.min(500, n));
    if (!still) opticalTime = frame / 25;
    if (!lost) paint();
    wake();
  }

  hold.onclick = () => {
    still = !still;
    hold.setAttribute("aria-pressed", String(still));
    if (still) run(true);
    else run(false);
  };
  get("home").onclick = () => input.home();
  canvas.ondblclick = () => input.home();

  function resize() {
    engine.resize(
      quality.value === "low"
        ? "low"
        : quality.value === "balanced"
          ? "balanced"
          : "high",
    );
    paint();
  }

  slider.oninput = () => seek(Number(slider.value));
  for (const key of keys) key.onclick = () => seek(Number(key.dataset.frame));
  play.onclick = () => run(!playing);
  reverse.onclick = () => {
    direction *= -1;
    reverse.setAttribute("aria-pressed", String(direction < 0));
    reverse.textContent = direction < 0 ? "Avancer" : "Inverser";
    run(true);
  };
  quality.onchange = resize;
  window.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.target instanceof HTMLSelectElement
    )
      return;
    if (event.code === "Space" && !(event.target instanceof HTMLButtonElement))
      run(!playing);
    else if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
      seek(
        Math.round(frame) +
          (event.key === "ArrowRight" ? 1 : -1) * (event.shiftKey ? 10 : 1),
      );
    } else return;
    event.preventDefault();
  });
  document.addEventListener("visibilitychange", () => {
    last = 0;
    if (!document.hidden) wake();
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) run(false);
  });
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    run(false);
    get("error").hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    get("error").hidden = true;
    resize();
  });
  resize();
  run(playing);
}

if (
  canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  })
)
  start();
else {
  get("error").hidden = false;
  document.querySelector("footer")!.hidden = true;
  hold.hidden = true;
}
