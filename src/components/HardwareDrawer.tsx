import React from 'react';
import { HARDWARE_SPRITES } from '../game/assets';
import { HARDWARE_DEFS, LOCATIONS, RESEARCH_DEFS } from '../game/data';
import { getHardwareCost, getHardwareSellValue, locationReached } from '../game/engine';
import { formatFlops, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState, HardwareCategory } from '../game/types';
import { Drawer } from './Drawer';
import { PixelSprite } from './PixelSprite';

interface HardwareDrawerProps {
  state: GameState;
  metrics: DerivedMetrics;
  onBuy: (id: string) => void;
  onSell: (id: string) => void;
  onClose: () => void;
}

const CAT_LABELS: Record<HardwareCategory, { label: string; note: string }> = {
  compute: { label: 'Compute', note: 'usa slot' },
  cooling: { label: 'Refrigeração', note: 'sem limite' },
  energy: { label: 'Energia', note: 'sem limite' },
};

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
      subtitle={`Slots de Compute: ${metrics.computeUnits} / ${metrics.computeCap} • Refrigeração e Energia não ocupam slots`}
      onClose={onClose}
    >
      <div className="drawer-summary-bar">
        <span>
          <strong>Energia:</strong> -{formatMoney(metrics.energyUpkeepPerSec)}/s
        </span>
        <span>
          <strong>Calor:</strong> +{metrics.heatGeneration.toFixed(1)} / Refrig. -
          {metrics.coolingCapacity.toFixed(1)}/s
        </span>
      </div>

      {capFull && (
        <div className="status-banner warn">
          <span>
            <strong>Limite de Compute atingido ({metrics.computeUnits}/{metrics.computeCap}):</strong>{' '}
            venda máquinas antigas (reembolso de 50%) para liberar espaço ou expanda para um novo Local.
          </span>
        </div>
      )}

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
          const cat = CAT_LABELS[hw.category];

          return (
            <div key={hw.id} className={`item-card ${!locOk || !resOk ? 'is-locked' : ''}`}>
              <div className="item-head">
                <PixelSprite src={HARDWARE_SPRITES[hw.id] ?? ''} alt={hw.name} size={32} />
                <div className="item-title">
                  <strong>{hw.name}</strong>
                  <span className="badge mono">x{count}</span>
                  <span className={`badge badge-cat-${hw.category}`}>
                    {cat.label} ({cat.note})
                  </span>
                </div>
              </div>
              <p className="item-desc">{hw.description}</p>
              <div className="item-stats">
                {hw.computeAdd > 0 && <span>+{formatFlops(hw.computeAdd)}</span>}
                {hw.coolingAdd > 0 && <span className="stat-emerald">+{hw.coolingAdd} Refrig./s</span>}
                {hw.heatGenAdd > 0 && <span className="stat-warn">+{hw.heatGenAdd} Calor/s</span>}
                {hw.energyDiscount && (
                  <span className="stat-emerald">
                    -{Math.round(hw.energyDiscount * 100)}% Energia (multiplicativo)
                  </span>
                )}
                {hw.energyCostPerSec > 0 && <span>-{formatMoney(hw.energyCostPerSec)}/s energia</span>}
              </div>

              {!locOk ? (
                <div className="lock-note">Requer local: {LOCATIONS[hw.location].name}</div>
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
                    {isCompute && capFull
                      ? 'Limite atingido (venda antigo)'
                      : `Comprar (${formatMoney(cost)})`}
                  </button>
                  {count > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => onSell(hw.id)}
                      title="Devolve 50% do custo da última unidade e libera 1 slot"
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
