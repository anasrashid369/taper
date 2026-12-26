// Fetches what the experimental meal camera needs into git-ignored public folders:
// - public/ort/: the ONNX Runtime Web files (MIT) from node_modules;
// - public/siglip2/: the SigLIP 2 base image model (Google, Apache-2.0; ONNX conversion by
//   onnx-community, Apache-2.0), 4-bit, checked against the hash Hugging Face publishes.
// Run once: npm run meal:setup -w apps/web. Pass a local copy to skip the download:
//   npm run meal:setup -w apps/web -- D:\path\to\vision_model_q4.onnx
// The meal camera stays off unless MEAL_CAMERA=on.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '..', 'public');
const MODEL = {
  file: 'vision_model_q4.onnx',
  url: 'https://huggingface.co/onnx-community/siglip2-base-patch16-224-ONNX/resolve/main/onnx/vision_model_q4.onnx',
  sha256: '03e61be280fb24114facd87a1e1e6b2b654aad49845686da2f930c72740914aa',
};

mkdirSync(join(pub, 'ort'), { recursive: true });
mkdirSync(join(pub, 'siglip2'), { recursive: true });
// The package does not export package.json: resolve its entry file and climb to the dist folder.
let dist = dirname(createRequire(import.meta.url).resolve('onnxruntime-web'));
while (!existsSync(join(dist, 'ort.wasm.min.mjs')) && dirname(dist) !== dist) dist = dirname(dist);
if (!existsSync(join(dist, 'ort.wasm.min.mjs'))) dist = join(dist, 'dist');
for (const f of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(join(dist, f), join(pub, 'ort', f));
console.log('Copied ONNX Runtime Web.');

writeFileSync(
  join(pub, 'siglip2', 'NOTICE.txt'),
  `${MODEL.file}: SigLIP 2 base, patch 16, 224 px (google/siglip2-base-patch16-224), by Google,
converted to ONNX and quantised to 4 bits by onnx-community (onnx-community/siglip2-base-patch16-224-ONNX).
Both are licensed under the Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0
Source: ${MODEL.url}
`,
);
// The npm package ships no LICENSE file; its package.json declares MIT.
writeFileSync(
  join(pub, 'ort', 'NOTICE.txt'),
  'ONNX Runtime Web (onnxruntime-web on npm), Copyright (c) Microsoft Corporation. Licensed under the MIT License: https://github.com/microsoft/onnxruntime/blob/main/LICENSE\n',
);

const target = join(pub, 'siglip2', MODEL.file);
const hash = (b) => createHash('sha256').update(b).digest('hex');
const local = process.argv[2];
if (existsSync(target) && hash(readFileSync(target)) === MODEL.sha256) {
  console.log('Model already present.');
} else {
  let buf;
  if (local) {
    buf = readFileSync(local);
  } else {
    const res = await fetch(MODEL.url);
    if (!res.ok) throw new Error(`Model download failed: HTTP ${res.status}`);
    buf = Buffer.from(await res.arrayBuffer());
  }
  if (hash(buf) !== MODEL.sha256) throw new Error('Model hash does not match the one this script expects. Check the file, then update the hash here.');
  writeFileSync(target, buf);
  console.log(`Saved ${MODEL.file} (${(buf.length / 1e6).toFixed(1)} MB).`);
}
