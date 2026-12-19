import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getDict } from '../i18n';
import { useAppStore } from '../state/store';
import { EntityRenderer } from './EntityRenderer';
import { HudCharts } from './HudCharts';
import {
  computeSceneViewBox,
  DEFAULT_ISO_CAMERA,
  isoToScreen,
  type IsoCameraAngles,
  type ViewBoxRect,
} from './isoMath';
import { LinkRenderer } from './LinkRenderer';
import { PACKET_COLORS, PacketRunner } from './PacketRunner';
import { SvgDefs } from './SvgDefs';
import { ThreeEntityLayer } from './ThreeEntityLayer';
import type { IsoEntity, MetricChip, PacketEmitter, PacketKind, StageScene } from './types';

function ensureAllActiveLinksHavePackets(scene: StageScene): PacketEmitter[] {
  const covered = new Set(scene.packets.map((p) => p.linkId));
  const byId = new Map(scene.entities.map((e) => [e.id, e]));
  const extras: PacketEmitter[] = [];
  const legendSet = new Set(scene.legend);
  const fallbackKind: PacketKind = scene.legend[0] ?? 'req';

  let idx = 0;
  for (const link of scene.links) {
    if (link.style === 'off' || covered.has(link.id)) continue;
    const toEnt = byId.get(link.to);
    const toText = `${toEnt?.id ?? ''} ${toEnt?.label ?? ''}`.toLowerCase();

    let kind: PacketKind = fallbackKind;
    if (link.style === 'cut') {
      kind = legendSet.has('poison') ? 'poison' : legendSet.has('slow') ? 'slow' : 'poison';
    } else if (/(trace|obs|audit|telemetry|monitor|alert|metric|log)/.test(toText)) {
      kind = 'audit';
    } else if (link.style === 'beat') {
      kind = legendSet.has('back')
        ? 'back'
        : legendSet.has('retrieve')
          ? 'retrieve'
          : legendSet.has('token')
            ? 'token'
            : fallbackKind;
    } else if (toEnt?.kind === 'db' || /(cache|db|index|rag|store|ledger)/.test(toText)) {
      kind = legendSet.has('retrieve') ? 'retrieve' : fallbackKind;
    } else if (toEnt?.kind === 'llm') {
      kind = legendSet.has('prefill') ? 'prefill' : legendSet.has('tool') ? 'tool' : fallbackKind;
    } else if (link.style === 'dashed') {
      kind = legendSet.has('tool')
        ? 'tool'
        : legendSet.has('retrieve')
          ? 'retrieve'
          : legendSet.has('audit')
            ? 'audit'
            : fallbackKind;
    }

    extras.push({
      linkId: link.id,
      kind,
      intervalMs: 1650,
      durationMs: 1050,
      delayMs: (idx % 4) * 280,
      arrivalFx: link.style === 'cut' ? 'fail' : link.style === 'beat' ? 'ok' : 'none',
    });
    idx++;
  }

  return extras.length > 0 ? [...scene.packets, ...extras] : scene.packets;
}

interface StageSvgProps {
  scene: StageScene;
  metrics: MetricChip[];
  interactiveEntities?: boolean;
  selectedEntityId?: string;
  onEntityClick?: (ent: IsoEntity) => void;
  externalReplaySignal?: number;
  paused?: boolean;
  onTogglePause?: () => void;
  onReplay?: () => void;
}

