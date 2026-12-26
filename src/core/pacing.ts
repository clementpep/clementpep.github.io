// Detect sustained pressure, not a single GC or shader compilation. Probe the
// higher resolution only in a quiet chapter and back off after a failed probe.
export function pacing() {
  let debt = 0;
  let headroom = 0;
  let quiet = 0;
  let retry = 20000;
  return (dt: number, scrolling: boolean, low: boolean): boolean => {
    if (dt <= 0) return low;
    const cost = Math.min(dt, 50);
    quiet = scrolling ? 0 : quiet + cost;
    if (!low) {
      debt = Math.max(0, debt + (dt > 24 ? cost - 18 : -3));
      if (debt < 132) return false;
      debt = headroom = quiet = 0;
      return true;
    }
    headroom = Math.max(0, headroom + (dt < 19 ? cost : -cost * 4));
    if (quiet < 2500 || headroom < retry) return true;
    retry = Math.min(retry * 2, 120000);
    debt = headroom = quiet = 0;
    return false;
  };
}

// A moderate drop in cadence should preserve the full refraction and most
// of the strands. After a slow spell, try this level before going full size.
export type Detail = "high" | "balanced" | "low";
export function detailControl() {
  const high = pacing();
  const balanced = pacing();
  let stalled = 0;
  return (dt: number, busy: boolean, current: Detail): Detail => {
    if (current === "low") {
      stalled = 0;
      return balanced(dt, busy, true) ? "low" : "balanced";
    }
    stalled = dt > 41 ? stalled + 1 : 0;
    if (current === "high") {
      if (!high(dt, busy, false)) return "high";
      return stalled >= 3 ? "low" : "balanced";
    }
    if (balanced(dt, busy, false)) return "low";
    return high(dt, busy, true) ? "balanced" : "high";
  };
}
