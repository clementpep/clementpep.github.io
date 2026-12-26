"""Film the living glass at 60 fps with the production WebGL materials.
The first six seconds leave all controls untouched. Then move in, turn,
unfold part way, open the seven sockets and finally come back to rest.
"""
import argparse
import base64
import shutil
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from explore import local_url

SCENE = """async () => {
  const {scene} = await import('/src/core/scene.ts');
  const {transition,seed,atlas} = await import('/src/core/motion.ts');
  const canvas = document.createElement('canvas');
  canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;--lens:1';
  document.body.replaceChildren(canvas);
  const core = scene(canvas, 63);
  core.resize('high', true);
  function ease(t, a, b) {
    const u = Math.min(1, Math.max(0, (t-a)/(b-a)));
    return u*u*u*(10+u*(6*u-15));
  }
  window.frameAt = (t) => {
    const push = ease(t,6,9.3) - ease(t,10.05,13.4);
    const yaw = -.64*ease(t,6.2,9.1) + 1.77*ease(t,8.85,11.95) - 1.13*ease(t,11.6,14.4);
    const tilt = .24*push;
    const spin = -.81*ease(t,16.75,19.5) + .81*ease(t,19.42,22.3);
    const lift = .46*ease(t,13.3,15.2) + .54*ease(t,14.95,17.4);
    const view = t<19.5 ? transition(seed,atlas,lift) :
      transition(atlas,seed,Math.min(1,(t-19.5)/3.45));
    const look = {...view, zoom:.955+.385*push, spin, velocity:0, impulse:0};
    core.frame(view.p,t,0,-1,0,yaw,tilt,look);
    return canvas.toDataURL('image/jpeg',.974).split(',')[1];
  };
}"""


def record(args, source=SCENE):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"])
        page = browser.new_page(viewport={"width": args.width, "height": args.width * 5 // 8})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text[:1000]) if m.type == 'error' else None)
        url = args.dev + 'pulse-study.html'
        page.route(url, lambda route: route.fulfill(content_type="text/html", body="<!doctype html><body>"))
        page.goto(url)
        page.evaluate(source)
        cmd = ["ffmpeg", "-n", "-loglevel", "error", "-f", "image2pipe", "-vcodec", "mjpeg",
               "-framerate", str(args.fps), "-i", "pipe:0", "-an", "-threads", "2",
               "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "fast", "-crf", "16",
               "-movflags", "+faststart", str(args.out)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as video:
            for i in range(args.seconds*args.fps):
                src = page.evaluate('t=>frameAt(t)', i/args.fps)
                if errors:
                    raise RuntimeError(errors[0])
                video.stdin.write(base64.b64decode(src))
                if i % args.fps == 0:
                    print(i//args.fps, flush=True)
            video.stdin.close()
            if video.wait():
                raise RuntimeError("Movie encoding failed")
        browser.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path)
    cli.add_argument('--dev', type=local_url, default='http://localhost:5173/')
    cli.add_argument('--seconds', type=int, default=24)
    cli.add_argument('--fps', type=int, default=60)
    cli.add_argument('--width', type=int, default=1440)
    args = cli.parse_args()
    if args.out.exists() or min(args.seconds, args.fps, args.width) < 1 or args.width % 16:
        cli.error("Choose an unused path, a positive duration and fps, and a width divisible by 16")
    record(args)
