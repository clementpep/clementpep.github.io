"""Bake the edited scene's channels to browser tracks and preserve spline handles."""
import bpy
import sys
import json
from pathlib import Path
out=Path(sys.argv[-1])
scene=bpy.context.scene
objects=[bpy.data.objects['Stone.%02d'%i] for i in range(8)]
tracks=[[] for i in objects]
camera=[]
weave=[]
loom=bpy.data.objects['Weave']
def numbers(*items):
    return [round(v,5) for item in items for v in item]
for frame in range(0,501,5):
    scene.frame_set(frame)
    for o,t in zip(objects,tracks):
        t.extend(numbers(o.location,o.rotation_euler,[o.scale.x,o.scale.z]))
    weave.extend(numbers([loom[k] for k in ('binding','perimeter','curl','transfer','twine','ember')]))
    c=scene.camera
    camera.extend(numbers(c.location,[c['roll']]))
paths=[]
for k in range(14):
    o=bpy.data.objects['Guide.%02d'%k]
    paths.append([numbers(o.matrix_world@p.handle_left,o.matrix_world@p.co,o.matrix_world@p.handle_right) for p in o.data.splines[0].bezier_points])
with out.open('w') as stream:
    stream.write('// Generated from Blender. See scripts/blender/bake.py\n')
    for k,data in [('cameraTrack',camera),('leaves',tracks),('paths',paths),('weave',weave)]:
        stream.write('export const '+k+'='+json.dumps(data,separators=(',',':'))+';\n')
