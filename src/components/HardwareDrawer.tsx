import React from 'react';
import { HARDWARE_SPRITES } from '../game/assets';
import { HARDWARE_DEFS, LOCATIONS, RESEARCH_DEFS } from '../game/data';
import { getHardwareCost, getHardwareSellValue, locationReached } from '../game/engine';
import { formatFlops, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';
import { Drawer } from './Drawer';
import { PixelSprite } from './PixelSprite';

interface HardwareDrawerProps {
  state: GameState;
  metrics: DerivedMetrics;
  onBuy: (id: string) => void;
  onSell: (id: string) => void;
  onClose: () => void;
}

export const HardwareDrawer: React.FC<HardwareDrawerProps> = ({
  state,
  metrics,
  onBuy,
  onSell,
  onClose,
}) => {
  const capFull = metrics.computeUnits >= metrics.computeCap;

  return (
    <Drawer
      title="Infraestrutura & Hardware"
      subtitle={`Capacidade de Compute: ${metrics.computeUnits} / ${metrics.computeCap} unidades`}
      onClose={onClose}
    >
      <div className="drawer-list">
        {HARDWARE_DEFS.map((hw) => {
          const count = state.hardware[hw.id] ?? 0;
          const cost = getHardwareCost(hw, count);
          const sellVal = getHardwareSellValue(hw, count);
          const locOk = locationReached(state.location, hw.location);
          const resOk = !hw.requiredResearch || state.researched.includes(hw.requiredResearch);
          const reqResName = hw.requiredResearch
            ? RESEARCH_DEFS.find((r) => r.id === hw.requiredResearch)?.name
            : null;
          const isCompute = hw.computeAdd > 0;
          const canBuy = locOk && resOk && state.money >= cost && (!isCompute || !capFull);

          return (
            <div key={hw.id} className={`item-card ${!locOk || !resOk ? 'is-locked' : ''}`}>
              <div className="item-head">
                <PixelSprite src={HARDWARE_SPRITES[hw.id] ?? ''} alt={hw.name} size={32} />
                <div className="item-title">
                  <strong>{hw.name}</strong>
                  <span className="badge mono">x{count}</span>
                </div>
              </div>
              <p className="item-desc">{hw.description}</p>
              <div className="item-stats">
                {hw.computeAdd > 0 && <span>+{formatFlops(hw.computeAdd)}</span>}
                {hw.coolingAdd > 0 && <span>+{hw.coolingAdd} Refrig.</span>}
                {hw.energyDiscount && <span>-{Math.round(hw.energyDiscount * 100)}% Energia</span>}
                {hw.energyCostPerSec > 0 && <span>-{formatMoney(hw.energyCostPerSec)}/s</span>}
              </div>

              {!locOk ? (
                <div className="lock-note">Requer: {LOCATIONS[hw.location].name}</div>
              ) : !resOk ? (
                <div className="lock-note">Requer pesquisa: {reqResName}</div>
              ) : (
                <div className="item-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={!canBuy}
                    onClick={() => onBuy(hw.id)}
                  >
                    {isCompute && capFull ? 'Limite atingido' : `Comprar ${formatMoney(cost)}`}
                  </button>
                  {count > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => onSell(hw.id)}
                    >
                      Vender (+{formatMoney(sellVal)})
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Drawer>
  );
};
