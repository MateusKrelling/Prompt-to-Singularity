import React from 'react';
import {
  Activity,
  Settings,
  Sparkles,
  Zap,
} from 'lucide-react';
import { RESOURCE_SPRITES } from '../game/assets';
import { formatData, formatFlops, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface TopBarProps {
  state: GameState;
  metrics: DerivedMetrics;
  onOpenNeural: () => void;
  onOpenSettings: () => void;
  onToggleOverdrive: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  metrics,
  onOpenNeural,
  onOpenSettings,
  onToggleOverdrive,
}) => {
  const heatColor =
    state.throttled || state.heat >= 85
      ? '#ef4444'
      : state.heat >= 65
        ? '#f59e0b'
        : '#10b981';

  const alignColor =
    state.alignment < 40
      ? '#ef4444'
      : state.alignment < 70
        ? '#f59e0b'
        : '#38bdf8';

  const computePct =
    metrics.totalCompute > 0
      ? Math.min(100, (metrics.usedCompute / metrics.totalCompute) * 100)
      : 0;

  const hasOverdrive = state.neuralNodes.includes('nn_overdrive_mode');

  return (
    <header className="top-bar">
      <div className="brand-block">
        <div className="brand-logo" aria-hidden="true">
          <Activity size={18} />
        </div>
        <div>
          <h1 className="brand-title">Prompt to Singularity</h1>
          <div className="brand-era">
            {metrics.eraName}
            {state.singularities > 0 ? ` • Ciclo #${state.singularities + 1}` : ''}
          </div>
        </div>
      </div>

      <div className="metrics-strip">
        {/* Money */}
        <div className="metric-chip" title="Dinheiro disponível e taxa líquida (receita - energia)">
          <div className="metric-label">
            <span>Dinheiro</span>
            <PixelSprite src={RESOURCE_SPRITES.money} alt="Dinheiro" size={16} />
          </div>
          <div className="metric-value-row">
            <span className="metric-value mono">{formatMoney(state.money)}</span>
            <span
              className={`metric-rate mono ${metrics.netMoneyPerSec >= 0 ? 'pos' : 'neg'}`}
            >
              {metrics.netMoneyPerSec >= 0 ? '+' : ''}
              {formatMoney(metrics.netMoneyPerSec)}/s
            </span>
          </div>
        </div>

        {/* Data */}
        <div className="metric-chip" title="Dados (TB) usados para treinar e evoluir IAs">
          <div className="metric-label">
            <span>Dados</span>
            <PixelSprite src={RESOURCE_SPRITES.data} alt="Dados" size={16} />
          </div>
          <div className="metric-value-row">
            <span className="metric-value mono">{formatData(state.data)}</span>
            <span className="metric-rate mono pos">
              +{formatData(metrics.dataPerSec)}/s
            </span>
          </div>
        </div>

        {/* Compute */}
        <div
          className={`metric-chip ${metrics.computeEfficiency < 0.99 ? 'warn' : ''}`}
          title={`Compute usado vs total. Eficiência atual: ${Math.round(metrics.computeEfficiency * 100)}%`}
        >
          <div className="metric-label">
            <span>Compute</span>
            <PixelSprite src={RESOURCE_SPRITES.compute} alt="Compute" size={16} />
          </div>
          <div className="metric-value-row">
            <span className="metric-value mono">
              {formatFlops(metrics.usedCompute)} / {formatFlops(metrics.totalCompute)}
            </span>
            <span className="metric-rate mono">
              {Math.round(metrics.computeEfficiency * 100)}%
            </span>
          </div>
          <div className="mini-bar">
            <div
              className="mini-bar-fill"
              style={{
                width: `${computePct}%`,
                backgroundColor:
                  metrics.computeEfficiency < 1 ? '#f59e0b' : '#22d3ee',
              }}
            />
          </div>
        </div>

        {/* Heat & Energy */}
        <div
          className={`metric-chip ${
            state.throttled ? 'danger' : state.heat >= 85 ? 'warn' : ''
          }`}
          title={`Calor: ${state.heat.toFixed(0)}% | Energia: -${formatMoney(metrics.energyUpkeepPerSec)}/s`}
        >
          <div className="metric-label">
            <span>{state.throttled ? 'THROTTLING' : 'Calor & Energia'}</span>
            <PixelSprite src={RESOURCE_SPRITES.heat} alt="Calor e Energia" size={16} />
          </div>
          <div className="metric-value-row">
            <span className="metric-value mono">{state.heat.toFixed(0)}%</span>
            <span className="metric-rate mono">
              -{formatMoney(metrics.energyUpkeepPerSec)}/s
            </span>
          </div>
          <div className="mini-bar">
            <div
              className="mini-bar-fill"
              style={{ width: `${state.heat}%`, backgroundColor: heatColor }}
            />
          </div>
        </div>

        {/* Alignment */}
        <div
          className={`metric-chip ${state.alignment < 40 ? 'danger' : state.alignment < 65 ? 'warn' : ''}`}
          title="Alinhamento e Estabilidade das IAs"
        >
          <div className="metric-label">
            <span>Alinhamento</span>
            <PixelSprite src={RESOURCE_SPRITES.alignment} alt="Alinhamento" size={16} />
          </div>
          <div className="metric-value-row">
            <span className="metric-value mono">{state.alignment.toFixed(0)}%</span>
            <span
              className={`metric-rate mono ${metrics.alignmentDriftPerSec >= 0 ? 'pos' : 'neg'}`}
            >
              {metrics.alignmentDriftPerSec >= 0 ? '+' : ''}
              {metrics.alignmentDriftPerSec.toFixed(2)}/s
            </span>
          </div>
          <div className="mini-bar">
            <div
              className="mini-bar-fill"
              style={{ width: `${state.alignment}%`, backgroundColor: alignColor }}
            />
          </div>
        </div>

        {metrics.hypeActive && (
          <div className="metric-chip warn" title="Multiplicador temporário de receita por Hype">
            <div className="metric-label">
              <span>Hype Viral</span>
              <Sparkles size={12} color="#fbbf24" />
            </div>
            <div className="metric-value-row">
              <span className="metric-value mono" style={{ color: '#fbbf24' }}>
                {state.hypeMultiplier.toFixed(2)}x
              </span>
              <span className="metric-rate mono">
                {Math.max(0, Math.ceil((state.hypeUntil - state.lastTickAt) / 1000))}s
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="top-actions">
        {hasOverdrive && (
          <button
            id="btn-overdrive"
            className={`btn ${state.overdriveMode ? 'btn-amber-solid' : 'btn-amber'}`}
            onClick={onToggleOverdrive}
            title="Overdrive Quântico: +100% produção, +45% calor"
          >
            <Zap size={14} />
            <span>{state.overdriveMode ? 'Overdrive ON' : 'Overdrive'}</span>
          </button>
        )}

        <button
          id="btn-singularity"
          className={`btn ${metrics.canPrestige ? 'btn-amber-solid' : 'btn-amber'}`}
          onClick={onOpenNeural}
          title="Abrir Rede Neural & Prestígio da Singularidade"
        >
          <PixelSprite src={RESOURCE_SPRITES.quantumCore} alt="Núcleo Quântico" size={18} />
          <span>
            {metrics.canPrestige
              ? `Singularidade (+${metrics.pendingQuantumCores})`
              : `Rede Neural (${state.quantumCores} NQ)`}
          </span>
        </button>

        <button
          id="btn-settings"
          className="btn btn-icon"
          onClick={onOpenSettings}
          title="Salvar, Exportar e Configurações"
          aria-label="Configurações"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
};
