export type ModelId = 'ft_pix2pix' | 'ft_unet_resnet18';

export interface ModelConfig {
  id: ModelId;
  name: string;
  tagline: string;
  url: string;
  sizeMb: number;
}

const HF_ONNX_BASE =
  'https://huggingface.co/alexcsl10/image-recolorization-dl/resolve/main/onnx';

export const DEFAULT_MODEL_ID: ModelId = 'ft_pix2pix';

export const MODELS: Record<ModelId, ModelConfig> = {
  ft_pix2pix: {
    id: 'ft_pix2pix',
    name: 'Vivid (Pix2Pix FT)',
    tagline: 'Richer, natural colors · Best FID (31.55)',
    url: `${HF_ONNX_BASE}/ft_pix2pix.onnx`,
    sizeMb: 57.6,
  },
  ft_unet_resnet18: {
    id: 'ft_unet_resnet18',
    name: 'Natural (U-Net FT)',
    tagline: 'Subtle, conservative tones · Best PSNR/SSIM',
    url: `${HF_ONNX_BASE}/ft_unet_resnet18.onnx`,
    sizeMb: 57.6,
  },
};

export const MODEL_LIST: ModelConfig[] = [
  MODELS.ft_pix2pix,
  MODELS.ft_unet_resnet18,
];
