/// <reference lib="webworker" />

import * as ort from 'onnxruntime-web';
import { MODELS, type ModelId } from './models';

// Load ONNX Runtime WASM binaries from CDN matching the installed version
ort.env.wasm.wasmPaths =
  'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';

const CACHE_NAME = 'pigment-onnx-v1';
const sessions: Partial<Record<ModelId, ort.InferenceSession>> = {};
const inflight: Partial<Record<ModelId, Promise<ort.InferenceSession>>> = {};

export type WorkerRequest =
  | { type: 'preload'; modelId: ModelId }
  | { type: 'infer'; requestId: number; modelId: ModelId; lTensor: Float32Array };

export type WorkerResponse =
  | { type: 'status'; modelId: ModelId; stage: 'downloading' | 'initializing' | 'ready'; progress?: number }
  | { type: 'result'; requestId: number; modelId: ModelId; ab: Float32Array; inferenceMs: number }
  | { type: 'error'; requestId?: number; message: string };

function post(msg: WorkerResponse, transfer?: Transferable[]) {
  self.postMessage(msg, transfer ?? []);
}

async function fetchModelBytes(modelId: ModelId): Promise<ArrayBuffer> {
  const { url } = MODELS[modelId];

  if ('caches' in self) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        return await cached.arrayBuffer();
      }
    } catch {
      // Cache API unavailable or blocked; fall back to network fetch
    }
  }

  post({ type: 'status', modelId, stage: 'downloading', progress: 0 });
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch model (${response.status})`);
  }

  const contentLength = Number(response.headers.get('content-length') ?? 0);
  const reader = response.body?.getReader();

  let buffer: ArrayBuffer;
  if (reader && contentLength > 0) {
    const chunks: Uint8Array[] = [];
    let received = 0;
    let lastReported = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;

      const pct = Math.min(99, Math.round((received / contentLength) * 100));
      if (pct - lastReported >= 2) {
        lastReported = pct;
        post({ type: 'status', modelId, stage: 'downloading', progress: pct });
      }
    }

    const merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await response.arrayBuffer();
  }

  post({ type: 'status', modelId, stage: 'downloading', progress: 100 });

  if ('caches' in self) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(
        url,
        new Response(buffer.slice(0), {
          headers: { 'Content-Type': 'application/octet-stream' },
        })
      );
    } catch {
      // Ignore cache quota errors
    }
  }

  return buffer;
}

async function getSession(modelId: ModelId): Promise<ort.InferenceSession> {
  const existing = sessions[modelId];
  if (existing) return existing;

  const pending = inflight[modelId];
  if (pending) return pending;

  const loadPromise = (async () => {
    const bytes = await fetchModelBytes(modelId);
    post({ type: 'status', modelId, stage: 'initializing' });
    const session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
    });
    sessions[modelId] = session;
    post({ type: 'status', modelId, stage: 'ready' });
    return session;
  })();

  inflight[modelId] = loadPromise;
  try {
    return await loadPromise;
  } finally {
    delete inflight[modelId];
  }
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'preload') {
      await getSession(msg.modelId);
      return;
    }

    if (msg.type === 'infer') {
      const session = await getSession(msg.modelId);
      const inputTensor = new ort.Tensor('float32', msg.lTensor, [1, 1, 256, 256]);
      const t0 = performance.now();
      const outputs = await session.run({ L: inputTensor });
      const inferenceMs = performance.now() - t0;

      const raw = outputs.ab.data as Float32Array;
      const abCopy = new Float32Array(raw);
      post(
        {
          type: 'result',
          requestId: msg.requestId,
          modelId: msg.modelId,
          ab: abCopy,
          inferenceMs,
        },
        [abCopy.buffer]
      );
    }
  } catch (err) {
    post({
      type: 'error',
      requestId: msg.type === 'infer' ? msg.requestId : undefined,
      message: err instanceof Error ? err.message : 'Inference failed',
    });
  }
};
