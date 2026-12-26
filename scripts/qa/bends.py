"""Measure the screen paths of the actual cut vertices. No raster timing."""
import argparse
import json
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from explore import local_url


MEASURE = """async ([width,height,budget]) => {
 const [graphics,motion,structure]=await Promise.all([
    import('/src/core/scene.ts'),import('/src/core/motion.ts'),import('/src/core/structure.ts')]);
 const canvas=document.querySelector('canvas');
 canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;--lens:1';
 const engine=graphics.scene(canvas,63);
 engine.resize('high',true);
 engine.renderer.render = (world,camera) => {
   world.updateMatrixWorld(true);
   camera.updateMatrixWorld(true);
 };
 const sample=engine.shards[0].position.clone();
 const points=[[0,0,0]];
 const rim=engine.shards[0].geometry.getAttribute('position');
 for(let i=0;i<rim.count;i++){
   const pt=sample.fromBufferAttribute(rim,i).toArray();
   if(!points.some(q=>q.every((x,j)=>x===pt[j]))) points.push(pt);
 }
 const {seed,atlas}=motion;
 const cases=[['open',seed,atlas],['close',atlas,seed]];
 for (const {id,p} of structure.chapters) {
   const view={p,atlas:0,page:1};
   cases.push([id,atlas,view],[id+'-back',view,atlas]);
 }
 const report={pointsPerMesh:points.length,routes:{}};
 for(const [name,from,to] of cases){
   const natural=motion.travelTime?.(from,to)??Math.max(.86,Math.min(2.85,.65+3.45*Math.abs(to.p-from.p)));
   const frames=budget||Math.round(natural*60);
   const full=[];
   let span=0;
   for(let f=0;f<=frames;f++) {
     const view=motion.transition(from,to,f/frames);
     engine.frame(view.p,2,0,-1,0,0,0,{...view,zoom:1,spin:0,velocity:0,impulse:0});
     const coords=[];
     for(const m of engine.shards){
       for(const xyz of points){
         const q=sample.fromArray(xyz).applyMatrix4(m.matrixWorld).project(engine.camera);
         coords.push([width*(1+q.x)/2,height*(1-q.y)/2]);
         if(m.visible)span=Math.max(span,Math.abs(q.x),Math.abs(q.y));
       }
     }
     full.push(coords);
   }
   function metric(history){
      let peak=0,frame=0,shard=0;
      const diff=[], magnitudes=[];
      for(let f=1;f<history.length;f++){
         const row=history[f].map(([x,y],j)=>{
           const [a,b]=history[f-1][j];
           const d=Math.hypot(x-a,y-b);
           if(d>peak){peak=d;frame=f;shard=Math.floor(j/points.length);}
           magnitudes.push(d);
           return [x-a,y-b];
         });
         diff.push(row);
      }
      magnitudes.sort((a,b)=>a-b);
      return [diff,{peak,frame,shard,p95:magnitudes[Math.floor(magnitudes.length*.95)]}];
   }
   const [v,speed]=metric(full),[a,acceleration]=metric(v),[,jerk]=metric(a);
   report.routes[name]={frames,span,speed,acceleration,jerk};
 }
 engine.dispose();
 return report;
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dev", type=local_url, default="http://localhost:5173/")
    parser.add_argument("--frames", type=int, default=0, help="Override all route lengths in frames")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    results = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader"])
        for w, h in ((1440,900),(390,844)):
            p = browser.new_page(viewport={"width":w,"height":h}, device_scale_factor=1)
            url = args.dev+"bends.html"
            p.route(url,lambda r:r.fulfill(content_type="text/html",body="<canvas></canvas>"))
            p.goto(url)
            data = results[str(w)] = p.evaluate(MEASURE,[w,h,args.frames])
            for name,r in data["routes"].items():
                print(w,name,r['frames'],*(round(r[k]['peak'],3) for k in ('speed','acceleration','jerk')),
                      r['acceleration']['frame'], round(r['span'],2),flush=True)
            p.close()
        browser.close()
    with args.out.open("x") as f:
        json.dump(results,f,indent=2)


if __name__ == "__main__":
    main()
