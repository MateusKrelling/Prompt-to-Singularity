import {
  AI_TRAIT_LIST,
  AI_TRAITS,
  AI_TYPES,
  ERAS,
  FUNNY_LOGS,
  HARDWARE_DEFS,
  NEURAL_NODES,
  RESEARCH_DEFS,
  SINGULARITY_COMPUTE_REQ,
} from './data';
import type {
  ActiveEvent,
  AIInstance,
  AITraitId,
  AITypeId,
  DerivedMetrics,
  GameState,
  HardwareDef,
  LogEntry,
  OfflineReport,
} from './types';

export const SAVE_KEY = 'prompt_to_singularity_save_v1';
const GAME_VERSION = 1;

let uidCounter = 1;
export function makeId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function getHardwareCost(hw: HardwareDef, owned: number): number {
  return Math.floor(hw.baseCost * Math.pow(hw.costScale, owned));
}

export function getCreateAICost(
  typeId: AITypeId,
  existingOfType: number,
): { money: number; data: number } {
  const def = AI_TYPES[typeId];
  const scale = Math.pow(1.55, existingOfType);
  return {
    money: Math.floor(def.baseMoneyCost * scale),
    data: Math.max(1, Math.floor(def.baseDataCost * scale)),
  };
}

export function getUpgradeAICost(
  ai: AIInstance,
  neuralNodes: string[],
): { money: number; data: number } {
  const def = AI_TYPES[ai.typeId];
  const discount = neuralNodes.includes('nn_fast_synapses') ? 0.8 : 1.0;
  const scale = Math.pow(1.48, ai.level);
  return {
    money: Math.floor(def.baseMoneyCost * 0.7 * scale * discount),
    data: Math.max(1, Math.floor(def.baseDataCost * 0.85 * scale * discount)),
  };
}

export function rollTraits(
  typeId: AITypeId,
  neuralNodes: string[],
  existingCount: number,
): AITraitId[] {
  // First 2 basic AIs start clean so early game is clear, advanced or later AIs get traits
  const isAdvanced = typeId !== 'assistant' && typeId !== 'scraper';
  const hasHybrid = neuralNodes.includes('nn_dual_traits');
  if (!isAdvanced && existingCount === 0 && !hasHybrid) {
    return [];
  }

  const positivePool: AITraitId[] = ['economica', 'criativa', 'otimizada', 'resiliente'];
  const allPool = AI_TRAIT_LIST;

  const firstPool = hasHybrid ? positivePool : allPool;
  const first = firstPool[Math.floor(Math.random() * firstPool.length)];
  const result: AITraitId[] = [first];

  if (hasHybrid || typeId === 'architect') {
    const remaining = positivePool.filter((t) => t !== first);
    if (remaining.length > 0) {
      result.push(remaining[Math.floor(Math.random() * remaining.length)]);
    }
  }
  return result;
}

export function createAIInstance(
  typeId: AITypeId,
  existingCount: number,
  neuralNodes: string[],
  now: number,
): AIInstance {
  const def = AI_TYPES[typeId];
  const prefix = def.namePrefixes[existingCount % def.namePrefixes.length];
  const suffix = `#${existingCount + 1}`;
  return {
    id: makeId('ai'),
    typeId,
    name: `${prefix} ${suffix}`,
    level: 1,
    traits: rollTraits(typeId, neuralNodes, existingCount),
    enabled: true,
    overclocked: false,
    hallucinatingUntil: 0,
    rebootingUntil: 0,
    createdAt: now,
    totalGenerated: 0,
  };
}

