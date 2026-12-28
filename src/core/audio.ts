import { clamp } from "./motion.ts";
import { say } from "../language.ts";

const preference = "core-sound";
type Clip = "ambre" | "matter";
async function samples(name: Clip, signal: AbortSignal) {
  // The standalone portfolio contains the same two recordings.
  const data = document.getElementById("audio-" + name)?.textContent;
  if (data) return Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer;
  const response = await fetch("/audio/" + name + ".mp3", { signal });
  if (!response.ok) throw Error(name);
  return response.arrayBuffer();
}

function mixer(
  ctx: AudioContext,
  signal: AbortSignal,
  first?: Promise<ArrayBuffer | null>,
) {
  const output = ctx.createGain(),
    bed = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  output.gain.value = 0;
  filter.type = "lowpass";
  filter.Q.value = -3;
  filter.frequency.value = 14500;
  bed.gain.value = 0.53;
  filter.connect(bed).connect(output);
  output.connect(ctx.destination);
  const buffer = async (name: Clip) =>
    ctx.decodeAudioData(await samples(name, signal));
  const effects = first
    ? first.then((data) =>
        data ? ctx.decodeAudioData(data) : buffer("matter"),
      )
    : buffer("matter");
  const music = buffer("ambre").then((track) => {
    if (signal.aborted) return;
    // The opening contains the last chord's reverb until the first hammer
    // at 0.40 s. Let the recording cross that seam, then leave some space.
    const rests = [12, 24, 16, 32];
    const envelope = ctx.createGain();
    envelope.connect(filter);
    function playPiano(start: number, pass: number) {
      const source = ctx.createBufferSource();
      source.buffer = track;
      source.loop = true;
      source.connect(envelope);
      if (pass > 0) {
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(1, start + 0.36);
      }
      const end = start + track.duration;
      const release = end + 0.36;
      envelope.gain.setValueAtTime(1, end);
      envelope.gain.linearRampToValueAtTime(0, release);
      // Schedule on the audio clock so suspension also freezes the rest.
      // Only the piano is silent, leaving the stones and strings playable.
      source.onended = () => {
        if (signal.aborted) return;
        const next = release + rests[pass % rests.length]!;
        playPiano(Math.max(next, ctx.currentTime), pass + 1);
      };
      source.start(start);
      source.stop(release);
    }
    playPiano(ctx.currentTime, 0);
  });
  const voices = new Map<AudioBufferSourceNode, GainNode>();
  function release(node: AudioBufferSourceNode, gain: GainNode) {
    voices.delete(node);
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
    node.stop(ctx.currentTime + 0.075);
  }
  let generation = 0,
    timer = 0;
  function play(active: boolean) {
    clearTimeout(timer);
    const t = ctx.currentTime;
    output.gain.setTargetAtTime(active ? 1 : 0, t, active ? 0.012 : 0.008);
    if (active) {
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
    } else {
      ++generation;
      voices.forEach((g, n) => release(n, g));
      timer = window.setTimeout(() => {
        void ctx.suspend().catch(() => {});
      }, 80);
    }
  }
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    void ctx.close().catch(() => {});
  });
  return {
    play,
    ready: Promise.allSettled([music, effects]),
    reading(quiet: boolean) {
      const t = ctx.currentTime;
      bed.gain.setTargetAtTime(quiet ? 0.31 : 0.53, t, 0.45);
      filter.frequency.setTargetAtTime(quiet ? 4200 : 14500, t, 0.48);
    },
    cue(offset: number, duration: number, level: number, x: number) {
      const token = ++generation,
        at = performance.now();
      void effects
        .then((data) => {
          // On a slow network discard old interactions instead of replaying a burst.
          if (
            token !== generation ||
            signal.aborted ||
            performance.now() - at > 750
          )
            return;
          const oldest = voices.entries().next().value;
          if (oldest && voices.size >= 4) release(...oldest);
          const source = ctx.createBufferSource(),
            gain = ctx.createGain(),
            pan = ctx.createStereoPanner();
          source.buffer = data;
          gain.gain.value = level;
          pan.pan.value = clamp((x / innerWidth - 0.5) * 1.28, -0.6, 0.6);
          source.connect(pan).connect(gain).connect(output);
          voices.set(source, gain);
          source.onended = () => voices.delete(source);
          source.start(0, offset, duration);
        })
        .catch(() => {});
    },
  };
}

