import React from 'react';
import { Clock, X } from 'lucide-react';
import { formatData, formatDuration, formatMoney } from '../game/format';
import type { OfflineReport } from '../game/types';

interface OfflineModalProps {
  report: OfflineReport;
  onClose: () => void;
}

export const OfflineModal: React.FC<OfflineModalProps> = ({ report, onClose }) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h3 className="modal-title">
            <Clock size={18} color="#22d3ee" />
            Bem-vindo de volta!
          </h3>
          <button className="btn btn-icon" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          <p className="list-card-desc" style={{ fontSize: 13 }}>
            Suas IAs continuaram operando em segundo plano durante{' '}
            <strong className="mono">{formatDuration(report.elapsedSeconds)}</strong>{' '}
            (eficiência offline de 65%):
          </p>
          <div className="stat-pills" style={{ gap: 8 }}>
            <div className="metric-chip" style={{ flex: 1 }}>
              <span className="metric-label">Dinheiro Gerado</span>
              <span className="metric-value mono" style={{ color: '#10b981' }}>
                +{formatMoney(report.moneyEarned)}
              </span>
            </div>
            <div className="metric-chip" style={{ flex: 1 }}>
              <span className="metric-label">Dados Coletados</span>
              <span className="metric-value mono" style={{ color: '#22d3ee' }}>
                +{formatData(report.dataEarned)}
              </span>
            </div>
          </div>
          {report.subUpgrades > 0 && (
            <div className="stat-pill warn">
              Sua IA Arquiteta treinou sub-modelos automaticamente (+{report.subUpgrades} evoluções).
            </div>
          )}
          <button className="btn btn-primary" onClick={onClose}>
            Retomar Operações
          </button>
        </div>
      </div>
    </div>
  );
};
