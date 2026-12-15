import {
  AI_TYPE_ORDER,
  AI_TYPES,
  FUNNY_LOGS,
  HARDWARE_DEFS,
  LOCATIONS,
  LOCATION_ORDER,
  NEURAL_NODES,
  RESEARCH_DEFS,
  SAVE_VERSION,
  SINGULARITY_COMPUTE_REQ,
  SKILL_MIN_LEVEL,
  STAFF_DEFS,
} from './data';
import { formatData, formatMoney } from './format';
import type {
  AIState,
  AITypeId,
  ActiveEvent,
  Contract,
  ContractKind,
  DerivedMetrics,
  FeatureId,
  GameState,
  HackerAttack,
  HardwareDef,
  LocationId,
  LogEntry,
  OfflineReport,
  PerAIMetrics,
  ScenarioDrop,
  SkillNodeDef,
  StaffMember,
  StaffRoleId,
  TrainingSession,
} from './types';

export const SAVE_KEY = 'prompt_to_singularity_save_v2';

function makeId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function locationIndex(loc: LocationId): number {
  return LOCATION_ORDER.indexOf(loc);
}

export function locationReached(current: LocationId, required: LocationId): boolean {
  return locationIndex(current) >= locationIndex(required);
}

export function hasFeature(state: GameState, feature: FeatureId): boolean {
  return LOCATIONS[state.location].features.includes(feature);
}

export function getHardwareCost(def: HardwareDef, ownedCount: number): number {
  return Math.round(def.baseCost * Math.pow(def.costScale, ownedCount));
}

export function getHardwareSellValue(def: HardwareDef, ownedCount: number): number {
  if (ownedCount <= 0) return 0;
  return Math.round(getHardwareCost(def, ownedCount - 1) * 0.5);
}

export function getComputeUnitsUsed(state: GameState): number {
  let units = 0;
  for (const hw of HARDWARE_DEFS) {
    if (hw.computeAdd > 0) {
      units += state.hardware[hw.id] ?? 0;
    }
  }
  return units;
}

export function getAILevelCost(
  typeId: AITypeId,
  currentLevel: number,
  neuralNodes: string[],
): { money: number; data: number } {
  const def = AI_TYPES[typeId];
  const discount = neuralNodes.includes('nn_fast_synapses') ? 0.8 : 1.0;
  const money = Math.max(
    1,
    Math.round(def.unlockMoney * 0.6 * Math.pow(1.32, currentLevel - 1) * discount),
  );
  const data = Math.max(
    1,
    Math.round(def.unlockData * 0.6 * Math.pow(1.3, currentLevel - 1) * discount),
  );
  return { money, data };
}

export function getSkillCost(
  typeId: AITypeId,
  node: SkillNodeDef,
  neuralNodes: string[],
): { money: number; data: number } {
  const minLvl = SKILL_MIN_LEVEL[node.tier];
  const base = getAILevelCost(typeId, minLvl, neuralNodes);
  const mult = 1.5 + node.tier;
  return {
    money: Math.round(base.money * mult),
    data: Math.round(base.data * mult),
  };
}

function createEmptyAIs(neuralNodes: string[]): Record<AITypeId, AIState> {
  const startLevel = neuralNodes.includes('nn_dual_traits') ? 5 : 1;
  const record = {} as Record<AITypeId, AIState>;
  for (const id of AI_TYPE_ORDER) {
    record[id] = {
      typeId: id,
      unlocked: false,
      level: startLevel,
      skills: [],
      enabled: true,
      overclocked: false,
      hallucinatingUntil: 0,
      rebootingUntil: 0,
      totalGenerated: 0,
    };
  }
  return record;
}

const CONTRACT_TEMPLATES: {
  kind: ContractKind;
  title: string;
  target: number;
  rewardType: 'money' | 'data' | 'hype';
  rewardSeconds: number;
}[] = [
  { kind: 'manual_prompts', title: 'Rodar 20 Prompts manuais', target: 20, rewardType: 'money', rewardSeconds: 45 },
  { kind: 'manual_data', title: 'Coletar Dados 15 vezes', target: 15, rewardType: 'data', rewardSeconds: 45 },
  { kind: 'catch_drops', title: 'Capturar 2 Pacotes/Bugs no cenário', target: 2, rewardType: 'hype', rewardSeconds: 20 },
  { kind: 'cool_streak', title: 'Manter Calor abaixo de 65°C por 25s', target: 25, rewardType: 'data', rewardSeconds: 40 },
  { kind: 'align_streak', title: 'Manter Alinhamento ≥ 85% por 25s', target: 25, rewardType: 'money', rewardSeconds: 40 },
];

export function createContract(excludeKinds: ContractKind[] = []): Contract {
  const pool = CONTRACT_TEMPLATES.filter((t) => !excludeKinds.includes(t.kind));
  const pick = (pool.length > 0 ? pool : CONTRACT_TEMPLATES)[
    Math.floor(Math.random() * (pool.length > 0 ? pool.length : CONTRACT_TEMPLATES.length))
  ];
  return {
    id: makeId('ct'),
    kind: pick.kind,
    title: pick.title,
    target: pick.target,
    progress: 0,
    rewardType: pick.rewardType,
    rewardSeconds: pick.rewardSeconds,
  };
}

function createInitialContracts(): Contract[] {
  const c1 = createContract();
  const c2 = createContract([c1.kind]);
  const c3 = createContract([c1.kind, c2.kind]);
  return [c1, c2, c3];
}

export const HACKER_COMMAND_POOL = [
  'kill -9',
  'flush dns',
  'patch ssl',
  'block ip',
  'lock port',
  'purge tmp',
  'ban root',
  'sync fw',
  'drop sql',
  'scan mem',
  'reset ssh',
  'wipe log',
  'auth key',
  'close 443',
  'shield on',
  'trace mac',
];

export function createHackerAttack(state: GameState, now = Date.now()): HackerAttack {
  const totalCommands = 10 + Math.floor(Math.random() * 6); // 10..15
  const commands: string[] = [];
  for (let i = 0; i < totalCommands; i++) {
    let pick = HACKER_COMMAND_POOL[Math.floor(Math.random() * HACKER_COMMAND_POOL.length)];
    if (i > 0 && pick === commands[i - 1]) {
      pick = HACKER_COMMAND_POOL[(HACKER_COMMAND_POOL.indexOf(pick) + 1) % HACKER_COMMAND_POOL.length];
    }
    commands.push(pick);
  }
  const guardianActive = Boolean(state.ais.guardian?.unlocked && state.ais.guardian.enabled);
  const secCount = (state.staff ?? []).filter((s) => s.roleId === 'security_eng').length;
  const timeLimitMs = (guardianActive ? 37_000 : 32_000) + secCount * 4_000;
  return {
    id: makeId('hack'),
    totalCommands,
    commands,
    startedAt: now,
    expiresAt: now + timeLimitMs,
  };
}

