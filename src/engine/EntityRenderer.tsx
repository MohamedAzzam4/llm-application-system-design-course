import React from 'react';
import { DEFAULT_ISO_CAMERA, isoDepth, isoToScreen, type IsoCameraAngles } from './isoMath';
import { resolveEntityShape } from './shapeResolver';
import type { IsoEntity, ResponsibilityColor } from './types';

interface EntityRendererProps {
  entities: IsoEntity[];
  interactive?: boolean;
  selectedId?: string;
  onEntityClick?: (ent: IsoEntity) => void;
  overlayOnly?: boolean;
  camAngles?: IsoCameraAngles;
}

function getGradPair(color: ResponsibilityColor): { top: string; side: string } {
  return {
    top: `url(#g-${color}-top)`,
    side: `url(#g-${color}-side)`,
  };
}

function renderIcon(kind: IsoEntity['kind'], icon?: string) {
  if (icon === 'cpu' || kind === 'llm') {
    return (
      <g transform="translate(-9, -22) scale(0.75)" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2.5" />
        <rect x="9" y="9" width="6" height="6" rx="1" fill="#fff" fillOpacity="0.3" />
        <path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" />
      </g>
    );
  }
  if (kind === 'shield' || icon === 'shield') {
    return (
      <g transform="translate(-9, -22) scale(0.75)" stroke="#fff" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L4 5v6c0 5.2 3.4 9.9 8 11 4.6-1.1 8-5.8 8-11V5l-8-3z" fill="#fff" fillOpacity="0.2" />
        <path d="M9 12l2 2 4-4" />
      </g>
    );
  }
  if (kind === 'verifier' || icon === 'check') {
    return (
      <g transform="translate(-9, -22) scale(0.75)" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" fill="#fff" fillOpacity="0.16" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" />
      </g>
    );
  }
  if (kind === 'human' || icon === 'human') {
    return (
      <g transform="translate(-9, -22) scale(0.75)" stroke="#fff" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="7.5" r="3.5" fill="#fff" fillOpacity="0.22" />
        <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
      </g>
    );
  }
  if (kind === 'db') {
    return (
      <g transform="translate(-8, -28) scale(0.68)" stroke="#fff" strokeWidth="1.9" fill="none">
        <ellipse cx="12" cy="6" rx="8" ry="3.2" fill="#fff" fillOpacity="0.2" />
        <path d="M4 6v12c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V6" />
        <path d="M4 12c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2" />
      </g>
    );
  }
  // Default server/module icon
  return (
    <g transform="translate(-8, -22) scale(0.7)" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round">
      <rect x="3" y="4" width="18" height="6.5" rx="1.8" fill="#fff" fillOpacity="0.18" />
      <rect x="3" y="13.5" width="18" height="6.5" rx="1.8" fill="#fff" fillOpacity="0.18" />
      <circle cx="7" cy="7.2" r="1" fill="#fff" />
      <circle cx="7" cy="16.7" r="1" fill="#fff" />
    </g>
  );
}

function renderPill(pill: NonNullable<IsoEntity['pill']>, yOffset: number) {
  const w = Math.max(76, pill.text.length * 6.5 + (pill.meterPct !== undefined ? 44 : 20));
  const x = -w / 2;
  const toneStroke =
    pill.tone === 'bad'
      ? 'var(--red-strong)'
      : pill.tone === 'warn'
        ? 'var(--amber)'
        : pill.tone === 'good'
          ? 'var(--green-3)'
          : 'var(--pill-border)';
  const meterColor =
    (pill.meterPct ?? 0) >= 85
      ? 'var(--red-strong)'
      : (pill.meterPct ?? 0) >= 65
        ? 'var(--amber)'
        : 'var(--green-3)';

  return (
    <g className="pill" transform={`translate(0, ${yOffset})`}>
      <rect x={x} y={2} width={w} height={21} rx={10.5} fill="var(--drop)" opacity="0.65" />
      <rect
        x={x}
        y={0}
        width={w}
        height={21}
        rx={10.5}
        fill="var(--pill-bg)"
        stroke={toneStroke}
        strokeWidth="1.35"
      />
      {pill.meterPct !== undefined ? (
        <>
          <rect
            x={x + 9}
            y={7}
            width={28}
            height={7}
            rx={3.5}
            fill="var(--line)"
          />
          <rect
            x={x + 9}
            y={7}
            width={Math.max(2, (28 * Math.min(100, Math.max(0, pill.meterPct))) / 100)}
            height={7}
            rx={3.5}
            fill={meterColor}
          />
          <text
            x={x + 43}
            y={14}
            fill="var(--ink)"
            fontSize="10"
            fontWeight="800"
          >
            {pill.text}
          </text>
        </>
      ) : (
        <text
          x={0}
          y={14}
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="10"
          fontWeight="700"
        >
          {pill.text}
        </text>
      )}
    </g>
  );
}

