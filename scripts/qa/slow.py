"""Render one half of a duration-matched slow-motion study. Use the same
script against both dev servers and join the two silent clips with slow.sh.
"""
from argparse import ArgumentParser
from pathlib import Path
from explore import local_url
from pulse import record

STUDY = """async () => {
  const {scene} = await import('/src/core/scene.ts');
  const {transition,seed,atlas} = await import('/src/core/motion.ts');
  const {chapters} = await import('/src/core/structure.ts');
  const canvas = document.createElement('canvas');
  canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;--lens:1';
  document.body.replaceChildren(canvas);
  const core = scene(canvas, 63);
  core.resize('high', true);
  const pose = id => ({p:chapters.find(c => c.id===id).p, page:1, atlas:0});
  const stops = [seed,atlas,pose('work'),atlas,pose('contact')];
  window.frameAt = (t) => {
    const n = Math.round(t*30);
    const i = Math.floor(n/210);
    const phase = Math.max(0, Math.min(1, (n%210-15)/180));
    const view = transition(stops[i], stops[i+1], phase);
    // Keep the frame centred. No mouse, reader, scripted orbit or selection.
    const look = {...view, page:0, zoom:.965, spin:0, velocity:0, impulse:0};
    core.frame(view.p, 2+n/60, 0, -1, 0, 0, 0, look);
    return canvas.toDataURL('image/jpeg',.98).split(',')[1];
  };
}"""

if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("out", type=Path)
    cli.add_argument("--dev", type=local_url, default="http://localhost:5173/")
    args = cli.parse_args()
    args.width, args.fps, args.seconds = 960, 30, 28
    if args.out.exists():
        cli.error("Use a new path")
    record(args, STUDY)
