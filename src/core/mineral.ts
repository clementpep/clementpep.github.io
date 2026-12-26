import * as T from "three";

// A tileable, object-space field shared by all the refracted samples.
// Build the five octaves once. The lattice at each octave wraps on all axes.
export function mineral(seed: number) {
  const size = 64;
  const volume = new Float32Array(size ** 3);
  const smooth = (x: number) => x * x * (3 - 2 * x);
  let weight = 1;
  let norm = 0;
  for (let cells = 4; cells <= size; cells *= 2) {
    const field = Float32Array.from({ length: cells ** 3 }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    const mask = cells - 1;
    const stride = cells / size;
    const slice = new Float32Array(cells * cells);
    const line = new Float32Array(cells);
    for (let z = 0; z < size; z++) {
      const zi = Math.floor(z * stride);
      const fz = smooth(z * stride - zi);
      for (let j = 0; j < slice.length; j++) {
        const a = field[zi * slice.length + j]!;
        slice[j] = a + (field[((zi + 1) & mask) * slice.length + j]! - a) * fz;
      }
      for (let y = 0; y < size; y++) {
        const yi = Math.floor(y * stride);
        const fy = smooth(y * stride - yi);
        for (let j = 0; j < cells; j++) {
          const a = slice[yi * cells + j]!;
          line[j] = a + (slice[((yi + 1) & mask) * cells + j]! - a) * fy;
        }
        let offset = (z * size + y) * size;
        for (let x = 0; x < size; x++) {
          const xi = Math.floor(x * stride);
          const a = line[xi]!;
          volume[offset] =
            volume[offset]! +
            weight *
              (a + (line[(xi + 1) & mask]! - a) * smooth(x * stride - xi));
          offset++;
        }
      }
    }
    norm += weight;
    weight *= 0.54;
  }
  const bytes = Uint8Array.from(volume, (v) => Math.round((v * 255) / norm));
  const map = new T.Data3DTexture(bytes, size, size, size);
  map.format = T.RedFormat;
  map.wrapS = map.wrapT = map.wrapR = T.RepeatWrapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
