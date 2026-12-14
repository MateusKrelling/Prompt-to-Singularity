import React, { useState } from 'react';
import {
  Activity,
  Award,
  Bot,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Flame,
  FlaskConical,
  Lock,
  Network,
  Settings,
  Terminal,
  Users,
  Zap,
} from 'lucide-react';
import { RESOURCE_SPRITES } from '../game/assets';
import { AI_TYPE_ORDER, AI_TYPES, HARDWARE_DEFS, LOCATIONS, LOCATION_ORDER, RESEARCH_DEFS } from '../game/data';
import {
  canUnlockAISkill,
  getHardwareCost,
  hasFeature,
  locationIndex,
  locationReached,
} from '../game/engine';
import { formatData, formatFlops, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';

export type DrawerTab =
  | null
  | 'hardware'
  | 'ais'
  | 'staff'
  | 'research'
  | 'contracts'
  | 'locations'
  | 'logs';

interface HudProps {
  state: GameState;
  metrics: DerivedMetrics;
  activeDrawer: DrawerTab;
  onToggleDrawer: (tab: DrawerTab) => void;
  onOpenNeural: () => void;
  onOpenSettings: () => void;
  onDissipateHeat: () => void;
  onStabilizeAlign: () => void;
  onResolveEvent: (choiceId: string) => void;
  onToggleOverdrive: () => void;
  onTriggerPulse: () => void;
}

interface NextGoal {
  title: string;
  detail: string;
  progress?: number; // 0..1
  actionLabel?: string;
  actionTab?: DrawerTab;
}

function computeNextGoal(state: GameState, metrics: DerivedMetrics): NextGoal | null {
  if (!state.ais.assistant.unlocked) {
    const p = Math.min(1, Math.min(state.money / 15, state.data / 2));
    return {
      title: '1. Desbloqueie a IA Assistente',
      detail: 'Clique em PROMPT ($) e DADOS (TB) no cenário até juntar $15 e 2 TB.',
      progress: p,
      actionLabel: 'Abrir IAs',
      actionTab: 'ais',
    };
  }
  if (!state.ais.scraper.unlocked) {
    const p = Math.min(1, Math.min(state.money / 60, state.data / 5));
    return {
      title: '2. Automatize Dados (IA Mineradora)',
      detail: 'Junte $60 e 5 TB para coletar Dados automaticamente.',
      progress: p,
      actionLabel: 'Abrir IAs',
      actionTab: 'ais',
    };
  }
  if (metrics.computeEfficiency < 0.9) {
    return {
      title: 'Compute sobrecarregado!',
      detail: `Eficiência caiu para ${Math.round(metrics.computeEfficiency * 100)}%. Compre mais Hardware ou venda máquinas antigas.`,
      actionLabel: 'Abrir Hardware',
      actionTab: 'hardware',
    };
  }
  if (state.heat > 82) {
    return {
      title: 'Temperatura alta!',
      detail: 'Acima de 85°C a produção cai e aos 99°C ativa Throttling (-75%). Compre refrigeração ou clique em Dissipar Calor.',
      actionLabel: 'Abrir Hardware',
      actionTab: 'hardware',
    };
  }
  if (state.alignment < 65) {
    return {
      title: 'Risco de Alucinações',
      detail: 'Abaixo de 65% suas IAs podem travar por 20s. Clique em Calibrar Ética ou desbloqueie a IA Guardiã.',
      actionLabel: 'Abrir IAs',
      actionTab: 'ais',
    };
  }
  const nextLocId = LOCATION_ORDER[locationIndex(state.location) + 1];
  if (nextLocId) {
    const nextLoc = LOCATIONS[nextLocId];
    const p = Math.min(
      1,
      (Math.min(1, state.money / nextLoc.moneyCost) + Math.min(1, state.data / nextLoc.dataCost)) / 2,
    );
    return {
      title: `Próxima expansão: ${nextLoc.name}`,
      detail: `Meta: ${formatMoney(nextLoc.moneyCost)} + ${formatData(nextLoc.dataCost)} (libera novas funções e IAs).`,
      progress: p,
      actionLabel: 'Ver Locais',
      actionTab: 'locations',
    };
  }
  return null;
}

export const Hud: React.FC<HudProps> = ({
  state,
  metrics,
  activeDrawer,
  onToggleDrawer,
  onOpenNeural,
  onOpenSettings,
  onDissipateHeat,
  onStabilizeAlign,
  onResolveEvent,
  onToggleOverdrive,
  onTriggerPulse,
}) => {
  const [guideOpen, setGuideOpen] = useState(true);
  const loc = LOCATIONS[state.location];
  const researchUnlocked = hasFeature(state, 'research');
  const neuralUnlocked =
    hasFeature(state, 'neural') || state.singularities > 0 || state.quantumCores > 0;
  const overdriveUnlocked = state.neuralNodes.includes('nn_overdrive_mode');
  const latestLog = state.logs[0];
  const readyContracts = (state.contracts ?? []).filter((c) => c.progress >= c.target).length;
  const pulseSec = Math.max(0, Math.ceil(((state.pulseUntil ?? 0) - state.lastTickAt) / 1000));
  const pulseCdSec = Math.max(
    0,
    Math.ceil(((state.pulseCooldownUntil ?? 0) - state.lastTickAt) / 1000),
  );

  // Dock notification counters
  const hasAffordableAI = AI_TYPE_ORDER.some((id) => {
    const d = AI_TYPES[id];
    const ai = state.ais[id];
    if (!ai.unlocked) {
      const locOk = locationReached(state.location, d.location);
      const resOk = !d.requiredResearch || state.researched.includes(d.requiredResearch);
      return locOk && resOk && state.money >= d.unlockMoney && state.data >= d.unlockData;
    }
    return d.skills.some((sk) => canUnlockAISkill(state, id, sk.id));
  });

  const hasAffordableHw = HARDWARE_DEFS.some((hw) => {
    if (!locationReached(state.location, hw.location)) return false;
    if (hw.requiredResearch && !state.researched.includes(hw.requiredResearch)) return false;
    if (hw.computeAdd > 0 && metrics.computeUnits >= metrics.computeCap) return false;
    return state.money >= getHardwareCost(hw, state.hardware[hw.id] ?? 0);
  });

  const hasAffordableResearch =
    researchUnlocked &&
    RESEARCH_DEFS.some((r) => {
      if (state.researched.includes(r.id)) return false;
      if (!locationReached(state.location, r.location)) return false;
      if (r.requires && !r.requires.every((req) => state.researched.includes(req))) return false;
      return state.money >= r.moneyCost && state.data >= r.dataCost;
    });

  const nextLocId = LOCATION_ORDER[locationIndex(state.location) + 1];
  const canBuyNextLoc = Boolean(
    nextLocId &&
      state.money >= LOCATIONS[nextLocId].moneyCost &&
      state.data >= LOCATIONS[nextLocId].dataCost,
  );

  const goal = computeNextGoal(state, metrics);
  const hypeSec = metrics.hypeActive
    ? Math.max(0, Math.ceil((state.hypeUntil - state.lastTickAt) / 1000))
    : 0;
  const eventSec = state.activeEvent
    ? Math.max(0, Math.ceil((state.activeEvent.expiresAt - state.lastTickAt) / 1000))
    : 0;

  return (
    <>
      {/* Top HUD */}
      <header className="hud-top">
        <div className="hud-loc-badge">
          <Building2 size={14} />
          <span>{loc.name}</span>
          {state.singularities > 0 && (
            <span
              className="hud-sing-badge"
              title={`Singularidades concluídas: ${state.singularities}`}
            >
              S#{state.singularities}
            </span>
          )}
        </div>

        <div className="hud-chips">
          {/* Money */}
          <div className="hud-chip has-tip" tabIndex={0}>
            <PixelSprite src={RESOURCE_SPRITES.money} alt="$" size={18} />
            <span className="mono">{formatMoney(state.money)}</span>
            <span className={`chip-rate ${metrics.netMoneyPerSec < 0 ? 'neg' : 'pos'}`}>
              {metrics.netMoneyPerSec >= 0 ? '+' : ''}
              {formatMoney(metrics.netMoneyPerSec)}/s
            </span>
            <div className="hud-popover">
              <strong>Dinheiro ($)</strong>
              <div>Receita bruta: +{formatMoney(metrics.grossMoneyPerSec)}/s</div>
              <div>Custo de energia: -{formatMoney(metrics.energyUpkeepPerSec)}/s</div>
              {metrics.salaryUpkeepPerSec > 0 && (
                <div>Salários da equipe: -{formatMoney(metrics.salaryUpkeepPerSec)}/s</div>
              )}
              <div>Saldo líquido: {formatMoney(metrics.netMoneyPerSec)}/s</div>
              <small>Usado para Hardware, IAs, Estudos, Pesquisas, Equipe e Locais.</small>
            </div>
          </div>

          {/* Data */}
          <div className="hud-chip has-tip" tabIndex={0}>
            <PixelSprite src={RESOURCE_SPRITES.data} alt="Dados" size={18} />
            <span className="mono">{formatData(state.data)}</span>
            <span className="chip-rate pos">+{formatData(metrics.dataPerSec)}/s</span>
            <div className="hud-popover">
              <strong>Dados de Treino (GB/TB/PB)</strong>
              <div>Coleta automática: +{formatData(metrics.dataPerSec)}/s</div>
              <small>Usado para desbloquear IAs, subir níveis, habilidades, pesquisas e locais.</small>
            </div>
          </div>

          {/* Compute */}
          <div className="hud-chip has-tip" tabIndex={0}>
            <PixelSprite src={RESOURCE_SPRITES.compute} alt="Compute" size={18} />
            <span className="mono">
              {formatFlops(metrics.usedCompute)} / {formatFlops(metrics.totalCompute)}
            </span>
            {metrics.computeEfficiency < 0.99 && (
              <span className="chip-rate warn">
                {Math.round(metrics.computeEfficiency * 100)}%
              </span>
            )}
            <div className="hud-popover">
              <strong>Compute (TF / PF / EF)</strong>
              <div>
                Uso: {formatFlops(metrics.usedCompute)} de {formatFlops(metrics.totalCompute)}
              </div>
              <div>Eficiência atual: {Math.round(metrics.computeEfficiency * 100)}%</div>
              <div>
                Slots de hardware: {metrics.computeUnits} / {metrics.computeCap}
              </div>
              <small>
                Se o uso passar do total, a produção de todas as IAs cai exponencialmente. Compre
                hardware de Compute ou venda antigos para liberar espaço.
              </small>
            </div>
          </div>

          {/* Heat */}
          <div className="hud-chip has-tip" tabIndex={0}>
            <PixelSprite src={RESOURCE_SPRITES.heat} alt="Calor" size={18} />
            <span className={`mono ${state.heat > 85 ? 'text-danger' : ''}`}>
              {Math.round(state.heat)}°C
            </span>
            {state.throttled && <span className="chip-rate neg">THROTTLE</span>}
            <div className="hud-popover">
              <strong>Temperatura & Refrigeração</strong>
              <div>
                Calor gerado: +{metrics.heatGeneration.toFixed(1)}/s | Refrig.: -
                {metrics.coolingCapacity.toFixed(1)}/s
              </div>
              <div>
                Balanço: {metrics.netHeatPerSec >= 0 ? '+' : ''}
                {metrics.netHeatPerSec.toFixed(1)}/s
              </div>
              <small>
                Acima de 85°C a produção cai. Aos 99°C ativa Thermal Throttling (-75% produção) até
                esfriar para 70°C.
              </small>
            </div>
          </div>

          {/* Alignment */}
          <div className="hud-chip has-tip" tabIndex={0}>
            <PixelSprite src={RESOURCE_SPRITES.alignment} alt="Alinhamento" size={18} />
            <span className={`mono ${state.alignment < 65 ? 'text-warn' : ''}`}>
              {Math.round(state.alignment)}%
            </span>
            <div className="hud-popover">
              <strong>Alinhamento Ético</strong>
              <div>
                Deriva: {metrics.alignmentDriftPerSec >= 0 ? '+' : ''}
                {metrics.alignmentDriftPerSec.toFixed(2)}%/s
              </div>
              <small>
                Abaixo de 65%, suas IAs podem alucinar (pausam por 20s). Use Calibrar Ética,
                pesquisa RLHF ou a IA Guardiã.
              </small>
            </div>
          </div>

          {/* Active Hype */}
          {metrics.hypeActive && (
            <div className="hud-chip chip-hype" title="Multiplicador temporário de Dinheiro">
              <Flame size={14} />
              <span className="mono">
                HYPE {state.hypeMultiplier.toFixed(1)}x ({hypeSec}s)
              </span>
            </div>
          )}

          {/* Quantum Cores */}
          {(state.quantumCores > 0 || neuralUnlocked) && (
            <div className="hud-chip chip-amber has-tip" tabIndex={0}>
              <PixelSprite src={RESOURCE_SPRITES.quantumCore} alt="NQ" size={18} />
              <span className="mono">{state.quantumCores} NQ</span>
              <div className="hud-popover">
                <strong>Núcleos Quânticos (NQ)</strong>
                <small>
                  Moeda permanente ganha na Singularidade. Gaste na Rede Neural para bônus eternos.
                </small>
              </div>
            </div>
          )}
        </div>

        <div className="hud-top-actions">
          <button
            type="button"
            className={`btn btn-sm ${metrics.pulseActive ? 'btn-cyan' : pulseCdSec === 0 ? 'btn-primary' : 'btn-ghost'}`}
            disabled={pulseCdSec > 0 && !metrics.pulseActive}
            onClick={onTriggerPulse}
            title="Pulso de Compute: 2x produção global por 10s (+35% calor, recarga de 45s)"
          >
            <Zap size={14} />
            {metrics.pulseActive
              ? `Pulso 2x (${pulseSec}s)`
              : pulseCdSec > 0
                ? `Pulso (${pulseCdSec}s)`
                : 'Pulso 2x'}
          </button>
          {overdriveUnlocked && (
            <button
              type="button"
              className={`btn btn-sm ${state.overdriveMode ? 'btn-amber-solid' : 'btn-ghost'}`}
              onClick={onToggleOverdrive}
              title="Overdrive Quântico (+100% produção global, +45% calor)"
            >
              <Zap size={14} /> Overdrive
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="Configurações e Save"
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      {/* Collapsible Next-Goal Guide (Onboarding) */}
      {goal && (
        <aside className={`hud-guide ${guideOpen ? '' : 'is-collapsed'}`}>
          <button
            type="button"
            className="hud-guide-toggle"
            onClick={() => setGuideOpen((v) => !v)}
          >
            <Compass size={14} />
            <span>{goal.title}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {guideOpen && (
            <div className="hud-guide-body">
              <p>{goal.detail}</p>
              {goal.progress !== undefined && (
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${Math.round(goal.progress * 100)}%` }} />
                </div>
              )}
              {goal.actionTab && (
                <button
                  type="button"
                  className="btn btn-sm btn-cyan"
                  onClick={() => onToggleDrawer(goal.actionTab!)}
                >
                  {goal.actionLabel}
                </button>
              )}
            </div>
          )}
        </aside>
      )}

      {/* Floating Event Toast with countdown */}
      {state.activeEvent && (
        <div className={`event-toast sev-${state.activeEvent.severity}`}>
          <div className="event-toast-head">
            <Activity size={15} />
            <strong>{state.activeEvent.title}</strong>
            <span className="event-timer mono">{eventSec}s</span>
          </div>
          <div className="progress-track event-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, (eventSec / 22) * 100)}%` }}
            />
          </div>
          <p>{state.activeEvent.description}</p>
          <div className="event-choices">
            {state.activeEvent.choices.map((c) => {
              const disabled = Boolean(c.moneyCost && state.money < c.moneyCost);
              return (
                <button
                  key={c.id}
                  type="button"
                  className="btn btn-sm btn-cyan"
                  disabled={disabled}
                  onClick={() => onResolveEvent(c.id)}
                >
                  <span>{c.label}</span>
                  <small>
                    {c.hint}
                    {disabled ? ' (saldo insuficiente)' : ''}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom-center emergency actions */}
      {(state.heat > 60 || state.alignment < 70) && (
        <div className="hud-actions">
          {state.heat > 60 && (
            <button type="button" className="btn btn-danger" onClick={onDissipateHeat}>
              Dissipar Calor (-8°C)
            </button>
          )}
          {state.alignment < 70 && (
            <button type="button" className="btn btn-emerald" onClick={onStabilizeAlign}>
              Calibrar Ética (+6%)
            </button>
          )}
        </div>
      )}

      {/* Mini Log Ticker */}
      {latestLog && (
        <button
          type="button"
          className={`hud-ticker type-${latestLog.type}`}
          onClick={() => onToggleDrawer('logs')}
          title="Abrir terminal de logs"
        >
          <Terminal size={13} />
          <span className="ticker-src">[{latestLog.source}]</span>
          <span className="ticker-msg">{latestLog.message}</span>
        </button>
      )}

      {/* Active AI Trainings strip (top-center) */}
      {(state.trainings ?? []).length > 0 && (
        <div className="hud-trainings-strip">
          {(state.trainings ?? []).map((t) => (
            <button
              key={t.aiId}
              type="button"
              className="training-pill"
              onClick={() => onToggleDrawer('ais')}
              title="Clique para abrir o painel de IAs"
            >
              <span>
                Estudo: <strong>{AI_TYPES[t.aiId].codename}</strong> → Nv.{t.targetLevel}
              </span>
              <span className="mono">{Math.round(t.progress)}%</span>
              {t.errors.length > 0 && (
                <span className="fleet-flag danger">⚠ {t.errors.length}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Dock */}
      <nav className="hud-dock" aria-label="Menu principal">
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'hardware' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('hardware')}
        >
          {hasAffordableHw && <span className="dock-dot cyan" />}
          <Cpu size={18} />
          <span>Hardware</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'ais' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('ais')}
        >
          {metrics.hallucinatingCount > 0 ? (
            <span className="dock-badge danger">{metrics.hallucinatingCount}</span>
          ) : (
            hasAffordableAI && <span className="dock-dot cyan" />
          )}
          <Bot size={18} />
          <span>IAs</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'staff' ? 'active' : ''} ${!hasFeature(state, 'staff') ? 'locked' : ''}`}
          onClick={() => onToggleDrawer('staff')}
          title={
            hasFeature(state, 'staff')
              ? `Equipe (${(state.staff ?? []).length}/${metrics.staffCap} cadeiras)`
              : 'Requer: Escritório Coworking'
          }
        >
          {hasFeature(state, 'staff') ? <Users size={18} /> : <Lock size={18} />}
          <span>Equipe</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'research' ? 'active' : ''} ${!researchUnlocked ? 'locked' : ''}`}
          onClick={() => onToggleDrawer('research')}
          title={researchUnlocked ? 'Pesquisa & Desenvolvimento' : 'Requer: Escritório Coworking'}
        >
          {hasAffordableResearch && <span className="dock-dot cyan" />}
          {researchUnlocked ? <FlaskConical size={18} /> : <Lock size={18} />}
          <span>Pesquisa</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'contracts' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('contracts')}
          title="Contratos ativos com recompensas imediatas"
        >
          {readyContracts > 0 && <span className="dock-badge emerald">{readyContracts}</span>}
          <Award size={18} />
          <span>Contratos</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'locations' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('locations')}
        >
          {canBuyNextLoc && <span className="dock-dot amber" />}
          <Building2 size={18} />
          <span>Locais</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'logs' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('logs')}
        >
          <Terminal size={18} />
          <span>Logs</span>
        </button>
        <button
          type="button"
          className={`dock-btn dock-neural ${!neuralUnlocked ? 'locked' : ''}`}
          onClick={onOpenNeural}
          title={neuralUnlocked ? 'Rede Neural & Singularidade' : 'Requer: Mega-Nacional'}
        >
          {metrics.canPrestige && <span className="dock-dot amber" />}
          {neuralUnlocked ? <Network size={18} /> : <Lock size={18} />}
          <span>Singularidade</span>
        </button>
      </nav>
    </>
  );
};
