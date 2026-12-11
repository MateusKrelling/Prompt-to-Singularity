import React, { useState } from 'react';
import { Check, Cpu, FlaskConical, Lock, Server, Wind, Zap } from 'lucide-react';
import { HARDWARE_SPRITES } from '../game/assets';
import { HARDWARE_DEFS, RESEARCH_DEFS } from '../game/data';
import { canResearch, getHardwareCost } from '../game/engine';
import { formatData, formatFlops, formatMoney } from '../game/format';
import type { GameState } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface HardwarePanelProps {
  state: GameState;
  onBuyHardware: (hwId: string) => void;
  onBuyResearch: (resId: string) => void;
  mobileActive: boolean;
}

export const HardwarePanel: React.FC<HardwarePanelProps> = ({
  state,
  onBuyHardware,
  onBuyResearch,
  mobileActive,
}) => {
  const [tab, setTab] = useState<'compute' | 'cooling' | 'research'>('compute');

  const computeHw = HARDWARE_DEFS.filter((h) => h.category === 'compute');
  const infraHw = HARDWARE_DEFS.filter(
    (h) => h.category === 'cooling' || h.category === 'energy',
  );

  const availableResearchCount = RESEARCH_DEFS.filter((r) =>
    canResearch(state, r.id),
  ).length;

  return (
    <section
      className={`panel-col ${mobileActive ? 'mobile-active' : ''}`}
      aria-label="Infraestrutura e Pesquisas"
    >
      <div className="panel-header">
        <h2 className="panel-title">
          <Server size={15} color="#22d3ee" />
          Infra &amp; Pesquisa
        </h2>
      </div>

      <div className="tab-bar">
        <button
          id="tab-hardware"
          className={`tab-btn ${tab === 'compute' ? 'active' : ''}`}
          onClick={() => setTab('compute')}
        >
          <Cpu size={13} />
          Hardware
        </button>
        <button
          id="tab-cooling"
          className={`tab-btn ${tab === 'cooling' ? 'active' : ''}`}
          onClick={() => setTab('cooling')}
        >
          <Wind size={13} />
          Clima/Energia
        </button>
        <button
          id="tab-research"
          className={`tab-btn ${tab === 'research' ? 'active' : ''}`}
          onClick={() => setTab('research')}
        >
          <FlaskConical size={13} />
          Pesquisas
          {availableResearchCount > 0 && (
            <span className="tab-count" style={{ color: '#fbbf24' }}>
              {availableResearchCount}
            </span>
          )}
        </button>
      </div>

      <div className="panel-scroll">
        {tab === 'compute' &&
          computeHw.map((hw) => {
            const owned = state.hardware[hw.id] ?? 0;
            const cost = getHardwareCost(hw, owned);
            const locked =
              hw.requiredResearch && !state.researched.includes(hw.requiredResearch);
            const reqName = hw.requiredResearch
              ? RESEARCH_DEFS.find((r) => r.id === hw.requiredResearch)?.name
              : '';
            const affordable = !locked && state.money >= cost;
            const sprite = HARDWARE_SPRITES[hw.id];

            return (
              <div key={hw.id} className="list-card">
                <div className="list-card-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    {sprite && (
                      <div className="sprite-thumb sm">
                        <PixelSprite src={sprite} alt={hw.name} size={30} />
                      </div>
                    )}
                    <span className="list-card-title">{hw.name}</span>
                  </div>
                  <span className="owned-badge">x{owned}</span>
                </div>
                <div className="list-card-desc">{hw.description}</div>
                <div className="stat-pills">
                  <span className="stat-pill cyan">+{formatFlops(hw.computeAdd)}</span>
                  {hw.coolingAdd > 0 && (
                    <span className="stat-pill pos">+{hw.coolingAdd} resf.</span>
                  )}
                  {hw.heatGenAdd > 0 && (
                    <span className="stat-pill warn">+{hw.heatGenAdd} calor</span>
                  )}
                  {hw.energyCostPerSec > 0 && (
                    <span className="stat-pill neg">
                      -{formatMoney(hw.energyCostPerSec)}/s
                    </span>
                  )}
                </div>
                <div className="list-card-footer">
                  {locked ? (
                    <span className="stat-pill" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <Lock size={11} /> Requer: {reqName}
                    </span>
                  ) : (
                    <button
                      id={`buy-${hw.id}`}
                      className={`btn btn-sm ${affordable ? 'btn-primary' : ''}`}
                      disabled={!affordable}
                      onClick={() => onBuyHardware(hw.id)}
                      style={{ width: '100%' }}
                    >
                      Comprar • <span className="mono">{formatMoney(cost)}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

        {tab === 'cooling' &&
          infraHw.map((hw) => {
            const owned = state.hardware[hw.id] ?? 0;
            const cost = getHardwareCost(hw, owned);
            const locked =
              hw.requiredResearch && !state.researched.includes(hw.requiredResearch);
            const reqName = hw.requiredResearch
              ? RESEARCH_DEFS.find((r) => r.id === hw.requiredResearch)?.name
              : '';
            const affordable = !locked && state.money >= cost;
            const sprite = HARDWARE_SPRITES[hw.id];

            return (
              <div key={hw.id} className="list-card">
                <div className="list-card-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    {sprite && (
                      <div className="sprite-thumb sm">
                        <PixelSprite src={sprite} alt={hw.name} size={28} />
                      </div>
                    )}
                    <span className="list-card-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {hw.category === 'energy' ? (
                        <Zap size={13} color="#10b981" />
                      ) : (
                        <Wind size={13} color="#22d3ee" />
                      )}
                      {hw.name}
                    </span>
                  </div>
                  <span className="owned-badge">x{owned}</span>
                </div>
                <div className="list-card-desc">{hw.description}</div>
                <div className="stat-pills">
                  {hw.coolingAdd > 0 && (
                    <span className="stat-pill cyan">+{hw.coolingAdd} resfriamento</span>
                  )}
                  {hw.energyDiscount && (
                    <span className="stat-pill pos">
                      -{Math.round(hw.energyDiscount * 100)}% conta elétrica
                    </span>
                  )}
                  {hw.computeAdd > 0 && (
                    <span className="stat-pill cyan">+{formatFlops(hw.computeAdd)}</span>
                  )}
                  {hw.energyCostPerSec > 0 && (
                    <span className="stat-pill neg">
                      -{formatMoney(hw.energyCostPerSec)}/s
                    </span>
                  )}
                </div>
                <div className="list-card-footer">
                  {locked ? (
                    <span className="stat-pill" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <Lock size={11} /> Requer: {reqName}
                    </span>
                  ) : (
                    <button
                      id={`buy-${hw.id}`}
                      className={`btn btn-sm ${affordable ? 'btn-cyan' : ''}`}
                      disabled={!affordable}
                      onClick={() => onBuyHardware(hw.id)}
                      style={{ width: '100%' }}
                    >
                      Instalar • <span className="mono">{formatMoney(cost)}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

        {tab === 'research' &&
          RESEARCH_DEFS.map((res) => {
            const done = state.researched.includes(res.id);
            const missingPrereqs = (res.requires ?? []).filter(
              (r) => !state.researched.includes(r),
            );
            const unlocked = missingPrereqs.length === 0;
            const affordable = canResearch(state, res.id);

            return (
              <div
                key={res.id}
                className={`list-card ${done ? 'researched' : ''}`}
              >
                <div className="list-card-top">
                  <span className="list-card-title">{res.name}</span>
                  {done && (
                    <span className="stat-pill pos" style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                      <Check size={11} /> Concluída
                    </span>
                  )}
                </div>
                <div className="list-card-desc">{res.description}</div>
                <div className="stat-pill cyan">{res.effectText}</div>
                {!done && (
                  <div className="list-card-footer">
                    {!unlocked ? (
                      <span className="stat-pill" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <Lock size={11} /> Requer:{' '}
                        {missingPrereqs
                          .map(
                            (id) =>
                              RESEARCH_DEFS.find((r) => r.id === id)?.name ?? id,
                          )
                          .join(', ')}
                      </span>
                    ) : (
                      <button
                        id={`res-${res.id}`}
                        className={`btn btn-sm ${affordable ? 'btn-amber' : ''}`}
                        disabled={!affordable}
                        onClick={() => onBuyResearch(res.id)}
                        style={{ width: '100%' }}
                      >
                        Pesquisar •{' '}
                        <span className="mono">
                          {formatMoney(res.moneyCost)} + {formatData(res.dataCost)}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </section>
  );
};
