import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = existsSync(join(here, "entry.png"))
  ? join(here, "entry.png")
  : join(process.cwd(), "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const dest = join(outDir, "entry.png");

// Self-check before copying: the gate wants a whole PNG/JPEG of at most
// 1 MiB (1,048,576 bytes) at 1024x1024. This entry ships a PNG, so verify
// the PNG magic bytes and the size limit, and fail loudly rather than
// writing an invalid entry.
const bytes = readFileSync(source);
const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (bytes.length < pngMagic.length || pngMagic.some((b, i) => bytes[i] !== b)) {
  throw new Error(`entry.png is not a PNG (bad magic bytes): ${source}`);
}
// IHDR width and height sit at bytes 16-24, big-endian; the gate wants
// exactly 1024x1024, so read them instead of trusting the file name.
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, the gate wants 1024x1024`);
}
const { size } = statSync(source);
if (size > 1_048_576) {
  throw new Error(`entry.png is ${size} bytes, over the 1 MiB gate limit`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, dest);
console.log(`wrote ${dest} (${size} bytes, PNG magic ok, within 1 MiB)`);
