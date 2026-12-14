const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];

export function formatNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs < 1000) {
    if (abs === 0) return '0';
    if (abs < 10) return `${sign}${abs.toFixed(decimals)}`;
    if (abs < 100) return `${sign}${abs.toFixed(decimals > 0 ? 1 : 0)}`;
    return `${sign}${Math.floor(abs).toString()}`;
  }

  const tier = Math.min(
    Math.floor(Math.log10(abs) / 3),
    SUFFIXES.length - 1,
  );
  const scaled = abs / Math.pow(10, tier * 3);
  return `${sign}${scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2)}${SUFFIXES[tier]}`;
}

export function formatMoney(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${formatNumber(Math.abs(value), 1)}`;
}

export function formatData(tb: number): string {
  if (tb < 1) {
    return `${(tb * 1000).toFixed(0)} GB`;
  }
  if (tb < 1000) {
    return `${formatNumber(tb, 1)} TB`;
  }
  if (tb < 1e6) {
    return `${formatNumber(tb / 1000, 2)} PB`;
  }
  return `${formatNumber(tb / 1e6, 2)} EB`;
}

export function formatFlops(flops: number): string {
  if (flops < 1000) return `${formatNumber(flops, 0)} TF`;
  if (flops < 1e6) return `${formatNumber(flops / 1000, 2)} PF`;
  if (flops < 1e9) return `${formatNumber(flops / 1e6, 2)} EF`;
  return `${formatNumber(flops / 1e9, 2)} ZF`;
}

export function formatParameters(level: number): string {
  // Level 1 = 12M params, grows exponentially with each parameter upgrade
  const paramsInMillions = 12 * Math.pow(2.35, level - 1);
  if (paramsInMillions < 1000) return `${Math.round(paramsInMillions)}M`;
  if (paramsInMillions < 1e6) return `${(paramsInMillions / 1000).toFixed(1)}B`;
  if (paramsInMillions < 1e9) return `${(paramsInMillions / 1e6).toFixed(2)}T`;
  return `${(paramsInMillions / 1e9).toFixed(2)}Q`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export function formatTimeClock(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

import type { SkillEffect } from './types';

export function formatSkillEffects(e: SkillEffect): string[] {
  const out: string[] = [];
  if (e.output && e.output !== 1) out.push(`+${Math.round((e.output - 1) * 100)}% produção desta IA`);
  if (e.click && e.click !== 1) out.push(`${e.click}x ganho em Prompts manuais`);
  if (e.compute && e.compute !== 1) out.push(`${Math.round((e.compute - 1) * 100)}% uso de Compute`);
  if (e.heat && e.heat !== 1) out.push(`${Math.round((e.heat - 1) * 100)}% geração de Calor`);
  if (e.align) out.push(`${e.align > 0 ? '+' : ''}${e.align.toFixed(2)}%/s Alinhamento`);
  if (e.global) out.push(`+${Math.round(e.global * 100)}% produção global`);
  if (e.dataGlobal) out.push(`+${Math.round(e.dataGlobal * 100)}% coleta global de Dados`);
  if (e.hype) out.push(`+${e.hype.toFixed(1)}x força do Hype`);
  if (e.computeGlobal && e.computeGlobal !== 1) {
    out.push(`${Math.round((e.computeGlobal - 1) * 100)}% Compute em todas as IAs`);
  }
  if (e.hallChance && e.hallChance !== 1) {
    out.push(`${Math.round((e.hallChance - 1) * 100)}% chance de alucinação`);
  }
  if (e.autoReboot) out.push('Reinicia IAs alucinando automaticamente');
  if (e.autoPrompt) out.push(`+${e.autoPrompt} Prompts automáticos/s`);
  if (e.minAlign) out.push(`Alinhamento mínimo de ${e.minAlign}%`);
  if (e.traderSafe) out.push('Imune a Flash Crash no mercado');
  if (e.autoLevel && e.autoLevel !== 1) {
    out.push(`+${Math.round((e.autoLevel - 1) * 100)}% velocidade de auto-evolução`);
  }
  if (e.coreBonus && e.coreBonus !== 1) {
    out.push(`+${Math.round((e.coreBonus - 1) * 100)}% Núcleos Quânticos na Singularidade`);
  }
  return out;
}