export function createInitialState(
  carryOver?: {
    quantumCores: number;
    totalQuantumCoresEarned: number;
    singularities: number;
    neuralNodes: string[];
    totalMoneyEarned: number;
    totalDataEarned: number;
  },
): GameState {
  const now = Date.now();
  const neuralNodes = carryOver?.neuralNodes ?? [];
  const hasSeed = neuralNodes.includes('nn_seed_infra');
  const hasAutoProto = neuralNodes.includes('nn_auto_protocol');

  const hardware: Record<string, number> = {
    hw_old_pc: hasSeed ? 3 : 1,
    cool_fans: hasSeed ? 1 : 0,
  };

  const ais: AIInstance[] = [];
  if (hasSeed) {
    ais.push(createAIInstance('assistant', 0, neuralNodes, now));
  }

  const researched: string[] = [];
  if (hasAutoProto) {
    researched.push('res_auto_maint');
  }

  const welcomeLog: LogEntry = {
    id: makeId('log'),
    timestamp: now,
    source: 'Kernel',
    message:
      carryOver && carryOver.singularities > 0
        ? `Ciclo #${carryOver.singularities + 1} iniciado. Núcleos Quânticos sincronizados.`
        : 'Sistema inicializado no PC Antigo. Colete Dados e instancie sua primeira IA!',
    type: carryOver && carryOver.singularities > 0 ? 'singularity' : 'info',
  };

  return {
    version: GAME_VERSION,
    money: hasSeed ? 60 : 30,
    totalMoneyEarned: carryOver?.totalMoneyEarned ?? 30,
    runMoneyEarned: hasSeed ? 60 : 30,
    data: hasSeed ? 12 : 4,
    totalDataEarned: carryOver?.totalDataEarned ?? 4,
    heat: 18,
    throttled: false,
    alignment: 95,
    hypeMultiplier: 1,
    hypeUntil: 0,
    clockPenaltyUntil: 0,
    manualClicks: 0,
    hardware,
    ais,
    researched,
    quantumCores: carryOver?.quantumCores ?? 0,
    totalQuantumCoresEarned: carryOver?.totalQuantumCoresEarned ?? 0,
    singularities: carryOver?.singularities ?? 0,
    neuralNodes,
    overdriveMode: false,
    activeEvent: null,
    nextEventAt: now + 45_000,
    nextLogAt: now + 9_000,
    nextCreativePulseAt: now + 18_000,
    nextArchitectPulseAt: now + 12_000,
    logs: [welcomeLog],
    telemetry: [{ t: now, moneyPerSec: 0, dataPerSec: 0, heat: 18 }],
    lastTickAt: now,
    lastSavedAt: now,
    eraIndex: 0,
  };
}

export function getTraitMultipliers(traits: AITraitId[]) {
  let outputMult = 1;
  let heatMult = 1;
  let computeMult = 1;
  let alignmentMod = 0;
  let hallucinationResist = false;
  let hypeBonus = 0;

  for (const tid of traits) {
    const t = AI_TRAITS[tid];
    if (!t) continue;
    outputMult *= t.outputMult;
    heatMult *= t.heatMult;
    computeMult *= t.computeMult;
    alignmentMod += t.alignmentMod;
    if (t.hallucinationResist) hallucinationResist = true;
    if (t.hypeBonus) hypeBonus += t.hypeBonus;
  }

  return {
    outputMult,
    heatMult,
    computeMult,
    alignmentMod,
    hallucinationResist,
    hypeBonus,
  };
}

