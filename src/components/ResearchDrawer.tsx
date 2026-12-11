import React from 'react';
import { LOCATIONS, RESEARCH_DEFS } from '../game/data';
import { hasFeature, locationReached } from '../game/engine';
import { formatData, formatMoney } from '../game/format';
import type { GameState } from '../game/types';
import { Drawer } from './Drawer';

interface ResearchDrawerProps {
  state: GameState;
  onBuy: (id: string) => void;
  onClose: () => void;
}

export const ResearchDrawer: React.FC<ResearchDrawerProps> = ({
  state,
  onBuy,
  onClose,
}) => {
  const unlocked = hasFeature(state, 'research');

  return (
    <Drawer
      title="Pesquisa & Desenvolvimento"
      subtitle="Desbloqueie novas tecnologias para seu cluster"
      onClose={onClose}
    >
      {!unlocked ? (
        <div className="lock-panel">
          <strong>Painel Bloqueado</strong>
          <p>Requer: {LOCATIONS.escritorio.name}</p>
        </div>
      ) : (
        <div className="drawer-list">
          {RESEARCH_DEFS.map((r) => {
            const done = state.researched.includes(r.id);
            const locOk = locationReached(state.location, r.location);
            const reqOk = !r.requires || r.requires.every((req) => state.researched.includes(req));
            const canBuy =
              !done && locOk && reqOk && state.money >= r.moneyCost && state.data >= r.dataCost;

            return (
              <div key={r.id} className={`item-card ${done ? 'is-done' : !locOk || !reqOk ? 'is-locked' : ''}`}>
                <div className="item-head">
                  <strong>{r.name}</strong>
                  {done && <span className="badge badge-ok">Concluída</span>}
                </div>
                <p className="item-desc">{r.description}</p>
                <div className="item-stats">
                  <span>{r.effectText}</span>
                </div>
                {!done && (
                  !locOk ? (
                    <div className="lock-note">Requer: {LOCATIONS[r.location].name}</div>
                  ) : !reqOk ? (
                    <div className="lock-note">Requer pesquisa anterior</div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm btn-cyan"
                      disabled={!canBuy}
                      onClick={() => onBuy(r.id)}
                    >
                      Pesquisar ({formatMoney(r.moneyCost)} + {formatData(r.dataCost)})
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
};
