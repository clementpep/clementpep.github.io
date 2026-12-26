"""Measure frame submission and a forced WebGL readback separately from live pacing."""
import argparse
import json
from pathlib import Path
import shutil
import statistics

from playwright.sync_api import sync_playwright
from explore import local_url


RENDER = """async () => {
  const {scene} = await import('/src/core/scene.ts');
  const canvas = document.querySelector('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;--lens:1';
  const engine = scene(canvas, 63);
  const gl = engine.renderer.getContext();
  const pixel = new Uint8Array(4);
  const results = [];
  try {
    for (const level of ['high','balanced','low']) {
      engine.resize(level,true);
      for (let i=-4; i<16; i++) {
        const p = [0,.38,.50,.62][i & 3];
        const start = performance.now();
        engine.frame(p,2+i/60,0,-1,0,0,0);
        const submitted = performance.now();
        gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        const end = performance.now();
        if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure');
        const {calls,triangles,points} = engine.renderer.info.render;
        if (i>=0) results.push({level,p,buffer:[canvas.width,canvas.height],calls,triangles,points,
          submitMs:submitted-start,readbackTotalMs:end-start});
      }
    }
    return results;
  } finally { engine.dispose(); }
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dev", type=local_url, default="http://localhost:5173/")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--swiftshader", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader"] if args.swiftshader else [])
        report = {"browser": browser.version, "swiftshader": args.swiftshader, "sizes": {}}
        for width, height in [(1440, 900), (390, 844)]:
            page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
            url = args.dev + "render-study.html"
            page.route(url, lambda route: route.fulfill(content_type="text/html", body="<canvas></canvas>"))
            page.goto(url)
            samples = page.evaluate(RENDER)
            report["sizes"][width] = samples
            for quality in ("high", "balanced", "low"):
                rows = [r for r in samples if r["level"] == quality]
                print(width, quality, rows[0]["buffer"], sorted({r["calls"] for r in rows}),
                      *(round(statistics.median(r[k] for r in rows), 2)
                        for k in ("submitMs", "readbackTotalMs")), flush=True)
            page.close()
        browser.close()
    with args.out.open("x") as f:
        json.dump(report, f, indent=2)


if __name__ == "__main__":
    main()