export function computeDerivedMetrics(state: GameState, now: number): DerivedMetrics {
  const nn = state.neuralNodes;
  const res = state.researched;

  // 1. Hardware compute, cooling, passive heat, energy upkeep
  let totalCompute = 0;
  let coolingCapacity = 4.0; // ambient room cooling
  let heatGeneration = 0;
  let rawEnergyUpkeep = 0;
  let energyDiscountFactor = 1.0;

  for (const hw of HARDWARE_DEFS) {
    const count = state.hardware[hw.id] ?? 0;
    if (count <= 0) continue;
    totalCompute += hw.computeAdd * count;
    coolingCapacity += hw.coolingAdd * count;
    heatGeneration += hw.heatGenAdd * count;
    rawEnergyUpkeep += hw.energyCostPerSec * count;
    if (hw.energyDiscount) {
      energyDiscountFactor *= Math.pow(1 - hw.energyDiscount, count);
    }
  }

  if (res.includes('res_hyperscale')) totalCompute *= 1.25;
  if (nn.includes('nn_quantum_compute')) totalCompute *= 1.6;
  if (nn.includes('nn_superconductor')) coolingCapacity *= 1.4;
  if (nn.includes('nn_zero_point')) energyDiscountFactor *= 0.5;

  const energyUpkeepPerSec = rawEnergyUpkeep * Math.max(0.05, energyDiscountFactor);

  // 2. AI Compute usage, heat, coder boost, alignment drift
  let usedCompute = 0;
  let coderBoostSum = 0;
  let alignmentDriftPerSec = 0.04; // slight natural baseline stability
  let activeAiCount = 0;
  let hallucinatingCount = 0;

  if (res.includes('res_rlhf')) alignmentDriftPerSec += 0.08;

  for (const ai of state.ais) {
    if (!ai.enabled) continue;
    if (ai.rebootingUntil > now) continue;

    activeAiCount += 1;
    const def = AI_TYPES[ai.typeId];
    const tm = getTraitMultipliers(ai.traits);
    const levelComputeScale = 1 + (ai.level - 1) * 0.45;
    const ocComputeMult = ai.overclocked ? 1.35 : 1.0;
    const ocHeatMult = ai.overclocked ? 1.65 : 1.0;

    usedCompute += def.baseComputeUse * levelComputeScale * tm.computeMult * ocComputeMult;
    heatGeneration += def.baseHeatGen * (1 + (ai.level - 1) * 0.32) * tm.heatMult * ocHeatMult;

    const isHallucinating = ai.hallucinatingUntil > now;
    if (isHallucinating) hallucinatingCount += 1;

    if (def.baseCoderBoost > 0 && !isHallucinating) {
      coderBoostSum += def.baseCoderBoost * ai.level * tm.outputMult;
    }

    let drift = def.baseAlignmentDrift * (1 + (ai.level - 1) * 0.15) + tm.alignmentMod;
    if (drift < 0 && nn.includes('nn_intrinsic_align')) {
      drift *= 0.6;
    }
    alignmentDriftPerSec += drift;
  }

  // Heat reductions
  if (res.includes('res_liquid_cooling')) heatGeneration *= 0.9;
  if (res.includes('res_auto_maint')) heatGeneration *= 0.85;
  if (nn.includes('nn_cryo_lattice')) heatGeneration *= 0.75;
  if (state.overdriveMode && nn.includes('nn_overdrive_mode')) {
    heatGeneration *= 1.45;
  }

  // Compute efficiency
  const computeEfficiency =
    usedCompute <= 0 ? 1 : Math.min(1, totalCompute / Math.max(1, usedCompute));

  // Heat efficiency
  const heatThreshold = nn.includes('nn_superconductor') ? 92 : 85;
  let heatEfficiency = 1;
  if (state.throttled) {
    heatEfficiency = 0.08; // Thermal throttling near-halt
  } else if (state.heat > heatThreshold) {
    const over = (state.heat - heatThreshold) / (100 - heatThreshold);
    heatEfficiency = Math.max(0.25, 1 - over * 0.75);
  }

  // Global multipliers
  let globalMultiplier = 1;
  if (nn.includes('nn_root')) globalMultiplier *= 1.5;
  if (nn.includes('nn_fast_synapses')) globalMultiplier *= 2.0;
  if (nn.includes('nn_recursive_echo') && state.singularities > 0) {
    globalMultiplier *= Math.pow(1.35, state.singularities);
  }
  if (nn.includes('nn_omega_mind')) globalMultiplier *= 3.0;
  if (state.overdriveMode && nn.includes('nn_overdrive_mode')) {
    globalMultiplier *= 2.0;
  }

  const hypeActive = state.hypeUntil > now && state.hypeMultiplier > 1;
  const hypeMult = hypeActive ? state.hypeMultiplier : 1;
  const clockPenalty = state.clockPenaltyUntil > now ? 0.5 : 1;
  const coderMultiplier = 1 + coderBoostSum;
  const dataCompressionMult = res.includes('res_data_compression') ? 1.6 : 1.0;

  // 3. Per-AI production
  let grossMoneyPerSec = 0;
  let dataPerSec = nn.includes('nn_auto_protocol') ? 5 : 0;

  for (const ai of state.ais) {
    if (!ai.enabled || ai.rebootingUntil > now) continue;
    const def = AI_TYPES[ai.typeId];
    const tm = getTraitMultipliers(ai.traits);
    const levelMult = Math.pow(1.42, ai.level - 1);
    const ocMult = ai.overclocked ? 1.5 : 1.0;
    const isHallucinating = ai.hallucinatingUntil > now;
    const hallucinationMult = isHallucinating ? 0.35 : 1.0;

    const eff =
      computeEfficiency *
      heatEfficiency *
      coderMultiplier *
      globalMultiplier *
      clockPenalty *
      tm.outputMult *
      levelMult *
      ocMult *
      hallucinationMult;

    if (def.baseMoneyRate > 0) {
      let aiMoney = def.baseMoneyRate * eff * hypeMult;
      // Trading AI scales with alignment and adds capital synergy
      if (ai.typeId === 'trader') {
        const alignFactor = state.alignment >= 60 ? 1.15 : state.alignment >= 35 ? 0.85 : 0.45;
        const capitalBonus = Math.min(2.5, 1 + Math.log10(Math.max(10, state.money)) * 0.12);
        aiMoney *= alignFactor * capitalBonus;
      }
      grossMoneyPerSec += aiMoney;
    }

    if (def.baseDataRate > 0) {
      dataPerSec += def.baseDataRate * eff * dataCompressionMult;
    }
  }

  const netMoneyPerSec = grossMoneyPerSec - energyUpkeepPerSec;

  // Net heat rate: approaches equilibrium smoothly
  const heatRatio = heatGeneration / Math.max(1, coolingCapacity);
  let netHeatPerSec = 0;
  if (state.throttled) {
    netHeatPerSec = -Math.max(4.5, coolingCapacity * 0.25);
  } else if (heatRatio > 1) {
    netHeatPerSec = Math.min(14, (heatRatio - 1) * 7.5);
  } else {
    // Cool down toward ambient 18%
    const targetHeat = 18 + heatRatio * 55;
    netHeatPerSec = (targetHeat - state.heat) * 0.35;
  }

  // Prestige / Singularity
  const hasArchitect = state.ais.some((a) => a.typeId === 'architect');
  const singularityProgress = Math.min(
    1,
    (totalCompute / SINGULARITY_COMPUTE_REQ) * 0.75 + (hasArchitect ? 0.25 : 0),
  );
  const canPrestige = hasArchitect && totalCompute >= SINGULARITY_COMPUTE_REQ;

  const coreBase =
    Math.floor(
      Math.pow(Math.max(0, state.runMoneyEarned) / 250_000, 0.38) +
        Math.pow(totalCompute / SINGULARITY_COMPUTE_REQ, 0.45),
    );
  const horizonMult = nn.includes('nn_event_horizon') ? 1.6 : 1.0;
  const pendingQuantumCores = canPrestige ? Math.max(2, Math.floor(coreBase * horizonMult)) : 0;

  let eraName = ERAS[0].name;
  for (const era of ERAS) {
    if (totalCompute >= era.minCompute) {
      eraName = era.name;
    }
  }

  return {
    totalCompute,
    usedCompute,
    computeEfficiency,
    heatGeneration,
    coolingCapacity,
    netHeatPerSec,
    heatEfficiency,
    energyUpkeepPerSec,
    grossMoneyPerSec,
    netMoneyPerSec,
    dataPerSec,
    alignmentDriftPerSec,
    coderMultiplier,
    globalMultiplier,
    hypeActive,
    canPrestige,
    pendingQuantumCores,
    singularityProgress,
    eraName,
    activeAiCount,
    hallucinatingCount,
  };
}

