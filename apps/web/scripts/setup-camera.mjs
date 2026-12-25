// Fetches what the experimental camera rep counter needs into public/mediapipe/ (git-ignored):
// the MediaPipe runtime from node_modules and Google's pose model, checked against a known hash.
// Run once: npm run camera:setup -w apps/web. The counter stays off unless CAMERA_COACH=on.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'public', 'mediapipe');
const MODEL = {
  file: 'pose_landmarker_lite.task',
  url: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  sha256: '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
};

mkdirSync(join(out, 'wasm'), { recursive: true });
const pkg = dirname(createRequire(import.meta.url).resolve('@mediapipe/tasks-vision'));
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm']) {
  copyFileSync(join(pkg, 'wasm', f), join(out, 'wasm', f));
}
console.log('Copied the MediaPipe runtime.');

const target = join(out, MODEL.file);
const hash = (b) => createHash('sha256').update(b).digest('hex');
if (existsSync(target) && hash(readFileSync(target)) === MODEL.sha256) {
  console.log('Model already present.');
} else {
  const res = await fetch(MODEL.url);
  if (!res.ok) throw new Error(`Model download failed: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (hash(buf) !== MODEL.sha256) throw new Error('Model hash does not match. Google may have published a new version: check it, then update the hash here.');
  writeFileSync(target, buf);
  console.log(`Downloaded ${MODEL.file} (${(buf.length / 1e6).toFixed(1)} MB).`);
}
