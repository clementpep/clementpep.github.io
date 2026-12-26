// Laboratory observations only. Session-window CLS excludes recent inputs.
(() => {
  const values = { lcpMs: null, cls: null, longestEventMs: null, shifts: [] };
  window.qaMetrics = values;
  function collect(type, fn, options = {}) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) return false;
    new PerformanceObserver(list => list.getEntries().forEach(fn))
      .observe({ type, buffered: true, ...options });
    return true;
  }
  collect('largest-contentful-paint', e => { values.lcpMs = e.startTime; });
  let first = 0, last = 0, score = 0;
  if (collect('layout-shift', e => {
    if (e.hadRecentInput) return;
    if (e.startTime - last >= 1000 || e.startTime - first >= 5000) {
      first = e.startTime;
      score = 0;
    }
    last = e.startTime;
    score += e.value;
    if (e.value > .005 && values.shifts.length < 20) {
      values.shifts.push({
        ms: Math.round(e.startTime), value: e.value,
        targets: e.sources.map(({ node }) => node?.id || node?.classList?.[0] || node?.tagName),
      });
    }
    values.cls = Math.max(values.cls ?? 0, score);
  })) values.cls = 0;
  collect('event', e => {
    if (e.interactionId) values.longestEventMs = Math.max(values.longestEventMs ?? 0, e.duration);
  }, { durationThreshold: 16 });

  // Sampling in-page avoids the cost of a round trip through Playwright per frame.
  window.qaMeasure = ({ seconds, scroll }) => new Promise(resolve => {
    const gaps = [], sizes = [];
    const canvas = document.querySelector('#stage canvas');
    const range = document.documentElement.scrollHeight - innerHeight;
    let start, previous;
    function frame(stamp) {
      start ??= stamp;
      if (previous != null) gaps.push(stamp - previous);
      previous = stamp;
      const t = Math.min(1, (stamp - start) / (seconds * 1000));
      if (scroll) window.scrollTo({ top: range * (1 - Math.abs(2*t - 1)), behavior: 'instant' });
      if (canvas) {
        const size = canvas.width + '×' + canvas.height;
        if (sizes.at(-1)?.size !== size) sizes.push({ t, size });
      }
      if (t < 1) requestAnimationFrame(frame);
      else resolve({ gaps, sizes });
    }
    requestAnimationFrame(frame);
  });
})();
