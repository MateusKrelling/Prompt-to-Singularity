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
      subtitle="Desbloqueie novas tecnologias e multiplicadores permanentes neste ciclo"
      onClose={onClose}
    >
      {!unlocked ? (
        <div className="lock-panel">
          <strong>Painel Bloqueado</strong>
          <p>Requer local: {LOCATIONS.escritorio.name}</p>
        </div>
      ) : (
        <div className="drawer-list">
          {RESEARCH_DEFS.map((r) => {
            const done = state.researched.includes(r.id);
            const locOk = locationReached(state.location, r.location);
            const missingReqs = (r.requires ?? [])
              .filter((req) => !state.researched.includes(req))
              .map((req) => RESEARCH_DEFS.find((x) => x.id === req)?.name ?? req);
            const reqOk = missingReqs.length === 0;
            const hasMoney = state.money >= r.moneyCost;
            const hasData = state.data >= r.dataCost;
            const canBuy = !done && locOk && reqOk && hasMoney && hasData;

            return (
              <div key={r.id} className={`item-card ${done ? 'is-done' : !locOk || !reqOk ? 'is-locked' : ''}`}>
                <div className="item-head">
                  <strong>{r.name}</strong>
                  {done && <span className="badge badge-ok">✓ Concluída</span>}
                </div>
                <p className="item-desc">{r.description}</p>
                <div className="item-stats">
                  <span className="stat-emerald">{r.effectText}</span>
                </div>
                {!done && (
                  !locOk ? (
                    <div className="lock-note">Requer local: {LOCATIONS[r.location].name}</div>
                  ) : !reqOk ? (
                    <div className="lock-note">Requer pesquisa: {missingReqs.join(', ')}</div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm btn-cyan"
                      disabled={!canBuy}
                      onClick={() => onBuy(r.id)}
                    >
                      Pesquisar (
                      <span className={hasMoney ? '' : 'cost-miss'}>
                        {formatMoney(r.moneyCost)}
                      </span>
                      {' + '}
                      <span className={hasData ? '' : 'cost-miss'}>
                        {formatData(r.dataCost)}
                      </span>
                      )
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