export function sound(
  stage: HTMLElement,
  signal: AbortSignal,
  threadAt: (x: number, y: number) => number,
) {
  const button = document.getElementById("audio-toggle")!;
  let enabled = true,
    reading = false,
    mounted = false;
  try {
    enabled = localStorage.getItem(preference) !== "off";
  } catch {
    /* private browsing */
  }
  let audio: ReturnType<typeof mixer> | undefined;
  let preload: Promise<ArrayBuffer | null> | undefined;
  let pending: { x: number; level: number; at: number } | undefined;
  const available = () =>
    mounted && enabled && !document.hidden && !signal.aborted;
  function reflect() {
    button.setAttribute("aria-pressed", String(enabled));
    button.toggleAttribute("data-playing", !!audio && available());
    button.title = enabled
      ? say("Mute sound", "Silenciar", "Couper le son")
      : say("Enable sound", "Activar el sonido", "Activer le son");
  }
  function arm() {
    if (!available() || button.hidden) return;
    if (!audio) {
      try {
        audio = mixer(
          new AudioContext({ latencyHint: "interactive" }),
          signal,
          preload,
        );
        preload = undefined;
        audio.reading(reading);
        void audio.ready.then((results) => {
          if (results.every((r) => r.status === "rejected")) {
            button.hidden = true;
            audio?.play(false);
          }
        });
        reflect();
      } catch {
        button.hidden = true;
        return;
      }
    }
    audio.play(true);
    return audio;
  }
  function sync() {
    pending = undefined;
    audio?.play(available() && !button.hidden);
    reflect();
  }
  if (!window.AudioContext) button.hidden = true;
  button.addEventListener(
    "click",
    () => {
      enabled = !enabled;
      try {
        localStorage.setItem(preference, enabled ? "on" : "off");
      } catch {
        /* session only */
      }
      if (enabled) arm();
      sync();
    },
    { signal },
  );
  document.addEventListener("portfolio:language", reflect, { signal });
  document.addEventListener("visibilitychange", sync, { signal });

  let previous: PointerEvent | undefined,
    frame = 0,
    distance = 0,
    last = -Infinity,
    variant = 0,
    previousVariant = 3;
  function wire(x: number, level: number) {
    // Pick a wire by position, keeping the previous two out of the rotation.
    let next = clamp(Math.floor((x / innerWidth) * 4), 0, 3);
    while (next === variant || next === previousVariant) next = (next + 1) % 4;
    previousVariant = variant;
    variant = next;
    audio?.cue(10 + 1.8 * variant, 1.72, level, x);
    last = performance.now();
    distance = 0;
  }
  function touch(x: number, y: number, speed: number, tap = false) {
    const now = performance.now();
    if (!available() || now - last < (tap ? 180 : 465)) return;
    const weight = threadAt(x, y);
    if (weight < 0.28) return;
    const level = (0.038 + 0.057 * speed) * (0.6 + 0.4 * weight);
    if (audio) wire(x, level);
    else pending = { x, level, at: now };
  }
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      // A pending hover frame must never sound the attachment behind a stone.
      cancelAnimationFrame(frame);
      frame = distance = 0;
      previous = e;
      pending = undefined;
      if (!available() || button.hidden) return;
      if (
        audio ||
        e.pointerType === "mouse" ||
        navigator.userActivation?.isActive
      )
        arm();
      // On a fresh touch page only pointerup grants audio activation.
      // Warm the effects while tracking the most recent crossing.
      else preload ??= samples("matter", signal).catch(() => null);
    },
    { signal },
  );
  stage.addEventListener(
    "pointerup",
    (e) => {
      if (!e.isPrimary || e.button !== 0 || e.pointerType === "mouse") return;
      if (arm() && pending && performance.now() - pending.at < 280)
        wire(pending.x, pending.level);
      pending = undefined;
    },
    { signal },
  );
  stage.addEventListener(
    "click",
    (e) => {
      if (e.detail && !(e.target as Element).closest("button"))
        touch(e.clientX, e.clientY, 1, true);
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (e) => {
      if ((!audio && !(preload && e.buttons)) || !available() || !e.isPrimary)
        return;
      const p = previous;
      previous = e;
      if (!p || p.pointerId !== e.pointerId) return;
      const dx = Math.hypot(e.clientX - p.clientX, e.clientY - p.clientY);
      distance += dx;
      if (
        frame ||
        dx < 0.4 ||
        distance < (performance.now() - last > 850 ? 8 : 95)
      )
        return;
      const speed = clamp(dx / Math.max(6, e.timeStamp - p.timeStamp), 0, 1);
      frame = requestAnimationFrame(() => {
        frame = 0;
        const tip = previous;
        if (
          !tip ||
          (!tip.buttons && (tip.target as Element).closest("button:not(#seed)"))
        )
          return;
        touch(tip.clientX, tip.clientY, speed);
      });
    },
    { signal },
  );
  stage.addEventListener(
    "pointerleave",
    () => {
      previous = undefined;
    },
    { signal },
  );
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
  return {
    mount(on: boolean) {
      mounted = on;
      sync();
    },
    reading(on: boolean) {
      reading = on;
      audio?.reading(on);
    },
    hit(id: number, target: HTMLElement, small = false) {
      const deck = arm();
      if (!deck) return;
      last = performance.now();
      pending = undefined;
      distance = 0;
      const box = target.getBoundingClientRect();
      // Six one-second stone slots followed by the four-second heart.
      if (id === 0) deck.cue(6, 3.98, 0.36, box.left + box.width / 2);
      else
        deck.cue(
          (id - 1) % 6,
          0.98,
          small ? 0.2 : 0.33,
          box.left + box.width / 2,
        );
    },
  };
}
