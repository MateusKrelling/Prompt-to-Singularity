import React, { useEffect, useState } from 'react';
import { AI_SPRITES, getLocationSceneSprite } from '../game/assets';
import { AI_TYPE_ORDER, AI_TYPES, LOCATIONS } from '../game/data';
import { formatData, formatMoney } from '../game/format';
import type { AITypeId, DerivedMetrics, GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';
import { SceneMonitorsOverlay } from './SceneMonitorsOverlay';

interface FloatText {
  id: number;
  x: number;
  y: number;
  text: string;
}

interface WalkerPos {
  x: number;
  y: number;
  flip: boolean;
}

interface GameSceneProps {
  state: GameState;
  metrics: DerivedMetrics;
  onCoreClick: () => void;
  onDataClick: () => void;
  onCollectDrop: () => string;
  onFixTrainingError: (aiId: AITypeId, errorId: string) => void;
  onSelectAI: (id: AITypeId) => void;
}

/** Picks a random point inside the isometric walkable floor diamond */
function randomFloorPoint(): { x: number; y: number } {
  // Sample u, v in [-1, 1] inside diamond |u| + |v| <= 1
  const u = Math.random() * 2 - 1;
  const maxV = 1 - Math.abs(u);
  const v = (Math.random() * 2 - 1) * maxV;
  return {
    x: 49 + u * 18,
    y: 62 + v * 13,
  };
}

function createInitialWalkers(): Record<AITypeId, WalkerPos> {
  const map = {} as Record<AITypeId, WalkerPos>;
  const starts: [number, number][] = [
    [42, 58],
    [56, 60],
    [48, 67],
    [38, 64],
    [58, 66],
    [46, 55],
    [52, 70],
  ];
  AI_TYPE_ORDER.forEach((id, i) => {
    const [x, y] = starts[i % starts.length];
    map[id] = { x, y, flip: i % 2 === 0 };
  });
  return map;
}

export const GameScene: React.FC<GameSceneProps> = ({
  state,
  metrics,
  onCoreClick,
  onDataClick,
  onCollectDrop,
  onFixTrainingError,
  onSelectAI,
}) => {
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [dataFloats, setDataFloats] = useState<FloatText[]>([]);
  const [dropToast, setDropToast] = useState<{ id: number; x: number; y: number; text: string } | null>(null);
  const [walkers, setWalkers] = useState<Record<AITypeId, WalkerPos>>(createInitialWalkers);

  const loc = LOCATIONS[state.location];
  const sceneUrl = getLocationSceneSprite(state.location, state.singularities);

  // Autonomous office patrol for unlocked AIs
  useEffect(() => {
    const id = setInterval(() => {
      setWalkers((prev) => {
        const next = { ...prev };
        // Move 2-3 AIs smoothly each tick so movement looks organic and lively
        for (const aiId of AI_TYPE_ORDER) {
          if (Math.random() < 0.45) {
            const target = randomFloorPoint();
            next[aiId] = {
              x: target.x,
              y: target.y,
              flip: target.x < prev[aiId].x,
            };
          }
        }
        return next;
      });
    }, 3200);
    return () => clearInterval(id);
  }, []);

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
  const heatAlpha = state.heat > 65 ? Math.min(0.35, ((state.heat - 65) / 35) * 0.35) : 0;
  const dropSec = state.activeDrop
    ? Math.max(0, Math.ceil((state.activeDrop.expiresAt - state.lastTickAt) / 1000))
    : 0;

  return (
    <div className="scene-viewport">
      <div className="scene-stage">
        <img src={sceneUrl} alt={loc.name} className="scene-bg" />
        <SceneMonitorsOverlay location={state.location} staff={state.staff ?? []} />

        {/* Clickable Training Error bubbles directly on the scene (Game Dev Tycoon style!) */}
        {(state.trainings ?? []).flatMap((t) =>
          t.errors.map((err) => (
            <button
              key={err.id}
              type="button"
              className="scene-training-error"
              style={{ left: `${err.x}%`, top: `${err.y}%` }}
              onClick={() => onFixTrainingError(t.aiId, err.id)}
              title={`Erro no estudo de ${AI_TYPES[t.aiId].codename} — Clique para corrigir (+7%)`}
            >
              <span>⚠ {err.label}</span>
              <small>{AI_TYPES[t.aiId].codename}</small>
            </button>
          )),
        )}

        {heatAlpha > 0 && (
          <div
            className="scene-heat-tint"
            style={{ backgroundColor: `rgba(239, 68, 68, ${heatAlpha})` }}
          />
        )}
        {metrics.hypeActive && <div className="scene-hype-glow" />}
        {metrics.pulseActive && <div className="scene-pulse-glow" />}

        {/* Walking AIs patrolling the office floor */}
        {unlockedAIs.map((id) => {
          const ai = state.ais[id];
          const def = AI_TYPES[id];
          const pos = walkers[id];
          const isHall = ai.hallucinatingUntil > state.lastTickAt;
          const isReboot = ai.rebootingUntil > state.lastTickAt;
          const isHacked = (ai.hackedUntil ?? 0) > state.lastTickAt;
          const canWalk = ai.enabled && !isHall && !isReboot;

          return (
            <button
              key={id}
              type="button"
              className={`walking-ai ${canWalk ? 'is-walking' : 'is-stopped'} ${!ai.enabled ? 'is-off' : ''}`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: Math.round(pos.y),
              }}
              onClick={() => onSelectAI(id)}
              title={`${def.name} (Nv.${ai.level}) — Clique para abrir árvore de habilidades`}
            >
              {isHall && <span className="scene-ai-status danger">⚠ ALUCINANDO</span>}
              {!isHall && isReboot && <span className="scene-ai-status warn">↻ REINICIANDO</span>}
              {!isHall && !isReboot && isHacked && (
                <span className="scene-ai-status danger">🔓 -20%</span>
              )}
              {!isHall && !isReboot && !isHacked && !ai.enabled && (
                <span className="scene-ai-status muted">⏸ PAUSADA</span>
              )}
              {!isHall && !isReboot && !isHacked && ai.enabled && ai.overclocked && (
                <span className="scene-ai-status amber">⚡ OC</span>
              )}
              <span className={`walking-sprite-wrap ${pos.flip ? 'is-flipped' : ''}`}>
                <PixelSprite src={AI_SPRITES[id]} alt={def.name} size={38} />
              </span>
              <span className="scene-ai-tag" style={{ borderColor: def.accent }}>
                {def.codename} Nv.{ai.level}
              </span>
            </button>
          );
        })}

        {/* Active Combo Indicator above right-corner PROMPT & DADOS buttons */}
        {metrics.comboMultiplier > 1.01 && (
          <div
            className="scene-combo-badge mono"
            style={{ left: '78%', top: '34%' }}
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

        {/* PROMPT & DADOS buttons: exact same size, placed cleanly on the right side next to the grey counter */}
        <button
          type="button"
          className="scene-core-spot"
          style={{ left: '74%', top: '46%' }}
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

        <button
          type="button"
          className="scene-core-spot scene-data-spot"
          style={{ left: '82%', top: '46%' }}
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
    </div>
  );
};
