"""Film the routes in a centred lens without the reader, at 60 samples per second."""
from argparse import ArgumentParser
from pathlib import Path
from explore import local_url
from pulse import record

CROSSINGS = """async () => {
  const {scene} = await import('/src/core/scene.ts');
  const {Passage,seed,atlas,smooth} = await import('/src/core/motion.ts');
  const canvas = document.createElement('canvas');
  canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;--lens:1';
  document.body.replaceChildren(canvas);
  const core = scene(canvas, 63);
  core.resize('high', true);
  const flight = new Passage();
  const routes = [[.8,atlas],[4.8,{p:.38,page:1,atlas:0}],[7.8,atlas],[10.8,{p:1,page:1,atlas:0}]];
  let previous=0, onset=-2;
  window.frameAt = (t) => {
    while (routes.length && routes[0][0]<=t) {
      const [time,target]=routes.shift();
      flight.advance(time-previous);
      flight.go(target);
      onset=previous=time;
    }
    flight.advance(t-previous);
    previous=t;
    const {view}=flight;
    // Keep the edit centred and leave a safety margin for the braid.
    const spin=-.44*smooth(3.35,4.76,t)+.44*smooth(4.76,6.37,t)
        +.34*smooth(9.42,10.79,t)-.34*smooth(10.79,12.12,t);
    const yaw=-.32*(1-smooth(0,1.84,t))+.42*smooth(13,16,t);
    const zoom=.926+.2*(1-smooth(.4,2.1,t))+.39*smooth(12.97,16,t);
    const look={...view,page:0,zoom,spin,velocity:0,impulse:Math.max(0,1-(t-onset)/1.28)};
    core.frame(view.p,t+2,0,-1,0,yaw,.12*smooth(13,16,t),look);
    return canvas.toDataURL('image/jpeg',.978).split(',')[1];
  };
}"""

if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("out", type=Path)
    cli.add_argument("--dev", type=local_url, default="http://localhost:5173/")
    cli.add_argument("--width", type=int, default=1280)
    cli.add_argument("--fps", type=int, default=60)
    args = cli.parse_args()
    args.seconds = 16
    if args.out.exists() or min(args.fps,args.width)<1 or args.width%16:
        cli.error("Use a new path and a positive frame rate and width divisible by 16")
    record(args,CROSSINGS)
