"""Record the live motion score, at the same cadence as the Blender file."""
import base64
import shutil
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

target = Path(sys.argv[1])
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":1280,"height":720}, device_scale_factor=1)
    page.goto("http://localhost:5173/focus.html?p=0")
    page.wait_for_function("typeof window.capture === 'function'")
    cmd = ["ffmpeg","-v","error","-f","image2pipe","-vcodec","png","-framerate","25","-i","pipe:0",
           "-an","-threads","2","-c:v","libx264","-preset","fast","-crf","15","-pix_fmt","yuv420p","-movflags","+faststart",str(target)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as video:
        for i in range(501):
            src=page.evaluate("i=>capture(i/500,i/25)", i)
            video.stdin.write(base64.b64decode(src.split(',',1)[1]))
            if i%50==0:
                print(i, flush=True)
        video.stdin.close()
        if video.wait():
            raise RuntimeError("Movie encoding failed")
    browser.close()
