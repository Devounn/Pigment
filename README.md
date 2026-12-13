# Pigment

Black and white photo colorization. Everything runs locally on your device with no backend server or image uploads.

**Live App:** [pigment-chi.vercel.app](https://pigment-chi.vercel.app/)
**Model Weights & ONNX Hub:** [huggingface.co/alexcsl10/image-recolorization-dl](https://huggingface.co/alexcsl10/image-recolorization-dl)
**Original HF Space:** [huggingface.co/spaces/alexcsl10/image-recolorization-dl](https://huggingface.co/spaces/alexcsl10/image-recolorization-dl)

<img width="1440" height="900" alt="hero" src="https://github.com/user-attachments/assets/969fcfa1-7c8b-494d-b636-af8fceb6b2bb" />

## Features

- **100% client-side inference:** Runs fine-tuned CIELAB colorization models in a Web Worker using `onnxruntime-web`, keeping user photos on-device.
- **Two selectable models:**
  - **Vivid (`ft_pix2pix`):** Fine-tuned Pix2Pix PatchGAN (+15 epochs, L1 + LPIPS + EMA). Default model with the strongest perceptual realism (`FID 31.55`).
  - **Natural (`ft_unet_resnet18`):** Fine-tuned ResNet-18 U-Net (+15 epochs, L1 + LPIPS). Conservative colorization with the highest PSNR/SSIM.
- **Full-resolution luminance preservation:** Predicts `ab` channels at `256x256` and bilinearly upsamples them onto the original image's full-resolution `L` channel (up to `1024px`) for crisp output.
- **Fast repeat visits:** Streams `.onnx` weights (~57.6 MB) from Hugging Face Hub in the background on load and caches them via the browser Cache API.
- **Interactive workflow:** Drag-and-drop, file picker, clipboard paste (`Ctrl+V`), built-in sample photos, draggable before/after comparison slider, and PNG export.

## Model Benchmarks (COCO Test Set)

| Experiment | Architecture | Train Time | PSNR (dB) | SSIM | LPIPS | FID |
| --- | --- | --- | --- | --- | --- | --- |
| `baseline_cnn_ae` | Baseline CNN AE (30 ep) | 10.4 min | 23.57 | 0.9258 | 0.1839 | 51.36 |
| `e2_unet_resnet18` | U-Net ResNet-18 (30 ep) | 30.6 min | 24.13 | 0.9410 | 0.1646 | 41.29 |
| **`ft_unet_resnet18`** | **U-Net ResNet-18 Fine-Tuned (+15 ep, L1 + LPIPS)** | **+29.0 min** | **24.30** | **0.9413** | **0.1526** | **39.97** |
| `m2_pix2pix` | Pix2Pix PatchGAN (30 ep) | 40.3 min | 22.61 | 0.9132 | 0.1817 | 32.97 |
| **`ft_pix2pix`** | **Pix2Pix Fine-Tuned (+15 ep, L1 + LPIPS + EMA)** | **+39.9 min** | **23.21** | **0.9182** | **0.1672** | **31.55** |
| `m3_palette` | Palette Diffusion (30 ep, 50-step DDIM) | 502.3 min | 12.07 | 0.4869 | 0.5300 | 69.57 |

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **Inference:** `onnxruntime-web` running inside a dedicated Web Worker
- **Hosting:** Vercel (static SPA) + Hugging Face Hub (ONNX model hosting)

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Project Structure

```text
src/
├── components/
│   ├── CompareSlider.tsx     # Interactive before/after drag slider
│   ├── HeroSection.tsx       # Hero preview and sample switcher
│   ├── ColorizerSection.tsx  # Upload, model toggle, and export studio
│   └── CursorPigment.tsx     # Subtle cursor-reactive background wash
└── lib/
    ├── models.ts             # Hugging Face ONNX model URLs and metadata
    ├── colorSpace.ts         # sRGB <-> CIE Lab conversion and ab upsampling
    ├── inference.worker.ts   # ONNX Runtime Web worker with Cache API storage
    ├── useColorizer.ts       # React hook for preloading and inference state
    └── samples.ts            # Built-in before/after sample pairs
```
