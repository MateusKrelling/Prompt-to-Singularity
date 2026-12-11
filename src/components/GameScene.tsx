import React, { useState } from 'react';
import { AI_SPRITES, HARDWARE_SPRITES, getLocationSceneSprite } from '../game/assets';
import { AI_TYPE_ORDER, AI_TYPES, HARDWARE_DEFS, LOCATIONS } from '../game/data';
import { formatData, formatMoney } from '../game/format';
import type { AITypeId, DerivedMetrics, GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface FloatText {
  id: number;
  x: number;
  y: number;
  text: string;
}

interface GameSceneProps {
  state: GameState;
  metrics: DerivedMetrics;
  onCoreClick: () => void;
  onDataClick: () => void;
  onSelectAI: (id: AITypeId) => void;
}

export const GameScene: React.FC<GameSceneProps> = ({
  state,
  metrics,
  onCoreClick,
  onDataClick,
  onSelectAI,
}) => {
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [dataFloats, setDataFloats] = useState<FloatText[]>([]);
  const loc = LOCATIONS[state.location];
  const sceneUrl = getLocationSceneSprite(state.location, state.singularities);

  const handleCoreClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    onCoreClick();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    setFloats((prev) => [...prev.slice(-8), { id, x, y, text: `+${formatMoney(metrics.promptGain)}` }]);
    setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 850);
  };

  const handleDataClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    onDataClick();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    setDataFloats((prev) => [...prev.slice(-8), { id, x, y, text: `+${formatData(metrics.dataClickGain)}` }]);
    setTimeout(() => {
      setDataFloats((prev) => prev.filter((f) => f.id !== id));
    }, 850);
  };

  const unlockedAIs = AI_TYPE_ORDER.filter((id) => state.ais[id]?.unlocked);
  const ownedComputeHw = HARDWARE_DEFS.filter(
    (h) => h.computeAdd > 0 && (state.hardware[h.id] ?? 0) > 0,
  );

  const heatAlpha = state.heat > 65 ? Math.min(0.35, ((state.heat - 65) / 35) * 0.35) : 0;

  return (
    <div className="scene-viewport">
      <div className="scene-stage">
        <img src={sceneUrl} alt={loc.name} className="scene-bg" />

        {heatAlpha > 0 && (
          <div
            className="scene-heat-tint"
            style={{ backgroundColor: `rgba(239, 68, 68, ${heatAlpha})` }}
          />
        )}
        {metrics.hypeActive && <div className="scene-hype-glow" />}

        {/* Core click spot */}
        <button
          type="button"
          className="scene-core-spot"
          style={{ left: `${loc.coreSpot.x}%`, top: `${loc.coreSpot.y}%` }}
          onClick={handleCoreClick}
          title="Clique para rodar um Prompt manual"
        >
          <span className="scene-core-ring" />
          <span className="scene-core-label">PROMPT</span>
          {floats.map((f) => (
            <span key={f.id} className="float-gain" style={{ left: f.x, top: f.y }}>
              {f.text}
            </span>
          ))}
        </button>

        {/* Data click spot next to PROMPT */}
        <button
          type="button"
          className="scene-core-spot scene-data-spot"
          style={{ left: `${loc.coreSpot.x + 11}%`, top: `${loc.coreSpot.y + 4}%` }}
          onClick={handleDataClick}
          title="Clique para coletar Dados manualmente"
        >
          <span className="scene-core-ring" />
          <span className="scene-core-label">DADOS</span>
          {dataFloats.map((f) => (
            <span key={f.id} className="float-gain float-data" style={{ left: f.x, top: f.y }}>
              {f.text}
            </span>
          ))}
        </button>

        {/* Owned compute hardware row */}
        {ownedComputeHw.length > 0 && (
          <div className="scene-hw-row">
            {ownedComputeHw.map((hw) => (
              <div key={hw.id} className="scene-hw-chip" title={`${hw.name} x${state.hardware[hw.id]}`}>
                <PixelSprite src={HARDWARE_SPRITES[hw.id] ?? ''} alt={hw.name} size={36} />
                <span className="scene-hw-count">x{state.hardware[hw.id]}</span>
              </div>
            ))}
          </div>
        )}

        {/* Unlocked AIs floor row */}
        {unlockedAIs.length > 0 && (
          <div className="scene-ai-row">
            {unlockedAIs.map((id) => {
              const ai = state.ais[id];
              const def = AI_TYPES[id];
              const isHall = ai.hallucinatingUntil > state.lastTickAt;
              return (
                <button
                  key={id}
                  type="button"
                  className={`scene-ai-unit ${!ai.enabled ? 'is-off' : ''} ${isHall ? 'is-hall' : ''}`}
                  onClick={() => onSelectAI(id)}
                  title={`${def.name} (Nv.${ai.level}) — Clique para abrir árvore de habilidades`}
                >
                  <PixelSprite src={AI_SPRITES[id]} alt={def.name} size={48} />
                  <span className="scene-ai-tag" style={{ borderColor: def.accent }}>
                    {def.codename} Nv.{ai.level}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
