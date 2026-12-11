export type AITypeId =
  | 'assistant'
  | 'scraper'
  | 'coder'
  | 'creative'
  | 'trader'
  | 'guardian'
  | 'architect';

export type AITraitId =
  | 'economica'
  | 'superaquecida'
  | 'criativa'
  | 'instavel'
  | 'otimizada'
  | 'resiliente';

export type HardwareCategory = 'compute' | 'cooling' | 'energy';

export interface AITraitDef {
  id: AITraitId;
  name: string;
  description: string;
  tone: 'positive' | 'mixed' | 'risk';
  outputMult: number;
  heatMult: number;
  computeMult: number;
  alignmentMod: number; // additive per second
  hallucinationResist?: boolean;
  hypeBonus?: number;
}

export interface AITypeDef {
  id: AITypeId;
  name: string;
  role: string;
  description: string;
  accent: string;
  baseDataCost: number;
  baseMoneyCost: number;
  baseComputeUse: number; // FLOPS
  baseHeatGen: number; // heat units/s
  baseAlignmentDrift: number; // per second (negative = destabilizes, positive = stabilizes)
  baseMoneyRate: number; // $/s
  baseDataRate: number; // TB/s
  baseCoderBoost: number; // +fraction global production per level
  requiredResearch?: string;
  namePrefixes: string[];
}

export interface AIInstance {
  id: string;
  typeId: AITypeId;
  name: string;
  level: number;
  traits: AITraitId[];
  enabled: boolean;
  overclocked: boolean;
  hallucinatingUntil: number; // timestamp ms
  rebootingUntil: number; // timestamp ms
  createdAt: number;
  totalGenerated: number;
}

export interface HardwareDef {
  id: string;
  name: string;
  category: HardwareCategory;
  description: string;
  baseCost: number;
  costScale: number;
  computeAdd: number; // FLOPS
  coolingAdd: number; // heat dissipation/s
  heatGenAdd: number; // passive heat/s
  energyCostPerSec: number; // $/s upkeep
  energyDiscount?: number; // fraction reduction to total energy upkeep
  requiredResearch?: string;
}

export interface ResearchDef {
  id: string;
  name: string;
  description: string;
  effectText: string;
  moneyCost: number;
  dataCost: number;
  requires?: string[];
  category: 'ai' | 'infra' | 'auto';
}

export type EventChoiceOutcome = {
  log: string;
  logType: LogEntry['type'];
};

export interface ActiveEvent {
  id: string;
  templateId: string;
  title: string;
  description: string;
  severity: 'warning' | 'danger' | 'opportunity';
  expiresAt: number;
  targetAiId?: string;
  choices: {
    id: string;
    label: string;
    hint: string;
    moneyCost?: number;
  }[];
}

export interface LogEntry {
  id: string;
  timestamp: number;
  source: string;
  message: string;
  type: 'info' | 'chat' | 'warn' | 'error' | 'success' | 'singularity';
}

export interface TelemetryPoint {
  t: number;
  moneyPerSec: number;
  dataPerSec: number;
  heat: number;
}

export interface NeuralNodeDef {
  id: string;
  name: string;
  description: string;
  effectSummary: string;
  cost: number; // Quantum Cores
  x: number; // coordinates in tree space
  y: number;
  requires: string[];
  branch: 'core' | 'compute' | 'thermal' | 'alignment' | 'singularity';
}

export interface OfflineReport {
  elapsedSeconds: number;
  moneyEarned: number;
  dataEarned: number;
  subUpgrades: number;
}

export interface GameState {
  version: number;
  money: number;
  totalMoneyEarned: number;
  runMoneyEarned: number;
  data: number;
  totalDataEarned: number;
  heat: number; // 0..100
  throttled: boolean;
  alignment: number; // 0..100
  hypeMultiplier: number; // >= 1.0
  hypeUntil: number; // timestamp ms
  clockPenaltyUntil: number; // timestamp ms (from heat event)
  manualClicks: number;

  hardware: Record<string, number>;
  ais: AIInstance[];
  researched: string[];

  // Prestige
  quantumCores: number;
  totalQuantumCoresEarned: number;
  singularities: number;
  neuralNodes: string[];
  overdriveMode: boolean;

  // Runtime
  activeEvent: ActiveEvent | null;
  nextEventAt: number;
  nextLogAt: number;
  nextCreativePulseAt: number;
  nextArchitectPulseAt: number;
  logs: LogEntry[];
  telemetry: TelemetryPoint[];
  lastTickAt: number;
  lastSavedAt: number;
  eraIndex: number;
}

export interface DerivedMetrics {
  totalCompute: number;
  usedCompute: number;
  computeEfficiency: number; // 0..1
  heatGeneration: number;
  coolingCapacity: number;
  netHeatPerSec: number;
  heatEfficiency: number; // 0..1
  energyUpkeepPerSec: number;
  grossMoneyPerSec: number;
  netMoneyPerSec: number;
  dataPerSec: number;
  alignmentDriftPerSec: number;
  coderMultiplier: number;
  globalMultiplier: number;
  hypeActive: boolean;
  canPrestige: boolean;
  pendingQuantumCores: number;
  singularityProgress: number; // 0..1
  eraName: string;
  activeAiCount: number;
  hallucinatingCount: number;
}
