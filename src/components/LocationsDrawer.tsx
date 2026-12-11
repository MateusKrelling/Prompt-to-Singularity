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
      subtitle="Cada novo local libera funcionalidades, IAs e maior capacidade"
      onClose={onClose}
    >
      <div className="drawer-list">
        {LOCATION_ORDER.map((id, idx) => {
          const def = LOCATIONS[id];
          const isCurrent = id === state.location;
          const isOwned = idx <= curIdx;
          const isNext = idx === curIdx + 1;
          const canBuy =
            isNext && state.money >= def.moneyCost && state.data >= def.dataCost;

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
                  <span className="badge">Cap: {def.hardwareCap} hw • {def.moneyMult}x $</span>
                )}
              </div>
              <p className="item-desc">{def.subtitle}</p>
              <ul className="loc-unlocks">
                {def.unlockText.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {isNext && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={!canBuy}
                  onClick={() => onBuyLocation(id)}
                >
                  Mudar para {def.name} ({formatMoney(def.moneyCost)} + {formatData(def.dataCost)})
                </button>
              )}
              {idx > curIdx + 1 && (
                <div className="lock-note">
                  Requer: {LOCATIONS[LOCATION_ORDER[idx - 1]].name}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Drawer>
  );
};