export function createInitialState(
  preserves?: Partial<Pick<GameState, 'quantumCores' | 'totalQuantumCoresEarned' | 'singularities' | 'neuralNodes'>>,
): GameState {
  const now = Date.now();
  const nn = preserves?.neuralNodes ?? [];
  const hasSeed = nn.includes('nn_seed_infra');
  const hasAutoProto = nn.includes('nn_auto_protocol');

  const ais = createEmptyAIs(nn);
  if (hasSeed) {
    ais.assistant.unlocked = true;
    ais.scraper.unlocked = true;
  }

  return {
    version: SAVE_VERSION,
    money: 0,
    totalMoneyEarned: 0,
    runMoneyEarned: 0,
    data: 0,
    totalDataEarned: 0,
    heat: 18,
    throttled: false,
    alignment: 96,
    hypeMultiplier: 1,
    hypeUntil: 0,
    clockPenaltyUntil: 0,
    manualClicks: 0,
    location: 'quarto',
    hardware: {
      hw_old_pc: hasSeed ? 4 : 1,
      cool_fans: hasSeed ? 1 : 0,
    },
    ais,
    researched: hasAutoProto ? ['res_auto_click'] : [],
    autoPromptAcc: 0,
    playTime: 0,
    runTime: 0,

    comboCount: 0,
    comboUntil: 0,
    pulseUntil: 0,
    pulseCooldownUntil: 0,
    activeDrop: null,
    nextDropAt: now + 15_000,
    contracts: createInitialContracts(),
    contractsCompleted: 0,
    activeHackerAttack: null,
    nextHackerAttackAt: now + 420_000,
    staff: [],
    trainings: [],
    qaFixAcc: 0,

    quantumCores: preserves?.quantumCores ?? 0,
    totalQuantumCoresEarned: preserves?.totalQuantumCoresEarned ?? 0,
    singularities: preserves?.singularities ?? 0,
    neuralNodes: nn,
    overdriveMode: false,

    activeEvent: null,
    nextEventAt: now + 35_000,
    nextLogAt: now + 12_000,
    nextCreativePulseAt: now + 22_000,
    architectAcc: 0,
    logs: [
      {
        id: makeId('log'),
        timestamp: now,
        source: 'Sistema',
        message: 'PC antigo ligado no quarto. Clique em PROMPT e DADOS para iniciar seu combo!',
        type: 'info',
      },
    ],
    lastTickAt: now,
    lastSavedAt: now,
  };
}

export function pushLog(
  state: GameState,
  source: string,
  message: string,
  type: LogEntry['type'] = 'info',
  timestamp = Date.now(),
): LogEntry[] {
  const entry: LogEntry = { id: makeId('log'), timestamp, source, message, type };
  return [entry, ...state.logs].slice(0, 60);
}

export interface AggregatedSkills {
  perAIOutput: Record<AITypeId, number>;
  perAIHeat: Record<AITypeId, number>;
  perAICompute: Record<AITypeId, number>;
  alignAdd: number;
  globalAdd: number;
  clickMult: number;
  dataGlobalAdd: number;
  hypeAdd: number;
  computeGlobalMult: number;
  hallChanceMult: number;
  autoReboot: boolean;
  autoPromptAdd: number;
  minAlign: number;
  traderSafe: boolean;
  autoLevelMult: number;
  coreBonusMult: number;
}

export function getSkillEffects(state: GameState): AggregatedSkills {
  const res: AggregatedSkills = {
    perAIOutput: {
      assistant: 1,
      scraper: 1,
      coder: 1,
      creative: 1,
      trader: 1,
      guardian: 1,
      architect: 1,
    },
    perAIHeat: {
      assistant: 1,
      scraper: 1,
      coder: 1,
      creative: 1,
      trader: 1,
      guardian: 1,
      architect: 1,
    },
    perAICompute: {
      assistant: 1,
      scraper: 1,
      coder: 1,
      creative: 1,
      trader: 1,
      guardian: 1,
      architect: 1,
    },
    alignAdd: 0,
    globalAdd: 0,
    clickMult: 1,
    dataGlobalAdd: 0,
    hypeAdd: 0,
    computeGlobalMult: 1,
    hallChanceMult: 1,
    autoReboot: false,
    autoPromptAdd: 0,
    minAlign: 0,
    traderSafe: false,
    autoLevelMult: 1,
    coreBonusMult: 1,
  };

  for (const id of AI_TYPE_ORDER) {
    const ai = state.ais[id];
    if (!ai?.unlocked) continue;
    const def = AI_TYPES[id];
    for (const skillId of ai.skills) {
      const node = def.skills.find((s) => s.id === skillId);
      if (!node) continue;
      const e = node.effect;
      if (e.output) res.perAIOutput[id] *= e.output;
      if (e.heat) res.perAIHeat[id] *= e.heat;
      if (e.compute) res.perAICompute[id] *= e.compute;
      if (e.align) res.alignAdd += e.align;
      if (e.global) res.globalAdd += e.global;
      if (e.click) res.clickMult *= e.click;
      if (e.dataGlobal) res.dataGlobalAdd += e.dataGlobal;
      if (e.hype) res.hypeAdd += e.hype;
      if (e.computeGlobal) res.computeGlobalMult *= e.computeGlobal;
      if (e.hallChance) res.hallChanceMult *= e.hallChance;
      if (e.autoReboot) res.autoReboot = true;
      if (e.autoPrompt) res.autoPromptAdd += e.autoPrompt;
      if (e.minAlign && e.minAlign > res.minAlign) res.minAlign = e.minAlign;
      if (e.traderSafe) res.traderSafe = true;
      if (e.autoLevel) res.autoLevelMult *= e.autoLevel;
      if (e.coreBonus) res.coreBonusMult *= e.coreBonus;
    }
  }

  return res;
}

