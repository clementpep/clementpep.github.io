"""Local visual regression, interaction and frame pacing checks for The Cognitive Core."""
import base64
import hashlib
import io
import subprocess

from PIL import Image, ImageChops

from explore import Exploration, SCREENS, board, options, require, run_checks

STATES = [0, 9, 18, 28, 38, 50, 62, 72, 82, 91, 100]
DEBUG = "?time=2&q=high&seed=63"


class Review(Exploration):
    def timeline(self):
        folder = self.out / "frames"
        folder.mkdir()
        with self.page(SCREENS[0]) as p:
            p.goto(self.args.dev + DEBUG + "&capture")
            p.wait_for_function("typeof window.capture === 'function'")

            def frame(index):
                data = p.evaluate("i => window.capture(i / 100)", index)
                return Image.open(io.BytesIO(base64.b64decode(data.split(",")[1]))).convert("RGB")

            def output(index):
                return folder / f"{index:03d}.png"

            hashes = {}
            for i in range(101) if self.args.film else STATES:
                image = frame(i)
                hashes[i] = hashlib.sha256(image.tobytes()).hexdigest()
                image.save(output(i), compress_level=1)
            self.record["sha256RGB"] = hashes
            require(len(set(hashes.values())) >= 6, "Fewer than six unique frames")
            if self.args.reference:
                for i in STATES:
                    prior = self.args.reference / "frames" / output(i).name
                    with Image.open(prior) as original:
                        if original.size != image.size:
                            raise ValueError(f"{prior} has a different canvas size")
                        with Image.open(output(i)) as current:
                            diff = ImageChops.difference(original.convert("RGB"), current)
                        if diff.getbbox():
                            diff.save(folder / f"changed-{i}.png")
                            self.record["errors"].append(f"Reference pose {i} differs")
            for i in reversed(STATES):
                restored = frame(i)
                if hashlib.sha256(restored.tobytes()).hexdigest() != hashes[i]:
                    with Image.open(output(i)) as original:
                        diff = ImageChops.difference(original, restored)
                        diff.save(folder / f"diff-{i}.png")
                    self.record["errors"].append(f"Reverse pose {i} differs")
        board(self.out / "states.jpg", [(f"p = {i/100:.2f}", output(i)) for i in STATES], 4, 500, 485)
        if self.args.film:
            video = "[0:v]pad=ceil(iw/2)*2:ceil(ih/2)*2,split[f][b];[b]reverse[r];[f][r]concat=n=2:v=1:a=0,format=yuv420p"
            subprocess.run(["ffmpeg", "-loglevel", "error", "-framerate", "20", "-i", str(folder / "%03d.png"),
                            "-filter_complex", video, "-an", "-c:v", "libx264", "-crf", "16",
                            str(self.out / "sequence.mp4")], check=True)


if __name__ == "__main__":
    raise SystemExit(run_checks(options(timeline=True, description=__doc__), Review))
