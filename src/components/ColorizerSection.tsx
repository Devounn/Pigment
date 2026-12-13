import { useEffect, useRef, useState } from 'react';
import { MODEL_LIST, type ModelId } from '../lib/models';
import { SAMPLES } from '../lib/samples';
import { useColorizer } from '../lib/useColorizer';
import { CompareSlider } from './CompareSlider';

const MODEL_SHORT_LABELS: Record<ModelId, string> = {
  ft_pix2pix: 'Vivid',
  ft_unet_resnet18: 'Natural',
};

export function ColorizerSection() {
  const {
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
  } = useColorizer();

  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void colorizeFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [colorizeFile]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    void colorizeFile(file);
  };

  const handleDownload = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.download = `pigment_${result.modelId}.png`;
    link.href = result.afterUrl;
    link.click();
  };

  const showProgress = stage === 'downloading' || stage === 'initializing' || isRunning;
  const progressText = isRunning
    ? 'Colorizing...'
    : stage === 'downloading'
      ? `Loading model ${downloadProgress}%`
      : 'Initializing...';

  return (
    <section
      id="studio"
      className="mx-auto w-full max-w-6xl px-4 pt-16 pb-28 sm:px-6 sm:pt-24"
    >
      <div className="surface-panel rounded-2xl p-4 sm:p-6">
        {/* Top bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-3xl tracking-tight text-[#F5F2EB]">
              Colorize
            </h2>
            {showProgress && (
              <span className="text-xs text-[#9E9A92] tabular-nums">
                {progressText}
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Color style"
            className="surface-well inline-flex rounded-lg p-1"
          >
            {MODEL_LIST.map((m) => {
              const isActive = m.id === modelId;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isRunning}
                  aria-pressed={isActive}
                  onClick={() => selectModel(m.id as ModelId)}
                  className={`min-h-10 rounded-md px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50 ${
                    isActive
                      ? 'bg-[#25252b] text-[#F5F2EB] shadow-sm'
                      : 'text-[#8F8B84] hover:text-[#DFDBD3]'
                  }`}
                >
                  {MODEL_SHORT_LABELS[m.id]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimal download progress bar only while fetching */}
        {stage === 'downloading' && (
          <div
            role="progressbar"
            aria-valuenow={downloadProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mb-5 h-1 w-full overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="h-full rounded-full bg-[#F2EFE9] transition-[width] duration-150"
              style={{ width: `${downloadProgress}%` }}
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-400/25 bg-red-950/35 px-4 py-3 text-sm text-red-200"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={reset}
              className="text-xs font-medium text-red-100 underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {!result ? (
          <div className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => !isRunning && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isRunning) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`surface-well flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-xl p-8 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                isDragOver
                  ? 'border-white/40 bg-[#141418]'
                  : 'hover:border-white/15'
              }`}
            >
              <p className="text-base font-medium text-[#F2EFE9]">
                {isRunning
                  ? 'Colorizing your photo...'
                  : 'Drop an image, click to upload, or paste'}
              </p>
              <p className="mt-1 text-sm text-[#85817A]">
                PNG, JPG, or WebP
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[#85817A]">Try a sample</span>
              <div className="flex items-center gap-2">
                {SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => void colorizeUrl(sample.beforeSrc)}
                    className="btn-secondary inline-flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
                  >
                    <img
                      src={sample.beforeSrc}
                      alt=""
                      className="h-5 w-5 rounded-xs object-cover"
                    />
                    {sample.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <div className={isRunning ? 'opacity-45 transition-opacity' : ''}>
                <CompareSlider
                  beforeSrc={result.beforeUrl}
                  afterSrc={result.afterUrl}
                  beforeLabel="Before"
                  afterLabel={MODEL_SHORT_LABELS[result.modelId]}
                  aspectRatio={result.width / result.height}
                  alt="Uploaded photo before and after colorization"
                />
              </div>

              {isRunning && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/45">
                  <span className="rounded-lg bg-[#16161a] px-4 py-2 text-sm text-[#F2EFE9] shadow-lg">
                    Colorizing...
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#8F8B84] tabular-nums">
                {result.width} × {result.height} ·{' '}
                {(result.inferenceMs / 1000).toFixed(2)}s
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isRunning}
                  className="btn-secondary min-h-11 rounded-lg px-4 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
                >
                  New image
                </button>
                <button
                  type="button"
                  onClick={reset}
                  disabled={isRunning}
                  className="min-h-11 rounded-lg px-3.5 text-sm text-[#9A968E] transition-colors hover:text-[#F2EFE9] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={isRunning}
                  className="btn-primary min-h-11 rounded-lg px-5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
