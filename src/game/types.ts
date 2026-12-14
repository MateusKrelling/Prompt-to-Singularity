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
  | 'staff'
  | 'overclock'
  | 'energy'
  | 'neural'
  | 'singularity';

export type StaffRoleId = 'ml_engineer' | 'qa_reviewer' | 'data_scientist' | 'security_eng';

export interface StaffDef {
  id: StaffRoleId;
  name: string;
  role: string;
  description: string;
  effectSummary: string;
  hireCost: number;
  salaryPerSec: number;
  shirtColor: string;
  hairColor: string;
  location: LocationId;
}

export interface StaffMember {
  id: string;
  roleId: StaffRoleId;
  name: string;
  hiredAt: number;
}

export interface TrainingError {
  id: string;
  label: string;
  x: number; // % on scene
  y: number; // % on scene
}

export interface TrainingSession {
  aiId: AITypeId;
  targetLevel: number;
  progress: number; // 0..100
  durationSec: number;
  errors: TrainingError[];
  nextErrorIn: number; // seconds
  errorsFixed: number;
  startedAt: number;
}

export type HardwareCategory = 'compute' | 'cooling' | 'energy';

export interface LocationDef {
  id: LocationId;
  name: string;
  subtitle: string;
  moneyCost: number;
  dataCost: number;
  hardwareCap: number; // max compute hardware units
  staffCap: number; // max employees (= empty chairs in room)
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
  hackedUntil?: number;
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

export interface ScenarioDrop {
  id: string;
  kind: 'data_packet' | 'bug_fix' | 'viral_spark';
  label: string;
  x: number; // % 18..82
  y: number; // % 22..72
  expiresAt: number;
}

export type ContractKind =
  | 'manual_prompts'
  | 'manual_data'
  | 'catch_drops'
  | 'cool_streak'
  | 'align_streak';

export interface Contract {
  id: string;
  kind: ContractKind;
  title: string;
  target: number;
  progress: number;
  rewardType: 'money' | 'data' | 'hype';
  rewardSeconds: number; // scales with current production
}

export interface HackerAttack {
  id: string;
  totalCommands: number; // 10..15
  commands: string[];
  startedAt: number;
  expiresAt: number;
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

  // Active gameplay systems
  comboCount: number;
  comboUntil: number;
  pulseUntil: number;
  pulseCooldownUntil: number;
  activeDrop: ScenarioDrop | null;
  nextDropAt: number;
  contracts: Contract[];
  contractsCompleted: number;
  activeHackerAttack: HackerAttack | null;
  nextHackerAttackAt: number;
  staff: StaffMember[];
  trainings: TrainingSession[];
  qaFixAcc: number;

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
  salaryUpkeepPerSec: number;
  staffCap: number;
  maxTrainings: number;
  trainingSpeedMult: number;
  grossMoneyPerSec: number;
  netMoneyPerSec: number;
  dataPerSec: number;
  alignmentDriftPerSec: number;
  globalMultiplier: number;
  hypeActive: boolean;
  pulseActive: boolean;
  comboMultiplier: number;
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