export function computeDerivedMetrics(state: GameState, now = Date.now()): DerivedMetrics {
  const nn = state.neuralNodes;
  const res = state.researched;
  const loc = LOCATIONS[state.location];
  const sk = getSkillEffects(state);

  let totalCompute = 0;
  let coolingCapacity = loc.baseCooling;
  let passiveHeat = 0;
  let rawEnergyUpkeep = 0;
  let energyDiscountFactor = 1;

  for (const hw of HARDWARE_DEFS) {
    const count = state.hardware[hw.id] ?? 0;
    if (count <= 0) continue;
    totalCompute += hw.computeAdd * count;
    coolingCapacity += hw.coolingAdd * count;
    passiveHeat += hw.heatGenAdd * count;
    rawEnergyUpkeep += hw.energyCostPerSec * count;
    if (hw.energyDiscount) {
      energyDiscountFactor *= Math.pow(1 - hw.energyDiscount, count);
    }
  }

  if (res.includes('res_cluster_net')) totalCompute *= 1.25;
  if (res.includes('res_hyperscale')) totalCompute *= 1.5;
  if (nn.includes('nn_quantum_compute')) totalCompute *= 1.6;
  if (now < state.clockPenaltyUntil) totalCompute *= 0.75;

  if (nn.includes('nn_superconductor')) coolingCapacity *= 1.4;
  if (res.includes('res_clean_energy')) energyDiscountFactor *= 0.8;
  if (nn.includes('nn_zero_point')) energyDiscountFactor *= 0.5;
  const energyUpkeepPerSec = rawEnergyUpkeep * energyDiscountFactor;

  let usedCompute = 0;
  let aiHeatGen = 0;
  let alignmentDriftPerSec = sk.alignAdd + (res.includes('res_rlhf') ? 0.1 : 0);
  let hallucinatingCount = 0;

  const perAI = {} as Record<AITypeId, PerAIMetrics>;
  let coderBoost = 0;

  for (const id of AI_TYPE_ORDER) {
    const ai = state.ais[id];
    const def = AI_TYPES[id];
    if (!ai?.unlocked) {
      perAI[id] = { money: 0, data: 0, compute: 0, heat: 0, active: false };
      continue;
    }

    const isHallucinating = ai.hallucinatingUntil > now;
    const isRebooting = ai.rebootingUntil > now;
    if (isHallucinating) hallucinatingCount++;
    const active = ai.enabled && !isHallucinating && !isRebooting;

    if (!active) {
      perAI[id] = { money: 0, data: 0, compute: 0, heat: 0, active: false };
      continue;
    }

    const ocMult = ai.overclocked ? 1.5 : 1.0;
    const ocHeat = ai.overclocked ? 1.8 : 1.0;

    const computeUse =
      def.baseComputeUse *
      (1 + 0.3 * (ai.level - 1)) *
      sk.perAICompute[id] *
      sk.computeGlobalMult *
      ocMult;
    const heatGen =
      def.baseHeatGen *
      (1 + 0.25 * (ai.level - 1)) *
      sk.perAIHeat[id] *
      ocHeat;

    usedCompute += computeUse;
    aiHeatGen += heatGen;

    let drift = def.baseAlignmentDrift;
    if (drift < 0 && nn.includes('nn_intrinsic_align')) drift *= 0.6;
    alignmentDriftPerSec += drift;

    if (def.baseCoderBoost > 0) {
      coderBoost += def.baseCoderBoost * ai.level;
    }

    perAI[id] = { money: 0, data: 0, compute: computeUse, heat: heatGen, active: true };
  }

  const staff = state.staff ?? [];
  const trainings = state.trainings ?? [];
  const mlCount = staff.filter((s) => s.roleId === 'ml_engineer').length;
  const dsCount = staff.filter((s) => s.roleId === 'data_scientist').length;
  const secCount = staff.filter((s) => s.roleId === 'security_eng').length;
  const salaryUpkeepPerSec = staff.reduce((acc, s) => acc + (STAFF_DEFS[s.roleId]?.salaryPerSec ?? 0), 0);
  const maxTrainings = Math.min(4, 1 + mlCount);
  const trainingSpeedMult = 1 + mlCount * 0.35;
  const unfixedErrors = trainings.reduce((acc, t) => acc + t.errors.length, 0);

  alignmentDriftPerSec += secCount * 0.15 - unfixedErrors * 0.12;

  const pulseActive = (state.pulseUntil ?? 0) > now;
  const comboActive = (state.comboUntil ?? 0) > now && (state.comboCount ?? 0) > 0;
  const comboMultiplier = comboActive ? 1 + Math.min(2.0, state.comboCount * 0.08) : 1;
  const comboGlobalBoost = comboActive ? 1 + Math.min(0.25, state.comboCount * 0.01) : 1;

  let heatGeneration = passiveHeat + aiHeatGen + unfixedErrors * 0.7;
  if (res.includes('res_liquid_cooling')) heatGeneration *= 0.9;
  if (nn.includes('nn_cryo_lattice')) heatGeneration *= 0.75;
  if (state.overdriveMode && nn.includes('nn_overdrive_mode')) heatGeneration *= 1.45;
  if (pulseActive) heatGeneration *= 1.35;

  const netHeatPerSec = heatGeneration - coolingCapacity;
  const computeEfficiency =
    usedCompute <= totalCompute || usedCompute === 0
      ? 1
      : Math.max(0.05, Math.pow(totalCompute / usedCompute, 1.6));

  const heatThreshold = nn.includes('nn_superconductor') ? 92 : 85;
  let heatEfficiency = 1;
  if (state.throttled) {
    heatEfficiency = 0.25;
  } else if (state.heat > heatThreshold) {
    heatEfficiency = Math.max(0.3, 1 - (state.heat - heatThreshold) / 30);
  }

  let globalMultiplier = (1 + coderBoost + sk.globalAdd) * loc.moneyMult * comboGlobalBoost;
  if (nn.includes('nn_root')) globalMultiplier *= 1.5;
  if (nn.includes('nn_fast_synapses')) globalMultiplier *= 2.0;
  if (nn.includes('nn_recursive_echo') && state.singularities > 0) {
    globalMultiplier *= Math.pow(1.35, state.singularities);
  }
  if (nn.includes('nn_omega_mind')) globalMultiplier *= 3.0;
  if (state.overdriveMode && nn.includes('nn_overdrive_mode')) globalMultiplier *= 2.0;
  if (pulseActive) globalMultiplier *= 2.0;

  const hypeActive = state.hypeUntil > now && state.hypeMultiplier > 1;
  const hypeMult = hypeActive ? state.hypeMultiplier : 1;
  const moneyResMult =
    (res.includes('res_multimodal') ? 1.5 : 1) * (res.includes('res_quant') ? 1.5 : 1);
  const dataMult =
    (1 + sk.dataGlobalAdd) *
    (res.includes('res_data_compression') ? 1.6 : 1) *
    (1 + dsCount * 0.25);

  let grossMoneyPerSec = 0;
  let dataPerSec = nn.includes('nn_auto_protocol') ? 2 : 0;

  for (const id of AI_TYPE_ORDER) {
    const ai = state.ais[id];
    const def = AI_TYPES[id];
    if (!ai?.unlocked || !perAI[id].active) continue;

    const lvlScale = Math.pow(1.2, ai.level - 1);
    const ocMult = ai.overclocked ? 1.5 : 1;
    const hackMult = (ai.hackedUntil ?? 0) > now ? 0.8 : 1;
    const eff = computeEfficiency * heatEfficiency * sk.perAIOutput[id] * lvlScale * ocMult * hackMult;

    const m = def.baseMoneyRate * eff * globalMultiplier * hypeMult * moneyResMult;
    const d = def.baseDataRate * eff * globalMultiplier * dataMult;

    perAI[id].money = m;
    perAI[id].data = d;
    grossMoneyPerSec += m;
    dataPerSec += d;
  }

  const locIdx = locationIndex(state.location);
  const promptGain =
    (1 + locIdx * 2 + grossMoneyPerSec * 0.04) *
    sk.clickMult *
    globalMultiplier *
    comboMultiplier *
    0.5;
  const dataClickGain =
    (0.4 + locIdx * 2 + dataPerSec * 0.04) * dataMult * globalMultiplier * comboMultiplier * 0.35;
  const autoPromptPerSec =
    (res.includes('res_auto_click') ? 1 : 0) + sk.autoPromptAdd;

  const netMoneyPerSec = grossMoneyPerSec - energyUpkeepPerSec - salaryUpkeepPerSec;

  const hasArchitect = state.ais.architect?.unlocked;
  const canPrestige =
    state.location === 'mega' &&
    Boolean(hasArchitect) &&
    totalCompute >= SINGULARITY_COMPUTE_REQ;

  const horizon = nn.includes('nn_event_horizon') ? 1.6 : 1.0;
  const pendingQuantumCores = canPrestige
    ? Math.max(
        1,
        Math.floor(
          Math.pow(Math.max(1, state.runMoneyEarned / 1e11), 0.3) *
            sk.coreBonusMult *
            horizon,
        ),
      )
    : 0;

  const singularityProgress = Math.min(1, totalCompute / SINGULARITY_COMPUTE_REQ);
  const minAlign = Math.max(sk.minAlign, nn.includes('nn_intrinsic_align') ? 35 : 0);

  return {
    totalCompute,
    usedCompute,
    computeEfficiency,
    computeUnits: getComputeUnitsUsed(state),
    computeCap: loc.hardwareCap,
    heatGeneration,
    coolingCapacity,
    netHeatPerSec,
    heatEfficiency,
    energyUpkeepPerSec,
    salaryUpkeepPerSec,
    staffCap: loc.staffCap,
    maxTrainings,
    trainingSpeedMult,
    grossMoneyPerSec,
    netMoneyPerSec,
    dataPerSec,
    alignmentDriftPerSec,
    globalMultiplier,
    hypeActive,
    pulseActive,
    comboMultiplier,
    canPrestige,
    pendingQuantumCores,
    singularityProgress,
    promptGain,
    dataClickGain,
    autoPromptPerSec,
    perAI,
    hallucinatingCount,
    minAlign,
  };
}

