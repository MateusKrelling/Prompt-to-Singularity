import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  LocateFixed,
  Lock,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { RESOURCE_SPRITES } from '../game/assets';
import { NEURAL_NODES, SINGULARITY_COMPUTE_REQ } from '../game/data';
import { canUnlockNeuralNode } from '../game/engine';
import { formatFlops } from '../game/format';
import type { DerivedMetrics, GameState, NeuralNodeDef } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface NeuralTreeModalProps {
  state: GameState;
  metrics: DerivedMetrics;
  onUnlockNode: (nodeId: string) => void;
  onTriggerSingularity: () => void;
  onClose: () => void;
}

const BRANCH_COLORS: Record<NeuralNodeDef['branch'], string> = {
  core: '#fbbf24',
  compute: '#22d3ee',
  thermal: '#38bdf8',
  alignment: '#10b981',
  singularity: '#f59e0b',
};

export const NeuralTreeModal: React.FC<NeuralTreeModalProps> = ({
  state,
  metrics,
  onUnlockNode,
  onTriggerSingularity,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>('nn_root');
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.88);
  const [confirmSingularity, setConfirmSingularity] = useState(false);

  const draggingRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  // Determine which nodes are visible: unlocked, immediately unlockable, or 1 step beyond an unlockable node
  const visibleNodeIds = useMemo(() => {
    const set = new Set<string>(['nn_root']);
    for (const id of state.neuralNodes) set.add(id);

    // Add children of unlocked nodes
    for (const n of NEURAL_NODES) {
      if (n.requires.some((req) => set.has(req))) {
        set.add(n.id);
      }
    }
    // Add 1 more hop so player sees the growing constellation silhouette
    const snapshot = new Set(set);
    for (const n of NEURAL_NODES) {
      if (n.requires.some((req) => snapshot.has(req))) {
        set.add(n.id);
      }
    }
    return set;
  }, [state.neuralNodes]);

  const visibleNodes = useMemo(
    () => NEURAL_NODES.filter((n) => visibleNodeIds.has(n.id)),
    [visibleNodeIds],
  );

  const selectedNode =
    NEURAL_NODES.find((n) => n.id === selectedId) ?? NEURAL_NODES[0];
  const isSelectedUnlocked = state.neuralNodes.includes(selectedNode.id);
  const isSelectedUnlockable = canUnlockNeuralNode(state, selectedNode.id);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-id]')) return;
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    setPan({
      x: draggingRef.current.origPanX + dx,
      y: draggingRef.current.origPanY + dy,
    });
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.min(1.8, Math.max(0.45, Number((z + delta).toFixed(2)))));
  };

  const hasArchitect = Boolean(state.ais.architect?.unlocked);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Rede Neural da Singularidade">
      <div className="modal-card wide">
        <div className="modal-header">
          <h3 className="modal-title">
            <PixelSprite src={RESOURCE_SPRITES.quantumCore} alt="Núcleo Quântico" size={22} />
            Rede Neural Quântica
            <span className="stat-pill warn mono" style={{ marginLeft: 8 }}>
              {state.quantumCores} Núcleos Quânticos
            </span>
          </h3>
          <button className="btn btn-icon" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <div className="neural-layout">
          {/* Interactive Pan & Zoom Constellation Canvas */}
          <div
            className="neural-canvas-wrap"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
          >
            <svg
              width="100%"
              height="100%"
              viewBox="-660 -320 1320 680"
              style={{ display: 'block', width: '100%', height: '100%' }}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Synapse Edges */}
                {visibleNodes.map((node) =>
                  node.requires.map((reqId) => {
                    const parent = NEURAL_NODES.find((p) => p.id === reqId);
                    if (!parent || !visibleNodeIds.has(parent.id)) return null;
                    const bothUnlocked =
                      state.neuralNodes.includes(node.id) &&
                      state.neuralNodes.includes(parent.id);
                    const parentUnlocked = state.neuralNodes.includes(parent.id);
                    return (
                      <line
                        key={`${parent.id}-${node.id}`}
                        x1={parent.x}
                        y1={parent.y}
                        x2={node.x}
                        y2={node.y}
                        stroke={
                          bothUnlocked
                            ? BRANCH_COLORS[node.branch]
                            : parentUnlocked
                              ? 'rgba(226, 232, 240, 0.35)'
                              : 'rgba(148, 163, 184, 0.14)'
                        }
                        strokeWidth={bothUnlocked ? 3 : 1.75}
                        strokeDasharray={bothUnlocked ? undefined : '5 5'}
                      />
                    );
                  }),
                )}

                {/* Neural Nodes */}
                {visibleNodes.map((node) => {
                  const unlocked = state.neuralNodes.includes(node.id);
                  const prereqsMet = node.requires.every((r) =>
                    state.neuralNodes.includes(r),
                  );
                  const affordable = unlocked ? false : canUnlockNeuralNode(state, node.id);
                  const isSelected = selectedNode.id === node.id;
                  const color = BRANCH_COLORS[node.branch];

                  return (
                    <g
                      key={node.id}
                      data-node-id={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(node.id);
                      }}
                    >
                      {isSelected && (
                        <circle
                          r={34}
                          fill="none"
                          stroke="#eef2f6"
                          strokeWidth={1.6}
                          strokeDasharray="4 4"
                        />
                      )}
                      <circle
                        r={26}
                        fill={
                          unlocked
                            ? color
                            : prereqsMet
                              ? '#171e27'
                              : '#0e1319'
                        }
                        stroke={
                          unlocked
                            ? '#ffffff'
                            : affordable
                              ? color
                              : prereqsMet
                                ? 'rgba(226, 232, 240, 0.35)'
                                : 'rgba(148, 163, 184, 0.18)'
                        }
                        strokeWidth={unlocked || affordable ? 2.5 : 1.5}
                        opacity={unlocked || prereqsMet ? 1 : 0.55}
                      />
                      <text
                        y={4}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        fill={unlocked ? '#090d11' : prereqsMet ? '#eef2f6' : '#64748b'}
                      >
                        {unlocked ? 'OK' : `${node.cost} NQ`}
                      </text>
                      <text
                        y={50}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="600"
                        fontFamily="Space Grotesk, sans-serif"
                        fill={unlocked || prereqsMet ? '#eef2f6' : '#64748b'}
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>

            <div className="neural-controls">
              <button
                className="btn btn-sm btn-icon"
                onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))}
                title="Aumentar Zoom"
                aria-label="Aumentar Zoom"
              >
                <ZoomIn size={14} />
              </button>
              <button
                className="btn btn-sm btn-icon"
                onClick={() => setZoom((z) => Math.max(0.45, z - 0.15))}
                title="Diminuir Zoom"
                aria-label="Diminuir Zoom"
              >
                <ZoomOut size={14} />
              </button>
              <button
                className="btn btn-sm btn-icon"
                onClick={() => {
                  setPan({ x: 0, y: 0 });
                  setZoom(0.88);
                }}
                title="Centralizar Rede"
                aria-label="Centralizar Rede"
              >
                <LocateFixed size={14} />
              </button>
            </div>
          </div>

          {/* Right Sidebar: Selected Node Details + Prestige Trigger */}
          <div className="neural-sidebar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="section-heading">Sinapse Selecionada</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{selectedNode.name}</div>
              <div className="list-card-desc" style={{ fontSize: 12.5 }}>
                {selectedNode.description}
              </div>
              <div className="stat-pill cyan" style={{ padding: '6px 9px', fontSize: 11.5 }}>
                {selectedNode.effectSummary}
              </div>

              {selectedNode.requires.length > 0 && (
                <ul className="req-checklist">
                  {selectedNode.requires.map((id) => {
                    const reqName = NEURAL_NODES.find((n) => n.id === id)?.name ?? id;
                    const done = state.neuralNodes.includes(id);
                    return (
                      <li key={id} className={done ? 'ok' : 'miss'}>
                        <span>
                          {done ? '✓' : '✗'} Pré-requisito: {reqName}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}

              {isSelectedUnlocked ? (
                <div
                  className="stat-pill pos"
                  style={{
                    padding: '8px 10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    justifyContent: 'center',
                  }}
                >
                  <Check size={14} /> Sinapse Ativa Permanentemente
                </div>
              ) : (
                (() => {
                  const prereqsOk = selectedNode.requires.every((r) => state.neuralNodes.includes(r));
                  const coresOk = state.quantumCores >= selectedNode.cost;
                  return (
                    <button
                      id={`unlock-${selectedNode.id}`}
                      className={`btn ${isSelectedUnlockable ? 'btn-amber-solid' : ''}`}
                      disabled={!isSelectedUnlockable}
                      onClick={() => onUnlockNode(selectedNode.id)}
                    >
                      {isSelectedUnlockable ? <Sparkles size={14} /> : <Lock size={14} />}
                      {isSelectedUnlockable
                        ? `Desbloquear (${selectedNode.cost} NQ)`
                        : !prereqsOk
                          ? 'Bloqueado — Falta sinapse anterior'
                          : !coresOk
                            ? `Faltam ${selectedNode.cost - state.quantumCores} NQ`
                            : `Desbloquear (${selectedNode.cost} NQ)`}
                    </button>
                  );
                })()
              )}
            </div>

            {/* Singularity Prestige Box */}
            <div className="prestige-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 13.5, color: '#fbbf24' }}>
                  A Singularidade
                </strong>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  {Math.round(metrics.singularityProgress * 100)}%
                </span>
              </div>
              <div className="mini-bar">
                <div
                  className="mini-bar-fill"
                  style={{
                    width: `${metrics.singularityProgress * 100}%`,
                    backgroundColor: '#fbbf24',
                  }}
                />
              </div>
              <div className="list-card-desc" style={{ fontSize: 11.5 }}>
                Requisitos: <strong>Mega-Nacional</strong>, <strong>{formatFlops(SINGULARITY_COMPUTE_REQ)}</strong> de Compute (
                <span className="mono">{formatFlops(metrics.totalCompute)}</span>) e{' '}
                <strong>IA Arquiteta</strong> ({hasArchitect ? '✓ OK' : '✗ Faltando'}).
              </div>
              <div className="list-card-desc" style={{ fontSize: 11.5 }}>
                <strong>Reseta:</strong> Local (volta ao Quarto), Dinheiro, Dados, Hardware, Pesquisas e IAs.<br />
                <strong>Mantém:</strong> Núcleos Quânticos (NQ) e todas as Sinapses compradas.<br />
                Os NQ ganhos escalam com o <strong>Dinheiro total ganho neste ciclo</strong>:{' '}
                <strong className="mono" style={{ color: '#fbbf24' }}>
                  +{metrics.pendingQuantumCores} NQ
                </strong>
                .
              </div>

              {!confirmSingularity ? (
                <button
                  id="btn-trigger-singularity"
                  className={`btn ${metrics.canPrestige ? 'btn-amber-solid' : ''}`}
                  disabled={!metrics.canPrestige}
                  onClick={() => setConfirmSingularity(true)}
                >
                  <Sparkles size={14} />
                  {metrics.canPrestige
                    ? `Ativar Singularidade (+${metrics.pendingQuantumCores} NQ)`
                    : 'Requisitos Pendentes'}
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-amber-solid"
                    style={{ flex: 1 }}
                    onClick={() => {
                      onTriggerSingularity();
                      setConfirmSingularity(false);
                    }}
                  >
                    Confirmar Ascensão!
                  </button>
                  <button
                    className="btn"
                    onClick={() => setConfirmSingularity(false)}
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
