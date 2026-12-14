import React, { useEffect, useRef, useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { formatData, formatMoney } from '../game/format';
import type { DerivedMetrics, GameState } from '../game/types';

interface Sample {
  money: number;
  data: number;
  heat: number;
  align: number;
}

interface PerformanceMonitorProps {
  state: GameState;
  metrics: DerivedMetrics;
}

const MAX_SAMPLES = 40;

interface MiniGraphProps {
  label: string;
  valueText: string;
  color: string;
  values: number[];
  fixedMax?: number;
  warnLine?: number;
}

const MiniGraph: React.FC<MiniGraphProps> = ({
  label,
  valueText,
  color,
  values,
  fixedMax,
  warnLine,
}) => {
  const W = 112;
  const H = 34;
  const maxVal = fixedMax ?? Math.max(1e-6, ...values) * 1.15;
  const minVal = 0;
  const range = Math.max(1e-6, maxVal - minVal);

  const pts = values.map((v, i) => {
    const x = values.length > 1 ? (i / (MAX_SAMPLES - 1)) * W : W;
    const clamped = Math.max(minVal, Math.min(maxVal, v));
    const y = H - ((clamped - minVal) / range) * (H - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  // Align right edge when fewer than MAX_SAMPLES
  const offset =
    values.length < MAX_SAMPLES ? ((MAX_SAMPLES - values.length) / (MAX_SAMPLES - 1)) * W : 0;
  const shiftedPts = values.map((v, i) => {
    const x = offset + (i / (MAX_SAMPLES - 1)) * W;
    const clamped = Math.max(minVal, Math.min(maxVal, v));
    const y = H - ((clamped - minVal) / range) * (H - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const polyline = shiftedPts.join(' ');
  const firstX = offset.toFixed(1);
  const lastX = W.toFixed(1);
  const area = shiftedPts.length > 1 ? `${firstX},${H} ${polyline} ${lastX},${H}` : '';
  const warnY =
    warnLine !== undefined ? H - ((warnLine - minVal) / range) * (H - 4) - 2 : null;

  return (
    <div className="perf-card">
      <div className="perf-card-head">
        <span className="perf-label" style={{ color }}>
          {label}
        </span>
        <span className="perf-val mono">{valueText}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="perf-svg" preserveAspectRatio="none">
        {/* Subtle server-monitor grid */}
        <line x1={0} y1={H * 0.25} x2={W} y2={H * 0.25} stroke="rgba(148,163,184,0.12)" strokeWidth="0.6" />
        <line x1={0} y1={H * 0.5} x2={W} y2={H * 0.5} stroke="rgba(148,163,184,0.12)" strokeWidth="0.6" />
        <line x1={0} y1={H * 0.75} x2={W} y2={H * 0.75} stroke="rgba(148,163,184,0.12)" strokeWidth="0.6" />
        <line x1={W * 0.25} y1={0} x2={W * 0.25} y2={H} stroke="rgba(148,163,184,0.1)" strokeWidth="0.6" />
        <line x1={W * 0.5} y1={0} x2={W * 0.5} y2={H} stroke="rgba(148,163,184,0.1)" strokeWidth="0.6" />
        <line x1={W * 0.75} y1={0} x2={W * 0.75} y2={H} stroke="rgba(148,163,184,0.1)" strokeWidth="0.6" />
        {warnY !== null && (
          <line
            x1={0}
            y1={warnY}
            x2={W}
            y2={warnY}
            stroke="rgba(239,68,68,0.45)"
            strokeWidth="0.7"
            strokeDasharray="2 2"
          />
        )}
        {area && <polygon points={area} fill={color} fillOpacity="0.16" />}
        {pts.length > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke={color}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
};

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({ state, metrics }) => {
  const [open, setOpen] = useState(true);
  const [samples, setSamples] = useState<Sample[]>(() => [
    {
      money: Math.max(0, metrics.netMoneyPerSec),
      data: metrics.dataPerSec,
      heat: state.heat,
      align: state.alignment,
    },
  ]);

  const latestRef = useRef({
    money: Math.max(0, metrics.netMoneyPerSec),
    data: metrics.dataPerSec,
    heat: state.heat,
    align: state.alignment,
  });

  useEffect(() => {
    latestRef.current = {
      money: Math.max(0, metrics.netMoneyPerSec),
      data: metrics.dataPerSec,
      heat: state.heat,
      align: state.alignment,
    };
  }, [metrics.netMoneyPerSec, metrics.dataPerSec, state.heat, state.alignment]);

  useEffect(() => {
    const id = setInterval(() => {
      setSamples((prev) => [...prev.slice(-(MAX_SAMPLES - 1)), { ...latestRef.current }]);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className={`perf-monitor ${open ? '' : 'is-collapsed'}`} aria-label="Monitor de Desempenho">
      <button type="button" className="perf-header" onClick={() => setOpen((v) => !v)}>
        <Activity size={13} />
        <span>Desempenho do Servidor</span>
        {open ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
      </button>

      {open && (
        <div className="perf-grid">
          <MiniGraph
            label="Dinheiro/s"
            valueText={`${metrics.netMoneyPerSec >= 0 ? '+' : ''}${formatMoney(metrics.netMoneyPerSec)}`}
            color="#10b981"
            values={samples.map((s) => s.money)}
          />
          <MiniGraph
            label="Dados/s"
            valueText={`+${formatData(metrics.dataPerSec)}`}
            color="#22d3ee"
            values={samples.map((s) => s.data)}
          />
          <MiniGraph
            label="Calor"
            valueText={`${Math.round(state.heat)}°C`}
            color={state.heat > 85 ? '#ef4444' : '#f59e0b'}
            values={samples.map((s) => s.heat)}
            fixedMax={100}
            warnLine={85}
          />
          <MiniGraph
            label="Alinhamento"
            valueText={`${Math.round(state.alignment)}%`}
            color={state.alignment < 65 ? '#f59e0b' : '#a78bfa'}
            values={samples.map((s) => s.align)}
            fixedMax={100}
            warnLine={65}
          />
        </div>
      )}
    </aside>
  );
};
