import { useState } from 'react';
import { SAMPLES } from '../lib/samples';
import { CompareSlider } from './CompareSlider';

export function HeroSection() {
  const [activeSample, setActiveSample] = useState(SAMPLES[0]);

  return (
    <section className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex items-center justify-between">
        <a
          href="#"
          className="font-serif text-3xl tracking-tight text-[#F5F2EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded"
        >
          Pigment
        </a>

        <a
          href="https://huggingface.co/alexcsl10/image-recolorization-dl"
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-[#A6A29A] transition-colors hover:text-[#F5F2EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Model weights
        </a>
      </header>

      <div className="my-auto grid grid-cols-1 items-center gap-10 py-10 lg:grid-cols-12 lg:gap-14">
        <div className="flex flex-col lg:col-span-5">
          <h1 className="font-serif text-5xl leading-[1.04] tracking-[-0.015em] text-[#F6F3EC] sm:text-6xl">
            Restore color to black &amp; white photos.
          </h1>

          <div className="mt-8">
            <a
              href="#studio"
              className="btn-primary inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0D0F]"
            >
              Colorize a photo
            </a>
          </div>

          {/* Clean sample thumbnails */}
          <div className="mt-10 flex items-center gap-2.5">
            {SAMPLES.map((sample) => {
              const isSelected = sample.id === activeSample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setActiveSample(sample)}
                  aria-label={`Preview ${sample.title}`}
                  aria-pressed={isSelected}
                  className={`h-16 w-16 overflow-hidden rounded-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                    isSelected
                      ? 'ring-2 ring-[#F2EFE9] opacity-100'
                      : 'ring-1 ring-white/15 opacity-55 hover:opacity-90'
                  }`}
                >
                  <img
                    src={sample.afterSrc}
                    alt={sample.title}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="surface-panel rounded-2xl p-2.5 sm:p-3">
            <CompareSlider
              key={activeSample.id}
              beforeSrc={activeSample.beforeSrc}
              afterSrc={activeSample.afterSrc}
              beforeLabel="Before"
              afterLabel="After"
              aspectRatio={1}
              initialPosition={48}
              alt={`${activeSample.title} before and after colorization`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
