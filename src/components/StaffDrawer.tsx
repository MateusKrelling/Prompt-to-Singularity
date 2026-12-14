import React from 'react';
import { UserMinus, UserPlus, Users } from 'lucide-react';
import { LOCATIONS, STAFF_DEFS, STAFF_ROLE_ORDER } from '../game/data';
import { hasFeature, locationReached } from '../game/engine';
import { formatMoney } from '../game/format';
import type { DerivedMetrics, GameState, StaffRoleId } from '../game/types';
import { Drawer } from './Drawer';

interface StaffDrawerProps {
  state: GameState;
  metrics: DerivedMetrics;
  onHire: (roleId: StaffRoleId) => void;
  onFire: (staffId: string) => void;
  onClose: () => void;
}

export const StaffDrawer: React.FC<StaffDrawerProps> = ({
  state,
  metrics,
  onHire,
  onFire,
  onClose,
}) => {
  const unlocked = hasFeature(state, 'staff');
  const staff = state.staff ?? [];
  const cap = metrics.staffCap;
  const full = staff.length >= cap;

  return (
    <Drawer
      title="Equipe & Salários"
      subtitle={`Cadeiras ocupadas: ${staff.length} / ${cap} • Cada contratado ocupa uma cadeira do escritório`}
      onClose={onClose}
    >
      {!unlocked ? (
        <div className="lock-panel">
          <strong>Contratações Bloqueadas</strong>
          <p>Requer local: {LOCATIONS.escritorio.name} (2 cadeiras disponíveis)</p>
        </div>
      ) : (
        <>
          <div className="drawer-summary-bar">
            <span>
              <strong>Folha Salarial:</strong> -{formatMoney(metrics.salaryUpkeepPerSec)}/s
            </span>
            <span>
              <strong>Veloc. Estudo:</strong> {Math.round(metrics.trainingSpeedMult * 100)}% (
              {metrics.maxTrainings} simult.)
            </span>
          </div>

          {staff.length > 0 && (
            <div className="staff-section">
              <h4 className="staff-sec-title">
                <Users size={13} /> Equipe Atual ({staff.length}/{cap})
              </h4>
              <div className="drawer-list">
                {staff.map((m, idx) => {
                  const def = STAFF_DEFS[m.roleId];
                  return (
                    <div key={m.id} className="item-card staff-row-card">
                      <div className="item-head">
                        <div className="item-title">
                          <span
                            className="staff-color-dot"
                            style={{ backgroundColor: def.shirtColor }}
                          />
                          <strong>{m.name}</strong>
                          <span className="badge">{def.name}</span>
                          <span className="badge mono">Cadeira #{idx + 1}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => onFire(m.id)}
                          title="Demitir e liberar a cadeira"
                        >
                          <UserMinus size={13} /> Demitir
                        </button>
                      </div>
                      <div className="item-stats">
                        <span>Salário: -{formatMoney(def.salaryPerSec)}/s</span>
                        <span className="stat-emerald">{def.effectSummary}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="staff-section">
            <h4 className="staff-sec-title">
              <UserPlus size={13} /> Contratar Especialistas
            </h4>
            <div className="drawer-list">
              {STAFF_ROLE_ORDER.map((roleId) => {
                const def = STAFF_DEFS[roleId];
                const locOk = locationReached(state.location, def.location);
                const canAfford = state.money >= def.hireCost;
                const canHire = locOk && !full && canAfford;

                return (
                  <div key={roleId} className={`item-card ${!locOk ? 'is-locked' : ''}`}>
                    <div className="item-head">
                      <div className="item-title">
                        <span
                          className="staff-color-dot"
                          style={{ backgroundColor: def.shirtColor }}
                        />
                        <strong>{def.name}</strong>
                        <span className="badge">{def.role}</span>
                      </div>
                    </div>
                    <p className="item-desc">{def.description}</p>
                    <div className="item-stats">
                      <span className="stat-emerald">{def.effectSummary}</span>
                      <span className="stat-warn">Salário: -{formatMoney(def.salaryPerSec)}/s</span>
                    </div>
                    {!locOk ? (
                      <div className="lock-note">Requer local: {LOCATIONS[def.location].name}</div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={!canHire}
                        onClick={() => onHire(roleId)}
                      >
                        {full
                          ? 'Todas as cadeiras ocupadas'
                          : `Contratar (${formatMoney(def.hireCost)})`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </Drawer>
  );
};
