import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  buildShape3D,
  createAgentic3DContext,
  disposeModel,
  updateModelOpacity,
  updateModelTheme,
  type Agentic3DContext,
} from './agentic3dLib';
import { DEFAULT_ISO_CAMERA, type IsoCameraAngles, type ViewBoxRect } from './isoMath';
import { resolveEntityShape } from './shapeResolver';
import type { IsoEntity } from './types';

interface ThreeEntityLayerProps {
  entities: IsoEntity[];
  vb: ViewBoxRect;
  camAngles?: IsoCameraAngles;
  theme: 'dark' | 'light';
  paused: boolean;
  selectedId?: string;
  onWebGLUnavailable?: () => void;
}

// Exact match to isoMath.ts: isoToScreen(gx, gy) = ((gx + gy)*90, (gy - gx)*45)
// Placing entities at world (gy, 0, -gx) with yaw = 45deg, pitch = 30deg gives:
//   dot((gy, 0, -gx), right) = (gy + gx) / sqrt(2)
//   dot((gy, 0, -gx), up)    = -(gy - gx) / (2 * sqrt(2))
// Multiply SVG viewBox coords by K = 1 / (90 * sqrt(2)) -> exact 1:1 pixel alignment!
const ISO_K = 1 / (90 * Math.SQRT2);
const CAM_DIST = 60;
const CAM_DIR = new THREE.Vector3(
  Math.cos(Math.PI / 6) * Math.SQRT1_2, // ~0.61237
  0.5,                                   // sin(30deg)
  Math.cos(Math.PI / 6) * Math.SQRT1_2
);

function addLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdce3ec, 1.38));
  const key = new THREE.DirectionalLight(0xffffff, 1.12);
  key.position.set(6, 11, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe0ecff, 0.44);
  rim.position.set(-7, 4, -6);
  scene.add(rim);
}

export const ThreeEntityLayer: React.FC<ThreeEntityLayerProps> = ({
  entities,
  vb,
  camAngles = DEFAULT_ISO_CAMERA,
  theme,
  paused,
  selectedId,
  onWebGLUnavailable,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const camRef = useRef<THREE.OrthographicCamera | null>(null);
  const ctxRef = useRef<Agentic3DContext | null>(null);
  const modelsRef = useRef<Map<string, { root: THREE.Group; baseScale: number; entId: string }>>(new Map());
  const vbRef = useRef<ViewBoxRect>(vb);
  const anglesRef = useRef<IsoCameraAngles>(camAngles);
  const pausedRef = useRef<boolean>(paused);
  const selectedRef = useRef<string | undefined>(selectedId);

  vbRef.current = vb;
  anglesRef.current = camAngles;
  pausedRef.current = paused;
  selectedRef.current = selectedId;

  // Initialize single shared WebGLRenderer + Scene + Camera
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLUnavailable?.();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    addLights(scene);

    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
    cam.position.copy(CAM_DIR).multiplyScalar(CAM_DIST);
    cam.lookAt(0, 0, 0);

    const ctx3d = createAgentic3DContext(theme === 'dark', 'toon');

    rendererRef.current = renderer;
    sceneRef.current = scene;
    camRef.current = cam;
    ctxRef.current = ctx3d;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLUnavailable?.();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const syncCamera = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
      }
      const curAngles = anglesRef.current;
      const az = (curAngles.azimuthDeg * Math.PI) / 180;
      const el = (curAngles.elevationDeg * Math.PI) / 180;
      const cosEl = Math.cos(el);
      cam.position.set(
        CAM_DIST * cosEl * Math.sin(az),
        CAM_DIST * Math.sin(el),
        CAM_DIST * cosEl * Math.cos(az)
      );
      cam.lookAt(0, 0, 0);

      const curVb = vbRef.current;
      // Match SVG preserveAspectRatio="xMidYMid meet"
      const scale = Math.min(w / curVb.w, h / curVb.h);
      const renderedW = curVb.w * scale;
      const renderedH = curVb.h * scale;
      const extraW = (w - renderedW) / scale;
      const extraH = (h - renderedH) / scale;
      const fullLeft = curVb.x - extraW / 2;
      const fullRight = curVb.x + curVb.w + extraW / 2;
      const fullTop = curVb.y - extraH / 2;
      const fullBottom = curVb.y + curVb.h + extraH / 2;

      cam.left = fullLeft * ISO_K;
      cam.right = fullRight * ISO_K;
      cam.top = -fullTop * ISO_K;
      cam.bottom = -fullBottom * ISO_K;
      cam.updateProjectionMatrix();
    };

    const clock = new THREE.Clock();
    let elapsed = 0;
    let rafId = 0;

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!pausedRef.current) elapsed += dt;

      syncCamera();

      modelsRef.current.forEach(({ root, baseScale, entId }) => {
        if (!pausedRef.current) {
          root.userData.update?.(elapsed);
        }
        const targetScale = selectedRef.current === entId ? baseScale * 1.1 : baseScale;
        const cur = root.scale.x;
        const next = cur + (targetScale - cur) * 0.2;
        root.scale.setScalar(next);
      });

      renderer.render(scene, cam);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      modelsRef.current.forEach(({ root }) => {
        scene.remove(root);
        disposeModel(root);
      });
      modelsRef.current.clear();
      ctx3d.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      camRef.current = null;
      ctxRef.current = null;
    };
  }, [onWebGLUnavailable]);

  // React to dark / light theme changes live
  useEffect(() => {
    const ctx3d = ctxRef.current;
    if (!ctx3d) return;
    const isDark = theme === 'dark';
    ctx3d.setDark(isDark);
    modelsRef.current.forEach(({ root }) => {
      updateModelTheme(root, isDark);
    });
  }, [theme]);

  // Rebuild / update entity 3D meshes whenever scene entities change
  useEffect(() => {
    const scene = sceneRef.current;
    const ctx3d = ctxRef.current;
    if (!scene || !ctx3d) return;

    // Dispose old models cleanly
    modelsRef.current.forEach(({ root }) => {
      scene.remove(root);
      disposeModel(root);
    });
    modelsRef.current.clear();

    for (const ent of entities) {
      const resolved = resolveEntityShape(ent);
      const model = buildShape3D(resolved.shapeId, ctx3d, {
        overrideFamily: resolved.overrideFamily,
        fillLevel: ent.fillLevel,
      });

      model.position.set(ent.gy, 0, -ent.gx);
      model.scale.setScalar(resolved.scale);

      const opacity = ent.opacity ?? (ent.status === 'dim' ? 0.36 : 1);
      if (opacity < 0.99) {
        updateModelOpacity(model, opacity);
      }

      // Initialize animation pose immediately so paused frames look great
      model.userData.update?.(0);

      scene.add(model);
      modelsRef.current.set(ent.id, { root: model, baseScale: resolved.scale, entId: ent.id });
    }
  }, [entities]);

  return (
    <canvas
      ref={canvasRef}
      className="stage-webgl"
      aria-hidden="true"
    />
  );
};
