import React, { useState } from 'react';
import { Flame, Power, RefreshCw } from 'lucide-react';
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
  getAILevelCost,
  getSkillCost,
  hasFeature,
  locationReached,
} from '../game/engine';
import { formatData, formatFlops, formatMoney } from '../game/format';
import type { AITypeId, DerivedMetrics, GameState } from '../game/types';
import { Drawer } from './Drawer';
import { PixelSprite } from './PixelSprite';

interface AIDrawerProps {
  state: GameState;
  metrics: DerivedMetrics;
  initialAI?: AITypeId;
  onUnlockAI: (id: AITypeId) => void;
  onUpgradeAI: (id: AITypeId) => void;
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
  onUpgradeAI,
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
  const lvlCost = getAILevelCost(selectedId, ai.level, state.neuralNodes);
  const canUpgrade = ai.unlocked && state.money >= lvlCost.money && state.data >= lvlCost.data;
  const canUnlock =
    !ai.unlocked &&
    locOk &&
    resOk &&
    state.money >= def.unlockMoney &&
    state.data >= def.unlockData;
  const isHall = ai.hallucinatingUntil > state.lastTickAt;
  const overclockUnlocked = hasFeature(state, 'overclock');

  const activeSkill =
    def.skills.find((s) => s.id === selectedSkillId) ?? def.skills[0];
  const skillOwned = ai.skills.includes(activeSkill.id);
  const skillUnlockable = canUnlockAISkill(state, selectedId, activeSkill.id);
  const skillCost = getSkillCost(selectedId, activeSkill, state.neuralNodes);

  return (
    <Drawer
      title="Inteligências Artificiais & Habilidades"
      subtitle="1 unidade por tipo • Evolua o nível e desbloqueie a árvore de habilidades"
      wide
      onClose={onClose}
    >
      <div className="ai-drawer-layout">
        {/* AI selector tabs */}
        <div className="ai-tabs">
          {AI_TYPE_ORDER.map((id) => {
            const d = AI_TYPES[id];
            const st = state.ais[id];
            const locked = !locationReached(state.location, d.location);
            return (
              <button
                key={id}
                type="button"
                className={`ai-tab ${selectedId === id ? 'active' : ''} ${locked ? 'is-locked' : ''}`}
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
                      : locked
                        ? `Requer: ${LOCATIONS[d.location].name}`
                        : 'Bloqueada'}
                  </span>
                </div>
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
                <div className="lock-note">Requer: {LOCATIONS[def.location].name}</div>
              ) : !resOk ? (
                <div className="lock-note">Requer pesquisa: {reqResName}</div>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canUnlock}
                  onClick={() => onUnlockAI(selectedId)}
                >
                  Desbloquear ({formatMoney(def.unlockMoney)} + {formatData(def.unlockData)})
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="ai-controls-bar">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={!canUpgrade}
                  onClick={() => onUpgradeAI(selectedId)}
                >
                  Evoluir Nv.{ai.level + 1} ({formatMoney(lvlCost.money)} +{' '}
                  {formatData(lvlCost.data)})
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
                  >
                    <Flame size={14} /> Overclock
                  </button>
                )}
                {isHall && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onRebootAI(selectedId)}
                  >
                    <RefreshCw size={14} /> Reiniciar
                  </button>
                )}
              </div>

              <div className="item-stats">
                {per.money > 0 && <span>+{formatMoney(per.money)}/s</span>}
                {per.data > 0 && <span>+{formatData(per.data)}/s</span>}
                <span>Compute: {formatFlops(per.compute)}</span>
                <span>Calor: +{per.heat.toFixed(1)}/s</span>
              </div>

              {/* Skill Tree SVG + Inspector */}
              <div className="skill-tree-wrap">
                <div className="skill-tree-canvas">
                  <svg viewBox="0 0 100 104" className="skill-tree-svg" preserveAspectRatio="xMidYMid meet">
                    {def.skills.map((node) =>
                      node.requires.map((reqId) => {
                        const parent = def.skills.find((s) => s.id === reqId);
                        if (!parent) return null;
                        const active = ai.skills.includes(node.id) && ai.skills.includes(parent.id);
                        return (
                          <line
                            key={`${parent.id}-${node.id}`}
                            x1={parent.x}
                            y1={parent.y}
                            x2={node.x}
                            y2={node.y}
                            stroke={active ? def.accent : '#334155'}
                            strokeWidth={active ? 1.4 : 0.9}
                          />
                        );
                      }),
                    )}
                  </svg>

                  {def.skills.map((node) => {
                    const owned = ai.skills.includes(node.id);
                    const avail = canUnlockAISkill(state, selectedId, node.id);
                    const isSel = selectedSkillId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`skill-node ${owned ? 'owned' : avail ? 'avail' : 'locked'} ${isSel ? 'selected' : ''}`}
                        style={{
                          left: `${node.x}%`,
                          top: `${node.y}%`,
                          borderColor: owned || isSel ? def.accent : undefined,
                        }}
                        onClick={() => setSelectedSkillId(node.id)}
                      >
                        <span className="skill-tier">T{node.tier}</span>
                        <span className="skill-name">{node.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="skill-inspector">
                  <div className="skill-insp-head">
                    <strong>{activeSkill.name}</strong>
                    <span className="badge">
                      Tier {activeSkill.tier} (Nv.{SKILL_MIN_LEVEL[activeSkill.tier]}+)
                    </span>
                  </div>
                  <p className="item-desc">{activeSkill.description}</p>
                  {skillOwned ? (
                    <span className="badge badge-ok">Habilidade Desbloqueada</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={!skillUnlockable}
                      onClick={() => onUnlockSkill(selectedId, activeSkill.id)}
                    >
                      Desbloquear ({formatMoney(skillCost.money)} + {formatData(skillCost.data)})
                    </button>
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
