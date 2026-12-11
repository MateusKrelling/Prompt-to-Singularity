import type { AITypeId } from './types';

const ASSET_BASE = 'https://mateuskrelling.github.io/criador-assets-jogos/assets';

export function assetGif(id: string): string {
  return `${ASSET_BASE}/${id}/${id}.gif`;
}

export const RESOURCE_SPRITES = {
  money: assetGif('recurso-dinheiro'),
  data: assetGif('recurso-dados'),
  compute: assetGif('recurso-compute'),
  heat: assetGif('recurso-calor'),
  alignment: assetGif('recurso-alinhamento'),
  quantumCore: assetGif('nucleo-quantico'),
} as const;

export const AI_SPRITES: Record<AITypeId, string> = {
  assistant: assetGif('ia-assistente'),
  scraper: assetGif('ia-mineradora'),
  coder: assetGif('ia-desenvolvedora'),
  creative: assetGif('ia-criativa'),
  trader: assetGif('ia-financeira'),
  guardian: assetGif('ia-guardia'),
  architect: assetGif('ia-arquiteta'),
};

export const HARDWARE_SPRITES: Record<string, string> = {
  hw_old_pc: assetGif('hw-pc-antigo'),
  hw_gpu_rig: assetGif('hw-rig-gpus'),
  hw_server_rack: assetGif('hw-rack-servidores'),
  hw_regional_dc: assetGif('hw-rack-servidores'),
  hw_subsea_dc: assetGif('hw-rack-servidores'),
  hw_dyson_sphere: assetGif('hw-esfera-dyson'),
  cool_fans: assetGif('recurso-calor'),
  cool_liquid: assetGif('recurso-calor'),
  cool_cryo: assetGif('recurso-calor'),
  eng_solar: assetGif('recurso-calor'),
  eng_smr: assetGif('recurso-compute'),
};

export function getEraSceneSprite(eraIndex: number): {
  url: string;
  caption: string;
} {
  if (eraIndex <= 1) {
    return {
      url: assetGif('quarto-pc-velho'),
      caption: 'Quarto & Estação Retrô',
    };
  }
  if (eraIndex <= 3) {
    return {
      url: assetGif('megacidade-datacenter'),
      caption: 'Megacidade & Data Centers',
    };
  }
  return {
    url: assetGif('ponte-orbital-singularidade'),
    caption: 'Ponte Orbital da Singularidade',
  };
}