export function stepGame(state: GameState, dtSeconds: number, now = Date.now()): GameState {
  const dt = Math.min(Math.max(dtSeconds, 0), 5);
  if (dt <= 0) return state;

  const metrics = computeDerivedMetrics(state, now);
  const sk = getSkillEffects(state);

  let nextMoney = state.money + metrics.netMoneyPerSec * dt;
  if (nextMoney < 0) nextMoney = 0;

  const earnedMoney = Math.max(0, metrics.grossMoneyPerSec * dt);
  let nextData = state.data + metrics.dataPerSec * dt;
  let earnedData = metrics.dataPerSec * dt;

  // Auto prompts
  let autoPromptAcc = state.autoPromptAcc + metrics.autoPromptPerSec * dt;
  let autoMoney = 0;
  if (autoPromptAcc >= 1) {
    const prompts = Math.floor(autoPromptAcc);
    autoPromptAcc -= prompts;
    autoMoney = prompts * metrics.promptGain;
    nextMoney += autoMoney;
  }

  // Heat & throttling
  let nextHeat = Math.min(100, Math.max(12, state.heat + metrics.netHeatPerSec * dt * 0.45));
  let nextThrottled = state.throttled;
  let logs = state.logs;
  if (!nextThrottled && nextHeat >= 99) {
    nextThrottled = true;
    logs = pushLog(state, 'Térmico', 'Superaquecimento! Thermal Throttling ativado.', 'error', now);
  } else if (nextThrottled && nextHeat <= 70) {
    nextThrottled = false;
    logs = pushLog(state, 'Térmico', 'Temperatura estabilizada.', 'success', now);
  }

  // Alignment
  const nextAlignment = Math.min(
    100,
    Math.max(metrics.minAlign, state.alignment + metrics.alignmentDriftPerSec * dt),
  );

  // Hype
  let hypeMultiplier = state.hypeMultiplier;
  let hypeUntil = state.hypeUntil;
  if (hypeUntil > 0 && now >= hypeUntil) {
    hypeMultiplier = 1;
    hypeUntil = 0;
  }

  // AIs: auto-reboot, hallucination, totalGenerated
  const nextAIs = { ...state.ais };
  const autoMaintain = state.researched.includes('res_auto_maint') || sk.autoReboot;
  const rlhfMult = state.researched.includes('res_rlhf') ? 0.6 : 1;

  for (const id of AI_TYPE_ORDER) {
    const ai = nextAIs[id];
    if (!ai?.unlocked) continue;
    let updated = ai;

    if (ai.hallucinatingUntil > 0 && ai.hallucinatingUntil <= now) {
      updated = { ...updated, hallucinatingUntil: 0 };
    }
    if (ai.rebootingUntil > 0 && ai.rebootingUntil <= now) {
      updated = { ...updated, rebootingUntil: 0 };
    }

    if (
      updated.enabled &&
      updated.hallucinatingUntil === 0 &&
      updated.rebootingUntil === 0 &&
      nextAlignment < 65
    ) {
      const chance =
        ((65 - nextAlignment) / 65) * 0.008 * dt * rlhfMult * sk.hallChanceMult;
      if (Math.random() < chance) {
        if (autoMaintain) {
          updated = { ...updated, rebootingUntil: now + 3_000 };
          logs = pushLog(
            { ...state, logs },
            AI_TYPES[id].codename,
            'Alucinação detectada e reiniciada automaticamente.',
            'warn',
            now,
          );
        } else {
          updated = { ...updated, hallucinatingUntil: now + 20_000 };
          logs = pushLog(
            { ...state, logs },
            AI_TYPES[id].codename,
            'Entrou em alucinação! Reinicie no painel de IAs.',
            'error',
            now,
          );
        }
      }
    }

    const gen = metrics.perAI[id].money * dt;
    if (gen > 0) {
      updated = { ...updated, totalGenerated: updated.totalGenerated + gen };
    }
    nextAIs[id] = updated;
  }

  // Creative hype pulse
  let nextCreativePulseAt = state.nextCreativePulseAt;
  if (nextAIs.creative?.unlocked && nextAIs.creative.enabled && now >= nextCreativePulseAt) {
    nextCreativePulseAt = now + 26_000;
    if (Math.random() < 0.35) {
      hypeMultiplier = 1.6 + sk.hypeAdd;
      hypeUntil = now + 15_000;
      logs = pushLog(
        { ...state, logs },
        'MuseGen',
        `Campanha viral! Hype ${hypeMultiplier.toFixed(1)}x por 15s!`,
        'success',
        now,
      );
    }
  }

  // Architect auto-leveling
  let architectAcc = state.architectAcc;
  if (nextAIs.architect?.unlocked && nextAIs.architect.enabled) {
    const omegaMult = state.neuralNodes.includes('nn_omega_mind') ? 2 : 1;
    architectAcc += dt * sk.autoLevelMult * omegaMult * 0.08;
    if (architectAcc >= 1) {
      architectAcc -= 1;
      // Pick cheapest unlocked AI (except architect itself) that we can afford
      let bestId: AITypeId | null = null;
      let bestCost = Infinity;
      for (const id of AI_TYPE_ORDER) {
        if (id === 'architect' || !nextAIs[id].unlocked) continue;
        const c = getAILevelCost(id, nextAIs[id].level, state.neuralNodes);
        if (nextMoney >= c.money && nextData >= c.data && c.money < bestCost) {
          bestCost = c.money;
          bestId = id;
        }
      }
      if (bestId) {
        const c = getAILevelCost(bestId, nextAIs[bestId].level, state.neuralNodes);
        nextMoney -= c.money;
        nextData -= c.data;
        nextAIs[bestId] = { ...nextAIs[bestId], level: nextAIs[bestId].level + 1 };
      }
    }
  }

  // Funny logs
  let nextLogAt = state.nextLogAt;
  if (now >= nextLogAt) {
    nextLogAt = now + 18_000 + Math.random() * 14_000;
    const pool = FUNNY_LOGS.filter((l) => locationReached(state.location, l.minLoc));
    if (pool.length > 0) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      logs = pushLog({ ...state, logs }, pick.source, pick.text, pick.type, now);
    }
  }

  // Events (enabled from quarto onwards for more active gameplay)
  let activeEvent = state.activeEvent;
  let nextEventAt = state.nextEventAt;
  if (activeEvent && now >= activeEvent.expiresAt) {
    activeEvent = null;
  }
  if (!activeEvent && now >= nextEventAt) {
    nextEventAt = now + 35_000 + Math.random() * 20_000;
    activeEvent = generateEvent(state, nextMoney, now);
  }

  // Scenario Drops (clickable packets/bugs/viral sparks)
  let activeDrop = state.activeDrop ?? null;
  let nextDropAt = state.nextDropAt ?? now + 15_000;
  if (activeDrop && now >= activeDrop.expiresAt) {
    activeDrop = null;
  }
  if (!activeDrop && now >= nextDropAt) {
    nextDropAt = now + 18_000 + Math.random() * 12_000;
    const roll = Math.random();
    const kind: ScenarioDrop['kind'] =
      roll < 0.45 ? 'data_packet' : roll < 0.8 ? 'bug_fix' : 'viral_spark';
    const label =
      kind === 'data_packet'
        ? 'Pacote Dourado'
        : kind === 'bug_fix'
          ? 'Bug Crítico'
          : 'Faísca Viral';
    activeDrop = {
      id: makeId('drop'),
      kind,
      label,
      x: 22 + Math.floor(Math.random() * 56),
      y: 26 + Math.floor(Math.random() * 40),
      expiresAt: now + 13_000,
    };
  }

  // Combo decay
  let comboCount = state.comboCount ?? 0;
  let comboUntil = state.comboUntil ?? 0;
  if (comboUntil > 0 && now >= comboUntil) {
    comboCount = 0;
    comboUntil = 0;
  }

  // Contract streak progress
  const contracts = (state.contracts ?? createInitialContracts()).map((c) => {
    if (c.progress >= c.target) return c;
    if (c.kind === 'cool_streak' && nextHeat < 65) {
      return { ...c, progress: Math.min(c.target, c.progress + dt) };
    }
    if (c.kind === 'align_streak' && nextAlignment >= 85) {
      return { ...c, progress: Math.min(c.target, c.progress + dt) };
    }
    return c;
  });

  // Active AI Training sessions ("Estudar") + Training Errors + QA auto-fix
  const ERROR_LABELS = ['Bug de Peso', 'Overfitting', 'Viés', 'Gradiente'];
  const qaCount = (state.staff ?? []).filter((s) => s.roleId === 'qa_reviewer').length;
  let qaFixAcc = (state.qaFixAcc ?? 0) + dt * qaCount * 0.32;
  const nextTrainings: TrainingSession[] = [];

  for (const t of state.trainings ?? []) {
    let errors = t.errors;
    let nextErrorIn = t.nextErrorIn - dt;
    let errorsFixed = t.errorsFixed;
    let progress = t.progress;

    if (nextErrorIn <= 0 && errors.length < 4) {
      nextErrorIn = 4.5 + Math.random() * 3.5;
      errors = [
        ...errors,
        {
          id: makeId('err'),
          label: ERROR_LABELS[Math.floor(Math.random() * ERROR_LABELS.length)],
          x: 34 + Math.floor(Math.random() * 32),
          y: 34 + Math.floor(Math.random() * 26),
        },
      ];
    }

    // QA Reviewer automatically fixes an error
    if (qaFixAcc >= 1 && errors.length > 0) {
      qaFixAcc -= 1;
      errors = errors.slice(1);
      errorsFixed += 1;
      progress = Math.min(100, progress + 5);
    }

    const errorPenalty = Math.max(0.25, 1 - errors.length * 0.2);
    const rate = (100 / Math.max(5, t.durationSec)) * metrics.trainingSpeedMult * errorPenalty;
    progress += rate * dt;

    if (progress >= 100) {
      const targetAI = nextAIs[t.aiId];
      if (targetAI?.unlocked) {
        nextAIs[t.aiId] = { ...targetAI, level: targetAI.level + 1 };
        logs = pushLog(
          { ...state, logs },
          AI_TYPES[t.aiId].codename,
          `Estudo concluído! Subiu para Nível ${targetAI.level + 1} (${errorsFixed} erros corrigidos).`,
          'success',
          now,
        );
      }
    } else {
      nextTrainings.push({ ...t, progress, errors, nextErrorIn, errorsFixed });
    }
  }
  if (qaFixAcc > 2) qaFixAcc = 2;

  // Hacker Attack minigame trigger (after at least 1 AI is unlocked, every 8-12 min)
  let activeHackerAttack = state.activeHackerAttack ?? null;
  let nextHackerAttackAt = state.nextHackerAttackAt ?? now + 420_000;
  const hasAnyAI = AI_TYPE_ORDER.some((id) => nextAIs[id]?.unlocked);

  if (!activeHackerAttack && !activeEvent && hasAnyAI && now >= nextHackerAttackAt) {
    nextHackerAttackAt = now + 480_000 + Math.random() * 240_000;
    activeHackerAttack = createHackerAttack(state, now);
    logs = pushLog(
      { ...state, logs },
      'Segurança',
      'ALERTA! Ataque Hacker em andamento! Contenha a invasão no terminal!',
      'error',
      now,
    );
  }

  let nextState: GameState = {
    ...state,
    money: nextMoney,
    totalMoneyEarned: state.totalMoneyEarned + earnedMoney + autoMoney,
    runMoneyEarned: state.runMoneyEarned + earnedMoney + autoMoney,
    data: nextData,
    totalDataEarned: state.totalDataEarned + earnedData,
    heat: nextHeat,
    throttled: nextThrottled,
    alignment: nextAlignment,
    hypeMultiplier,
    hypeUntil,
    ais: nextAIs,
    autoPromptAcc,
    playTime: state.playTime + dt,
    runTime: state.runTime + dt,
    comboCount,
    comboUntil,
    activeDrop,
    nextDropAt,
    contracts,
    activeHackerAttack,
    nextHackerAttackAt,
    trainings: nextTrainings,
    qaFixAcc,
    architectAcc,
    activeEvent,
    nextEventAt,
    nextLogAt,
    nextCreativePulseAt,
    logs,
    lastTickAt: now,
  };

  if (nextState.activeHackerAttack && now >= nextState.activeHackerAttack.expiresAt) {
    nextState = resolveHackerAttack(nextState, false, now);
  }

  return nextState;
}

