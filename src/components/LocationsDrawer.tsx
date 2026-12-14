import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { LOCATIONS, LOCATION_ORDER } from '../game/data';
import { locationIndex } from '../game/engine';
import { formatData, formatMoney } from '../game/format';
import type { GameState, LocationId } from '../game/types';
import { Drawer } from './Drawer';

interface LocationsDrawerProps {
  state: GameState;
  onBuyLocation: (id: LocationId) => void;
  onClose: () => void;
}

export const LocationsDrawer: React.FC<LocationsDrawerProps> = ({
  state,
  onBuyLocation,
  onClose,
}) => {
  const curIdx = locationIndex(state.location);

  return (
    <Drawer
      title="Expansão & Locais"
      subtitle="Cada novo local libera funcionalidades, IAs, refrigeração base e maior limite de hardware"
      onClose={onClose}
    >
      <div className="drawer-list">
        {LOCATION_ORDER.map((id, idx) => {
          const def = LOCATIONS[id];
          const isCurrent = id === state.location;
          const isOwned = idx <= curIdx;
          const isNext = idx === curIdx + 1;
          const hasMoney = state.money >= def.moneyCost;
          const hasData = state.data >= def.dataCost;
          const canBuy = isNext && hasMoney && hasData;
          const progress = isNext
            ? Math.min(
                1,
                (Math.min(1, state.money / def.moneyCost) +
                  Math.min(1, state.data / def.dataCost)) /
                  2,
              )
            : 0;

          return (
            <div
              key={id}
              className={`item-card ${isCurrent ? 'is-active' : isOwned ? 'is-done' : ''}`}
            >
              <div className="item-head">
                <strong>{def.name}</strong>
                {isCurrent ? (
                  <span className="badge badge-ok">Atual</span>
                ) : isOwned ? (
                  <span className="badge">
                    <CheckCircle2 size={12} /> Concluído
                  </span>
                ) : (
                  <span className="badge">
                    Limite: {def.hardwareCap} Compute • {def.moneyMult}x Dinheiro
                  </span>
                )}
              </div>
              <p className="item-desc">{def.subtitle}</p>
              <ul className="loc-unlocks">
                {def.unlockText.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {isNext && (
                <>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={!canBuy}
                    onClick={() => onBuyLocation(id)}
                  >
                    Mudar para {def.name} (
                    <span className={hasMoney ? '' : 'cost-miss'}>
                      {formatMoney(def.moneyCost)}
                    </span>
                    {' + '}
                    <span className={hasData ? '' : 'cost-miss'}>
                      {formatData(def.dataCost)}
                    </span>
                    )
                  </button>
                </>
              )}
              {idx > curIdx + 1 && (
                <div className="lock-note">
                  Requer local anterior: {LOCATIONS[LOCATION_ORDER[idx - 1]].name}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Drawer>
  );
};