export function pushLog(
  logs: LogEntry[],
  source: string,
  message: string,
  type: LogEntry['type'],
  now: number,
): LogEntry[] {
  const entry: LogEntry = {
    id: makeId('log'),
    timestamp: now,
    source,
    message,
    type,
  };
  return [entry, ...logs].slice(0, 65);
}

function generateDynamicEvent(state: GameState, metrics: DerivedMetrics, now: number): ActiveEvent | null {
  if (state.ais.length === 0) return null;

  const roll = Math.random();
  const nonResistantAis = state.ais.filter((a) => {
    const tm = getTraitMultipliers(a.traits);
    return a.enabled && !tm.hallucinationResist && a.hallucinatingUntil <= now;
  });

  // 1. Heat spike if heat > 50%
  if (state.heat > 50 && roll < 0.35) {
    const coolCost = Math.max(40, Math.floor(Math.max(100, metrics.grossMoneyPerSec * 12)));
    return {
      id: makeId('evt'),
      templateId: 'heat_spike',
      title: 'Pico de Calor no Data Center',
      description:
        'Uma onda de calor e sobrecarga de inferência elevaram a temperatura dos racks rapidamente.',
      severity: 'danger',
      expiresAt: now + 22_000,
      choices: [
        {
          id: 'cool_boost',
          label: 'Refrigeração Extra',
          hint: `Custa $${Math.floor(coolCost).toLocaleString('pt-BR')} • Esfria -30% imediatamente`,
          moneyCost: coolCost,
        },
        {
          id: 'underclock',
          label: 'Reduzir Clock (15s)',
          hint: 'Gratuito • Reduz produção em 50% por 15s e esfria -18%',
        },
      ],
    };
  }

  // 2. Mass Hallucination
  if (nonResistantAis.length > 0 && roll < 0.65) {
    const target = nonResistantAis[Math.floor(Math.random() * nonResistantAis.length)];
    return {
      id: makeId('evt'),
      templateId: 'hallucination',
      title: `Alucinação em Massa: ${target.name}`,
      description: `${target.name} começou a inventar leis da física e responder clientes em latim arcaico.`,
      severity: 'warning',
      expiresAt: now + 22_000,
      targetAiId: target.id,
      choices: [
        {
          id: 'reboot_model',
          label: 'Reiniciar Modelo',
          hint: 'Pausa esta IA por 10s • Preserva reputação e Alinhamento',
        },
        {
          id: 'ignore_hallucination',
          label: 'Ignorar & Manter Online',
          hint: 'Arriscado • Pode perder Dinheiro e -6% Alinhamento',
        },
      ],
    };
  }

  // 3. Government Audit / Regulation
  if (roll < 0.88) {
    return {
      id: makeId('evt'),
      templateId: 'audit',
      title: 'Auditoria Regulatória de IA',
      description:
        'Agentes reguladores inspecionam seus datasets e protocolos de segurança. Seu nível de Alinhamento será avaliado.',
      severity: state.alignment >= 70 ? 'opportunity' : 'warning',
      expiresAt: now + 24_000,
      choices: [
        {
          id: 'cooperate',
          label: 'Cooperar com Transparência',
          hint:
            state.alignment >= 70
              ? 'Alinhamento alto! Ganha bônus de confiança ($ + Hype)'
              : 'Alinhamento baixo: pagará multa moderada, mas +8% Alinhamento',
        },
        {
          id: 'stall',
          label: 'Adiar & Ocultar Logs',
          hint: '50% chance de escapar ileso, 50% de multa pesada e -10% Alinhamento',
        },
      ],
    };
  }

  // 4. Emergent Discovery (Opportunity)
  return {
    id: makeId('evt'),
    templateId: 'breakthrough',
    title: 'Descoberta Emergente nos Pesos',
    description:
      'Suas IAs identificaram um atalho matemático inesperado durante a rodada de treinamento.',
    severity: 'opportunity',
    expiresAt: now + 20_000,
    choices: [
      {
        id: 'harvest_data',
        label: 'Extrair Dataset Sintético',
        hint: 'Ganha bônus imediato de Dados (TB)',
      },
      {
        id: 'publish_paper',
        label: 'Publicar Paper & Gerar Hype',
        hint: 'Ativa Hype 1.6x por 25s e +4% Alinhamento',
      },
    ],
  };
}

