export type AITypeId =
  | 'assistant'
  | 'scraper'
  | 'coder'
  | 'creative'
  | 'trader'
  | 'guardian'
  | 'architect';

export type LocationId = 'quarto' | 'escritorio' | 'startup' | 'mega';

export type FeatureId =
  | 'research'
  | 'events'
  | 'overclock'
  | 'energy'
  | 'neural'
  | 'singularity';

export type HardwareCategory = 'compute' | 'cooling' | 'energy';

export interface LocationDef {
  id: LocationId;
  name: string;
  subtitle: string;
  moneyCost: number;
  dataCost: number;
  hardwareCap: number; // max compute hardware units
  baseCooling: number;
  moneyMult: number;
  features: FeatureId[];
  unlockText: string[];
  scene: string; // asset id
  coreSpot: { x: number; y: number }; // % on scene
}

export interface SkillEffect {
  output?: number; // multiplier on this AI output
  heat?: number; // multiplier on this AI heat
  compute?: number; // multiplier on this AI compute use
  align?: number; // additive drift/s
  global?: number; // additive global multiplier
  click?: number; // multiplier on manual prompts
  dataGlobal?: number; // additive data multiplier
  hype?: number; // additive hype strength
  computeGlobal?: number; // multiplier on every AI compute use
  hallChance?: number; // multiplier on hallucination chance
  autoReboot?: boolean;
  autoPrompt?: number; // prompts/s
  minAlign?: number;
  traderSafe?: boolean;
  autoLevel?: number; // multiplier on architect auto-level speed
  coreBonus?: number; // multiplier on quantum cores
}

export interface SkillNodeDef {
  id: string;
  name: string;
  description: string;
  tier: 1 | 2 | 3 | 4;
  requires: string[];
  effect: SkillEffect;
  x: number; // 0..100 tree layout
  y: number;
}

export interface AITypeDef {
  id: AITypeId;
  name: string;
  codename: string;
  role: string;
  description: string;
  accent: string;
  location: LocationId;
  unlockMoney: number;
  unlockData: number;
  baseComputeUse: number;
  baseHeatGen: number;
  baseAlignmentDrift: number;
  baseMoneyRate: number;
  baseDataRate: number;
  baseCoderBoost: number;
  requiredResearch?: string;
  skills: SkillNodeDef[];
}

export interface AIState {
  typeId: AITypeId;
  unlocked: boolean;
  level: number;
  skills: string[];
  enabled: boolean;
  overclocked: boolean;
  hallucinatingUntil: number;
  rebootingUntil: number;
  totalGenerated: number;
}

export interface HardwareDef {
  id: string;
  name: string;
  category: HardwareCategory;
  description: string;
  location: LocationId;
  baseCost: number;
  costScale: number;
  computeAdd: number;
  coolingAdd: number;
  heatGenAdd: number;
  energyCostPerSec: number;
  energyDiscount?: number;
  requiredResearch?: string;
}

export interface ResearchDef {
  id: string;
  name: string;
  description: string;
  effectText: string;
  location: LocationId;
  moneyCost: number;
  dataCost: number;
  requires?: string[];
  category: 'ai' | 'infra' | 'auto';
}

export interface ActiveEvent {
  id: string;
  templateId: string;
  title: string;
  description: string;
  severity: 'warning' | 'danger' | 'opportunity';
  expiresAt: number;
  targetAi?: AITypeId;
  choices: { id: string; label: string; hint: string; moneyCost?: number }[];
}

export interface LogEntry {
  id: string;
  timestamp: number;
  source: string;
  message: string;
  type: 'info' | 'chat' | 'warn' | 'error' | 'success' | 'singularity';
}

export interface NeuralNodeDef {
  id: string;
  name: string;
  description: string;
  effectSummary: string;
  cost: number;
  x: number;
  y: number;
  requires: string[];
  branch: 'core' | 'compute' | 'thermal' | 'alignment' | 'singularity';
}

export interface OfflineReport {
  elapsedSeconds: number;
  moneyEarned: number;
  dataEarned: number;
}

export interface GameState {
  version: number;
  money: number;
  totalMoneyEarned: number;
  runMoneyEarned: number;
  data: number;
  totalDataEarned: number;
  heat: number;
  throttled: boolean;
  alignment: number;
  hypeMultiplier: number;
  hypeUntil: number;
  clockPenaltyUntil: number;
  manualClicks: number;
  location: LocationId;
  hardware: Record<string, number>;
  ais: Record<AITypeId, AIState>;
  researched: string[];
  autoPromptAcc: number;
  playTime: number;
  runTime: number;

  quantumCores: number;
  totalQuantumCoresEarned: number;
  singularities: number;
  neuralNodes: string[];
  overdriveMode: boolean;

  activeEvent: ActiveEvent | null;
  nextEventAt: number;
  nextLogAt: number;
  nextCreativePulseAt: number;
  architectAcc: number;
  logs: LogEntry[];
  lastTickAt: number;
  lastSavedAt: number;
}

export interface PerAIMetrics {
  money: number;
  data: number;
  compute: number;
  heat: number;
  active: boolean;
}

export interface DerivedMetrics {
  totalCompute: number;
  usedCompute: number;
  computeEfficiency: number;
  computeUnits: number;
  computeCap: number;
  heatGeneration: number;
  coolingCapacity: number;
  netHeatPerSec: number;
  heatEfficiency: number;
  energyUpkeepPerSec: number;
  grossMoneyPerSec: number;
  netMoneyPerSec: number;
  dataPerSec: number;
  alignmentDriftPerSec: number;
  globalMultiplier: number;
  hypeActive: boolean;
  canPrestige: boolean;
  pendingQuantumCores: number;
  singularityProgress: number;
  promptGain: number;
  dataClickGain: number;
  autoPromptPerSec: number;
  perAI: Record<AITypeId, PerAIMetrics>;
  hallucinatingCount: number;
  minAlign: number;
}
