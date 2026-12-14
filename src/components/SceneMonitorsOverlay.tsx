import React, { useMemo } from 'react';
import { STAFF_DEFS } from '../game/data';
import type { LocationId, StaffMember } from '../game/types';

interface SceneMonitorsOverlayProps {
  location: LocationId;
  staff: StaffMember[];
}

interface DeskSpec {
  gx: number;
  gy: number;
  w: number;
  dual: boolean;
  color: string;
  chairX?: number;
  chairY?: number;
}

interface SceneSpec {
  ox: number;
  oy: number;
  s: number;
  desks: DeskSpec[];
}

const SCENE_SPECS: Record<LocationId, SceneSpec> = {
  quarto: {
    ox: 480,
    oy: 188,
    s: 2.45,
    desks: [{ gx: 22, gy: 26, w: 24, dual: false, color: '#38bdf8' }],
  },
  escritorio: {
    ox: 480,
    oy: 178,
    s: 2.3,
    desks: [
      { gx: 22, gy: 42, w: 22, dual: true, color: '#38bdf8', chairX: 29, chairY: 56 },
      { gx: 46, gy: 42, w: 22, dual: true, color: '#34d399', chairX: 53, chairY: 56 },
    ],
  },
  startup: {
    ox: 480,
    oy: 176,
    s: 2.3,
    desks: [
      { gx: 44, gy: 18, w: 24, dual: true, color: '#f472b6', chairX: 52, chairY: 32 },
      { gx: 76, gy: 18, w: 24, dual: true, color: '#38bdf8', chairX: 84, chairY: 32 },
      { gx: 44, gy: 58, w: 24, dual: true, color: '#34d399', chairX: 52, chairY: 72 },
      { gx: 76, gy: 58, w: 24, dual: true, color: '#38bdf8', chairX: 84, chairY: 72 },
    ],
  },
  mega: {
    ox: 480,
    oy: 148,
    s: 2.18,
    desks: [
      { gx: 18, gy: 10, w: 22, dual: true, color: '#38bdf8', chairX: 26, chairY: 22 },
      { gx: 48, gy: 10, w: 22, dual: true, color: '#34d399', chairX: 56, chairY: 22 },
      { gx: 78, gy: 10, w: 22, dual: true, color: '#fbbf24', chairX: 86, chairY: 22 },
      { gx: 10, gy: 36, w: 22, dual: true, color: '#f472b6', chairX: 18, chairY: 48 },
      { gx: 10, gy: 66, w: 22, dual: true, color: '#a78bfa', chairX: 18, chairY: 78 },
      { gx: 94, gy: 34, w: 22, dual: true, color: '#22d3ee', chairX: 102, chairY: 46 },
      { gx: 94, gy: 64, w: 22, dual: true, color: '#38bdf8', chairX: 102, chairY: 76 },
      { gx: 28, gy: 96, w: 22, dual: true, color: '#38bdf8', chairX: 36, chairY: 108 },
      { gx: 60, gy: 96, w: 22, dual: true, color: '#34d399', chairX: 68, chairY: 108 },
    ],
  },
};

function iso(gx: number, gy: number, gz: number, ox: number, oy: number, s: number): [number, number] {
  return [ox + (gx - gy) * s * 1.15, oy + (gx + gy) * s * 0.58 - gz * s * 0.92];
}