export function resolveEventChoice(
  state: GameState,
  choiceId: string,
  now: number,
): GameState {
  const evt = state.activeEvent;
  if (!evt) return state;

  const metrics = computeDerivedMetrics(state, now);
  let money = state.money;
  let data = state.data;
  let heat = state.heat;
  let alignment = state.alignment;
  let hypeMultiplier = state.hypeMultiplier;
  let hypeUntil = state.hypeUntil;
  let clockPenaltyUntil = state.clockPenaltyUntil;
  let ais = state.ais;
  let logs = state.logs;

  if (evt.templateId === 'heat_spike') {
    if (choiceId === 'cool_boost') {
      const choice = evt.choices.find((c) => c.id === 'cool_boost');
      const cost = choice?.moneyCost ?? 0;
      if (money < cost) return state;
      money -= cost;
      heat = Math.max(15, heat - 30);
      logs = pushLog(
        logs,
        'Refrigeração',
        'Injeção térmica de emergência concluída. Temperatura estabilizada.',
        'success',
        now,
      );
    } else {
      clockPenaltyUntil = now + 15_000;
      heat = Math.max(15, heat - 18);
      logs = pushLog(
        logs,
        'Kernel',
        'Clock reduzido por 15s para conter pico térmico.',
        'warn',
        now,
      );
    }
  } else if (evt.templateId === 'hallucination') {
    if (choiceId === 'reboot_model') {
      ais = ais.map((a) =>
        a.id === evt.targetAiId
          ? { ...a, hallucinatingUntil: 0, rebootingUntil: now + 10_000 }
          : a,
      );
      logs = pushLog(
        logs,
        'Manutenção',
        'Modelo reiniciado com pesos limpos. Retornando em 10s.',
        'info',
        now,
      );
    } else {
      const badLuck = Math.random() < 0.65;
      if (badLuck) {
        const fine = Math.floor(Math.min(money * 0.12, Math.max(30, metrics.grossMoneyPerSec * 15)));
        money = Math.max(0, money - fine);
        alignment = Math.max(0, alignment - 6);
        ais = ais.map((a) =>
          a.id === evt.targetAiId ? { ...a, hallucinatingUntil: now + 20_000 } : a,
        );
        logs = pushLog(
          logs,
          'Crise PR',
          `Clientes notaram as alucinações! Reembolso de $${fine.toLocaleString('pt-BR')} e -6% Alinhamento.`,
          'error',
          now,
        );
      } else {
        logs = pushLog(
          logs,
          'PR',
          'Os usuários acharam que as respostas absurdas eram "humor avançado". Escapamos dessa!',
          'success',
          now,
        );
      }
    }
  } else if (evt.templateId === 'audit') {
    if (choiceId === 'cooperate') {
      if (alignment >= 70) {
        const bonus = Math.floor(Math.max(120, metrics.grossMoneyPerSec * 25));
        money += bonus;
        hypeMultiplier = Math.max(hypeMultiplier, 1.5);
        hypeUntil = Math.max(hypeUntil, now + 25_000);
        logs = pushLog(
          logs,
          'Auditoria',
          `Aprovado com louvor! Selo de Confiança rendeu +$${bonus.toLocaleString('pt-BR')} e Hype 1.5x.`,
          'success',
          now,
        );
      } else {
        const fine = Math.floor(Math.min(money * 0.15, Math.max(50, metrics.grossMoneyPerSec * 18)));
        money = Math.max(0, money - fine);
        alignment = Math.min(100, alignment + 8);
        logs = pushLog(
          logs,
          'Auditoria',
          `Multa de $${fine.toLocaleString('pt-BR')} por baixo alinhamento, mas auditoria melhorou protocolos (+8%).`,
          'warn',
          now,
        );
      }
    } else {
      if (Math.random() < 0.5) {
        logs = pushLog(
          logs,
          'Auditoria',
          'Auditores se perderam nos logs comprimidos e encerraram a visita.',
          'info',
          now,
        );
      } else {
        const fine = Math.floor(Math.min(money * 0.25, Math.max(120, metrics.grossMoneyPerSec * 35)));
        money = Math.max(0, money - fine);
        alignment = Math.max(0, alignment - 10);
        logs = pushLog(
          logs,
          'Auditoria',
          `Ocultação descoberta! Multa severa de $${fine.toLocaleString('pt-BR')} e -10% Alinhamento.`,
          'error',
          now,
        );
      }
    }
  } else if (evt.templateId === 'breakthrough') {
    if (choiceId === 'harvest_data') {
      const gain = Math.max(25, Math.floor(metrics.dataPerSec * 35 + 20));
      data += gain;
      logs = pushLog(
        logs,
        'Pesquisa',
        `Dataset sintético extraído com sucesso: +${gain} TB de Dados!`,
        'success',
        now,
      );
    } else {
      hypeMultiplier = Math.max(hypeMultiplier, 1.6);
      hypeUntil = Math.max(hypeUntil, now + 25_000);
      alignment = Math.min(100, alignment + 4);
      logs = pushLog(
        logs,
        'Mídia',
        'Paper viralizou na comunidade! Hype 1.6x ativo por 25s e +4% Alinhamento.',
        'success',
        now,
      );
    }
  }

  return {
    ...state,
    money,
    data,
    heat,
    alignment,
    hypeMultiplier,
    hypeUntil,
    clockPenaltyUntil,
    ais,
    logs,
    activeEvent: null,
    nextEventAt: now + 38_000 + Math.random() * 22_000,
  };
}

