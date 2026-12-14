import React, { useState } from 'react';
import { AlertTriangle, BookOpen, Bug, Check, Flame, Lock, Power, RefreshCw, X } from 'lucide-react';
import { AI_SPRITES } from '../game/assets';
import {
  AI_TYPE_ORDER,
  AI_TYPES,
  LOCATIONS,
  RESEARCH_DEFS,
  SKILL_MIN_LEVEL,
} from '../game/data';
import {
  canUnlockAISkill,
  getSkillCost,
  getTrainingCost,
  hasFeature,
  locationReached,
} from '../game/engine';
import { formatData, formatFlops, formatMoney, formatSkillEffects } from '../game/format';
import type { AITypeId, DerivedMetrics, GameState } from '../game/types';
import { Drawer } from './Drawer';
import { PixelSprite } from './PixelSprite';

interface AIDrawerProps {
  state: GameState;
  metrics: DerivedMetrics;
  initialAI?: AITypeId;
  onUnlockAI: (id: AITypeId) => void;
  onStartTraining: (id: AITypeId) => void;
  onFixTrainingError: (aiId: AITypeId, errorId: string) => void;
  onUnlockSkill: (id: AITypeId, skillId: string) => void;
  onToggleEnabled: (id: AITypeId) => void;
  onToggleOverclock: (id: AITypeId) => void;
  onRebootAI: (id: AITypeId) => void;
  onClose: () => void;
}