function generateEvent(state: GameState, money: number, now: number): ActiveEvent {
  const sk = getSkillEffects(state);
  const roll = Math.random();
  if (roll < 0.35 && state.ais.trader?.unlocked && !sk.traderSafe) {
    const loss = Math.round(money * 0.15);
    return {
      id: makeId('evt'),
      templateId: 'flash_crash',
      title: 'Flash Crash no Mercado',
      description: 'AlphaQuant detectou volatilidade extrema nas bolsas.',
      severity: 'danger',
      expiresAt: now + 22_000,
      choices: [
        { id: 'hedge', label: 'Pagar Hedge', hint: `-${formatMoney(loss)} evita perdas`, moneyCost: loss },
        { id: 'hold', label: 'Segurar Posição', hint: '50%: +25% dinheiro ou -12% Alinhamento' },
      ],
    };
  }
  if (roll < 0.7) {
    return {
      id: makeId('evt'),
      templateId: 'client_rush',
      title: 'Pico de Clientes Corporativos',
      description: 'Uma empresa quer usar sua API em horário de pico.',
      severity: 'opportunity',
      expiresAt: now + 22_000,
      choices: [
        { id: 'accept', label: 'Aceitar Contrato', hint: '+Hype 1.5x por 15s, +12% Calor' },
        { id: 'decline', label: 'Recusar', hint: 'Mantém temperatura segura' },
      ],
    };
  }
  return {
    id: makeId('evt'),
    templateId: 'audit',
    title: 'Auditoria de Segurança',
    description: 'Reguladores pedem transparência nos pesos dos modelos.',
    severity: 'warning',
    expiresAt: now + 22_000,
    choices: [
      { id: 'open', label: 'Publicar Relatório', hint: '+10% Alinhamento' },
      { id: 'ignore', label: 'Adiar', hint: '-8% Alinhamento' },
    ],
  };
}

export function resolveActiveEvent(state: GameState, choiceId: string, now = Date.now()): GameState {
  const evt = state.activeEvent;
  if (!evt) return state;
  const choice = evt.choices.find((c) => c.id === choiceId);
  if (!choice) return state;
  if (choice.moneyCost && state.money < choice.moneyCost) return state;

  let money = state.money - (choice.moneyCost ?? 0);
  let heat = state.heat;
  let alignment = state.alignment;
  let hypeMultiplier = state.hypeMultiplier;
  let hypeUntil = state.hypeUntil;
  let msg = 'Evento resolvido.';

  if (evt.templateId === 'flash_crash' && choiceId === 'hold') {
    if (Math.random() < 0.5) {
      const gain = Math.round(Math.max(1000, money * 0.25));
      money += gain;
      msg = `Arbitragem bem-sucedida! +${formatMoney(gain)}.`;
    } else {
      alignment = Math.max(0, alignment - 12);
      msg = 'Prejuízo reputacional! -12% Alinhamento.';
    }
  } else if (evt.templateId === 'client_rush' && choiceId === 'accept') {
    hypeMultiplier = Math.max(hypeMultiplier, 1.5);
    hypeUntil = now + 15_000;
    heat = Math.min(100, heat + 12);
    msg = 'Contrato aceito! Hype 1.5x ativo.';
  } else if (evt.templateId === 'audit') {
    if (choiceId === 'open') {
      alignment = Math.min(100, alignment + 10);
      msg = 'Auditoria aprovada! +10% Alinhamento.';
    } else {
      alignment = Math.max(0, alignment - 8);
      msg = 'Auditoria adiada. -8% Alinhamento.';
    }
  }

  return {
    ...state,
    money,
    heat,
    alignment,
    hypeMultiplier,
    hypeUntil,
    activeEvent: null,
    logs: pushLog(state, 'Evento', msg, 'info', now),
  };
}