export function tickGameState(state: GameState, now: number): GameState {
  const dt = Math.min(1.0, Math.max(0, (now - state.lastTickAt) / 1000));
  if (dt <= 0) return state;

  const metrics = computeDerivedMetrics(state, now);

  let money = state.money + metrics.netMoneyPerSec * dt;
  if (money < 0) money = 0;

  const moneyGain = Math.max(0, metrics.grossMoneyPerSec * dt);
  const dataGain = Math.max(0, metrics.dataPerSec * dt);
  const data = state.data + dataGain;

  // Heat & Thermal Throttling
  let heat = Math.min(100, Math.max(15, state.heat + metrics.netHeatPerSec * dt));
  let throttled = state.throttled;
  let logs = state.logs;

  if (!throttled && heat >= 100) {
    throttled = true;
    logs = pushLog(
      logs,
      'Térmico',
      'THERMAL THROTTLING! Temperatura atingiu 100%. Produção reduzida até esfriar abaixo de 60%.',
      'error',
      now,
    );
  } else if (throttled && heat <= 60) {
    throttled = false;
    logs = pushLog(
      logs,
      'Térmico',
      'Temperatura normalizada (< 60%). Retomando operação normal.',
      'success',
      now,
    );
  }

  // Alignment
  const minAlign = state.neuralNodes.includes('nn_intrinsic_align') ? 35 : 0;
  let alignment = Math.min(
    100,
    Math.max(minAlign, state.alignment + metrics.alignmentDriftPerSec * dt),
  );

  // Hype expiration
  let hypeMultiplier = state.hypeMultiplier;
  let hypeUntil = state.hypeUntil;
  if (hypeUntil > 0 && now >= hypeUntil) {
    hypeMultiplier = 1;
    hypeUntil = 0;
  }

  // Random hallucinations & Auto-Maintenance Watchdog
  let ais = state.ais;
  const hasAutoMaint = state.researched.includes('res_auto_maint');
  const hallucinationChancePerSec =
    (alignment < 50 ? 0.012 : alignment < 80 ? 0.004 : 0.0012) * (hasAutoMaint ? 0.45 : 1);

  if (ais.length > 0 && Math.random() < hallucinationChancePerSec * dt) {
    const candidates = ais.filter((a) => {
      const tm = getTraitMultipliers(a.traits);
      return (
        a.enabled &&
        a.rebootingUntil <= now &&
        a.hallucinatingUntil <= now &&
        !tm.hallucinationResist &&
        a.typeId !== 'guardian'
      );
    });
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (hasAutoMaint) {
        ais = ais.map((a) =>
          a.id === pick.id ? { ...a, rebootingUntil: now + 4_000 } : a,
        );
        logs = pushLog(
          logs,
          'Watchdog',
          `Alucinação detectada em ${pick.name}. Auto-reinício executado (4s).`,
          'info',
          now,
        );
      } else {
        ais = ais.map((a) =>
          a.id === pick.id ? { ...a, hallucinatingUntil: now + 25_000 } : a,
        );
        logs = pushLog(
          logs,
          pick.name,
          'Começou a alucinar! Eficiência reduzida em 65%. Reinicie o modelo.',
          'warn',
          now,
        );
      }
    }
  }

  // Creative AI periodic Hype pulse
  let nextCreativePulseAt = state.nextCreativePulseAt;
  if (now >= nextCreativePulseAt) {
    const creatives = ais.filter(
      (a) => a.typeId === 'creative' && a.enabled && a.rebootingUntil <= now && a.hallucinatingUntil <= now,
    );
    if (creatives.length > 0) {
      const hypePower = Math.min(2.4, 1.35 + creatives.length * 0.12);
      hypeMultiplier = Math.max(hypeMultiplier, hypePower);
      hypeUntil = Math.max(hypeUntil, now + 14_000);
      const spikeCash = Math.floor(metrics.grossMoneyPerSec * 4 + 120 * creatives.length);
      money += spikeCash;
      logs = pushLog(
        logs,
        creatives[0].name,
        `Campanha viral! +$${spikeCash.toLocaleString('pt-BR')} e Hype ${hypePower.toFixed(2)}x por 14s.`,
        'success',
        now,
      );
    }
    nextCreativePulseAt = now + 26_000;
  }

  // Architect AI periodic autonomous sub-AI upgrade
  let nextArchitectPulseAt = state.nextArchitectPulseAt;
  if (now >= nextArchitectPulseAt) {
    const architects = ais.filter(
      (a) => a.typeId === 'architect' && a.enabled && a.rebootingUntil <= now,
    );
    if (architects.length > 0 && ais.length > 1) {
      const others = ais.filter((a) => a.typeId !== 'architect');
      if (others.length > 0) {
        // Pick lowest level AI to upgrade for free
        others.sort((a, b) => a.level - b.level);
        const target = others[0];
        ais = ais.map((a) =>
          a.id === target.id ? { ...a, level: a.level + 1 } : a,
        );
        logs = pushLog(
          logs,
          architects[0].name,
          `Auto-evoluiu ${target.name} para Nível ${target.level + 1} autonomamente!`,
          'singularity',
          now,
        );
      }
    }
    const interval = state.neuralNodes.includes('nn_omega_mind') ? 8_000 : 15_000;
    nextArchitectPulseAt = now + interval;
  }

  // Dynamic Events check & expiration
  let activeEvent = state.activeEvent;
  let nextEventAt = state.nextEventAt;

  if (activeEvent && now >= activeEvent.expiresAt) {
    logs = pushLog(
      logs,
      'Alerta',
      `Evento "${activeEvent.title}" expirou sem resposta (-3% Alinhamento).`,
      'warn',
      now,
    );
    alignment = Math.max(minAlign, alignment - 3);
    activeEvent = null;
    nextEventAt = now + 35_000;
  } else if (!activeEvent && now >= nextEventAt) {
    const generated = generateDynamicEvent(state, metrics, now);
    if (generated) {
      activeEvent = generated;
      logs = pushLog(logs, 'Evento', generated.title, 'warn', now);
    } else {
      nextEventAt = now + 25_000;
    }
  }

  // Era tracking
  let eraIndex = state.eraIndex;
  for (let i = ERAS.length - 1; i >= 0; i--) {
    if (metrics.totalCompute >= ERAS[i].minCompute) {
      if (i > eraIndex) {
        eraIndex = i;
        logs = pushLog(
          logs,
          'Marco',
          `Nova Era alcançada: ${ERAS[i].name}!`,
          'singularity',
          now,
        );
      }
      break;
    }
  }

  // Periodic funny AI terminal logs
  let nextLogAt = state.nextLogAt;
  if (now >= nextLogAt) {
    const eligible = FUNNY_LOGS.filter((l) => l.minEra <= eraIndex);
    if (eligible.length > 0 && ais.length > 0) {
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      logs = pushLog(logs, picked.source, picked.text, picked.type, now);
    }
    nextLogAt = now + 14_000 + Math.random() * 10_000;
  }

  // Telemetry sampling every ~2 seconds
  let telemetry = state.telemetry;
  const lastSample = telemetry[telemetry.length - 1];
  if (!lastSample || now - lastSample.t >= 2000) {
    telemetry = [
      ...telemetry.slice(-29),
      {
        t: now,
        moneyPerSec: Math.max(0, metrics.netMoneyPerSec),
        dataPerSec: metrics.dataPerSec,
        heat,
      },
    ];
  }

  return {
    ...state,
    money,
    totalMoneyEarned: state.totalMoneyEarned + moneyGain,
    runMoneyEarned: state.runMoneyEarned + moneyGain,
    data,
    totalDataEarned: state.totalDataEarned + dataGain,
    heat,
    throttled,
    alignment,
    hypeMultiplier,
    hypeUntil,
    ais,
    logs,
    activeEvent,
    nextEventAt,
    nextLogAt,
    nextCreativePulseAt,
    nextArchitectPulseAt,
    telemetry,
    eraIndex,
    lastTickAt: now,
  };
}

