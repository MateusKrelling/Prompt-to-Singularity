import React from 'react';
import { AlertTriangle, LineChart, Radio, Sparkles, Terminal } from 'lucide-react';
import { formatData, formatMoney, formatTimeClock } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';

interface RightPanelProps {
  state: GameState;
  metrics: DerivedMetrics;
  onResolveEvent: (choiceId: string) => void;
  mobileActive: boolean;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  state,
  metrics,
  onResolveEvent,
  mobileActive,
}) => {
  const now = state.lastTickAt;
  const evt = state.activeEvent;
  const eventSecondsLeft = evt
    ? Math.max(0, Math.ceil((evt.expiresAt - now) / 1000))
    : 0;

  // Build SVG polyline points for Telemetry Chart
  const points = state.telemetry;
  const width = 300;
  const height = 74;
  const maxMoney = Math.max(10, ...points.map((p) => p.moneyPerSec));
  const maxData = Math.max(2, ...points.map((p) => p.dataPerSec));

  const toPolyline = (values: number[], maxVal: number) => {
    if (values.length <= 1) return `0,${height} ${width},${height}`;
    return values
      .map((v, idx) => {
        const x = (idx / (values.length - 1)) * width;
        const y = height - Math.min(1, Math.max(0, v / maxVal)) * (height - 8) - 4;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const moneyLine = toPolyline(
    points.map((p) => p.moneyPerSec),
    maxMoney,
  );
  const dataLine = toPolyline(
    points.map((p) => p.dataPerSec),
    maxData,
  );
  const heatLine = toPolyline(
    points.map((p) => p.heat),
    100,
  );

  return (
    <aside
      className={`panel-col ${mobileActive ? 'mobile-active' : ''}`}
      aria-label="Eventos, Telemetria e Terminal de Logs"
    >
      <div className="panel-header">
        <h2 className="panel-title">
          <Radio size={15} color="#f59e0b" />
          Telemetria &amp; Logs
        </h2>
        <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
          {Math.round(metrics.singularityProgress * 100)}% Singularidade
        </span>
      </div>

      <div className="panel-scroll">
        {/* Active Dynamic Event */}
        {evt && (
          <div className={`event-card ${evt.severity}`}>
            <div className="event-head">
              <span className="event-title">
                {evt.severity === 'opportunity' ? (
                  <Sparkles size={15} color="#10b981" />
                ) : (
                  <AlertTriangle
                    size={15}
                    color={evt.severity === 'danger' ? '#ef4444' : '#f59e0b'}
                  />
                )}
                {evt.title}
              </span>
              <span className="event-timer">{eventSecondsLeft}s</span>
            </div>
            <div className="list-card-desc" style={{ color: 'var(--text-primary)' }}>
              {evt.description}
            </div>
            <div className="event-choices">
              {evt.choices.map((ch) => {
                const cannotAfford =
                  ch.moneyCost !== undefined && state.money < ch.moneyCost;
                return (
                  <button
                    key={ch.id}
                    className="event-choice-btn"
                    disabled={cannotAfford}
                    onClick={() => onResolveEvent(ch.id)}
                  >
                    <span className="event-choice-label">{ch.label}</span>
                    <span className="event-choice-hint">{ch.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Production Sparkline Chart */}
        <div className="chart-box">
          <div className="chart-legend">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
              <LineChart size={13} color="#22d3ee" />
              Produção /s (60s)
            </span>
            <div style={{ display: 'flex', gap: 8 }} className="mono">
              <span style={{ color: '#10b981' }}>{formatMoney(metrics.netMoneyPerSec)}/s</span>
              <span style={{ color: '#22d3ee' }}>{formatData(metrics.dataPerSec)}/s</span>
            </div>
          </div>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: '100%', height: 74, display: 'block' }}
            role="img"
            aria-label="Gráfico de produção por segundo"
          >
            <line
              x1="0"
              y1={height * 0.5}
              x2={width}
              y2={height * 0.5}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />
            <polyline
              fill="none"
              stroke="rgba(245, 158, 11, 0.45)"
              strokeWidth="1.5"
              strokeDasharray="3 2"
              points={heatLine}
            />
            <polyline
              fill="none"
              stroke="#22d3ee"
              strokeWidth="1.8"
              points={dataLine}
            />
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="2.2"
              points={moneyLine}
            />
          </svg>
          <div className="chart-legend" style={{ fontSize: 10 }}>
            <span style={{ color: '#10b981' }}>━ $/s líquido</span>
            <span style={{ color: '#22d3ee' }}>━ Dados/s</span>
            <span style={{ color: '#f59e0b' }}>┄ Calor %</span>
          </div>
        </div>

        {/* Live AI Terminal Logs */}
        <div className="terminal-box">
          <div className="terminal-header">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Terminal size={12} color="#10b981" />
              /var/log/ai-cluster.log
            </span>
            <span>{state.logs.length} eventos</span>
          </div>
          <div className="terminal-feed">
            {state.logs.map((entry) => (
              <div key={entry.id} className={`log-line ${entry.type}`}>
                <span className="log-time">[{formatTimeClock(entry.timestamp)}]</span>
                <span className="log-src">{entry.source}:</span>
                <span className="log-msg">{entry.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