function bumpContracts(contracts: Contract[], kind: ContractKind, amount = 1): Contract[] {
  return contracts.map((c) =>
    c.kind === kind && c.progress < c.target
      ? { ...c, progress: Math.min(c.target, c.progress + amount) }
      : c,
  );
}

export function runManualPrompt(state: GameState, now = Date.now()): GameState {
  const metrics = computeDerivedMetrics(state, now);
  const nextCombo = Math.min(25, (state.comboUntil > now ? state.comboCount : 0) + 1);
  return {
    ...state,
    money: state.money + metrics.promptGain,
    totalMoneyEarned: state.totalMoneyEarned + metrics.promptGain,
    runMoneyEarned: state.runMoneyEarned + metrics.promptGain,
    heat: Math.min(100, state.heat + 0.6),
    manualClicks: state.manualClicks + 1,
    comboCount: nextCombo,
    comboUntil: now + 6_000,
    contracts: bumpContracts(state.contracts ?? [], 'manual_prompts', 1),
  };
}

export function collectManualData(state: GameState, now = Date.now()): GameState {
  const metrics = computeDerivedMetrics(state, now);
  const nextCombo = Math.min(25, (state.comboUntil > now ? state.comboCount : 0) + 1);
  return {
    ...state,
    data: state.data + metrics.dataClickGain,
    totalDataEarned: state.totalDataEarned + metrics.dataClickGain,
    manualClicks: state.manualClicks + 1,
    comboCount: nextCombo,
    comboUntil: now + 6_000,
    contracts: bumpContracts(state.contracts ?? [], 'manual_data', 1),
  };
}

export function triggerComputePulse(state: GameState, now = Date.now()): GameState {
  if ((state.pulseCooldownUntil ?? 0) > now) return state;
  return {
    ...state,
    pulseUntil: now + 10_000,
    pulseCooldownUntil: now + 45_000,
    logs: pushLog(state, 'Pulso', 'Pulso de Compute ativo! 2x produção por 10s (+35% calor).', 'success', now),
  };
}

export function collectScenarioDrop(state: GameState, now = Date.now()): {
  state: GameState;
  rewardText: string;
} {
  const drop = state.activeDrop;
  if (!drop) return { state, rewardText: '' };

  const metrics = computeDerivedMetrics(state, now);
  let money = state.money;
  let data = state.data;
  let alignment = state.alignment;
  let hypeMultiplier = state.hypeMultiplier;
  let hypeUntil = state.hypeUntil;
  let rewardText = '';

  if (drop.kind === 'data_packet') {
    const mGain = Math.max(25, Math.round(metrics.grossMoneyPerSec * 25 + metrics.promptGain * 12));
    const dGain = Math.max(3, Number((metrics.dataPerSec * 20 + metrics.dataClickGain * 8).toFixed(1)));
    money += mGain;
    data += dGain;
    rewardText = `+${formatMoney(mGain)} e +${formatData(dGain)}`;
  } else if (drop.kind === 'bug_fix') {
    const mGain = Math.max(30, Math.round(metrics.grossMoneyPerSec * 30 + metrics.promptGain * 10));
    money += mGain;
    alignment = Math.min(100, alignment + 8);
    rewardText = `Bug corrigido! +${formatMoney(mGain)} e +8% Alinh.`;
  } else {
    hypeMultiplier = Math.max(hypeMultiplier, 1.6);
    hypeUntil = Math.max(hypeUntil, now + 14_000);
    rewardText = 'Faísca Viral! Hype 1.6x por 14s';
  }

  return {
    state: {
      ...state,
      money,
      totalMoneyEarned: state.totalMoneyEarned + Math.max(0, money - state.money),
      runMoneyEarned: state.runMoneyEarned + Math.max(0, money - state.money),
      data,
      totalDataEarned: state.totalDataEarned + Math.max(0, data - state.data),
      alignment,
      hypeMultiplier,
      hypeUntil,
      activeDrop: null,
      contracts: bumpContracts(state.contracts ?? [], 'catch_drops', 1),
      logs: pushLog(state, drop.label, rewardText, 'success', now),
    },
    rewardText,
  };
}

export function getContractReward(
  contract: Contract,
  metrics: DerivedMetrics,
): { money: number; data: number; hypeSec: number } {
  if (contract.rewardType === 'money') {
    const money = Math.max(
      40,
      Math.round(metrics.grossMoneyPerSec * contract.rewardSeconds + metrics.promptGain * 15),
    );
    return { money, data: 0, hypeSec: 0 };
  }
  if (contract.rewardType === 'data') {
    const data = Math.max(
      5,
      Number((metrics.dataPerSec * contract.rewardSeconds + metrics.dataClickGain * 12).toFixed(1)),
    );
    return { money: 0, data, hypeSec: 0 };
  }
  return { money: 0, data: 0, hypeSec: contract.rewardSeconds };
}

export function claimContract(state: GameState, contractId: string, now = Date.now()): GameState {
  const list = state.contracts ?? [];
  const ct = list.find((c) => c.id === contractId);
  if (!ct || ct.progress < ct.target) return state;

  const metrics = computeDerivedMetrics(state, now);
  const rew = getContractReward(ct, metrics);
  const otherKinds = list.filter((c) => c.id !== contractId).map((c) => c.kind);
  const replacement = createContract([...otherKinds, ct.kind]);
  const nextContracts = list.map((c) => (c.id === contractId ? replacement : c));

  let hypeMultiplier = state.hypeMultiplier;
  let hypeUntil = state.hypeUntil;
  let msg = '';
  if (rew.money > 0) msg = `Contrato concluído! +${formatMoney(rew.money)}`;
  else if (rew.data > 0) msg = `Contrato concluído! +${formatData(rew.data)}`;
  else {
    hypeMultiplier = Math.max(hypeMultiplier, 1.8);
    hypeUntil = Math.max(hypeUntil, now + rew.hypeSec * 1000);
    msg = `Contrato concluído! Hype 1.8x por ${rew.hypeSec}s`;
  }

  return {
    ...state,
    money: state.money + rew.money,
    totalMoneyEarned: state.totalMoneyEarned + rew.money,
    runMoneyEarned: state.runMoneyEarned + rew.money,
    data: state.data + rew.data,
    totalDataEarned: state.totalDataEarned + rew.data,
    hypeMultiplier,
    hypeUntil,
    contracts: nextContracts,
    contractsCompleted: (state.contractsCompleted ?? 0) + 1,
    logs: pushLog(state, 'Contrato', msg, 'success', now),
  };
}

export function dissipateHeatManual(state: GameState): GameState {
  return { ...state, heat: Math.max(12, state.heat - 8) };
}

export function stabilizeAlignmentManual(state: GameState): GameState {
  return { ...state, alignment: Math.min(100, state.alignment + 6) };
}

export function buyHardware(state: GameState, hwId: string): GameState {
  const def = HARDWARE_DEFS.find((h) => h.id === hwId);
  if (!def) return state;
  if (!locationReached(state.location, def.location)) return state;
  if (def.requiredResearch && !state.researched.includes(def.requiredResearch)) return state;
  const count = state.hardware[hwId] ?? 0;
  if (def.computeAdd > 0 && getComputeUnitsUsed(state) >= LOCATIONS[state.location].hardwareCap) {
    return state;
  }
  const cost = getHardwareCost(def, count);
  if (state.money < cost) return state;
  return {
    ...state,
    money: state.money - cost,
    hardware: { ...state.hardware, [hwId]: count + 1 },
  };
}

export function sellHardware(state: GameState, hwId: string): GameState {
  const def = HARDWARE_DEFS.find((h) => h.id === hwId);
  if (!def) return state;
  const count = state.hardware[hwId] ?? 0;
  if (count <= 0) return state;
  const refund = getHardwareSellValue(def, count);
  return {
    ...state,
    money: state.money + refund,
    hardware: { ...state.hardware, [hwId]: count - 1 },
  };
}