export const AIDrawer: React.FC<AIDrawerProps> = ({
  state,
  metrics,
  initialAI = 'assistant',
  onUnlockAI,
  onStartTraining,
  onFixTrainingError,
  onUnlockSkill,
  onToggleEnabled,
  onToggleOverclock,
  onRebootAI,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<AITypeId>(initialAI);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    AI_TYPES[initialAI].skills[0].id,
  );

  const def = AI_TYPES[selectedId];
  const ai = state.ais[selectedId];
  const per = metrics.perAI[selectedId];
  const locOk = locationReached(state.location, def.location);
  const resOk = !def.requiredResearch || state.researched.includes(def.requiredResearch);
  const reqResName = def.requiredResearch
    ? RESEARCH_DEFS.find((r) => r.id === def.requiredResearch)?.name
    : null;
  const trainings = state.trainings ?? [];
  const activeTraining = trainings.find((t) => t.aiId === selectedId);
  const trainingSlotsFull = trainings.length >= metrics.maxTrainings;
  const lvlCost = getTrainingCost(state, selectedId);
  const hasLvlMoney = state.money >= lvlCost.money;
  const hasLvlData = state.data >= lvlCost.data;
  const canStartTraining =
    ai.unlocked && !activeTraining && !trainingSlotsFull && hasLvlMoney && hasLvlData;
  const hasUnlockMoney = state.money >= def.unlockMoney;
  const hasUnlockData = state.data >= def.unlockData;
  const canUnlock = !ai.unlocked && locOk && resOk && hasUnlockMoney && hasUnlockData;
  const isHall = ai.hallucinatingUntil > state.lastTickAt;
  const isRebooting = ai.rebootingUntil > state.lastTickAt;
  const isHacked = (ai.hackedUntil ?? 0) > state.lastTickAt;
  const hallSec = Math.max(0, Math.ceil((ai.hallucinatingUntil - state.lastTickAt) / 1000));
  const rebootSec = Math.max(0, Math.ceil((ai.rebootingUntil - state.lastTickAt) / 1000));
  const hackedSec = Math.max(0, Math.ceil(((ai.hackedUntil ?? 0) - state.lastTickAt) / 1000));
  const overclockUnlocked = hasFeature(state, 'overclock');

  const activeSkill =
    def.skills.find((s) => s.id === selectedSkillId) ?? def.skills[0];
  const skillOwned = ai.skills.includes(activeSkill.id);
  const skillUnlockable = canUnlockAISkill(state, selectedId, activeSkill.id);
  const skillCost = getSkillCost(selectedId, activeSkill, state.neuralNodes);
  const reqLevel = SKILL_MIN_LEVEL[activeSkill.tier];
  const levelOk = ai.level >= reqLevel;
  const missingPrereqs = activeSkill.requires
    .filter((r) => !ai.skills.includes(r))
    .map((r) => def.skills.find((s) => s.id === r)?.name ?? r);
  const prereqsOk = missingPrereqs.length === 0;
  const skillMoneyOk = state.money >= skillCost.money;
  const skillDataOk = state.data >= skillCost.data;
  const skillEffects = formatSkillEffects(activeSkill.effect);

  return (
    <Drawer
      title="Inteligências Artificiais & Habilidades"
      subtitle="1 unidade por tipo • Evolua o nível para liberar novos Tiers na árvore de habilidades"
      wide
      onClose={onClose}
    >
      <div className="ai-drawer-layout">
        {/* AI selector tabs */}
        <div className="ai-tabs">
          {AI_TYPE_ORDER.map((id) => {
            const d = AI_TYPES[id];
            const st = state.ais[id];
            const locLocked = !locationReached(state.location, d.location);
            const resLocked = Boolean(d.requiredResearch && !state.researched.includes(d.requiredResearch));
            const tabHall = st.unlocked && st.hallucinatingUntil > state.lastTickAt;
            const tabReboot = st.unlocked && st.rebootingUntil > state.lastTickAt;
            const availSkills = st.unlocked
              ? d.skills.filter((sk) => canUnlockAISkill(state, id, sk.id)).length
              : 0;

            return (
              <button
                key={id}
                type="button"
                className={`ai-tab ${selectedId === id ? 'active' : ''} ${locLocked ? 'is-locked' : ''} ${tabHall ? 'tab-danger' : ''}`}
                onClick={() => {
                  setSelectedId(id);
                  setSelectedSkillId(d.skills[0].id);
                }}
              >
                <PixelSprite src={AI_SPRITES[id]} alt={d.name} size={28} />
                <div className="ai-tab-info">
                  <strong>{d.name}</strong>
                  <span>
                    {st.unlocked
                      ? `Nv.${st.level} • ${st.skills.length}/6 hab.`
                      : locLocked
                        ? `Requer: ${LOCATIONS[d.location].name}`
                        : resLocked
                          ? 'Requer pesquisa'
                          : 'Pronta p/ desbloquear'}
                  </span>
                </div>
                {tabHall && <span className="tab-pill danger">⚠</span>}
                {!tabHall && tabReboot && <span className="tab-pill warn">↻</span>}
                {!tabHall && st.unlocked && !st.enabled && <span className="tab-pill muted">⏸</span>}
                {!tabHall && availSkills > 0 && <span className="tab-pill cyan">+{availSkills}</span>}
              </button>
            );
          })}
        </div>

        {/* Selected AI detail + Skill Tree */}
        <div className="ai-detail">
          <div className="ai-detail-head">
            <PixelSprite src={AI_SPRITES[selectedId]} alt={def.name} size={48} />
            <div className="ai-detail-meta">
              <div className="ai-detail-title">
                <h3>{def.name}</h3>
                <span className="badge">{def.role}</span>
                {ai.unlocked && <span className="badge mono">Nível {ai.level}</span>}
              </div>
              <p className="item-desc">{def.description}</p>
            </div>
          </div>

          {!ai.unlocked ? (
            <div className="ai-unlock-box">
              {!locOk ? (
                <div className="lock-note">
                  <Lock size={13} /> Requer local: {LOCATIONS[def.location].name}
                </div>
              ) : !resOk ? (
                <div className="lock-note">
                  <Lock size={13} /> Requer pesquisa: {reqResName}
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canUnlock}
                  onClick={() => onUnlockAI(selectedId)}
                >
                  Desbloquear (
                  <span className={hasUnlockMoney ? '' : 'cost-miss'}>
                    {formatMoney(def.unlockMoney)}
                  </span>
                  {' + '}
                  <span className={hasUnlockData ? '' : 'cost-miss'}>
                    {formatData(def.unlockData)}
                  </span>
                  )
                </button>
              )}
            </div>
          ) : (
            <>
              {isHall && (
                <div className="status-banner danger">
                  <AlertTriangle size={15} />
                  <span>
                    <strong>Alucinando ({hallSec}s):</strong> produção pausada por baixo Alinhamento.
                    Reinicie para recuperar em 3s.
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onRebootAI(selectedId)}
                  >
                    <RefreshCw size={13} /> Reiniciar
                  </button>
                </div>
              )}

              {isRebooting && !isHall && (
                <div className="status-banner warn">
                  <RefreshCw size={15} />
                  <span>Reiniciando pesos neurais... volta online em {rebootSec}s.</span>
                </div>
              )}

              {isHacked && (
                <div className="status-banner danger">
                  <AlertTriangle size={15} />
                  <span>
                    <strong>Hackeada (-20% rendimento):</strong> penalidade de invasão ativa por mais{' '}
                    <span className="mono">{hackedSec}s</span>.
                  </span>
                </div>
              )}

              {activeTraining && (
                <div className="training-panel">
                  <div className="training-head">
                    <strong>
                      <BookOpen size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      Estudando para Nv.{activeTraining.targetLevel}
                    </strong>
                    <span className="mono">{Math.round(activeTraining.progress)}%</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(100, activeTraining.progress)}%` }}
                    />
                  </div>
                  {activeTraining.errors.length > 0 ? (
                    <div className="training-errors-row">
                      {activeTraining.errors.map((err) => (
                        <button
                          key={err.id}
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => onFixTrainingError(selectedId, err.id)}
                          title="Clique para corrigir o erro (+7% progresso)"
                        >
                          <Bug size={13} /> Corrigir: {err.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <small className="ai-level-hint">
                      Treinamento estável! Corrija os erros que surgirem para acelerar (ou contrate um Revisor QA).
                    </small>
                  )}
                </div>
              )}

              <div className="ai-controls-bar">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={!canStartTraining}
                  onClick={() => onStartTraining(selectedId)}
                  title={`Inicia sessão de estudo (~${lvlCost.durationSec}s) para subir ao Nv.${ai.level + 1}`}
                >
                  <BookOpen size={14} />
                  {activeTraining ? (
                    'Estudando...'
                  ) : trainingSlotsFull ? (
                    `Limite de estudos (${trainings.length}/${metrics.maxTrainings})`
                  ) : (
                    <>
                      Estudar Nv.{ai.level + 1} (
                      <span className={hasLvlMoney ? '' : 'cost-miss'}>
                        {formatMoney(lvlCost.money)}
                      </span>
                      {' + '}
                      <span className={hasLvlData ? '' : 'cost-miss'}>
                        {formatData(lvlCost.data)}
                      </span>
                      )
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${ai.enabled ? 'btn-emerald' : 'btn-ghost'}`}
                  onClick={() => onToggleEnabled(selectedId)}
                >
                  <Power size={14} /> {ai.enabled ? 'Ativa' : 'Pausada'}
                </button>
                {overclockUnlocked && (
                  <button
                    type="button"
                    className={`btn btn-sm ${ai.overclocked ? 'btn-amber-solid' : 'btn-ghost'}`}
                    onClick={() => onToggleOverclock(selectedId)}
                    title="Overclock: +50% produção, +50% uso de Compute e +80% Calor"
                  >
                    <Flame size={14} /> Overclock (+50% prod / +80% calor)
                  </button>
                )}
              </div>

              <div className="item-stats">
                {per.money > 0 && <span>+{formatMoney(per.money)}/s</span>}
                {per.data > 0 && <span>+{formatData(per.data)}/s</span>}
                {def.baseAlignmentDrift > 0 && (
                  <span className="stat-emerald">+{def.baseAlignmentDrift.toFixed(1)}%/s Alinhamento</span>
                )}
                {def.baseCoderBoost > 0 && (
                  <span className="stat-emerald">
                    +{Math.round(def.baseCoderBoost * ai.level * 100)}% bônus global
                  </span>
                )}
                <span>Compute: {formatFlops(per.compute)}</span>
                <span>Calor: +{per.heat.toFixed(1)}/s</span>
              </div>
              <div className="ai-level-hint">
                Cada nível concede <strong>+20% produção</strong> (consome +30% Compute e +25% Calor base).
                {selectedId === 'architect' && ' Auto-evolução usa seu Dinheiro e Dados disponíveis.'}
              </div>

              {/* Skill Tree SVG + Inspector */}
              <div className="skill-tree-wrap">
                <div className="skill-tree-canvas">
                  <svg viewBox="0 0 100 104" className="skill-tree-svg" preserveAspectRatio="xMidYMid meet">
                    {def.skills.map((node) =>
                      node.requires.map((reqId) => {
                        const parent = def.skills.find((s) => s.id === reqId);
                        if (!parent) return null;
                        const bothOwned = ai.skills.includes(node.id) && ai.skills.includes(parent.id);
                        const parentOwned = ai.skills.includes(parent.id);
                        return (
                          <line
                            key={`${parent.id}-${node.id}`}
                            x1={parent.x}
                            y1={parent.y}
                            x2={node.x}
                            y2={node.y}
                            stroke={bothOwned ? def.accent : parentOwned ? '#64748b' : '#1e293b'}
                            strokeWidth={bothOwned ? 1.5 : 1}
                            strokeDasharray={parentOwned && !bothOwned ? '2 1.5' : undefined}
                          />
                        );
                      }),
                    )}
                  </svg>

                  {def.skills.map((node) => {
                    const owned = ai.skills.includes(node.id);
                    const avail = canUnlockAISkill(state, selectedId, node.id);
                    const nLvlOk = ai.level >= SKILL_MIN_LEVEL[node.tier];
                    const nPreOk = node.requires.every((r) => ai.skills.includes(r));
                    const nodeState = owned
                      ? 'owned'
                      : avail
                        ? 'avail'
                        : !nPreOk
                          ? 'need-prereq'
                          : !nLvlOk
                            ? 'need-level'
                            : 'need-res';
                    const isSel = selectedSkillId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`skill-node ${nodeState} ${isSel ? 'selected' : ''}`}
                        style={{
                          left: `${node.x}%`,
                          top: `${node.y}%`,
                          borderColor: owned || isSel ? def.accent : undefined,
                        }}
                        onClick={() => setSelectedSkillId(node.id)}
                      >
                        <span className="skill-tier">
                          T{node.tier} • Nv.{SKILL_MIN_LEVEL[node.tier]}+
                        </span>
                        <span className="skill-name">{node.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="skill-inspector">
                  <div className="skill-insp-head">
                    <strong>{activeSkill.name}</strong>
                    <span className="badge">
                      Tier {activeSkill.tier} • Requer Nv.{reqLevel}+
                    </span>
                  </div>
                  <p className="item-desc">{activeSkill.description}</p>

                  {skillEffects.length > 0 && (
                    <div className="effect-pills">
                      {skillEffects.map((ef) => (
                        <span key={ef} className="effect-pill">
                          {ef}
                        </span>
                      ))}
                    </div>
                  )}

                  {skillOwned ? (
                    <span className="badge badge-ok">✓ Habilidade Desbloqueada</span>
                  ) : (
                    <>
                      <ul className="req-checklist">
                        <li className={levelOk ? 'ok' : 'miss'}>
                          {levelOk ? <Check size={12} /> : <X size={12} />}
                          <span>
                            Nível da IA: {ai.level} / {reqLevel}
                            {!levelOk && ` (evolua +${reqLevel - ai.level} níveis)`}
                          </span>
                        </li>
                        {activeSkill.requires.length > 0 && (
                          <li className={prereqsOk ? 'ok' : 'miss'}>
                            {prereqsOk ? <Check size={12} /> : <X size={12} />}
                            <span>
                              {prereqsOk
                                ? 'Pré-requisitos concluídos'
                                : `Requer: ${missingPrereqs.join(' e ')}`}
                            </span>
                          </li>
                        )}
                        <li className={skillMoneyOk ? 'ok' : 'miss'}>
                          {skillMoneyOk ? <Check size={12} /> : <X size={12} />}
                          <span>Dinheiro: {formatMoney(skillCost.money)}</span>
                        </li>
                        <li className={skillDataOk ? 'ok' : 'miss'}>
                          {skillDataOk ? <Check size={12} /> : <X size={12} />}
                          <span>Dados: {formatData(skillCost.data)}</span>
                        </li>
                      </ul>

                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={!skillUnlockable}
                        onClick={() => onUnlockSkill(selectedId, activeSkill.id)}
                      >
                        {skillUnlockable
                          ? `Desbloquear (${formatMoney(skillCost.money)} + ${formatData(skillCost.data)})`
                          : !levelOk
                            ? `Bloqueado — Requer Nível ${reqLevel}`
                            : !prereqsOk
                              ? 'Bloqueado — Falta habilidade anterior'
                              : 'Bloqueado — Recursos insuficientes'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Drawer>
  );
};