export const EntityRenderer: React.FC<EntityRendererProps> = ({
  entities,
  interactive,
  selectedId,
  onEntityClick,
  overlayOnly = false,
  camAngles = DEFAULT_ISO_CAMERA,
}) => {
  // Painter's algorithm sort by camera-relative depth (larger = closer to viewer)
  const sorted = [...entities].sort(
    (a, b) => isoDepth(a.gx, a.gy, camAngles) - isoDepth(b.gx, b.gy, camAngles)
  );

  return (
    <g className="layer-ents">
      {sorted.map((ent) => {
        const pos = isoToScreen(ent.gx, ent.gy, camAngles);
        const grads = getGradPair(ent.status === 'down' || ent.status === 'error' ? 'red' : ent.color);
        const isSelected = selectedId === ent.id;
        const canClick = Boolean(interactive && (ent.inspectInfo || onEntityClick));
        const op = ent.opacity ?? (ent.status === 'dim' ? 0.38 : 1);
        const resolved = overlayOnly ? resolveEntityShape(ent) : null;

        const handleClick = (e: React.MouseEvent) => {
          if (!canClick) return;
          e.stopPropagation();
          onEntityClick?.(ent);
        };

        const labelLines = ent.label.split('\n');

        return (
          <g
            key={ent.id}
            data-id={ent.id}
            className={`ent ent--${ent.kind} ${canClick ? 'ent-interactive' : ''} ${isSelected ? 'ent-selected' : ''}`}
            transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}
            opacity={op}
            onClick={handleClick}
          >
            {overlayOnly && (
              <ellipse
                className="ent-hit-ring"
                cx="0"
                cy="-14"
                rx="46"
                ry="34"
              />
            )}

            {!overlayOnly && ent.kind === 'crowd' && (
              <>
                <path
                  d="M0,-44 L86,-1 L0,42 L-86,-1 Z"
                  transform="translate(0, 7)"
                  fill="#000"
                  opacity="0.24"
                  filter="url(#blur-lg)"
                />
                <path
                  d="M-86,-2 L0,41 L86,-2 L86,5 L0,48 L-86,5 Z"
                  fill="url(#g-slab-side)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  className="ent-outline"
                  d="M0,-45 L86,-2 L0,41 L-86,-2 Z"
                  fill="url(#g-slab-top)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Isometric user cluster */}
                {[
                  [-34, -8, '#62d26f'],
                  [-14, -18, '#7c63d0'],
                  [10, -16, '#5eaee8'],
                  [32, -6, '#e8a33a'],
                  [-22, 6, '#e8834d'],
                  [2, 10, '#62d26f'],
                  [24, 8, '#7c63d0'],
                ].map(([ux, uy, ucol], idx) => (
                  <g key={idx} transform={`translate(${ux}, ${uy})`}>
                    <ellipse cx="0" cy="4" rx="6" ry="3" fill="#000" opacity="0.28" />
                    <path
                      d="M-5.5,3 C-5.5,-3 5.5,-3 5.5,3 Z"
                      fill={String(ucol)}
                      stroke="var(--ent-stroke)"
                      strokeWidth="1.3"
                    />
                    <circle
                      cx="0"
                      cy="-5.5"
                      r="4"
                      fill="#f5d0b5"
                      stroke="var(--ent-stroke)"
                      strokeWidth="1.3"
                    />
                  </g>
                ))}
              </>
            )}

            {!overlayOnly && ent.kind === 'device' && (
              <>
                <path
                  d="M0,-28 L44,-6 L0,16 L-44,-6 Z"
                  transform="translate(0, 7)"
                  fill="#000"
                  opacity="0.24"
                  filter="url(#blur-md)"
                />
                {/* Laptop base */}
                <path
                  d="M-40,-4 L0,16 L40,-4 L40,2 L0,22 L-40,2 Z"
                  fill="url(#g-slab-side)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.5"
                />
                <path
                  className="ent-outline"
                  d="M0,-24 L40,-4 L0,16 L-40,-4 Z"
                  fill="url(#g-slab-top)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.6"
                />
                {/* Tilted screen */}
                <path
                  d="M-30,-9 L2,-25 L2,-52 L-30,-36 Z"
                  fill="var(--card)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <circle cx="-24" cy="-35" r="1.5" fill="#e5534b" />
                <circle cx="-19" cy="-37.5" r="1.5" fill="#e8a33a" />
                <circle cx="-14" cy="-40" r="1.5" fill="#62d26f" />
                <path d="M-24,-24 L-4,-34 M-24,-19 L-8,-27" stroke="var(--green-3)" strokeWidth="1.4" opacity="0.8" />
              </>
            )}

            {!overlayOnly && ent.kind === 'db' && (
              <>
                <ellipse cx="0" cy="30" rx="36.6" ry="17.8" fill="#000" opacity="0.24" filter="url(#blur-md)" />
                <path
                  d="M-33.6,-12 V20 A33.6,16.8 0 0 0 33.6,20 V-12 Z"
                  fill={grads.side}
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {ent.fillLevel !== undefined && (
                  <path
                    d={`M-32,${20 - 30 * ent.fillLevel} V19 A32,15.8 0 0 0 32,19 V${20 - 30 * ent.fillLevel} Z`}
                    fill={ent.fillLevel > 0.85 ? '#e5534b' : '#5fa95a'}
                    opacity="0.48"
                  />
                )}
                <path d="M-33.6,-12 V20 A33.6,16.8 0 0 0 33.6,20 V-12 Z" fill="url(#cyl-sheen)" />
                <ellipse
                  className="ent-outline"
                  cx="0"
                  cy="-12"
                  rx="33.6"
                  ry="16.8"
                  fill={grads.top}
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.8"
                />
                <ellipse
                  cx="0"
                  cy="-12"
                  rx="30.5"
                  ry="14.2"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity="0.55"
                  strokeWidth="1.3"
                />
                {renderIcon('db', ent.icon)}
              </>
            )}

            {!overlayOnly && ent.kind === 'context-bar' && (
              <>
                <path
                  d="M0,-28 L88,16 L0,60 L-88,16 Z"
                  transform="translate(0, 8)"
                  fill="#000"
                  opacity="0.25"
                  filter="url(#blur-lg)"
                />
                <path
                  d="M-86,0 L0,43 L86,0 L86,18 L0,61 L-86,18 Z"
                  fill="url(#g-slab-side)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.6"
                />
                <path
                  className="ent-outline"
                  d="M0,-43 L86,0 L0,43 L-86,0 Z"
                  fill="url(#g-slab-top)"
                  stroke="var(--ent-stroke)"
                  strokeWidth="1.7"
                />
                {(ent.segments ?? [
                  { label: 'Sys', pct: 20, color: 'green' },
                  { label: 'Ret', pct: 45, color: 'blue' },
                  { label: 'Out', pct: 25, color: 'purple' },
                ]).map((seg, i, arr) => {
                  const prevPct = arr.slice(0, i).reduce((acc, s) => acc + s.pct, 0);
                  const x1 = -62 + (prevPct / 100) * 124;
                  const w = Math.max(4, (seg.pct / 100) * 124);
                  const fillCol =
                    seg.color === 'purple'
                      ? '#7c63d0'
                      : seg.color === 'blue'
                        ? '#2f86ce'
                        : seg.color === 'orange'
                          ? '#e8a33a'
                          : seg.color === 'red'
                            ? '#e5534b'
                            : '#62d26f';
                  return (
                    <g key={i} transform="skewY(-26.5)">
                      <rect
                        x={x1}
                        y={-12}
                        width={w - 2}
                        height={18}
                        rx={3}
                        fill={fillCol}
                        stroke="var(--ent-stroke)"
                        strokeWidth="1.1"
                      />
                    </g>
                  );
                })}
              </>
            )}

            {!overlayOnly && (ent.kind === 'block' ||
              ent.kind === 'llm' ||
              ent.kind === 'shield' ||
              ent.kind === 'verifier' ||
              ent.kind === 'human' ||
              ent.kind === 'queue' ||
              ent.kind === 'sandbox') && (
              <>
                {(() => {
                  const h = ent.kind === 'llm' ? 38 : ent.kind === 'shield' ? 22 : 28;
                  const rx = ent.kind === 'shield' ? 44 : 56;
                  const ry = ent.kind === 'shield' ? 22 : 28;
                  return (
                    <>
                      <path
                        d={`M0,${-ry} L${rx},0 L0,${ry} L${-rx},0 Z`}
                        transform={`translate(0, ${h + 8})`}
                        fill="#000"
                        opacity="0.26"
                        filter="url(#blur-lg)"
                      />
                      {/* Extruded side walls */}
                      <path
                        d={`M${-rx},0 L0,${ry} L${rx},0 V${h} L0,${ry + h} L${-rx},${h} Z`}
                        fill={grads.side}
                        stroke="var(--ent-stroke)"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      {/* Right-face subtle shadow */}
                      <path
                        d={`M0,${ry} L${rx},0 V${h} L0,${ry + h} Z`}
                        fill="#3a2a14"
                        opacity="0.14"
                      />
                      {/* Top diamond face */}
                      <path
                        className="ent-outline"
                        d={`M0,${-ry} L${rx},0 L0,${ry} L${-rx},0 Z`}
                        fill={grads.top}
                        stroke="var(--ent-stroke)"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      {/* Front-V white bevel highlight */}
                      <path
                        d={`M${-rx + 3},1 L0,${ry - 2} L${rx - 3},1`}
                        fill="none"
                        stroke="#fff"
                        strokeOpacity="0.65"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      {/* Optional KV-cache / queue bars on front-left face */}
                      {(ent.kind === 'llm' || ent.kind === 'queue') && ent.fillLevel !== undefined && (
                        <g>
                          {[0, 1, 2, 3].map((slot) => {
                            const active = ent.fillLevel! >= (slot + 1) * 0.22;
                            const sy = 10 + slot * 6.5;
                            return (
                              <path
                                key={slot}
                                d={`M-44,${sy - 16} L-8,${sy + 2}`}
                                stroke={
                                  active
                                    ? ent.fillLevel! > 0.85
                                      ? '#ff6b6b'
                                      : '#9cf5a6'
                                    : '#ffffff'
                                }
                                strokeOpacity={active ? 0.95 : 0.22}
                                strokeWidth="3.2"
                                strokeLinecap="round"
                              />
                            );
                          })}
                        </g>
                      )}
                      {renderIcon(ent.kind, ent.icon)}
                    </>
                  );
                })()}
              </>
            )}

            {/* Node Title & Sublabel */}
            <g transform={`translate(0, ${resolved ? resolved.labelYOffset : ent.kind === 'crowd' ? 62 : ent.kind === 'llm' ? 54 : 46})`}>
              {labelLines.map((line, i) => (
                <text
                  key={i}
                  x={0}
                  y={i * 13}
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontSize="11"
                  fontWeight="800"
                  stroke="var(--paper)"
                  strokeWidth="3.2"
                  paintOrder="stroke"
                >
                  {line}
                </text>
              ))}
              {ent.sublabel && (
                <text
                  x={0}
                  y={labelLines.length * 13 + 1}
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontSize="9.5"
                  fontWeight="700"
                  stroke="var(--paper)"
                  strokeWidth="2.8"
                  paintOrder="stroke"
                >
                  {ent.sublabel}
                </text>
              )}
            </g>

            {/* Status DOWN badge */}
            {ent.status === 'down' && (
              <g transform={`translate(0, ${resolved ? resolved.pillTopY + 18 : -48})`}>
                <rect x="-26" y="0" width="52" height="18" rx="6" fill="var(--red)" stroke="#fff" strokeWidth="1.2" />
                <text x="0" y="12.5" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="800">
                  DOWN
                </text>
              </g>
            )}

            {/* Floating Pill Badge */}
            {ent.pill &&
              renderPill(
                ent.pill,
                ent.pill.position === 'bottom'
                  ? resolved
                    ? resolved.pillBotY
                    : ent.kind === 'crowd'
                      ? 78
                      : 64
                  : resolved
                    ? resolved.pillTopY
                    : ent.kind === 'llm'
                      ? -66
                      : -54
              )}
          </g>
        );
      })}
    </g>
  );
};