export const SceneMonitorsOverlay: React.FC<SceneMonitorsOverlayProps> = ({ location, staff }) => {
  const spec = SCENE_SPECS[location];

  const monitors = useMemo(() => {
    const list: {
      key: string;
      poly: string;
      lines: { x1: number; y1: number; x2: number; y2: number; delay: string; color: string }[];
      glow: string;
    }[] = [];

    spec.desks.forEach((d, di) => {
      const mxs = d.dual ? [d.gx + 3, d.gx + 11] : [d.gx + d.w / 2 - 4];
      mxs.forEach((mx, mi) => {
        const p0 = iso(mx + 0.7, d.gy + 4.6, 13.1, spec.ox, spec.oy, spec.s);
        const p1 = iso(mx + 6.8, d.gy + 4.6, 13.1, spec.ox, spec.oy, spec.s);
        const p2 = iso(mx + 6.8, d.gy + 4.6, 17.9, spec.ox, spec.oy, spec.s);
        const p3 = iso(mx + 0.7, d.gy + 4.6, 17.9, spec.ox, spec.oy, spec.s);

        const lines = [0, 1, 2].map((ln) => {
          const zLine = 16.8 - ln * 1.4;
          const a = iso(mx + 1.2, d.gy + 4.7, zLine, spec.ox, spec.oy, spec.s);
          const len = ln === 0 ? 4.8 : ln === 1 ? 3.8 : 4.4;
          const b = iso(mx + 1.2 + len, d.gy + 4.7, zLine, spec.ox, spec.oy, spec.s);
          return {
            x1: a[0],
            y1: a[1],
            x2: b[0],
            y2: b[1],
            delay: `${((di * 0.35 + mi * 0.2 + ln * 0.45) % 2.4).toFixed(2)}s`,
            color: ln === 0 ? '#bae6fd' : d.color,
          };
        });

        list.push({
          key: `${di}-${mi}`,
          poly: `${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`,
          lines,
          glow: d.color,
        });
      });
    });

    return list;
  }, [spec]);

  // Dynamically seat ONLY hired employees in the available office chairs!
  const seatedEmployees = useMemo(() => {
    const chairs = spec.desks.filter((d) => d.chairX !== undefined && d.chairY !== undefined);
    return staff.slice(0, chairs.length).map((member, idx) => {
      const ch = chairs[idx];
      const def = STAFF_DEFS[member.roleId];
      const cx = ch.chairX!;
      const cy = ch.chairY!;
      const head = iso(cx + 3.4, cy + 3.2, 16.8, spec.ox, spec.oy, spec.s);
      const torsoTop = iso(cx + 3.4, cy + 3.2, 13.5, spec.ox, spec.oy, spec.s);
      const torsoBot = iso(cx + 3.4, cy + 3.2, 7.2, spec.ox, spec.oy, spec.s);
      return {
        id: member.id,
        name: member.name,
        shirt: def.shirtColor,
        hair: def.hairColor,
        headX: head[0],
        headY: head[1],
        torsoTopX: torsoTop[0],
        torsoTopY: torsoTop[1],
        torsoBotY: torsoBot[1],
        r: spec.s * 3.1,
        delay: `${(idx * 0.25) % 1.5}s`,
      };
    });
  }, [spec, staff]);

  return (
    <svg
      viewBox="0 0 960 540"
      className="scene-monitors-overlay"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {monitors.map((m) => (
        <g key={m.key}>
          <polygon points={m.poly} fill={m.glow} className="mon-screen-glow" />
          {m.lines.map((l, idx) => (
            <line
              key={idx}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={l.color}
              strokeWidth="1.6"
              strokeLinecap="round"
              className="mon-code-line"
              style={{ animationDelay: l.delay }}
            />
          ))}
        </g>
      ))}

      {/* Hired employees seated dynamically in the office chairs */}
      {seatedEmployees.map((emp) => (
        <g
          key={emp.id}
          className="seated-employee"
          style={{ animationDelay: emp.delay }}
        >
          {/* Torso */}
          <rect
            x={emp.torsoTopX - emp.r * 1.15}
            y={emp.torsoTopY}
            width={emp.r * 2.3}
            height={Math.max(10, emp.torsoBotY - emp.torsoTopY + 4)}
            rx={3}
            fill={emp.shirt}
            stroke="#070b14"
            strokeWidth="1.2"
          />
          {/* Head */}
          <circle
            cx={emp.headX}
            cy={emp.headY}
            r={emp.r}
            fill="#e8b896"
            stroke="#070b14"
            strokeWidth="1.2"
          />
          {/* Hair cap */}
          <path
            d={`M ${emp.headX - emp.r * 0.95} ${emp.headY - emp.r * 0.15} A ${emp.r} ${emp.r} 0 0 1 ${emp.headX + emp.r * 0.95} ${emp.headY - emp.r * 0.15} Z`}
            fill={emp.hair}
          />
        </g>
      ))}

      {/* Subtle animated pulse on Mega-Nacional central Neural Network */}
      {location === 'mega' && (
        <g className="mega-neural-pulse">
          <circle cx="480" cy="245" r="22" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="480" cy="245" r="46" fill="none" stroke="#a78bfa" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
};
