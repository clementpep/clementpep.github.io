import { Proximity } from './proximity.ts';
import { clamp, Spring, nearestTurn, smooth } from './motion.ts';

type ViewName = 'seed' | 'atlas' | 'chapter';
type Finger = { x: number; y: number };

export function gestures(
  stage: HTMLElement,
  mode: () => ViewName,
  still: () => boolean,
  wake: () => void,
  signal: AbortSignal,
  preview: (amount: number | null, cancelled?: boolean) => void,
  expansion: () => number = () => 0,
) {
  const turn = new Spring(),
    tilt = new Spring(),
    roll = new Spring(),
    zoom = new Spring(1);
  const fingers = new Map<number, Finger>();
  let lastSwipe = -Infinity;
  let tapTimer = 0;
  function cancelTap() {
    clearTimeout(tapTimer);
  }
  signal.addEventListener('abort', cancelTap);
  let travel = 0,
    suppress = false,
    previous = 0,
    vx = 0,
    vy = 0,
    pinch = 0,
    activity = 0;
  let timer = 0,
    held = false,
    holdY = 0;
  function cancelHold() {
    clearTimeout(timer);
    stage.removeAttribute('data-pressing');
  }
  const proximity = new Proximity();
  const opts = { signal };
  function activeAxis() {
    return mode() === 'atlas' ? roll : turn;
  }
  // Return each axis to neutral without throwing away the current speed.
  // A new interaction can immediately take the camera back from this glide.
  const axes = [turn, tilt, roll, zoom];
  let returning: {
    dt: number;
    duration: number;
    start: number[];
    speed: number[];
  } | null = null;
  function takeOver() {
    if (!returning) return;
    returning = null;
    for (const axis of axes) axis.target = axis.value;
  }
  function zoomBy(factor: number) {
    takeOver();
    const limit =
      mode() === 'atlas' ? 1.16 : mode() === 'chapter' ? 1.33 : 1.55;
    zoom.target = clamp(zoom.target * factor, 0.72, limit);
    wake();
  }
  function home() {
    proximity.leave();
    // During a fold the base of each leaf rotates by roll * expansion.
    // Whole turns are equivalent only at the two ends of the actual path,
    // even if the destination has changed or a previous glide is active.
    const map = expansion();
    if (map === 0 || map === 1) {
      roll.value -= nearestTurn(roll.value);
    }
    turn.target = nearestTurn(turn.value);
    tilt.target = 0;
    roll.target = nearestTurn(roll.value);
    zoom.target = 1;
    vx = vy = 0;
    const angle = Math.max(
      Math.abs(turn.target - turn.value),
      Math.abs(roll.target - roll.value),
      Math.abs(tilt.value),
    );
    const duration = 0.62 + 0.365 * angle;
    returning = still()
      ? null
      : {
          dt: 0,
          duration,
          start: axes.map((axis) => axis.value),
          speed: axes.map((axis) => axis.speed),
        };
    wake();
    return angle > 0.08 ? duration : 0;
  }
  function distance() {
    const [a, b] = Array.from(fingers.values());
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  stage.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      cancelTap();
      proximity.leave();
      takeOver();
      if (!fingers.size) {
        travel = 0;
        suppress = false;
        vx = vy = 0;
        previous = e.timeStamp;
        activeAxis().target = activeAxis().value;
        tilt.target = tilt.value;
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size > 1) {
        cancelHold();
        if (held) {
          held = false;
          preview(null, true);
        }
        pinch = distance();
        suppress = true;
      } else if ((e.target as Element).closest('#seed') && !still()) {
        // Wait out ordinary taps. A subsequent vertical drag scrubs the
        // complete mechanical opening and can reverse before release.
        holdY = e.clientY;
        stage.setAttribute('data-pressing', '');
        timer = window.setTimeout(() => {
          if (mode() !== 'seed' || !fingers.size || still()) return;
          held = suppress = true;
          preview(0);
        }, 330);
      }
      // Capture on the button itself so a stationary tap remains a native click.
      const host = (e.target as Element).closest('button') ?? stage;
      host.setPointerCapture(e.pointerId);
      stage.setAttribute('data-grab', '');
      wake();
    },
    opts,
  );
  stage.addEventListener(
    'pointermove',
    (e) => {
      const f = fingers.get(e.pointerId);
      if (!f) {
        if (
          !still() &&
          e.pointerType !== 'touch' &&
          !e.buttons &&
          !fingers.size
        ) {
          proximity.move(e.clientX, e.clientY);
          wake();
        }
        return;
      }
      const dx = e.clientX - f.x,
        dy = e.clientY - f.y;
      f.x = e.clientX;
      f.y = e.clientY;
      if (held) {
        preview((holdY - e.clientY) / Math.max(92, innerHeight * 0.32));
        return;
      }
      if (fingers.size > 1) {
        const d = distance();
        if (pinch > 12 && d > 12) zoomBy(d / pinch);
        pinch = d;
        vx = vy = 0;
        return;
      }
      travel += Math.hypot(dx, dy);
      if (travel < 6) return;
      cancelHold();
      suppress = true;
      const gain = 4.2 / Math.max(300, Math.min(innerWidth, innerHeight));
      const dt = clamp((e.timeStamp - previous) * 0.001, 0.008, 0.08);
      previous = e.timeStamp;
      const delta = -dx * gain;
      const vertical = -dy * gain * 0.73;
      const f0 = 1 - Math.exp(-dt * 23);
      vx += (clamp(delta / dt, -6, 6) - vx) * f0;
      vy += (clamp(vertical / dt, -3, 3) - vy) * f0;
      activeAxis().target += delta;
      tilt.target = clamp(tilt.target + vertical, -1.03, 1.03);
      wake();
    },
    opts,
  );
  function up(e: PointerEvent) {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    cancelHold();
    if (held) {
      held = false;
      preview(null, e.type !== 'pointerup');
    } else if (!still() && suppress && e.type === 'pointerup') {
      const inertia =
        0.165 * Math.exp(-Math.max(0, e.timeStamp - previous - 22) / 64);
      activeAxis().target += vx * inertia;
      tilt.target = clamp(tilt.target + vy * inertia * 0.57, -1.03, 1.03);
    }
    stage.removeAttribute('data-grab');
    // Chromium can omit the click on a stationary tap just after a swipe.
    // Give native activation priority so the target doesn't change under
    // the finger. A click, a new gesture or teardown cancels this fallback.
    if (e.pointerType === 'touch' && e.type === 'pointerup') {
      if (suppress) lastSwipe = e.timeStamp;
      else if (e.isPrimary && e.timeStamp - lastSwipe < 300) {
        lastSwipe = -Infinity;
        const button = (e.target as Element).closest('button');
        const view = mode();
        if (button)
          tapTimer = window.setTimeout(() => {
            if (
              mode() === view &&
              button.isConnected &&
              !button.closest('[inert]')
            )
              button.click();
          }, 90);
      }
    }
    wake();
  }
  for (const name of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    stage.addEventListener(name, up, opts);
  stage.addEventListener(
    'click',
    (e) => {
      cancelTap();
      if (suppress && e.detail !== 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        suppress = false;
      }
    },
    { capture: true, signal },
  );
  stage.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoomBy(
        Math.exp(
          clamp(-e.deltaY * (e.deltaMode === 1 ? 0.027 : 0.0016), -0.21, 0.21),
        ),
      );
    },
    { passive: false, signal },
  );
  stage.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.startsWith('Arrow')) takeOver();
      switch (e.key) {
        case 'ArrowLeft':
          activeAxis().target -= 0.24;
          break;
        case 'ArrowRight':
          activeAxis().target += 0.24;
          break;
        case 'ArrowUp':
          tilt.target = clamp(tilt.target + 0.17, -1, 1);
          break;
        case 'ArrowDown':
          tilt.target = clamp(tilt.target - 0.17, -1, 1);
          break;
        case 'Home':
          home();
          break;
        case '+':
        case '=':
          zoomBy(1.13);
          break;
        case '-':
          zoomBy(1 / 1.13);
          break;
        default:
          return;
      }
      e.preventDefault();
      wake();
    },
    opts,
  );
  stage.addEventListener(
    'pointerleave',
    () => {
      proximity.leave();
    },
    opts,
  );
  stage.addEventListener(
    'contextmenu',
    (e) => {
      if (held || fingers.size) e.preventDefault();
    },
    { signal },
  );
  signal.addEventListener('abort', cancelHold);
  function update(dt: number) {
    if (still()) proximity.reset();
    else proximity.update(dt);
    if (still()) returning = null;
    if (returning) {
      const glide = returning;
      const d = glide.duration;
      const u = Math.min(1, (glide.dt += dt) / d);
      const envelope = smooth(0, 1, u);
      const dv = (30 * u * u * (1 - u) * (1 - u)) / d;
      // The starting tangent fades much earlier than the positional ease.
      const tangent = u * (1 - u) ** 5;
      const slope = (1 - u) ** 4 * (1 - 6 * u);
      axes.forEach((axis, i) => {
        const travel = axis.target - glide.start[i]!;
        axis.value =
          glide.start[i]! + travel * envelope + glide.speed[i]! * d * tangent;
        axis.speed = travel * dv + glide.speed[i]! * slope;
      });
      if (u >= 1) returning = null;
    }
    const rates = [
      fingers.size ? 38 : 9.6,
      fingers.size ? 39 : 10.4,
      fingers.size ? 38 : 9.6,
      15,
    ];
    let i = 0;
    for (const spring of axes) {
      if (still()) spring.set(spring.target);
      else if (!returning) spring.follow(dt, rates[i]!);
      i++;
    }
    activity = clamp((turn.speed + roll.speed) * 0.34, -1, 1);
    const y = (turn.value + roll.value).toFixed(4);
    const z = zoom.value.toFixed(3);
    if (stage.dataset.yaw !== y) stage.dataset.yaw = y;
    if (stage.dataset.zoom !== z) stage.dataset.zoom = z;
  }
  return {
    turn,
    tilt,
    roll,
    zoom,
    proximity,
    home,
    update,
    zoomBy,
    get velocity() {
      return activity;
    },
    get busy() {
      return (
        fingers.size > 0 ||
        Math.abs(activity) > 0.008 ||
        Math.abs(zoom.speed) > 0.01
      );
    },
  };
}