export function triggerSingularity(state: GameState): GameState {
  const now = Date.now();
  const metrics = computeDerivedMetrics(state, now);
  if (!metrics.canPrestige) return state;

  const gained = metrics.pendingQuantumCores;
  return createInitialState({
    quantumCores: state.quantumCores + gained,
    totalQuantumCoresEarned: state.totalQuantumCoresEarned + gained,
    singularities: state.singularities + 1,
    neuralNodes: state.neuralNodes,
    totalMoneyEarned: state.totalMoneyEarned,
    totalDataEarned: state.totalDataEarned,
  });
}

export function canUnlockNeuralNode(state: GameState, nodeId: string): boolean {
  if (state.neuralNodes.includes(nodeId)) return false;
  const node = NEURAL_NODES.find((n) => n.id === nodeId);
  if (!node) return false;
  if (state.quantumCores < node.cost) return false;
  return node.requires.every((req) => state.neuralNodes.includes(req));
}

export function canResearch(state: GameState, resId: string): boolean {
  if (state.researched.includes(resId)) return false;
  const def = RESEARCH_DEFS.find((r) => r.id === resId);
  if (!def) return false;
  if (state.money < def.moneyCost || state.data < def.dataCost) return false;
  if (def.requires && !def.requires.every((req) => state.researched.includes(req))) {
    return false;
  }
  return true;
}