export const StageSvg: React.FC<StageSvgProps> = ({
  scene,
  metrics,
  interactiveEntities,
  selectedEntityId,
  onEntityClick,
  externalReplaySignal = 0,
  paused: controlledPaused,
  onTogglePause,
  onReplay,
}) => {
  const { theme, lang } = useAppStore();
  const dict = getDict(lang);

  const stageRef = useRef<HTMLDivElement>(null);
  const packetLayerRef = useRef<SVGGElement>(null);
  const pathRefs = useRef<Map<string, SVGPathElement>>(new Map());
  const runnerRef = useRef<PacketRunner | null>(null);

  const [localPaused, setLocalPaused] = useState(false);
  const paused = controlledPaused ?? localPaused;
  const [replayKey, setReplayKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const handleWebGLUnavailable = useCallback(() => setWebglOk(false), []);

  // Interactive 3D Orbit (rotate), Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [camAngles, setCamAngles] = useState<IsoCameraAngles>(DEFAULT_ISO_CAMERA);
  const [dragMode, setDragMode] = useState<'rotate' | 'pan'>('rotate');
  const dragRef = useRef<{
    active: boolean;
    mode: 'rotate' | 'pan';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origAz: number;
    origEl: number;
    moved: boolean;
  }>({
    active: false,
    mode: 'rotate',
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    origAz: DEFAULT_ISO_CAMERA.azimuthDeg,
    origEl: DEFAULT_ISO_CAMERA.elevationDeg,
    moved: false,
  });
  const [dragging, setDragging] = useState(false);

  const isDefaultView =
    zoom === 1 &&
    Math.abs(pan.x) < 0.5 &&
    Math.abs(pan.y) < 0.5 &&
    Math.abs(camAngles.azimuthDeg - DEFAULT_ISO_CAMERA.azimuthDeg) < 0.5 &&
    Math.abs(camAngles.elevationDeg - DEFAULT_ISO_CAMERA.elevationDeg) < 0.5;

  const isRotated =
    Math.abs(camAngles.azimuthDeg - DEFAULT_ISO_CAMERA.azimuthDeg) > 0.5 ||
    Math.abs(camAngles.elevationDeg - DEFAULT_ISO_CAMERA.elevationDeg) > 0.5;

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setCamAngles(DEFAULT_ISO_CAMERA);
  }, []);

  const targetVb = useMemo(
    () => computeSceneViewBox(scene.entities, scene.zones, scene.hud),
    [scene.entities, scene.zones, scene.hud]
  );

  const [animVb, setAnimVb] = useState<ViewBoxRect>(targetVb);
  const animVbRef = useRef<ViewBoxRect>(targetVb);

  useEffect(() => {
    const startVb = animVbRef.current;
    const start = performance.now();
    const dur = 360;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      const next: ViewBoxRect = {
        x: startVb.x + (targetVb.x - startVb.x) * ease,
        y: startVb.y + (targetVb.y - startVb.y) * ease,
        w: startVb.w + (targetVb.w - startVb.w) * ease,
        h: startVb.h + (targetVb.h - startVb.h) * ease,
      };
      animVbRef.current = next;
      setAnimVb(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetVb]);

  // Reset zoom/pan/rotation when scene changes
  useEffect(() => {
    resetView();
  }, [scene, resetView]);

  // PacketRunner lifecycle
  useEffect(() => {
    const runner = new PacketRunner();
    runnerRef.current = runner;
    return () => {
      runner.destroy();
      runnerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const runner = runnerRef.current;
    if (!runner) return;
    runner.attach(packetLayerRef.current, pathRefs.current);
    runner.configure(ensureAllActiveLinksHavePackets(scene), true);
  }, [scene]);

  useEffect(() => {
    runnerRef.current?.setPaused(paused);
  }, [paused]);

  const handleReplay = () => {
    setReplayKey((k) => k + 1);
    runnerRef.current?.replay();
    if (paused) {
      if (onTogglePause) onTogglePause();
      else setLocalPaused(false);
    }
    onReplay?.();
  };

  useEffect(() => {
    if (externalReplaySignal > 0) {
      handleReplay();
    }
  }, [externalReplaySignal]);

  const togglePause = () => {
    if (onTogglePause) onTogglePause();
    else setLocalPaused((p) => !p);
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Compute zoomed viewBox
  const effectiveVb: ViewBoxRect = {
    x: animVb.x + (animVb.w - animVb.w / zoom) / 2 + pan.x,
    y: animVb.y + (animVb.h - animVb.h / zoom) / 2 + pan.y,
    w: animVb.w / zoom,
    h: animVb.h / zoom,
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    setZoom((z) => Math.min(2.6, Math.max(0.6, Number((z * factor).toFixed(2)))));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.hud-card')) return;
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    const mode: 'rotate' | 'pan' =
      e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : dragMode;
    dragRef.current = {
      active: true,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      origAz: camAngles.azimuthDeg,
      origEl: camAngles.elevationDeg,
      moved: false,
    };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d.active) return;
    const rawDx = e.clientX - d.startX;
    const rawDy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(rawDx, rawDy) > 3) {
      d.moved = true;
    }
    if (!d.moved) return;

    if (d.mode === 'pan') {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const scale = Math.min(rect.width / effectiveVb.w, rect.height / effectiveVb.h) || 1;
      setPan({ x: d.origX - rawDx / scale, y: d.origY - rawDy / scale });
    } else {
      const nextAz = (d.origAz - rawDx * 0.45 + 3600) % 360;
      const nextEl = Math.max(14, Math.min(76, d.origEl + rawDy * 0.35));
      setCamAngles({
        azimuthDeg: Number(nextAz.toFixed(1)),
        elevationDeg: Number(nextEl.toFixed(1)),
      });
    }
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
    setDragging(false);
  };

  const onCanvasClickCapture = (e: React.MouseEvent) => {
    if (dragRef.current.moved) {
      e.stopPropagation();
      dragRef.current.moved = false;
    }
  };

  // Precompute dynamic 3D floor grid lines when user rotates off default 2:1 angle
  const dynamicFloorLines = useMemo(() => {
    if (!isRotated) return null;
    const lines: string[] = [];
    for (let i = -5; i <= 5; i++) {
      const a1 = isoToScreen(i, -5, camAngles);
      const a2 = isoToScreen(i, 5, camAngles);
      lines.push(`M${a1.x.toFixed(1)},${a1.y.toFixed(1)} L${a2.x.toFixed(1)},${a2.y.toFixed(1)}`);
      const b1 = isoToScreen(-5, i, camAngles);
      const b2 = isoToScreen(5, i, camAngles);
      lines.push(`M${b1.x.toFixed(1)},${b1.y.toFixed(1)} L${b2.x.toFixed(1)},${b2.y.toFixed(1)}`);
    }
    return lines.join(' ');
  }, [isRotated, camAngles]);

  return (
    <div ref={stageRef} className={`stage ${paused ? 'is-paused' : ''}`}>
      <div className="stage__topbar">
        <div className="metric-bar">
          {metrics.map((m) => (
            <div
              key={m.id}
              data-level={m.level ?? 'neutral'}
              className={`chip ${m.changed ? 'is-changed' : ''}`}
            >
              <div className="chip__label">{m.label}</div>
              <div key={`${m.id}-${m.value}`} className={`chip__value ${m.changed ? 'is-swap' : ''}`}>
                {m.value}
              </div>
            </div>
          ))}
        </div>

        <div className="stage__controls">
          <button type="button" className="stage-btn" onClick={handleReplay} title="R">
            <span aria-hidden="true">↻</span>
            <span>{dict.replay}</span>
          </button>
          <button
            type="button"
            className={`stage-btn ${paused ? 'is-active' : ''}`}
            onClick={togglePause}
            title="Space"
          >
            <span aria-hidden="true">{paused ? '▶' : '⏸'}</span>
            <span>{paused ? dict.resume : dict.pause}</span>
          </button>
          <button type="button" className="stage-btn" onClick={toggleFullscreen} title={dict.fullscreen}>
            <span aria-hidden="true">{isFullscreen ? '⤢' : '⛶'}</span>
          </button>
        </div>
      </div>

      <div
        className={`stage__canvas is-interactive-cam ${dragMode === 'pan' ? 'is-pan-mode' : 'is-rotate-mode'} ${dragging ? 'is-dragging' : ''}`}
        onWheel={handleWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onClickCapture={onCanvasClickCapture}
        onDoubleClick={resetView}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg
          className="stage-svg stage-svg--back"
          viewBox={`${effectiveVb.x.toFixed(1)} ${effectiveVb.y.toFixed(1)} ${effectiveVb.w.toFixed(1)} ${effectiveVb.h.toFixed(1)}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <SvgDefs theme={theme} />

          {/* 1. Masked 2:1 Isometric Diamond Grid (switches to live 3D floor grid when rotated!) */}
          {!isRotated ? (
            <rect
              className="stage-grid"
              x={effectiveVb.x - 400}
              y={effectiveVb.y - 400}
              width={effectiveVb.w + 800}
              height={effectiveVb.h + 800}
              fill="url(#iso-grid)"
              mask="url(#grid-mask)"
            />
          ) : (
            <path
              d={dynamicFloorLines ?? ''}
              fill="none"
              stroke="var(--grid-stroke)"
              strokeOpacity={0.28}
              strokeWidth="1"
            />
          )}

          {/* 2. Floor Zones / Trust Boundaries */}
          <g className="layer-floor">
            {(scene.zones ?? []).map((z) => {
              const p1 = isoToScreen(z.gx1, z.gy1, camAngles);
              const p2 = isoToScreen(z.gx2, z.gy1, camAngles);
              const p3 = isoToScreen(z.gx2, z.gy2, camAngles);
              const p4 = isoToScreen(z.gx1, z.gy2, camAngles);
              const stroke =
                z.tone === 'untrusted'
                  ? 'var(--red-strong)'
                  : z.tone === 'trusted' || z.tone === 'sandbox'
                    ? 'var(--green-2)'
                    : z.tone === 'offline'
                      ? 'var(--blue)'
                      : 'var(--line-strong)';
              const fill =
                z.tone === 'untrusted'
                  ? 'rgba(229,83,75,0.06)'
                  : z.tone === 'trusted' || z.tone === 'sandbox'
                    ? 'rgba(63,154,77,0.07)'
                    : z.tone === 'offline'
                      ? 'rgba(47,134,206,0.06)'
                      : 'rgba(255,255,255,0.02)';
              return (
                <g key={z.id}>
                  <path
                    d={`M${p1.x},${p1.y} L${p2.x},${p2.y} L${p3.x},${p3.y} L${p4.x},${p4.y} Z`}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1.4"
                    strokeDasharray="6 4"
                  />
                  <text
                    x={p1.x}
                    y={p1.y - 8}
                    textAnchor="middle"
                    fill={stroke}
                    fontSize="9.5"
                    fontWeight="800"
                    letterSpacing="0.06em"
                  >
                    {z.label.toUpperCase()}
                  </text>
                </g>
              );
            })}
          </g>

          {/* 3. Links */}
          <LinkRenderer
            links={scene.links}
            entities={scene.entities}
            packets={scene.packets}
            pathRefs={pathRefs}
            camAngles={camAngles}
          />

          {/* 4. Packet Layer (rAF mutated) */}
          <g className="layer-packets" ref={packetLayerRef} />

          {/* Fallback 2D entities only when WebGL is unavailable */}
          {!webglOk && (
            <EntityRenderer
              entities={scene.entities}
              interactive={interactiveEntities}
              selectedId={selectedEntityId}
              onEntityClick={onEntityClick}
              camAngles={camAngles}
            />
          )}
        </svg>

        {/* 5. Live 3D Isometric Toon Vector Entities (Three.js single shared WebGL canvas) */}
        {webglOk && (
          <ThreeEntityLayer
            entities={scene.entities}
            vb={effectiveVb}
            camAngles={camAngles}
            theme={theme}
            paused={paused}
            selectedId={selectedEntityId}
            onWebGLUnavailable={handleWebGLUnavailable}
          />
        )}

        {/* 6 & 7. Crisp SVG Overlay: Click Hitboxes, Labels, Floating Pills & HUD Mini-Charts */}
        <svg
          className="stage-svg stage-svg--front"
          viewBox={`${effectiveVb.x.toFixed(1)} ${effectiveVb.y.toFixed(1)} ${effectiveVb.w.toFixed(1)} ${effectiveVb.h.toFixed(1)}`}
          preserveAspectRatio="xMidYMid meet"
        >
          {webglOk && (
            <EntityRenderer
              entities={scene.entities}
              interactive={interactiveEntities}
              selectedId={selectedEntityId}
              onEntityClick={onEntityClick}
              overlayOnly
              camAngles={camAngles}
            />
          )}
          <HudCharts cards={scene.hud} vb={effectiveVb} replayKey={replayKey} />
        </svg>
      </div>

      <div className="stage__bottom">
        <div className="stage-legend">
          {scene.legend.map((k) => {
            const meta = PACKET_COLORS[k];
            return (
              <span key={k} className="legend-item">
                <span className="legend-dot" style={{ background: meta.fill }} />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>

        <div className="stage-view-controls">
          <div className="mode-pill" role="group" aria-label="Drag mode">
            <button
              type="button"
              className={dragMode === 'rotate' ? 'is-active' : ''}
              onClick={() => setDragMode('rotate')}
              title="Left-drag to rotate 3D (Shift/Right-drag to pan)"
            >
              ↻ Rotate
            </button>
            <button
              type="button"
              className={dragMode === 'pan' ? 'is-active' : ''}
              onClick={() => setDragMode('pan')}
              title="Left-drag to pan diagram"
            >
              ✥ Pan
            </button>
          </div>

          <div className="zoom-pill">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
            >
              −
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
            >
              +
            </button>
            {isRotated && (
              <span className="angle-readout" title="Azimuth / Elevation">
                {Math.round(camAngles.azimuthDeg)}°/{Math.round(camAngles.elevationDeg)}°
              </span>
            )}
            {!isDefaultView && (
              <button
                type="button"
                className="reset-view-btn"
                onClick={resetView}
                title="Reset 2:1 isometric view (double-click canvas)"
              >
                ↺ Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
