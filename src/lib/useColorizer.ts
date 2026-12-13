import { useCallback, useEffect, useRef, useState } from 'react';
import { prepareImage, reconstructColorDataUrl } from './colorSpace';
import type { WorkerRequest, WorkerResponse } from './inference.worker';
import { DEFAULT_MODEL_ID, type ModelId } from './models';

export type ModelStage = 'idle' | 'downloading' | 'initializing' | 'ready';

export interface ColorizeResult {
  beforeUrl: string;
  afterUrl: string;
  width: number;
  height: number;
  inferenceMs: number;
  modelId: ModelId;
}

interface PendingJob {
  resolve: (value: { ab: Float32Array; inferenceMs: number }) => void;
  reject: (reason: Error) => void;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file'));
    img.src = src;
  });
}

export function useColorizer() {
  const [modelId, setModelId] = useState<ModelId>(DEFAULT_MODEL_ID);
  const [stage, setStage] = useState<ModelStage>('idle');
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ColorizeResult | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const nextReqId = useRef(1);
  const pendingJobs = useRef<Map<number, PendingJob>>(new Map());
  const lastImageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const worker = new Worker(
      new URL('./inference.worker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'status') {
        setStage(msg.stage);
        if (typeof msg.progress === 'number') {
          setDownloadProgress(msg.progress);
        }
        return;
      }

      if (msg.type === 'result') {
        const job = pendingJobs.current.get(msg.requestId);
        if (job) {
          pendingJobs.current.delete(msg.requestId);
          job.resolve({ ab: msg.ab, inferenceMs: msg.inferenceMs });
        }
        return;
      }

      if (msg.type === 'error') {
        if (msg.requestId !== undefined) {
          const job = pendingJobs.current.get(msg.requestId);
          if (job) {
            pendingJobs.current.delete(msg.requestId);
            job.reject(new Error(msg.message));
            return;
          }
        }
        setError(msg.message);
      }
    };

    // Background preload the default model immediately on page load
    const preloadMsg: WorkerRequest = { type: 'preload', modelId: DEFAULT_MODEL_ID };
    worker.postMessage(preloadMsg);

    return () => {
      worker.terminate();
      workerRef.current = null;
      pendingJobs.current.clear();
    };
  }, []);

  const runOnImage = useCallback(
    async (img: HTMLImageElement, targetModelId: ModelId) => {
      const worker = workerRef.current;
      if (!worker) return;

      setError(null);
      setIsRunning(true);
      lastImageRef.current = img;

      try {
        const prepared = prepareImage(img);
        const requestId = nextReqId.current++;

        const { ab, inferenceMs } = await new Promise<{
          ab: Float32Array;
          inferenceMs: number;
        }>((resolve, reject) => {
          pendingJobs.current.set(requestId, { resolve, reject });
          const req: WorkerRequest = {
            type: 'infer',
            requestId,
            modelId: targetModelId,
            lTensor: prepared.lTensor,
          };
          worker.postMessage(req, [prepared.lTensor.buffer]);
        });

        const afterUrl = reconstructColorDataUrl(
          prepared.lFull,
          ab,
          prepared.width,
          prepared.height
        );

        setResult({
          beforeUrl: prepared.grayscaleDataUrl,
          afterUrl,
          width: prepared.width,
          height: prepared.height,
          inferenceMs,
          modelId: targetModelId,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Colorization failed');
      } finally {
        setIsRunning(false);
      }
    },
    []
  );

  const colorizeFile = useCallback(
    async (file: File) => {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadHtmlImage(objectUrl);
        await runOnImage(img, modelId);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load image');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    },
    [modelId, runOnImage]
  );

  const colorizeUrl = useCallback(
    async (url: string) => {
      try {
        const img = await loadHtmlImage(url);
        await runOnImage(img, modelId);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load image');
      }
    },
    [modelId, runOnImage]
  );

  const selectModel = useCallback(
    (nextModel: ModelId) => {
      setModelId(nextModel);
      workerRef.current?.postMessage({
        type: 'preload',
        modelId: nextModel,
      } satisfies WorkerRequest);

      if (lastImageRef.current) {
        void runOnImage(lastImageRef.current, nextModel);
      }
    },
    [runOnImage]
  );

  const reset = useCallback(() => {
    lastImageRef.current = null;
    setResult(null);
    setError(null);
  }, []);

  return {
    modelId,
    selectModel,
    stage,
    downloadProgress,
    isRunning,
    error,
    result,
    colorizeFile,
    colorizeUrl,
    reset,
  };
}
