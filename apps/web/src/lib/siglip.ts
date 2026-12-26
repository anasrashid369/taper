'use client';
/*
 * The meal camera's image model, run in the browser with ONNX Runtime Web. Both are loaded from
 * this server's /ort/ and /siglip2/ folders, which exist only after `npm run meal:setup -w apps/web`
 * and are not deployed. The photo never leaves the tab.
 */

export const MODEL_URL = '/siglip2/vision_model_q4.onnx';
const ORT_URL = '/ort/ort.wasm.min.mjs';

interface Tensor {
  data: Float32Array;
}
interface Session {
  inputNames: readonly string[];
  outputNames: readonly string[];
  run(feeds: Record<string, unknown>): Promise<Record<string, Tensor>>;
  release(): Promise<void>;
}
interface Ort {
  env: { wasm: { wasmPaths: string; numThreads: number } };
  Tensor: new (type: 'float32', data: Float32Array, dims: number[]) => unknown;
  InferenceSession: { create(url: string, opts: object): Promise<Session> };
}

export interface ImageModel {
  /** A 768-number embedding of the picture drawn on a 224 x 224 canvas. */
  embed(canvas: HTMLCanvasElement): Promise<Float32Array>;
  close(): void;
}

export async function loadImageModel(): Promise<ImageModel> {
  let ort: Ort;
  try {
    ort = (await import(/* webpackIgnore: true */ ORT_URL)) as Ort;
  } catch {
    throw new Error('notsetup');
  }
  ort.env.wasm.wasmPaths = '/ort/';
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  // Check the model is there first: ONNX Runtime reports a missing file in words that vary by version.
  const head = await fetch(MODEL_URL, { method: 'HEAD' }).catch(() => null);
  if (!head?.ok) throw new Error('notsetup');
  let session: Session;
  try {
    session = await ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  } catch (e) {
    throw new Error(`model: ${String(e)}`);
  }
  return {
    async embed(canvas) {
      const g = canvas.getContext('2d', { willReadFrequently: true });
      if (!g) throw new Error('canvas');
      const { data } = g.getImageData(0, 0, 224, 224);
      // RGB, scaled to -1..1 (mean 0.5, std 0.5), channels first: as the model's preprocessor config says.
      const x = new Float32Array(3 * 224 * 224);
      for (let i = 0, p = 0; p < 224 * 224; i += 4, p++) {
        x[p] = data[i]! / 127.5 - 1;
        x[224 * 224 + p] = data[i + 1]! / 127.5 - 1;
        x[2 * 224 * 224 + p] = data[i + 2]! / 127.5 - 1;
      }
      const out = await session.run({ [session.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, 224, 224]) });
      const t = out['pooler_output'] ?? out[session.outputNames[session.outputNames.length - 1]!]!;
      return t.data;
    },
    close() {
      void session.release();
    },
  };
}

/** Draw a photo onto a 224 x 224 canvas, squashed to fit (the model's own resize does not crop). */
export async function photoToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const c = document.createElement('canvas');
  c.width = 224;
  c.height = 224;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('canvas');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'medium';
  g.drawImage(bmp, 0, 0, 224, 224);
  bmp.close();
  return c;
}