export function unlockAI(state: GameState, typeId: AITypeId, now = Date.now()): GameState {
  const def = AI_TYPES[typeId];
  const ai = state.ais[typeId];
  if (!ai || ai.unlocked) return state;
  if (!locationReached(state.location, def.location)) return state;
  if (def.requiredResearch && !state.researched.includes(def.requiredResearch)) return state;
  if (state.money < def.unlockMoney || state.data < def.unlockData) return state;

  return {
    ...state,
    money: state.money - def.unlockMoney,
    data: state.data - def.unlockData,
    ais: {
      ...state.ais,
      [typeId]: { ...ai, unlocked: true },
    },
    logs: pushLog(state, def.codename, `${def.name} online!`, 'success', now),
  };
}

export function upgradeAI(state: GameState, typeId: AITypeId): GameState {
  const ai = state.ais[typeId];
  if (!ai?.unlocked) return state;
  const cost = getAILevelCost(typeId, ai.level, state.neuralNodes);
  if (state.money < cost.money || state.data < cost.data) return state;
  return {
    ...state,
    money: state.money - cost.money,
    data: state.data - cost.data,
    ais: {
      ...state.ais,
      [typeId]: { ...ai, level: ai.level + 1 },
    },
  };
}

export function canUnlockAISkill(state: GameState, typeId: AITypeId, skillId: string): boolean {
  const ai = state.ais[typeId];
  if (!ai?.unlocked || ai.skills.includes(skillId)) return false;
  const node = AI_TYPES[typeId].skills.find((s) => s.id === skillId);
  if (!node) return false;
  if (ai.level < SKILL_MIN_LEVEL[node.tier]) return false;
  if (!node.requires.every((r) => ai.skills.includes(r))) return false;
  const cost = getSkillCost(typeId, node, state.neuralNodes);
  return state.money >= cost.money && state.data >= cost.data;
}

export function unlockAISkill(
  state: GameState,
  typeId: AITypeId,
  skillId: string,
  now = Date.now(),
): GameState {
  if (!canUnlockAISkill(state, typeId, skillId)) return state;
  const node = AI_TYPES[typeId].skills.find((s) => s.id === skillId)!;
  const cost = getSkillCost(typeId, node, state.neuralNodes);
  const ai = state.ais[typeId];
  return {
    ...state,
    money: state.money - cost.money,
    data: state.data - cost.data,
    ais: {
      ...state.ais,
      [typeId]: { ...ai, skills: [...ai.skills, skillId] },
    },
    logs: pushLog(state, AI_TYPES[typeId].codename, `Habilidade adquirida: ${node.name}.`, 'success', now),
  };
}

export function toggleAIEnabled(state: GameState, typeId: AITypeId): GameState {
  const ai = state.ais[typeId];
  if (!ai?.unlocked) return state;
  return {
    ...state,
    ais: { ...state.ais, [typeId]: { ...ai, enabled: !ai.enabled } },
  };
}

export function toggleAIOverclock(state: GameState, typeId: AITypeId): GameState {
  if (!hasFeature(state, 'overclock')) return state;
  const ai = state.ais[typeId];
  if (!ai?.unlocked) return state;
  return {
    ...state,
    ais: { ...state.ais, [typeId]: { ...ai, overclocked: !ai.overclocked } },
  };
}

export function rebootAI(state: GameState, typeId: AITypeId, now = Date.now()): GameState {
  const ai = state.ais[typeId];
  if (!ai?.unlocked) return state;
  return {
    ...state,
    ais: {
      ...state.ais,
      [typeId]: { ...ai, hallucinatingUntil: 0, rebootingUntil: now + 3_000 },
    },
  };
}

export function buyResearch(state: GameState, researchId: string, now = Date.now()): GameState {
  if (!hasFeature(state, 'research')) return state;
  if (state.researched.includes(researchId)) return state;
  const def = RESEARCH_DEFS.find((r) => r.id === researchId);
  if (!def) return state;
  if (!locationReached(state.location, def.location)) return state;
  if (def.requires && !def.requires.every((r) => state.researched.includes(r))) return state;
  if (state.money < def.moneyCost || state.data < def.dataCost) return state;

  return {
    ...state,
    money: state.money - def.moneyCost,
    data: state.data - def.dataCost,
    researched: [...state.researched, researchId],
    logs: pushLog(state, 'Pesquisa', `Concluída: ${def.name}.`, 'success', now),
  };
}

export function buyLocation(state: GameState, targetLoc: LocationId, now = Date.now()): GameState {
  const curIdx = locationIndex(state.location);
  const tgtIdx = locationIndex(targetLoc);
  if (tgtIdx !== curIdx + 1) return state;
  const def = LOCATIONS[targetLoc];
  if (state.money < def.moneyCost || state.data < def.dataCost) return state;

  return {
    ...state,
    money: state.money - def.moneyCost,
    data: state.data - def.dataCost,
    location: targetLoc,
    logs: pushLog(
      state,
      'Expansão',
      `Mudança concluída para ${def.name}! Novas funcionalidades liberadas.`,
      'singularity',
      now,
    ),
  };
}

export function canUnlockNeuralNode(state: GameState, nodeId: string): boolean {
  if (state.neuralNodes.includes(nodeId)) return false;
  const node = NEURAL_NODES.find((n) => n.id === nodeId);
  if (!node) return false;
  if (state.quantumCores < node.cost) return false;
  return node.requires.every((req) => state.neuralNodes.includes(req));
}

export function unlockNeuralNode(state: GameState, nodeId: string): GameState {
  if (!canUnlockNeuralNode(state, nodeId)) return state;
  const node = NEURAL_NODES.find((n) => n.id === nodeId)!;
  return {
    ...state,
    quantumCores: state.quantumCores - node.cost,
    neuralNodes: [...state.neuralNodes, nodeId],
  };
}

export function triggerSingularity(state: GameState, now = Date.now()): GameState {
  const metrics = computeDerivedMetrics(state, now);
  if (!metrics.canPrestige) return state;
  const nextCores = state.quantumCores + metrics.pendingQuantumCores;
  const fresh = createInitialState({
    quantumCores: nextCores,
    totalQuantumCoresEarned: state.totalQuantumCoresEarned + metrics.pendingQuantumCores,
    singularities: state.singularities + 1,
    neuralNodes: state.neuralNodes,
  });
  fresh.logs = pushLog(
    fresh,
    'Singularidade',
    `Ciclo #${fresh.singularities} iniciado com +${metrics.pendingQuantumCores} Núcleos Quânticos!`,
    'singularity',
    now,
  );
  return fresh;
}

export function resolveHackerAttack(
  state: GameState,
  success: boolean,
  now = Date.now(),
): GameState {
  if (!state.activeHackerAttack) return state;
  const metrics = computeDerivedMetrics(state, now);

  if (success) {
    const rewardMoney = Math.max(
      50,
      Math.round(metrics.grossMoneyPerSec * 20 + metrics.promptGain * 10),
    );
    return {
      ...state,
      money: state.money + rewardMoney,
      totalMoneyEarned: state.totalMoneyEarned + rewardMoney,
      runMoneyEarned: state.runMoneyEarned + rewardMoney,
      alignment: Math.min(100, state.alignment + 5),
      activeHackerAttack: null,
      logs: pushLog(
        state,
        'Segurança',
        `Ataque Hacker neutralizado! +${formatMoney(rewardMoney)} e +5% Alinhamento.`,
        'success',
        now,
      ),
    };
  }

  // Failure penalties: +30% heat, -25% alignment, 1..3 random AIs -20% output for 2m (1m30s with Guardian)
  const nextHeat = Math.min(100, state.heat + 30);
  const nextAlign = Math.max(metrics.minAlign, state.alignment - 25);
  const guardianActive = Boolean(state.ais.guardian?.unlocked && state.ais.guardian.enabled);
  const durationMs = guardianActive ? 90_000 : 120_000;
  const durationLabel = guardianActive ? '1m30s (IA Guardiã)' : '2m';

  const unlockedIds = AI_TYPE_ORDER.filter((id) => state.ais[id]?.unlocked);
  const shuffled = [...unlockedIds].sort(() => Math.random() - 0.5);
  const targetCount = Math.min(unlockedIds.length, 1 + Math.floor(Math.random() * 3));
  const picked = shuffled.slice(0, targetCount);

  const nextAIs = { ...state.ais };
  for (const id of picked) {
    nextAIs[id] = {
      ...nextAIs[id],
      hackedUntil: Math.max(nextAIs[id].hackedUntil ?? 0, now + durationMs),
    };
  }

  const names = picked.map((id) => AI_TYPES[id].codename).join(', ');
  const detail =
    picked.length > 0
      ? ` IAs afetadas (-20% por ${durationLabel}): ${names}.`
      : '';

  return {
    ...state,
    heat: nextHeat,
    alignment: nextAlign,
    ais: nextAIs,
    activeHackerAttack: null,
    logs: pushLog(
      state,
      'Segurança',
      `Invasão concluída! +30°C Calor, -25% Alinhamento.${detail}`,
      'error',
      now,
    ),
  };
}

