import React, { useState } from 'react';
import { Download, RotateCcw, Save, Upload, X } from 'lucide-react';
import { formatData, formatMoney } from '../game/format';
import type { GameState } from '../game/types';

interface SettingsModalProps {
  state: GameState;
  onClose: () => void;
  onManualSave: () => void;
  onImportSave: (rawJson: string) => boolean;
  onHardReset: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  onClose,
  onManualSave,
  onImportSave,
  onHardReset,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    navigator.clipboard?.writeText(encoded).catch(() => {});
    setImportText(encoded);
    setStatusMsg('Save exportado e copiado para a área de transferência!');
  };

  const handleImport = () => {
    try {
      const decoded = decodeURIComponent(escape(atob(importText.trim())));
      const ok = onImportSave(decoded);
      setStatusMsg(ok ? 'Save importado com sucesso!' : 'Save inválido.');
    } catch {
      const ok = onImportSave(importText.trim());
      setStatusMsg(ok ? 'Save importado com sucesso!' : 'Formato de save inválido.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h3 className="modal-title">Sistema &amp; Save</h3>
          <button className="btn btn-icon" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="stat-pills">
            <span className="stat-pill">
              Total Ganho: <strong className="mono">{formatMoney(state.totalMoneyEarned)}</strong>
            </span>
            <span className="stat-pill">
              Total Dados: <strong className="mono">{formatData(state.totalDataEarned)}</strong>
            </span>
            <span className="stat-pill warn">
              Singularidades: <strong className="mono">{state.singularities}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                onManualSave();
                setStatusMsg('Progresso salvo no navegador!');
              }}
            >
              <Save size={14} /> Salvar Agora
            </button>
            <button className="btn" onClick={handleExport}>
              <Download size={14} /> Exportar Save
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Exportar / Importar Código de Save:
            </label>
            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Cole aqui um código de save exportado..."
              style={{
                width: '100%',
                background: 'var(--bg-terminal)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
                borderRadius: 6,
                padding: 8,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                resize: 'vertical',
              }}
            />
            <button className="btn btn-cyan btn-sm" onClick={handleImport} disabled={!importText.trim()}>
              <Upload size={13} /> Importar Save
            </button>
          </div>

          {statusMsg && (
            <div className="stat-pill pos" style={{ padding: '6px 10px' }}>
              {statusMsg}
            </div>
          )}

          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Apagar todo o progresso (incluindo Núcleos Quânticos)
            </span>
            {!confirmReset ? (
              <button className="btn btn-danger btn-sm" onClick={() => setConfirmReset(true)}>
                <RotateCcw size={13} /> Reset Total
              </button>
            ) : (
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  onHardReset();
                  onClose();
                }}
              >
                Confirmar Reset!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
