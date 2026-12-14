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
  onCollectDrop: () => string;
  onSelectAI: (id: AITypeId) => void;
  onOpenHardware: () => void;
}

export const GameScene: React.FC<GameSceneProps> = ({
  state,
  metrics,
  onCoreClick,
  onDataClick,
  onCollectDrop,
  onSelectAI,
  onOpenHardware,
}) => {
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [dataFloats, setDataFloats] = useState<FloatText[]>([]);
  const [dropToast, setDropToast] = useState<{ id: number; x: number; y: number; text: string } | null>(null);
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

  const handleDropClick = () => {
    const drop = state.activeDrop;
    if (!drop) return;
    const text = onCollectDrop();
    if (!text) return;
    const id = Date.now() + Math.random();
    setDropToast({ id, x: drop.x, y: drop.y, text });
    setTimeout(() => {
      setDropToast((prev) => (prev?.id === id ? null : prev));
    }, 1300);
  };

  const unlockedAIs = AI_TYPE_ORDER.filter((id) => state.ais[id]?.unlocked);
  const ownedComputeHw = HARDWARE_DEFS.filter(
    (h) => h.computeAdd > 0 && (state.hardware[h.id] ?? 0) > 0,
  );

  const heatAlpha = state.heat > 65 ? Math.min(0.35, ((state.heat - 65) / 35) * 0.35) : 0;
  const dropSec = state.activeDrop
    ? Math.max(0, Math.ceil((state.activeDrop.expiresAt - state.lastTickAt) / 1000))
    : 0;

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
        {metrics.pulseActive && <div className="scene-pulse-glow" />}

        {/* Active Combo Indicator */}
        {metrics.comboMultiplier > 1.01 && (
          <div
            className="scene-combo-badge mono"
            style={{ left: `${loc.coreSpot.x + 5}%`, top: `${loc.coreSpot.y - 12}%` }}
          >
            COMBO {metrics.comboMultiplier.toFixed(1)}x
          </div>
        )}

        {/* Clickable Scenario Drop (Data Packet / Critical Bug / Viral Spark) */}
        {state.activeDrop && (
          <button
            type="button"
            className={`scene-drop kind-${state.activeDrop.kind}`}
            style={{ left: `${state.activeDrop.x}%`, top: `${state.activeDrop.y}%` }}
            onClick={handleDropClick}
            title="Clique rápido para coletar recompensa!"
          >
            <span className="scene-drop-title">{state.activeDrop.label}</span>
            <span className="scene-drop-timer mono">{dropSec}s</span>
          </button>
        )}

        {dropToast && (
          <div
            className="scene-drop-toast"
            style={{ left: `${dropToast.x}%`, top: `${dropToast.y}%` }}
          >
            {dropToast.text}
          </div>
        )}

        {/* Core click spot */}
        <button
          type="button"
          className="scene-core-spot"
          style={{ left: `${loc.coreSpot.x}%`, top: `${loc.coreSpot.y}%` }}
          onClick={handleCoreClick}
          title={`Rodar Prompt manual (+${formatMoney(metrics.promptGain)}, +0.6°C)`}
        >
          <span className="scene-core-ring" />
          <span className="scene-core-label">PROMPT</span>
          <span className="scene-core-sub mono">+{formatMoney(metrics.promptGain)}</span>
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
          title={`Coletar Dados manualmente (+${formatData(metrics.dataClickGain)})`}
        >
          <span className="scene-core-ring" />
          <span className="scene-core-label">DADOS</span>
          <span className="scene-core-sub mono">+{formatData(metrics.dataClickGain)}</span>
          {dataFloats.map((f) => (
            <span key={f.id} className="float-gain float-data" style={{ left: f.x, top: f.y }}>
              {f.text}
            </span>
          ))}
        </button>
      </div>

      {/* Dedicated bottom-center bar for active AIs & Hardware (outside the room!) */}
      {(unlockedAIs.length > 0 || ownedComputeHw.length > 0) && (
        <div className="active-fleet-bar" aria-label="IAs e Hardware ativos">
          {unlockedAIs.length > 0 && (
            <div className="fleet-group">
              <span className="fleet-label">IAs</span>
              {unlockedAIs.map((id) => {
                const ai = state.ais[id];
                const def = AI_TYPES[id];
                const isHall = ai.hallucinatingUntil > state.lastTickAt;
                const isReboot = ai.rebootingUntil > state.lastTickAt;
                const isHacked = (ai.hackedUntil ?? 0) > state.lastTickAt;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`fleet-chip ${!ai.enabled ? 'is-off' : ''} ${isHall || isHacked ? 'is-alert' : ''}`}
                    style={{ borderColor: isHall || isHacked ? undefined : def.accent }}
                    onClick={() => onSelectAI(id)}
                    title={`${def.name} (Nv.${ai.level}) — Clique para abrir árvore de habilidades`}
                  >
                    <PixelSprite src={AI_SPRITES[id]} alt={def.name} size={22} />
                    <span className="fleet-chip-name">{def.codename}</span>
                    <span className="fleet-chip-lvl mono">Nv.{ai.level}</span>
                    {isHall && <span className="fleet-flag danger">⚠</span>}
                    {!isHall && isReboot && <span className="fleet-flag warn">↻</span>}
                    {!isHall && !isReboot && isHacked && <span className="fleet-flag danger">-20%</span>}
                    {!isHall && !isReboot && !isHacked && ai.enabled && ai.overclocked && (
                      <span className="fleet-flag amber">⚡</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {unlockedAIs.length > 0 && ownedComputeHw.length > 0 && (
            <span className="fleet-divider" />
          )}

          {ownedComputeHw.length > 0 && (
            <div className="fleet-group">
              <span className="fleet-label">HW</span>
              {ownedComputeHw.map((hw) => (
                <button
                  key={hw.id}
                  type="button"
                  className="fleet-chip fleet-hw"
                  onClick={onOpenHardware}
                  title={`${hw.name} x${state.hardware[hw.id]} — Clique para gerenciar Hardware`}
                >
                  <PixelSprite src={HARDWARE_SPRITES[hw.id] ?? ''} alt={hw.name} size={20} />
                  <span className="fleet-chip-lvl mono">x{state.hardware[hw.id]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
