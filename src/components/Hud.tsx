import React from 'react';
import {
  Activity,
  Bot,
  Building2,
  Cpu,
  FlaskConical,
  Lock,
  Network,
  Settings,
  Terminal,
  Zap,
} from 'lucide-react';
import { RESOURCE_SPRITES } from '../game/assets';
import { LOCATIONS } from '../game/data';
import { hasFeature } from '../game/engine';
import { formatData, formatFlops, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';

export type DrawerTab =
  | null
  | 'hardware'
  | 'ais'
  | 'research'
  | 'locations'
  | 'logs';

interface HudProps {
  state: GameState;
  metrics: DerivedMetrics;
  activeDrawer: DrawerTab;
  onToggleDrawer: (tab: DrawerTab) => void;
  onOpenNeural: () => void;
  onOpenSettings: () => void;
  onPrompt: () => void;
  onCollectData: () => void;
  onDissipateHeat: () => void;
  onStabilizeAlign: () => void;
  onResolveEvent: (choiceId: string) => void;
  onToggleOverdrive: () => void;
}

export const Hud: React.FC<HudProps> = ({
  state,
  metrics,
  activeDrawer,
  onToggleDrawer,
  onOpenNeural,
  onOpenSettings,
  onPrompt,
  onCollectData,
  onDissipateHeat,
  onStabilizeAlign,
  onResolveEvent,
  onToggleOverdrive,
}) => {
  const loc = LOCATIONS[state.location];
  const researchUnlocked = hasFeature(state, 'research');
  const neuralUnlocked = hasFeature(state, 'neural');
  const overdriveUnlocked = state.neuralNodes.includes('nn_overdrive_mode');
  const latestLog = state.logs[0];

  return (
    <>
      {/* Top HUD */}
      <header className="hud-top">
        <div className="hud-loc-badge">
          <Building2 size={14} />
          <span>{loc.name}</span>
          {state.singularities > 0 && (
            <span className="hud-sing-badge">S#{state.singularities}</span>
          )}
        </div>

        <div className="hud-chips">
          <div className="hud-chip" title="Dinheiro e saldo líquido por segundo">
            <PixelSprite src={RESOURCE_SPRITES.money} alt="$" size={18} />
            <span className="mono">{formatMoney(state.money)}</span>
            <span className={`chip-rate ${metrics.netMoneyPerSec < 0 ? 'neg' : 'pos'}`}>
              {metrics.netMoneyPerSec >= 0 ? '+' : ''}
              {formatMoney(metrics.netMoneyPerSec)}/s
            </span>
          </div>

          <div className="hud-chip" title="Dados de treino">
            <PixelSprite src={RESOURCE_SPRITES.data} alt="Dados" size={18} />
            <span className="mono">{formatData(state.data)}</span>
            <span className="chip-rate pos">+{formatData(metrics.dataPerSec)}/s</span>
          </div>

          <div className="hud-chip" title="Compute usado / total">
            <PixelSprite src={RESOURCE_SPRITES.compute} alt="Compute" size={18} />
            <span className="mono">
              {formatFlops(metrics.usedCompute)} / {formatFlops(metrics.totalCompute)}
            </span>
            {metrics.computeEfficiency < 0.99 && (
              <span className="chip-rate warn">
                {Math.round(metrics.computeEfficiency * 100)}%
              </span>
            )}
          </div>

          <div className="hud-chip" title="Temperatura do cluster">
            <PixelSprite src={RESOURCE_SPRITES.heat} alt="Calor" size={18} />
            <span className={`mono ${state.heat > 85 ? 'text-danger' : ''}`}>
              {Math.round(state.heat)}°C
            </span>
            {state.throttled && <span className="chip-rate neg">THROTTLE</span>}
          </div>

          <div className="hud-chip" title="Alinhamento ético">
            <PixelSprite src={RESOURCE_SPRITES.alignment} alt="Alinhamento" size={18} />
            <span className={`mono ${state.alignment < 50 ? 'text-warn' : ''}`}>
              {Math.round(state.alignment)}%
            </span>
          </div>

          {(state.quantumCores > 0 || neuralUnlocked) && (
            <div className="hud-chip chip-amber" title="Núcleos Quânticos">
              <PixelSprite src={RESOURCE_SPRITES.quantumCore} alt="NQ" size={18} />
              <span className="mono">{state.quantumCores} NQ</span>
            </div>
          )}
        </div>

        <div className="hud-top-actions">
          {overdriveUnlocked && (
            <button
              type="button"
              className={`btn btn-sm ${state.overdriveMode ? 'btn-amber-solid' : 'btn-ghost'}`}
              onClick={onToggleOverdrive}
              title="Overdrive Quântico (+100% produção, +45% calor)"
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

      {/* Floating Event Toast */}
      {state.activeEvent && (
        <div className={`event-toast sev-${state.activeEvent.severity}`}>
          <div className="event-toast-head">
            <Activity size={15} />
            <strong>{state.activeEvent.title}</strong>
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
                  <small>{c.hint}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom-center manual actions */}
      <div className="hud-actions">
        <button type="button" className="btn btn-primary" onClick={onPrompt}>
          Rodar Prompt <span className="mono">+{formatMoney(metrics.promptGain)}</span>
        </button>
        <button type="button" className="btn btn-cyan" onClick={onCollectData}>
          Coletar Dados <span className="mono">+{formatData(metrics.dataClickGain)}</span>
        </button>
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

      {/* Mini Log Ticker */}
      {latestLog && (
        <button
          type="button"
          className={`hud-ticker type-${latestLog.type}`}
          onClick={() => onToggleDrawer('logs')}
          title="Abrir logs"
        >
          <Terminal size={13} />
          <span className="ticker-src">[{latestLog.source}]</span>
          <span className="ticker-msg">{latestLog.message}</span>
        </button>
      )}

      {/* Bottom Dock */}
      <nav className="hud-dock" aria-label="Menu principal">
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'hardware' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('hardware')}
        >
          <Cpu size={18} />
          <span>Hardware</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'ais' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('ais')}
        >
          <Bot size={18} />
          <span>IAs</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'research' ? 'active' : ''} ${!researchUnlocked ? 'locked' : ''}`}
          onClick={() => onToggleDrawer('research')}
        >
          {researchUnlocked ? <FlaskConical size={18} /> : <Lock size={18} />}
          <span>Pesquisa</span>
        </button>
        <button
          type="button"
          className={`dock-btn ${activeDrawer === 'locations' ? 'active' : ''}`}
          onClick={() => onToggleDrawer('locations')}
        >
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
        >
          {neuralUnlocked ? <Network size={18} /> : <Lock size={18} />}
          <span>Singularidade</span>
        </button>
      </nav>
    </>
  );
};