export function saveGame(state: GameState): void {
  try {
    const payload = { ...state, lastSavedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGame(): { state: GameState; offlineReport: OfflineReport | null } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return { state: createInitialState(), offlineReport: null };
    }
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.money !== 'number') {
      return { state: createInitialState(), offlineReport: null };
    }

    const now = Date.now();
    const baseState: GameState = {
      ...createInitialState(),
      ...parsed,
      activeEvent: null, // Clear expired events on load
      lastTickAt: now,
    };

    const elapsedSec = Math.min(8 * 3600, Math.max(0, (now - (parsed.lastSavedAt || now)) / 1000));
    if (elapsedSec >= 20 && baseState.ais.length > 0) {
      const metrics = computeDerivedMetrics(baseState, now);
      // Offline efficiency = 65% to balance active vs idle play
      const offlineEff = 0.65;
      const moneyEarned = Math.max(0, metrics.netMoneyPerSec * elapsedSec * offlineEff);
      const dataEarned = Math.max(0, metrics.dataPerSec * elapsedSec * offlineEff);

      const hasArchitect = baseState.ais.some((a) => a.typeId === 'architect' && a.enabled);
      let subUpgrades = 0;
      let ais = baseState.ais;
      if (hasArchitect) {
        subUpgrades = Math.min(10, Math.floor(elapsedSec / 180));
        if (subUpgrades > 0) {
          ais = ais.map((a, idx) =>
            a.typeId !== 'architect' && idx % 2 === 0
              ? { ...a, level: a.level + Math.max(1, Math.floor(subUpgrades / 2)) }
              : a,
          );
        }
      }

      const updated: GameState = {
        ...baseState,
        money: baseState.money + moneyEarned,
        totalMoneyEarned: baseState.totalMoneyEarned + moneyEarned,
        runMoneyEarned: baseState.runMoneyEarned + moneyEarned,
        data: baseState.data + dataEarned,
        totalDataEarned: baseState.totalDataEarned + dataEarned,
        heat: Math.max(18, baseState.heat - 25),
        throttled: false,
        ais,
        logs: pushLog(
          baseState.logs,
          'Sistema',
          `Progresso offline calculado (${Math.floor(elapsedSec)}s fora).`,
          'info',
          now,
        ),
      };

      return {
        state: updated,
        offlineReport: {
          elapsedSeconds: elapsedSec,
          moneyEarned,
          dataEarned,
          subUpgrades,
        },
      };
    }

    return { state: baseState, offlineReport: null };
  } catch {
    return { state: createInitialState(), offlineReport: null };
  }
}
