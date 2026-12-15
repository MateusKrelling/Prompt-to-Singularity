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
      // Chair 0 = Player (Founder), Chairs 1..2 = Hired Staff
      { gx: 14, gy: 28, w: 22, dual: true, color: '#38bdf8', chairX: 21, chairY: 42 },
      { gx: 42, gy: 28, w: 22, dual: true, color: '#34d399', chairX: 49, chairY: 42 },
      { gx: 14, gy: 64, w: 22, dual: true, color: '#a78bfa', chairX: 21, chairY: 78 },
    ],
  },
  startup: {
    ox: 480,
    oy: 176,
    s: 2.3,
    desks: [
      // Chair 0 = Player (Founder), Chairs 1..3 = Hired Staff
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
      // Chair 0 = Player (Founder), Chairs 1..8 = Hired Staff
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

function ptsStr(pts: [number, number][]): string {
  return pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

interface IsoBoxFaces {
  left: string;
  right: string;
  top: string;
}

/** Exact same 3D isometric box faces as gdtBox in gdt.js */
function isoBoxFaces(
  ox: number,
  oy: number,
  s: number,
  gx: number,
  gy: number,
  gz: number,
  w: number,
  d: number,
  h: number,
): IsoBoxFaces {
  const p010 = iso(gx, gy + d, gz, ox, oy, s);
  const p100 = iso(gx + w, gy, gz, ox, oy, s);
  const p110 = iso(gx + w, gy + d, gz, ox, oy, s);
  const p001 = iso(gx, gy, gz + h, ox, oy, s);
  const p101 = iso(gx + w, gy, gz + h, ox, oy, s);
  const p011 = iso(gx, gy + d, gz + h, ox, oy, s);
  const p111 = iso(gx + w, gy + d, gz + h, ox, oy, s);
  return {
    left: ptsStr([p010, p110, p111, p011]),
    right: ptsStr([p100, p110, p111, p101]),
    top: ptsStr([p001, p101, p111, p011]),
  };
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
          poly: ptsStr([p0, p1, p2, p3]),
          lines,
          glow: d.color,
        });
      });
    });

    return list;
  }, [spec]);

  // Chair #0 = Player (Founder, always present in offices); Chairs #1..N = Hired Staff!
  // Rendered with the EXACT same 3D isometric gdtWorker geometry as before!
  const seatedWorkers = useMemo(() => {
    const chairs = spec.desks.filter((d) => d.chairX !== undefined && d.chairY !== undefined);
    if (chairs.length === 0) return [];

    const occupants: { id: string; shirt: string; hair: string; skin: string }[] = [
      { id: 'founder', shirt: '#2563eb', hair: '#c2410c', skin: '#e8b896' },
      ...staff.slice(0, chairs.length - 1).map((m) => {
        const def = STAFF_DEFS[m.roleId];
        return { id: m.id, shirt: def.shirtColor, hair: def.hairColor, skin: '#e8b896' };
      }),
    ];

    return occupants.map((occ, idx) => {
      const ch = chairs[idx];
      const gx = ch.chairX!;
      const gy = ch.chairY!;
      const chair = isoBoxFaces(spec.ox, spec.oy, spec.s, gx, gy, 0, 6.5, 6.5, 4.5);
      const legs = isoBoxFaces(spec.ox, spec.oy, spec.s, gx + 1, gy + 1, 4.5, 4.5, 4.5, 3);
      const torso = isoBoxFaces(spec.ox, spec.oy, spec.s, gx + 1, gy + 1, 7.5, 4.8, 4.5, 6.2);
      const head = iso(gx + 3.4, gy + 3.2, 16.8, spec.ox, spec.oy, spec.s);
      const r = spec.s * 3.1;
      return {
        ...occ,
        chair,
        legs,
        torso,
        headX: head[0],
        headY: head[1],
        r,
        delay: `${(idx * 0.28) % 1.4}s`,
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

      {/* Exact 3D isometric gdtWorker characters: Player in Chair #0 + Hired Staff in Chairs #1..N */}
      {seatedWorkers.map((w) => (
        <g key={w.id}>
          {/* Chair base */}
          <polygon points={w.chair.left} fill="#1e293b" stroke="#070b14" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points={w.chair.right} fill="#0f172a" stroke="#070b14" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points={w.chair.top} fill="#334155" stroke="#070b14" strokeWidth="1.1" strokeLinejoin="round" />

          {/* Legs */}
          <polygon points={w.legs.left} fill="#1e293b" stroke="#070b14" strokeWidth="1" strokeLinejoin="round" />
          <polygon points={w.legs.right} fill="#0f172a" stroke="#070b14" strokeWidth="1" strokeLinejoin="round" />
          <polygon points={w.legs.top} fill="#1e293b" stroke="#070b14" strokeWidth="1" strokeLinejoin="round" />

          {/* 3D Isometric Torso */}
          <polygon points={w.torso.left} fill={w.shirt} stroke="#070b14" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points={w.torso.right} fill="#0f172a" stroke="#070b14" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points={w.torso.top} fill={w.shirt} stroke="#070b14" strokeWidth="1.1" strokeLinejoin="round" />

          {/* Head + Hair (subtle typing bob) */}
          <g className="seated-employee" style={{ animationDelay: w.delay }}>
            <circle cx={w.headX} cy={w.headY} r={w.r} fill={w.skin} stroke="#070b14" strokeWidth="1.1" />
            <path
              d={`M ${w.headX - w.r * 0.94} ${w.headY - w.r * 0.2} A ${w.r * 0.96} ${w.r * 0.96} 0 0 1 ${w.headX + w.r * 0.94} ${w.headY - w.r * 0.2} Z`}
              fill={w.hair}
            />
          </g>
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
