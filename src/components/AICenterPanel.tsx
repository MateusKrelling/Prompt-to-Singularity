import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Bot,
  Database,
  Flame,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Terminal,
  Wind,
  Zap,
} from 'lucide-react';
import { AI_SPRITES, getEraSceneSprite } from '../game/assets';
import { AI_TRAITS, AI_TYPE_ORDER, AI_TYPES, RESEARCH_DEFS } from '../game/data';
import {
  getCreateAICost,
  getTraitMultipliers,
  getUpgradeAICost,
} from '../game/engine';
import {
  formatData,
  formatFlops,
  formatMoney,
  formatParameters,
} from '../game/format';
import type { AITypeId, DerivedMetrics, GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface AICenterPanelProps {
  state: GameState;
  metrics: DerivedMetrics;
  onManualData: () => void;
  onManualPrompt: () => void;
  onManualCool: () => void;
  onManualAlign: () => void;
  onCreateAI: (typeId: AITypeId) => void;
  onUpgradeAI: (aiId: string) => void;
  onToggleAI: (aiId: string) => void;
  onToggleOverclockAI: (aiId: string) => void;
  onRebootAI: (aiId: string) => void;
  mobileActive: boolean;
}

export const AICenterPanel: React.FC<AICenterPanelProps> = ({
  state,
  metrics,
  onManualData,
  onManualPrompt,
  onManualCool,
  onManualAlign,
  onCreateAI,
  onUpgradeAI,
  onToggleAI,
  onToggleOverclockAI,
  onRebootAI,
  mobileActive,
}) => {
  const [showCatalog, setShowCatalog] = useState(state.ais.length === 0);
  const now = state.lastTickAt;
  const eraScene = getEraSceneSprite(state.eraIndex);

  const manualDataGain =
    (1.2 + state.eraIndex * 0.9) *
    (state.researched.includes('res_data_compression') ? 1.6 : 1) *
    metrics.globalMultiplier;
  const manualMoneyGain =
    (4 + state.eraIndex * 5 + metrics.grossMoneyPerSec * 0.15) *
    metrics.globalMultiplier;

  return (
    <main
      className={`panel-col ${mobileActive ? 'mobile-active' : ''}`}
      aria-label="Centro de Operações e IAs"
    >
      {/* Manual Quick Actions */}
      <div className="manual-bar">
        <button id="btn-manual-data" className="manual-btn" onClick={onManualData}>
          <span className="manual-btn-head">
            <Database size={14} color="#22d3ee" />
            Coletar Dados
          </span>
          <span className="manual-btn-sub">+{formatData(manualDataGain)}</span>
        </button>

        <button id="btn-manual-prompt" className="manual-btn" onClick={onManualPrompt}>
          <span className="manual-btn-head">
            <Terminal size={14} color="#10b981" />
            Rodar Prompt
          </span>
          <span className="manual-btn-sub">+{formatMoney(manualMoneyGain)}</span>
        </button>

        <button id="btn-manual-cool" className="manual-btn" onClick={onManualCool}>
          <span className="manual-btn-head">
            <Wind size={14} color="#38bdf8" />
            Dissipar Calor
          </span>
          <span className="manual-btn-sub">-6% temperatura</span>
        </button>

        <button id="btn-manual-align" className="manual-btn" onClick={onManualAlign}>
          <span className="manual-btn-head">
            <Shield size={14} color="#f59e0b" />
            Calibrar Ética
          </span>
          <span className="manual-btn-sub">+3% alinhamento</span>
        </button>
      </div>

      {/* Header */}
      <div className="panel-header">
        <h2 className="panel-title">
          <Bot size={15} color="#10b981" />
          Frota de IAs ({state.ais.length})
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {metrics.coderMultiplier > 1 && (
            <span className="stat-pill warn">
              Otimização Coder: +{Math.round((metrics.coderMultiplier - 1) * 100)}%
            </span>
          )}
          <button
            id="btn-toggle-catalog"
            className={`btn btn-sm ${showCatalog ? '' : 'btn-primary'}`}
            onClick={() => setShowCatalog((v) => !v)}
          >
            <Plus size={13} />
            {showCatalog ? 'Fechar Catálogo' : 'Nova IA'}
          </button>
        </div>
      </div>

      <div className="panel-scroll">
        {/* Live Pixel-Art Era Scene Banner */}
        <div className="era-scene-banner">
          <img
            src={eraScene.url}
            alt={eraScene.caption}
            className="era-scene-img"
          />
          <div className="era-scene-overlay">
            <div className="era-scene-row">
              <span className="era-scene-title">
                {metrics.eraName} — {eraScene.caption}
              </span>
              <span className="era-scene-sub">
                Singularidade {Math.round(metrics.singularityProgress * 100)}%
              </span>
            </div>
            <div className="mini-bar" style={{ background: 'rgba(255,255,255,0.16)' }}>
              <div
                className="mini-bar-fill"
                style={{
                  width: `${metrics.singularityProgress * 100}%`,
                  backgroundColor: '#fbbf24',
                }}
              />
            </div>
          </div>
        </div>

        {/* Create AI Catalog */}
        {showCatalog && (
          <>
            <div className="section-heading">
              <span>Instanciar Novo Agente de IA</span>
              <span className="mono" style={{ fontSize: 10.5 }}>
                Compute Livre: {formatFlops(Math.max(0, metrics.totalCompute - metrics.usedCompute))}
              </span>
            </div>
            <div className="ai-catalog-grid">
              {AI_TYPE_ORDER.map((typeId) => {
                const def = AI_TYPES[typeId];
                const existing = state.ais.filter((a) => a.typeId === typeId).length;
                const cost = getCreateAICost(typeId, existing);
                const locked =
                  def.requiredResearch &&
                  !state.researched.includes(def.requiredResearch);
                const reqName = def.requiredResearch
                  ? RESEARCH_DEFS.find((r) => r.id === def.requiredResearch)?.name
                  : '';
                const affordable =
                  !locked && state.money >= cost.money && state.data >= cost.data;

                return (
                  <div key={typeId} className="ai-template-card">
                    <div>
                      <div className="ai-template-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="sprite-thumb sm">
                            <PixelSprite src={AI_SPRITES[typeId]} alt={def.name} size={30} />
                          </div>
                          <div>
                            <strong style={{ fontSize: 13, display: 'block' }}>{def.name}</strong>
                            <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                              {def.role}
                            </span>
                          </div>
                        </div>
                        <span className="stat-pill mono">x{existing}</span>
                      </div>
                      <div className="list-card-desc" style={{ marginTop: 6 }}>{def.description}</div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="stat-pills">
                        <span className="stat-pill cyan">
                          {formatFlops(def.baseComputeUse)}
                        </span>
                        <span className="stat-pill warn">+{def.baseHeatGen} calor</span>
                        {def.baseMoneyRate > 0 && (
                          <span className="stat-pill pos">
                            +{formatMoney(def.baseMoneyRate)}/s
                          </span>
                        )}
                        {def.baseDataRate > 0 && (
                          <span className="stat-pill cyan">
                            +{formatData(def.baseDataRate)}/s
                          </span>
                        )}
                        {def.baseCoderBoost > 0 && (
                          <span className="stat-pill warn">
                            +{Math.round(def.baseCoderBoost * 100)}% global
                          </span>
                        )}
                        {def.baseAlignmentDrift > 0 && (
                          <span className="stat-pill pos">
                            +{def.baseAlignmentDrift.toFixed(2)} alinh.
                          </span>
                        )}
                      </div>

                      {locked ? (
                        <div
                          className="stat-pill"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '5px 8px',
                          }}
                        >
                          <Lock size={11} /> Pesquisar: {reqName}
                        </div>
                      ) : (
                        <button
                          id={`create-ai-${typeId}`}
                          className={`btn btn-sm ${affordable ? 'btn-primary' : ''}`}
                          disabled={!affordable}
                          onClick={() => onCreateAI(typeId)}
                          style={{ width: '100%' }}
                        >
                          Criar •{' '}
                          <span className="mono">
                            {formatMoney(cost.money)} + {formatData(cost.data)}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Active AIs */}
        <div className="section-heading">
          <span>Agentes Instanciados</span>
          <span className="mono" style={{ fontSize: 10.5 }}>
            {metrics.activeAiCount}/{state.ais.length} ativos
          </span>
        </div>

        {state.ais.length === 0 ? (
          <div className="empty-state">
            Nenhuma IA rodando ainda. Use <strong>Coletar Dados</strong> acima e instancie sua
            primeira <strong>IA Assistente</strong> ou <strong>IA Mineradora</strong> no catálogo!
          </div>
        ) : (
          <div className="ai-grid">
            {state.ais.map((ai) => {
              const def = AI_TYPES[ai.typeId];
              const tm = getTraitMultipliers(ai.traits);
              const upgradeCost = getUpgradeAICost(ai, state.neuralNodes);
              const canUpgrade =
                state.money >= upgradeCost.money && state.data >= upgradeCost.data;
              const isHallucinating = ai.hallucinatingUntil > now;
              const isRebooting = ai.rebootingUntil > now;
              const rebootSec = Math.max(
                0,
                Math.ceil((ai.rebootingUntil - now) / 1000),
              );

              const levelMult = Math.pow(1.42, ai.level - 1);
              const ocMult = ai.overclocked ? 1.5 : 1;
              const eff =
                metrics.computeEfficiency *
                metrics.heatEfficiency *
                metrics.coderMultiplier *
                metrics.globalMultiplier *
                tm.outputMult *
                levelMult *
                ocMult *
                (isHallucinating ? 0.35 : 1);

              const computeUse =
                def.baseComputeUse *
                (1 + (ai.level - 1) * 0.45) *
                tm.computeMult *
                (ai.overclocked ? 1.35 : 1);
              const heatUse =
                def.baseHeatGen *
                (1 + (ai.level - 1) * 0.32) *
                tm.heatMult *
                (ai.overclocked ? 1.65 : 1);

              return (
                <article
                  key={ai.id}
                  className={`ai-card ${isHallucinating ? 'hallucinating' : ''} ${
                    !ai.enabled ? 'paused' : ''
                  }`}
                >
                  <div className="ai-card-header">
                    <div className="ai-name-wrap">
                      <div className="sprite-thumb sm">
                        <PixelSprite src={AI_SPRITES[ai.typeId]} alt={def.name} size={30} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <span
                            className="ai-dot"
                            style={{
                              backgroundColor: isHallucinating
                                ? '#ef4444'
                                : !ai.enabled
                                  ? '#64748b'
                                  : def.accent,
                            }}
                          />
                          <span className="ai-name">{ai.name}</span>
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                          {def.role}
                        </div>
                      </div>
                    </div>
                    <span className="ai-params-badge" title="Nível e Parâmetros do Modelo">
                      Nv.{ai.level} • {formatParameters(ai.level)}
                    </span>
                  </div>

                  <div className="ai-role-line">
                    <span>Status</span>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {isRebooting
                        ? `Reiniciando (${rebootSec}s)`
                        : isHallucinating
                          ? 'ALUCINANDO (-65%)'
                          : ai.enabled
                            ? ai.overclocked
                              ? 'OVERCLOCK'
                              : 'Online'
                            : 'Pausada'}
                    </span>
                  </div>

                  {ai.traits.length > 0 && (
                    <div className="trait-row">
                      {ai.traits.map((tid) => {
                        const t = AI_TRAITS[tid];
                        return (
                          <span
                            key={tid}
                            className={`trait-badge ${t.tone}`}
                            title={t.description}
                          >
                            {t.name}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <div className="stat-pills">
                    {def.baseMoneyRate > 0 && ai.enabled && !isRebooting && (
                      <span className="stat-pill pos">
                        +{formatMoney(def.baseMoneyRate * eff)}/s
                      </span>
                    )}
                    {def.baseDataRate > 0 && ai.enabled && !isRebooting && (
                      <span className="stat-pill cyan">
                        +{formatData(def.baseDataRate * eff)}/s
                      </span>
                    )}
                    {def.baseCoderBoost > 0 && (
                      <span className="stat-pill warn">
                        +{Math.round(def.baseCoderBoost * ai.level * tm.outputMult * 100)}% global
                      </span>
                    )}
                    <span className="stat-pill">{formatFlops(computeUse)}</span>
                    <span className="stat-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Flame size={10} color="#f59e0b" />
                      {heatUse.toFixed(1)}
                    </span>
                  </div>

                  <div className="ai-actions">
                    <button
                      className={`btn btn-sm ${canUpgrade ? 'btn-cyan' : ''}`}
                      disabled={!canUpgrade}
                      onClick={() => onUpgradeAI(ai.id)}
                      style={{ flex: 1 }}
                      title="Treinar mais parâmetros (+42% produção)"
                    >
                      <ArrowUpCircle size={13} />
                      <span className="mono">
                        {formatMoney(upgradeCost.money)} + {formatData(upgradeCost.data)}
                      </span>
                    </button>

                    {isHallucinating && (
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => onRebootAI(ai.id)}
                        title="Reiniciar modelo para limpar alucinação (6s)"
                      >
                        <AlertTriangle size={13} />
                        Reiniciar
                      </button>
                    )}

                    <button
                      className={`btn btn-sm btn-icon ${ai.overclocked ? 'btn-amber' : ''}`}
                      onClick={() => onToggleOverclockAI(ai.id)}
                      title="Overclock (+50% produção, +65% calor, +35% Compute)"
                      aria-label="Alternar Overclock"
                    >
                      <Zap size={13} />
                    </button>

                    <button
                      className="btn btn-sm btn-icon"
                      onClick={() => onToggleAI(ai.id)}
                      title={ai.enabled ? 'Pausar IA' : 'Retomar IA'}
                      aria-label={ai.enabled ? 'Pausar IA' : 'Retomar IA'}
                    >
                      {ai.enabled ? <Pause size={13} /> : <Play size={13} />}
                    </button>

                    {!isHallucinating && (
                      <button
                        className="btn btn-sm btn-icon"
                        onClick={() => onRebootAI(ai.id)}
                        title="Reiniciar pesos (limpa instabilidade)"
                        aria-label="Reiniciar IA"
                      >
                        <RotateCcw size={12} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