const STAFF_FIRST_NAMES = [
  'Ana', 'Lucas', 'Marina', 'Rafael', 'Camila', 'Diego', 'Beatriz', 'Thiago',
  'Júlia', 'Gabriel', 'Letícia', 'Bruno', 'Helena', 'Felipe', 'Sofia', 'Pedro',
];

export function getTrainingCost(
  state: GameState,
  typeId: AITypeId,
): { money: number; data: number; durationSec: number } {
  const ai = state.ais[typeId];
  const base = getAILevelCost(typeId, ai.level, state.neuralNodes);
  const dsCount = (state.staff ?? []).filter((s) => s.roleId === 'data_scientist').length;
  const dataDiscount = Math.pow(0.85, dsCount);
  return {
    money: base.money,
    data: Math.max(1, Math.round(base.data * dataDiscount)),
    durationSec: Math.min(42, 12 + ai.level * 2),
  };
}

export function startAITraining(state: GameState, typeId: AITypeId, now = Date.now()): GameState {
  const ai = state.ais[typeId];
  if (!ai?.unlocked) return state;
  const trainings = state.trainings ?? [];
  if (trainings.some((t) => t.aiId === typeId)) return state;
  const metrics = computeDerivedMetrics(state, now);
  if (trainings.length >= metrics.maxTrainings) return state;

  const cost = getTrainingCost(state, typeId);
  if (state.money < cost.money || state.data < cost.data) return state;

  const session: TrainingSession = {
    aiId: typeId,
    targetLevel: ai.level + 1,
    progress: 0,
    durationSec: cost.durationSec,
    errors: [],
    nextErrorIn: 3.2,
    errorsFixed: 0,
    startedAt: now,
  };

  return {
    ...state,
    money: state.money - cost.money,
    data: state.data - cost.data,
    trainings: [...trainings, session],
    logs: pushLog(
      state,
      AI_TYPES[typeId].codename,
      `Iniciou estudo para Nível ${ai.level + 1}! Corrija os erros que surgirem.`,
      'info',
      now,
    ),
  };
}

export function fixTrainingError(
  state: GameState,
  aiId: AITypeId,
  errorId: string,
): GameState {
  const trainings = state.trainings ?? [];
  const next = trainings.map((t) => {
    if (t.aiId !== aiId) return t;
    const exists = t.errors.some((e) => e.id === errorId);
    if (!exists) return t;
    return {
      ...t,
      errors: t.errors.filter((e) => e.id !== errorId),
      errorsFixed: t.errorsFixed + 1,
      progress: Math.min(100, t.progress + 7),
    };
  });
  return { ...state, trainings: next };
}

export function hireStaff(state: GameState, roleId: StaffRoleId, now = Date.now()): GameState {
  const def = STAFF_DEFS[roleId];
  if (!def) return state;
  if (!locationReached(state.location, def.location)) return state;
  const staff = state.staff ?? [];
  const cap = LOCATIONS[state.location].staffCap;
  if (staff.length >= cap) return state;
  if (state.money < def.hireCost) return state;

  const usedNames = new Set(staff.map((s) => s.name));
  const pool = STAFF_FIRST_NAMES.filter((n) => !usedNames.has(n));
  const name =
    pool.length > 0
      ? pool[Math.floor(Math.random() * pool.length)]
      : `${STAFF_FIRST_NAMES[staff.length % STAFF_FIRST_NAMES.length]} #${staff.length + 1}`;

  const member: StaffMember = {
    id: makeId('stf'),
    roleId,
    name,
    hiredAt: now,
  };

  return {
    ...state,
    money: state.money - def.hireCost,
    staff: [...staff, member],
    logs: pushLog(
      state,
      'Equipe',
      `${name} (${def.name}) contratado! Sentou na cadeira #${staff.length + 1}.`,
      'success',
      now,
    ),
  };
}

export function fireStaff(state: GameState, staffId: string, now = Date.now()): GameState {
  const staff = state.staff ?? [];
  const target = staff.find((s) => s.id === staffId);
  if (!target) return state;
  return {
    ...state,
    staff: staff.filter((s) => s.id !== staffId),
    logs: pushLog(state, 'Equipe', `${target.name} desligado da equipe.`, 'warn', now),
  };
}

export function saveGameToStorage(state: GameState): void {
  try {
    const payload = { ...state, lastSavedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function loadGameFromStorage(): { state: GameState; offline: OfflineReport | null } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: createInitialState(), offline: null };
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.ais || !parsed.location) {
      return { state: createInitialState(), offline: null };
    }
    const now = Date.now();
    const hydrated: GameState = {
      ...parsed,
      comboCount: parsed.comboCount ?? 0,
      comboUntil: parsed.comboUntil ?? 0,
      pulseUntil: parsed.pulseUntil ?? 0,
      pulseCooldownUntil: parsed.pulseCooldownUntil ?? 0,
      activeDrop: parsed.activeDrop ?? null,
      nextDropAt: parsed.nextDropAt ?? now + 15_000,
      contracts:
        Array.isArray(parsed.contracts) && parsed.contracts.length === 3
          ? parsed.contracts
          : createInitialContracts(),
      contractsCompleted: parsed.contractsCompleted ?? 0,
      activeHackerAttack: parsed.activeHackerAttack ?? null,
      nextHackerAttackAt: parsed.nextHackerAttackAt ?? now + 120_000,
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      trainings: Array.isArray(parsed.trainings) ? parsed.trainings : [],
      qaFixAcc: parsed.qaFixAcc ?? 0,
    };
    const elapsed = Math.max(0, (now - (hydrated.lastSavedAt || now)) / 1000);
    if (elapsed < 15) {
      return { state: { ...hydrated, lastTickAt: now }, offline: null };
    }
    const capped = Math.min(elapsed, 8 * 3600);
    const metrics = computeDerivedMetrics(hydrated, now);
    const moneyEarned = Math.max(0, metrics.netMoneyPerSec * capped * 0.5);
    const dataEarned = Math.max(0, metrics.dataPerSec * capped * 0.5);
    return {
      state: {
        ...hydrated,
        money: hydrated.money + moneyEarned,
        totalMoneyEarned: hydrated.totalMoneyEarned + moneyEarned,
        runMoneyEarned: hydrated.runMoneyEarned + moneyEarned,
        data: hydrated.data + dataEarned,
        totalDataEarned: hydrated.totalDataEarned + dataEarned,
        lastTickAt: now,
        lastSavedAt: now,
      },
      offline: { elapsedSeconds: capped, moneyEarned, dataEarned },
    };
  } catch {
    return { state: createInitialState(), offline: null };
  }
}

export { formatData, formatMoney };
