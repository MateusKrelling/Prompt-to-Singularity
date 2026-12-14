import React from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { getContractReward } from '../game/engine';
import { formatData, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';
import { Drawer } from './Drawer';

interface ContractsDrawerProps {
  state: GameState;
  metrics: DerivedMetrics;
  onClaim: (contractId: string) => void;
  onClose: () => void;
}

export const ContractsDrawer: React.FC<ContractsDrawerProps> = ({
  state,
  metrics,
  onClaim,
  onClose,
}) => {
  const contracts = state.contracts ?? [];

  return (
    <Drawer
      title="Contratos & Missões Ativas"
      subtitle={`Concluídos: ${state.contractsCompleted ?? 0} • Recompensas escalam com sua produção atual`}
      onClose={onClose}
    >
      <div className="drawer-list">
        {contracts.map((c) => {
          const done = c.progress >= c.target;
          const pct = Math.min(100, Math.round((c.progress / c.target) * 100));
          const rew = getContractReward(c, metrics);
          const rewardLabel =
            rew.money > 0
              ? `+${formatMoney(rew.money)}`
              : rew.data > 0
                ? `+${formatData(rew.data)}`
                : `Hype 1.8x por ${rew.hypeSec}s`;

          return (
            <div key={c.id} className={`item-card ${done ? 'is-done' : ''}`}>
              <div className="item-head">
                <strong>{c.title}</strong>
                <span className="badge mono">
                  {Math.floor(c.progress)} / {c.target}
                </span>
              </div>

              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>

              <div className="item-stats">
                <span className="stat-emerald">
                  <Award size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Recompensa: {rewardLabel}
                </span>
              </div>

              {done && (
                <button
                  type="button"
                  className="btn btn-sm btn-emerald"
                  onClick={() => onClaim(c.id)}
                >
                  <CheckCircle2 size={14} /> Resgatar {rewardLabel}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Drawer>
  );
};
