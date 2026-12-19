import * as THREE from 'three';

export type FamilyKey =
  | 'intelligence'
  | 'control'
  | 'truth'
  | 'measurement'
  | 'actors'
  | 'threats';

export type Shape3DId =
  | 'llm-engine'
  | 'agent-loop'
  | 'planner-dag'
  | 'policy-gate'
  | 'router-switch'
  | 'harness-orch'
  | 'budget-gauge'
  | 'sandbox-cage'
  | 'auth-db'
  | 'hybrid-index'
  | 'context-window'
  | 'durable-queue'
  | 'oracle-verifier'
  | 'telemetry-eval'
  | 'human-approval'
  | 'actors-threats'
  | 'client-device'
  | 'user-crowd'
  | 'poisoned-doc';

export interface Palette {
  primary: string;
  light: string;
  mid: string;
  glow: string;
  ink: string;
  darkInk: string;
}

export const PALETTES: Record<FamilyKey, Palette> = {
  intelligence: { primary: '#7C3AED', light: '#EDE9FE', mid: '#A78BFA', glow: '#C084FC', ink: '#3B1E78', darkInk: '#C4B5FD' },
  control:      { primary: '#10B981', light: '#D1FAE5', mid: '#6EE7B7', glow: '#34D399', ink: '#114E3B', darkInk: '#86EFAC' },
  truth:        { primary: '#2563EB', light: '#DBEAFE', mid: '#60A5FA', glow: '#93C5FD', ink: '#1E3A6D', darkInk: '#93C5FD' },
  measurement:  { primary: '#F97316', light: '#FFEDD5', mid: '#FDBA74', glow: '#FB923C', ink: '#7C2D12', darkInk: '#FDBA74' },
  actors:       { primary: '#64748B', light: '#E2E8F0', mid: '#94A3B8', glow: '#CBD5E1', ink: '#334155', darkInk: '#CBD5E1' },
  threats:      { primary: '#EF4444', light: '#FEE2E2', mid: '#F87171', glow: '#EF4444', ink: '#7F1D1D', darkInk: '#FCA5A5' },
};

interface MatEntry {
  toonMat: THREE.MeshToonMaterial;
  pbrMat: THREE.MeshStandardMaterial;
}

interface InkEntry {
  type: 'hull' | 'line';
  familyKey: FamilyKey;
  mat: THREE.ShaderMaterial | THREE.LineBasicMaterial;
  obj?: THREE.LineSegments;
}

interface MatOpts {
  transparent?: boolean;
  opacity?: number;
  depthWrite?: boolean;
  side?: THREE.Side;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  map?: THREE.Texture | null;
}

interface OutlineOpts {
  skipHull?: boolean;
  skipCrease?: boolean;
  thickness?: number;
  threshold?: number;
  creaseOpacity?: number;
}

export interface Agentic3DContext {
  toonGradient: THREE.DataTexture;
  uOutlineThickness: { value: number };
  uOutlineVisible: { value: number };
  dark: boolean;
  mode: 'toon' | 'pbr';
  setDark: (dark: boolean) => void;
  setMode: (mode: 'toon' | 'pbr') => void;
  dispose: () => void;
}

function createToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([
    172, 172, 172, 255,
    222, 222, 222, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

interface BuildScope {
  toonGradient: THREE.DataTexture;
  uOutlineThickness: { value: number };
  uOutlineVisible: { value: number };
  dark: boolean;
  mode: 'toon' | 'pbr';
  mats: MatEntry[];
  inks: InkEntry[];
  ownedTextures: THREE.Texture[];
  ownedGeos: THREE.BufferGeometry[];
  ownedMats: THREE.Material[];
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.92, hh * 0.92);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function createSmoothNormalGeometry(sourceGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = sourceGeo.clone();
  const posAttr = geo.getAttribute('position');
  if (!posAttr) return geo;
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const normAttr = geo.getAttribute('normal');

  const map = new Map<string, THREE.Vector3>();
  const keyOf = (i: number) =>
    `${Math.round(posAttr.getX(i) * 1000)},${Math.round(posAttr.getY(i) * 1000)},${Math.round(posAttr.getZ(i) * 1000)}`;
  for (let i = 0; i < posAttr.count; i++) {
    const k = keyOf(i);
    let acc = map.get(k);
    if (!acc) {
      acc = new THREE.Vector3();
      map.set(k, acc);
    }
    acc.x += normAttr.getX(i);
    acc.y += normAttr.getY(i);
    acc.z += normAttr.getZ(i);
  }
  const smooth = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    const acc = map.get(keyOf(i))!;
    const len = acc.length() || 1;
    smooth[i * 3] = acc.x / len;
    smooth[i * 3 + 1] = acc.y / len;
    smooth[i * 3 + 2] = acc.z / len;
  }
  geo.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smooth, 3));
  return geo;
}

export function createAgentic3DContext(dark: boolean, mode: 'toon' | 'pbr' = 'toon'): Agentic3DContext {
  const toonGradient = createToonGradient();
  const uOutlineThickness = { value: 0.022 };
  const uOutlineVisible = { value: 1.0 };
  const ctx: Agentic3DContext = {
    toonGradient,
    uOutlineThickness,
    uOutlineVisible,
    dark,
    mode,
    setDark(nextDark: boolean) {
      ctx.dark = nextDark;
    },
    setMode(nextMode: 'toon' | 'pbr') {
      ctx.mode = nextMode;
    },
    dispose() {
      toonGradient.dispose();
    },
  };
  return ctx;
}

export function updateModelTheme(root: THREE.Object3D, dark: boolean): void {
  const inks = (root.userData.inks as InkEntry[] | undefined) ?? [];
  for (const item of inks) {
    const pal = PALETTES[item.familyKey] || PALETTES.actors;
    const hex = dark ? pal.darkInk : pal.ink;
    if (item.type === 'hull') {
      (item.mat as THREE.ShaderMaterial).uniforms.uColor.value.set(hex);
    } else {
      (item.mat as THREE.LineBasicMaterial).color.set(hex);
    }
  }
}

export function updateModelOpacity(root: THREE.Object3D, opacity: number): void {
  if (opacity >= 0.99) return;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj.userData.isOutlineHull || obj.userData.isShadow) return;
    const mat = obj.material;
    if (mat instanceof THREE.Material) {
      mat.transparent = true;
      mat.opacity = Math.min(mat.opacity, opacity);
      mat.depthWrite = false;
    }
  });
}

export function disposeModel(root: THREE.Object3D): void {
  const scope = root.userData.scope as BuildScope | undefined;
  if (scope) {
    scope.ownedGeos.forEach((g) => g.dispose());
    scope.ownedMats.forEach((m) => m.dispose());
    scope.ownedTextures.forEach((t) => t.dispose());
    scope.ownedGeos.length = 0;
    scope.ownedMats.length = 0;
    scope.ownedTextures.length = 0;
    scope.mats.length = 0;
    scope.inks.length = 0;
    return;
  }
  root.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

export interface BuildShapeOptions {
  overrideFamily?: FamilyKey;
  fillLevel?: number;
}

export function buildShape3D(
  id: Shape3DId,
  ctx: Agentic3DContext,
  opts: BuildShapeOptions = {}
): THREE.Group {
  const scope: BuildScope = {
    toonGradient: ctx.toonGradient,
    uOutlineThickness: ctx.uOutlineThickness,
    uOutlineVisible: ctx.uOutlineVisible,
    dark: ctx.dark,
    mode: ctx.mode,
    mats: [],
    inks: [],
    ownedTextures: [],
    ownedGeos: [],
    ownedMats: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    scope.ownedGeos.push(g);
    return g;
  };

  const createMat = (hex: string, mOpts: MatOpts = {}): THREE.Material => {
    const color = new THREE.Color(hex);
    const isTransparent = Boolean(mOpts.transparent);
    const opacity = mOpts.opacity ?? 1;
    const depthWrite = mOpts.depthWrite ?? !isTransparent;
    const side = mOpts.side ?? THREE.FrontSide;
    const emissive = mOpts.emissive ? new THREE.Color(mOpts.emissive) : new THREE.Color(0x000000);
    const emissiveIntensity = mOpts.emissiveIntensity ?? 0;

    const toonMat = new THREE.MeshToonMaterial({
      color,
      gradientMap: scope.toonGradient,
      transparent: isTransparent,
      opacity,
      depthWrite,
      side,
      emissive,
      emissiveIntensity,
      map: mOpts.map ?? null,
    });
    const pbrMat = new THREE.MeshStandardMaterial({
      color,
      roughness: mOpts.roughness ?? 0.58,
      metalness: mOpts.metalness ?? 0.06,
      transparent: isTransparent,
      opacity,
      depthWrite,
      side,
      emissive,
      emissiveIntensity,
      map: mOpts.map ?? null,
    });
    scope.mats.push({ toonMat, pbrMat });
    scope.ownedMats.push(toonMat, pbrMat);
    return scope.mode === 'toon' ? toonMat : pbrMat;
  };

  const addInkOutline = (mesh: THREE.Mesh, familyKey: FamilyKey, oOpts: OutlineOpts = {}) => {
    const pal = PALETTES[familyKey] || PALETTES.actors;
    const inkHex = scope.dark ? pal.darkInk : pal.ink;

    if (!oOpts.skipHull) {
      const hullGeo = trackGeo(createSmoothNormalGeometry(mesh.geometry));
      const hullMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: true,
        uniforms: {
          uColor: { value: new THREE.Color(inkHex) },
          uThickness: scope.uOutlineThickness,
          uVisible: scope.uOutlineVisible,
          uLocalScale: { value: oOpts.thickness ?? 1.0 },
        },
        vertexShader: `
          attribute vec3 aSmoothNormal;
          uniform float uThickness;
          uniform float uVisible;
          uniform float uLocalScale;
          void main() {
            vec3 displaced = position + aSmoothNormal * (uThickness * uLocalScale * uVisible);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uVisible;
          void main() {
            if (uVisible < 0.01) discard;
            gl_FragColor = vec4(uColor, 1.0);
          }
        `,
      });
      scope.ownedMats.push(hullMat);
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.userData.isOutlineHull = true;
      hull.renderOrder = -1;
      mesh.add(hull);
      scope.inks.push({ type: 'hull', mat: hullMat, familyKey });
    }

    if (!oOpts.skipCrease) {
      const edgesGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, oOpts.threshold ?? 28));
      const edgesMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(inkHex),
        transparent: true,
        opacity: oOpts.creaseOpacity ?? 0.52,
      });
      scope.ownedMats.push(edgesMat);
      const lines = new THREE.LineSegments(edgesGeo, edgesMat);
      lines.userData.isCrease = true;
      lines.visible = scope.uOutlineVisible.value > 0.01;
      mesh.add(lines);
      scope.inks.push({ type: 'line', mat: edgesMat, obj: lines, familyKey });
    }
  };

  const addContactShadow = (rx = 1.4, rz = 1.4, familyKey: FamilyKey = 'actors', opacity = 0.22) => {
    const pal = PALETTES[familyKey] || PALETTES.actors;
    const c = new THREE.Color(pal.ink);
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const c2d = canvas.getContext('2d')!;
    const grad = c2d.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, `rgba(${r},${g},${b},${opacity})`);
    grad.addColorStop(0.58, `rgba(${r},${g},${b},${opacity * 0.4})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c2d.fillStyle = grad;
    c2d.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    scope.ownedTextures.push(tex);
    const geo = trackGeo(new THREE.PlaneGeometry(rx * 2, rz * 2));
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    scope.ownedMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.005;
    mesh.renderOrder = -2;
    mesh.userData.isShadow = true;
    return mesh;
  };

  const createRoundedBox = (w: number, h: number, d: number, r = 0.08, segs = 3) => {
    const bevel = Math.min(r * 0.42, Math.min(w, h, d) * 0.16);
    const shape = roundedRectShape(
      Math.max(0.02, w - bevel * 2),
      Math.max(0.02, h - bevel * 2),
      Math.max(0.01, r)
    );
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.02, d - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: segs,
      curveSegments: segs * 2,
    });
    geo.center();
    return trackGeo(geo);
  };

  const createRoundedSlab = (w: number, d: number, h: number, r = 0.12, segs = 3) => {
    const bevel = Math.min(h * 0.24, 0.032);
    const shape = roundedRectShape(
      Math.max(0.02, w - bevel * 2),
      Math.max(0.02, d - bevel * 2),
      Math.max(0.02, r)
    );
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: segs,
      curveSegments: segs * 2,
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    return trackGeo(geo);
  };

  const createCurvedArrow = (points: THREE.Vector3[], radius: number, colorHex: string, familyKey: FamilyKey) => {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 24, radius, 8, false)), createMat(colorHex));
    addInkOutline(tube, familyKey, { skipCrease: true, thickness: 0.72 });
    g.add(tube);
    const end = points[points.length - 1];
    const prev = curve.getPoint(0.88);
    const dir = new THREE.Vector3().subVectors(end, prev).normalize();
    const head = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(radius * 2.4, radius * 4.2, 4)),
      createMat(colorHex)
    );
    head.position.copy(end);
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    addInkOutline(head, familyKey, { thickness: 0.72 });
    g.add(head);
    return g;
  };

  const palOf = (defaultFam: FamilyKey): [FamilyKey, Palette] => {
    const f = opts.overrideFamily ?? defaultFam;
    return [f, PALETTES[f]];
  };

  const buildLlmEngine = (): THREE.Group => {
    const [fk, p] = palOf('intelligence');
    const root = new THREE.Group();
    root.add(addContactShadow(1.55, 1.55, fk, 0.24));

    const base = new THREE.Mesh(createRoundedSlab(1.36, 1.36, 0.14, 0.14), createMat(p.light));
    base.position.y = 0.08;
    addInkOutline(base, fk);
    root.add(base);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const trace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.02, 0.34)), createMat(p.mid));
      trace.position.set(Math.sin(a) * 0.56, 0.155, Math.cos(a) * 0.56);
      trace.rotation.y = a;
      root.add(trace);
    }

    const tower = new THREE.Mesh(createRoundedBox(0.94, 1.92, 0.94, 0.1), createMat(p.primary));
    tower.position.y = 1.1;
    addInkOutline(tower, fk);
    root.add(tower);

    const cap = new THREE.Mesh(createRoundedSlab(0.84, 0.84, 0.09, 0.09), createMat(p.light));
    cap.position.y = 2.09;
    addInkOutline(cap, fk, { thickness: 0.78 });
    root.add(cap);

    const fill = opts.fillLevel;
    const strips: THREE.MeshToonMaterial[] = [];
    for (let i = 0; i < 4; i++) {
      const y = 0.48 + i * 0.39;
      const rec = new THREE.Mesh(createRoundedBox(0.68, 0.22, 0.06, 0.04), createMat(p.ink));
      rec.position.set(0, y, 0.46);
      root.add(rec);
      const isActive = fill === undefined || fill >= (i + 1) * 0.22;
      const stripCol = fill !== undefined && fill > 0.85 && isActive ? '#EF4444' : p.glow;
      const sMat = createMat(isActive ? stripCol : p.ink, {
        emissive: isActive ? stripCol : '#000000',
        emissiveIntensity: isActive ? 0.65 : 0,
      }) as THREE.MeshToonMaterial;
      const strip = new THREE.Mesh(createRoundedBox(0.56, 0.1, 0.05, 0.025), sMat);
      strip.position.set(0, y, 0.485);
      root.add(strip);
      if (isActive) strips.push(sMat);
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.08, 0.52)), createMat(p.ink));
      fin.position.set(0.48, y, 0);
      root.add(fin);
    }

    root.userData.update = (t: number) => {
      strips.forEach((m, i) => {
        m.emissiveIntensity = 0.28 + (Math.sin(t * 4.0 - i * 0.85) * 0.5 + 0.5) * 1.1;
      });
    };
    return root;
  };

  const buildAgentLoop = (): THREE.Group => {
    const [fk, p] = palOf('intelligence');
    const root = new THREE.Group();
    root.add(addContactShadow(1.45, 1.45, fk, 0.22));

    const centerGroup = new THREE.Group();
    centerGroup.position.y = 0.96;
    root.add(centerGroup);

    const cube = new THREE.Mesh(
      createRoundedBox(0.66, 0.66, 0.66, 0.14),
      createMat(p.primary, { emissive: p.glow, emissiveIntensity: 0.28 })
    );
    addInkOutline(cube, fk, { thickness: 0.85 });
    const inner = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
      createMat('#ffffff', { emissive: p.glow, emissiveIntensity: 0.9 })
    );
    centerGroup.add(cube, inner);

    const orbit = new THREE.Group();
    orbit.position.y = 0.96;
    orbit.rotation.set(0.35, 0.0, -0.22);
    root.add(orbit);

    const R = 1.08;
    for (let i = 0; i < 3; i++) {
      const a0 = (i * Math.PI * 2) / 3 + 0.16;
      const a1 = ((i + 1) * Math.PI * 2) / 3 - 0.22;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 8; s++) {
        const a = a0 + (a1 - a0) * (s / 8);
        pts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R));
      }
      orbit.add(createCurvedArrow(pts, 0.062, i % 2 === 0 ? p.primary : p.mid, fk));
    }

    root.userData.update = (t: number) => {
      centerGroup.position.y = 0.96 + Math.sin(t * 2.2) * 0.08;
      cube.rotation.y = t * 0.55;
      inner.rotation.y = -t * 1.1;
      orbit.rotation.y = t * 0.65;
    };
    return root;
  };

  const buildPlannerDAG = (): THREE.Group => {
    const [fk, p] = palOf('intelligence');
    const root = new THREE.Group();
    root.add(addContactShadow(1.62, 1.48, fk, 0.24));

    const plat = new THREE.Mesh(createRoundedSlab(2.35, 2.05, 0.2, 0.18), createMat(p.light));
    plat.position.y = 0.1;
    addInkOutline(plat, fk);
    root.add(plat);

    const apex = new THREE.Vector3(0, 1.62, 0);
    const mid = [
      new THREE.Vector3(-0.62, 1.02, -0.34),
      new THREE.Vector3(0.0, 1.02, 0.46),
      new THREE.Vector3(0.62, 1.02, -0.34),
    ];
    const base = [
      new THREE.Vector3(-0.88, 0.36, -0.62),
      new THREE.Vector3(-0.42, 0.36, 0.6),
      new THREE.Vector3(0.0, 0.36, -0.68),
      new THREE.Vector3(0.42, 0.36, 0.6),
      new THREE.Vector3(0.88, 0.36, -0.62),
    ];

    const mkSphere = (pos: THREE.Vector3, rad: number, col: string, ei = 0.35) => {
      const s = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(rad, 18, 18)),
        createMat(col, { emissive: p.glow, emissiveIntensity: ei })
      );
      s.position.copy(pos);
      addInkOutline(s, fk, { skipCrease: true, thickness: 0.72 });
      root.add(s);
      return s;
    };

    const apexNode = mkSphere(apex, 0.2, p.primary, 0.6);
    mid.forEach((m) => mkSphere(m, 0.145, p.primary, 0.35));
    base.forEach((b) => mkSphere(b, 0.12, p.mid, 0.18));

    const edges: [THREE.Vector3, THREE.Vector3][] = [
      [apex, mid[0]], [apex, mid[1]], [apex, mid[2]],
      [mid[0], base[0]], [mid[0], base[2]],
      [mid[1], base[1]], [mid[1], base[3]],
      [mid[2], base[2]], [mid[2], base[4]],
    ];

    const pulses: { dot: THREE.Mesh; a: THREE.Vector3; b: THREE.Vector3; off: number }[] = [];
    const pulseMat = createMat('#ffffff', { emissive: p.glow, emissiveIntensity: 1.25 });

    edges.forEach(([a, b], i) => {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, len, 8)), createMat(p.mid));
      rod.position.copy(a).addScaledVector(dir, 0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      root.add(rod);

      const dot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 10)), pulseMat);
      root.add(dot);
      pulses.push({ dot, a, b, off: i * 0.22 });
    });

    root.userData.update = (t: number) => {
      apexNode.position.y = 1.62 + Math.sin(t * 2.2) * 0.045;
      pulses.forEach((pl) => {
        const f = (t * 0.65 + pl.off) % 1;
        pl.dot.position.lerpVectors(pl.a, pl.b, f);
      });
    };
    return root;
  };

  const buildPolicyGate = (): THREE.Group => {
    const [fk, p] = palOf('control');
    const root = new THREE.Group();
    root.add(addContactShadow(1.6, 0.85, fk, 0.24));
    const base = new THREE.Mesh(createRoundedSlab(2.2, 0.5, 0.15, 0.12), createMat(p.light));
    base.position.y = 0.08;
    addInkOutline(base, fk);
    root.add(base);
    const glass = new THREE.Mesh(
      createRoundedBox(1.96, 1.48, 0.11, 0.1),
      createMat(p.mid, { transparent: true, opacity: 0.35, depthWrite: false })
    );
    glass.position.y = 0.9;
    addInkOutline(glass, fk, { skipHull: true });
    root.add(glass);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.44);
    sh.lineTo(0.35, 0.3);
    sh.quadraticCurveTo(0.37, -0.18, 0, -0.44);
    sh.quadraticCurveTo(-0.37, -0.18, -0.35, 0.3);
    sh.closePath();
    const sGeo = trackGeo(
      new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 })
    );
    sGeo.center();
    const shield = new THREE.Mesh(sGeo, createMat(p.primary, { emissive: p.glow, emissiveIntensity: 0.22 }));
    shield.position.set(0, 0.92, 0.12);
    addInkOutline(shield, fk, { thickness: 0.82 });
    root.add(shield);
    const scan = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 0.05, 0.14)),
      createMat(p.glow, { emissive: p.glow, emissiveIntensity: 0.9, transparent: true, opacity: 0.6 })
    );
    root.add(scan);
    root.userData.update = (t: number) => {
      scan.position.y = 0.9 + Math.sin(t * 2.1) * 0.56;
    };
    return root;
  };

  const buildRouterSwitch = (): THREE.Group => {
    const [fk, p] = palOf('control');
    const root = new THREE.Group();
    root.add(addContactShadow(1.65, 1.25, fk, 0.24));
    const body = new THREE.Mesh(createRoundedSlab(2.2, 1.48, 0.34, 0.15), createMat(p.primary));
    body.position.y = 0.18;
    addInkOutline(body, fk);
    root.add(body);
    const deck = new THREE.Mesh(createRoundedSlab(2.04, 1.32, 0.06, 0.11), createMat(p.light));
    deck.position.y = 0.36;
    root.add(deck);
    for (let i = 0; i < 4; i++) {
      const port = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.06)), createMat(p.ink));
      port.position.set(-0.62 + i * 0.32, 0.18, 0.74);
      root.add(port);
    }
    root.add(
      createCurvedArrow([new THREE.Vector3(-0.82, 0.44, 0.22), new THREE.Vector3(-0.18, 0.44, 0.12), new THREE.Vector3(0.42, 0.44, -0.44), new THREE.Vector3(0.92, 0.44, -0.44)], 0.055, p.primary, fk),
      createCurvedArrow([new THREE.Vector3(-0.18, 0.44, 0.12), new THREE.Vector3(0.35, 0.44, 0.02), new THREE.Vector3(0.94, 0.44, 0.02)], 0.055, p.primary, fk),
      createCurvedArrow([new THREE.Vector3(-0.18, 0.44, 0.12), new THREE.Vector3(0.35, 0.44, 0.42), new THREE.Vector3(0.9, 0.44, 0.42)], 0.055, p.mid, fk)
    );
    const dotMat = createMat('#ffffff', { emissive: p.glow, emissiveIntensity: 1.2 });
    const dots = [-0.44, 0.02, 0.42].map((zEnd, idx) => {
      const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 10)), dotMat);
      root.add(m);
      return { m, zEnd, off: idx * 0.34 };
    });
    root.userData.update = (t: number) => {
      dots.forEach((d) => {
        const f = (t * 0.78 + d.off) % 1;
        d.m.position.set(
          -0.8 + f * 1.66,
          0.51,
          f < 0.36 ? 0.18 : THREE.MathUtils.lerp(0.12, d.zEnd, (f - 0.36) / 0.64)
        );
      });
    };
    return root;
  };

  const buildHarnessOrch = (): THREE.Group => {
    const [fk, p] = palOf('control');
    const root = new THREE.Group();
    root.add(addContactShadow(1.65, 1.65, fk, 0.25));
    const t1 = new THREE.Mesh(createRoundedSlab(2.05, 2.05, 0.16, 0.16), createMat(p.light));
    t1.position.y = 0.09;
    addInkOutline(t1, fk);
    root.add(t1);
    [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]].forEach(([x, z]) => {
      const pil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.58, 12)), createMat(p.mid));
      pil.position.set(x, 0.44, z);
      addInkOutline(pil, fk, { skipCrease: true, thickness: 0.7 });
      root.add(pil);
    });
    const t2 = new THREE.Mesh(createRoundedSlab(1.96, 1.96, 0.14, 0.16), createMat(p.light));
    t2.position.y = 0.76;
    addInkOutline(t2, fk);
    root.add(t2);
    const hub = new THREE.Mesh(createRoundedBox(0.46, 0.46, 0.46, 0.08), createMat(p.primary));
    hub.position.y = 1.12;
    addInkOutline(hub, fk, { thickness: 0.8 });
    root.add(hub);
    const pos = [
      new THREE.Vector3(-0.62, 0.9, -0.62),
      new THREE.Vector3(0.62, 0.9, -0.62),
      new THREE.Vector3(0.62, 0.9, 0.62),
      new THREE.Vector3(-0.62, 0.9, 0.62),
    ];
    const tileMats: THREE.MeshToonMaterial[] = [];
    pos.forEach((po) => {
      const tm = createMat('#ffffff', { emissive: p.glow, emissiveIntensity: 0 }) as THREE.MeshToonMaterial;
      const tile = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 20)), tm);
      tile.position.copy(po);
      addInkOutline(tile, fk, { skipCrease: true, thickness: 0.72 });
      root.add(tile);
      tileMats.push(tm);
    });
    for (let i = 0; i < 4; i++) {
      const a = pos[i];
      const b = pos[(i + 1) % 4];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y = 1.0;
      root.add(createCurvedArrow([a.clone().setY(0.98), mid, b.clone().setY(0.98)], 0.032, p.mid, fk));
    }
    const orb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 14, 14)),
      createMat(p.glow, { emissive: p.glow, emissiveIntensity: 1.1 })
    );
    root.add(orb);
    root.userData.update = (t: number) => {
      const cyc = (t * 0.75) % 4;
      const idx = Math.floor(cyc);
      const frac = cyc - idx;
      const hop = frac > 0.62 ? (frac - 0.62) / 0.38 : 0;
      orb.position.lerpVectors(pos[idx], pos[(idx + 1) % 4], hop);
      orb.position.y = 1.08 + Math.sin(hop * Math.PI) * 0.24;
      tileMats.forEach((m, i) => {
        m.emissiveIntensity = i === idx ? 0.65 : 0;
      });
    };
    return root;
  };

  const buildBudgetGauge = (): THREE.Group => {
    const [fk, p] = palOf('control');
    const root = new THREE.Group();
    root.add(addContactShadow(1.65, 1.25, fk, 0.24));
    const deck = new THREE.Mesh(createRoundedSlab(2.05, 1.48, 0.24, 0.16), createMat(p.light));
    deck.position.y = 0.13;
    addInkOutline(deck, fk);
    root.add(deck);
    const housing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.14, 12, 32, Math.PI)), createMat(p.primary));
    housing.position.set(0, 0.32, -0.34);
    addInkOutline(housing, fk, { skipCrease: true, thickness: 0.8 });
    root.add(housing);
    const segs = [
      createMat('#10B981', { emissive: '#10B981', emissiveIntensity: 0.2 }) as THREE.MeshToonMaterial,
      createMat('#F59E0B', { emissive: '#F59E0B', emissiveIntensity: 0.15 }) as THREE.MeshToonMaterial,
      createMat('#EF4444', { emissive: '#EF4444', emissiveIntensity: 0.15 }) as THREE.MeshToonMaterial,
    ];
    segs.forEach((sm, i) => {
      const seg = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.065, 8, 16, Math.PI / 3.12)), sm);
      seg.position.set(0, 0.32, -0.22);
      seg.rotation.z = Math.PI - (i + 1) * (Math.PI / 3.04);
      root.add(seg);
    });
    const np = new THREE.Group();
    np.position.set(0, 0.34, -0.17);
    const needle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.56, 0.04)), createMat(p.ink));
    needle.position.y = 0.27;
    const pivot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14)), createMat(p.ink));
    pivot.rotation.x = Math.PI / 2;
    np.add(needle, pivot);
    root.add(np);
    const valve = new THREE.Group();
    valve.position.set(0.52, 0.33, 0.34);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.046, 10, 22)), createMat(p.primary));
    rim.rotation.x = Math.PI / 2;
    valve.add(
      rim,
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.04, 0.05)), createMat(p.ink)),
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.04, 0.48)), createMat(p.ink))
    );
    root.add(valve);
    root.userData.update = (t: number) => {
      const pct = opts.fillLevel !== undefined ? opts.fillLevel * 100 : (Math.sin(t * 1.15) * 0.5 + 0.5) * 100;
      np.rotation.z = Math.PI / 2 - (pct / 100) * Math.PI;
      segs[0].emissiveIntensity = pct < 45 ? 0.85 : 0.15;
      segs[1].emissiveIntensity = pct >= 45 && pct < 85 ? 0.9 : 0.15;
      segs[2].emissiveIntensity = pct >= 85 ? 1.2 + Math.sin(t * 12) * 0.45 : 0.15;
      valve.rotation.y = (pct / 100) * Math.PI * 1.2;
    };
    return root;
  };

  const buildSandboxCage = (): THREE.Group => {
    const [fk, p] = palOf('control');
    const root = new THREE.Group();
    root.add(addContactShadow(1.5, 1.5, fk, 0.24));
    const s = 1.48;
    const base = new THREE.Mesh(createRoundedSlab(s + 0.2, s + 0.2, 0.14, 0.12), createMat(p.light));
    base.position.y = 0.08;
    addInkOutline(base, fk);
    root.add(base);
    const glass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(s, s, s)),
      createMat(p.mid, { transparent: true, opacity: 0.24, depthWrite: false })
    );
    glass.position.y = s / 2 + 0.15;
    addInkOutline(glass, fk, { skipHull: true, creaseOpacity: 0.5 });
    root.add(glass);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const pil = new THREE.Mesh(createRoundedBox(0.11, s + 0.08, 0.11, 0.03), createMat(p.primary));
      pil.position.set((sx * s) / 2, s / 2 + 0.15, (sz * s) / 2);
      addInkOutline(pil, fk, { thickness: 0.75 });
      root.add(pil);
    });
    const cube = new THREE.Mesh(
      createRoundedBox(0.46, 0.46, 0.46, 0.08),
      createMat(p.glow, { emissive: p.glow, emissiveIntensity: 0.35 })
    );
    cube.position.y = s / 2 + 0.15;
    addInkOutline(cube, fk, { thickness: 0.8 });
    root.add(cube);
    const lock = new THREE.Group();
    lock.position.set(-0.3, 0.78, s / 2 + 0.08);
    const lb = new THREE.Mesh(createRoundedBox(0.36, 0.34, 0.12, 0.06), createMat(p.light));
    addInkOutline(lb, fk, { thickness: 0.75 });
    const sh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.034, 8, 18, Math.PI)), createMat('#CBD5E1'));
    sh.position.y = 0.18;
    lock.add(lb, sh);
    root.add(lock);
    root.userData.update = (t: number) => {
      cube.position.y = s / 2 + 0.15 + Math.sin(t * 2.1) * 0.09;
      cube.rotation.y = t * 0.7;
    };
    return root;
  };

  const buildAuthDb = (): THREE.Group => {
    const [fk, p] = palOf('truth');
    const root = new THREE.Group();
    root.add(addContactShadow(1.38, 1.38, fk, 0.26));
    const dots: THREE.MeshToonMaterial[] = [];
    [0.32, 0.82, 1.32].forEach((y, i) => {
      const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 0.38, 36)), createMat(p.primary));
      cyl.position.y = y;
      addInkOutline(cyl, fk, { skipCrease: true, thickness: 0.85 });
      root.add(cyl);
      if (i > 0) {
        const r = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.84, 0.032, 8, 36)),
          createMat(p.glow, { emissive: p.glow, emissiveIntensity: 0.6 })
        );
        r.rotation.x = Math.PI / 2;
        r.position.y = y - 0.23;
        root.add(r);
      }
      const dm = createMat('#ffffff', { emissive: p.glow, emissiveIntensity: 0.8 }) as THREE.MeshToonMaterial;
      const d = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 10)), dm);
      d.position.set(0.56, y, 0.66);
      root.add(d);
      dots.push(dm);
    });
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.8, 0.84, 0.08, 36)), createMat(p.light));
    cap.position.y = 1.54;
    addInkOutline(cap, fk, { thickness: 0.75 });
    root.add(cap);
    root.userData.update = (t: number) => {
      dots.forEach((m, i) => {
        m.emissiveIntensity = 0.25 + (Math.sin(t * 3.0 - i * 0.9) * 0.5 + 0.5) * 1.1;
      });
    };
    return root;
  };

  const buildHybridIndex = (): THREE.Group => {
    const [fk, p] = palOf('truth');
    const root = new THREE.Group();
    root.add(addContactShadow(1.85, 1.15, fk, 0.24));
    const mkCyl = (x: number) => {
      const g = new THREE.Group();
      g.position.x = x;
      const gl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 1.38, 28)),
        createMat(p.mid, { transparent: true, opacity: 0.34, depthWrite: false })
      );
      gl.position.y = 0.78;
      addInkOutline(gl, fk, { skipHull: true });
      const cb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.11, 28)), createMat(p.primary));
      cb.position.y = 0.09;
      addInkOutline(cb, fk, { thickness: 0.7 });
      const ct = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.11, 28)), createMat(p.primary));
      ct.position.y = 1.48;
      addInkOutline(ct, fk, { thickness: 0.7 });
      g.add(gl, cb, ct);
      root.add(g);
      return g;
    };
    const vecG = mkCyl(-0.84);
    const bmG = mkCyl(0.84);
    const embedDots: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const d = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.08, 12, 12)),
        createMat(p.primary, { emissive: p.glow, emissiveIntensity: 0.3 })
      );
      d.position.set(Math.cos(i * 1.1) * 0.22, 0.42 + i * 0.15, Math.sin(i * 1.1) * 0.22);
      vecG.add(d);
      embedDots.push(d);
    }
    for (let i = 0; i < 4; i++) {
      const l = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20)), createMat(p.light));
      l.position.y = 0.38 + i * 0.26;
      addInkOutline(l, fk, { skipCrease: true, thickness: 0.65 });
      bmG.add(l);
    }
    const beam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8)),
      createMat(p.glow, { emissive: p.glow, emissiveIntensity: 0.9 })
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.y = 0.78;
    root.add(beam);
    const lens = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.3, 0.065, 12, 32)),
      createMat(p.glow, { emissive: p.glow, emissiveIntensity: 0.65 })
    );
    lens.position.y = 0.78;
    addInkOutline(lens, fk, { skipCrease: true, thickness: 0.68 });
    root.add(lens);
    root.userData.update = (t: number) => {
      lens.rotation.y = t * 1.3;
      embedDots.forEach((d, i) => {
        d.position.y = 0.42 + i * 0.15 + Math.sin(t * 2.4 + i) * 0.05;
      });
    };
    return root;
  };

  const buildContextWindow = (): THREE.Group => {
    const [fk, p] = palOf('truth');
    const root = new THREE.Group();
    root.add(addContactShadow(1.65, 1.45, fk, 0.25));
    const tray = new THREE.Mesh(createRoundedSlab(2.2, 1.7, 0.16, 0.15), createMat(p.light));
    tray.position.y = 0.1;
    addInkOutline(tray, fk);
    root.add(tray);
    (
      [
        [2.2, 0.22, 0.1, 0, 0.24, -0.8],
        [2.2, 0.22, 0.1, 0, 0.24, 0.8],
        [0.1, 0.22, 1.7, -1.05, 0.24, 0],
        [0.1, 0.22, 1.7, 1.05, 0.24, 0],
      ] as [number, number, number, number, number, number][]
    ).forEach(([w, h, d, x, y, z]) => {
      const wall = new THREE.Mesh(createRoundedBox(w, h, d, 0.035), createMat(p.primary));
      wall.position.set(x, y, z);
      addInkOutline(wall, fk, { thickness: 0.72 });
      root.add(wall);
    });
    const colors = ['#06B6D4', '#2563EB', '#6366F1', '#60A5FA'];
    const blocks: { mesh: THREE.Mesh; y0: number; ph: number }[] = [];
    [-0.5, -0.17, 0.16, 0.49].forEach((z, ri) => {
      let x = -0.88;
      let idx = 0;
      while (x < 0.72) {
        const w = Math.min(0.28 + ((ri * 3 + idx * 5) % 4) * 0.1, 0.88 - x);
        if (w < 0.14) break;
        const isRes = ri === 3 && x > 0.12;
        const mesh = new THREE.Mesh(
          createRoundedBox(w - 0.04, isRes ? 0.12 : 0.22, 0.25, 0.04),
          isRes
            ? createMat('#94A3B8', { transparent: true, opacity: 0.45, depthWrite: false })
            : createMat(colors[(ri + idx) % colors.length])
        );
        mesh.position.set(x + w / 2, isRes ? 0.25 : 0.3, z);
        if (!isRes) addInkOutline(mesh, fk, { thickness: 0.65 });
        root.add(mesh);
        blocks.push({ mesh, y0: mesh.position.y, ph: ri * 0.7 + idx * 0.4 });
        x += w;
        idx++;
      }
    });
    root.userData.update = (t: number) => {
      blocks.forEach((b) => {
        b.mesh.position.y = b.y0 + Math.sin(t * 2.6 + b.ph) * 0.032;
      });
    };
    return root;
  };

  const buildDurableQueue = (): THREE.Group => {
    const [fk, p] = palOf('truth');
    const root = new THREE.Group();
    root.add(addContactShadow(1.85, 0.95, fk, 0.23));
    const len = 2.55;
    const floor = new THREE.Mesh(createRoundedSlab(len, 0.86, 0.12, 0.08), createMat(p.light));
    floor.position.y = 0.08;
    addInkOutline(floor, fk);
    root.add(floor);
    [-0.38, 0.38].forEach((z) => {
      const rail = new THREE.Mesh(createRoundedBox(len, 0.36, 0.09, 0.03), createMat(p.mid));
      rail.position.set(0, 0.26, z);
      addInkOutline(rail, fk, { thickness: 0.75 });
      root.add(rail);
    });
    const pkts: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const pkt = new THREE.Mesh(createRoundedBox(0.32, 0.34, 0.56, 0.06), createMat(p.primary));
      addInkOutline(pkt, fk, { thickness: 0.72 });
      root.add(pkt);
      pkts.push(pkt);
    }
    root.userData.update = (t: number) => {
      pkts.forEach((pkt, i) => {
        const u = (i / 5 + t * 0.22) % 1;
        pkt.position.set(-1.08 + u * 2.16, 0.32, 0);
        const sc = u < 0.1 ? u / 0.1 : u > 0.9 ? (1 - u) / 0.1 : 1;
        pkt.scale.setScalar(Math.max(0.01, sc));
      });
    };
    return root;
  };

  const buildOracleVerifier = (): THREE.Group => {
    const [fk, p] = palOf('measurement');
    const root = new THREE.Group();
    const shadow = addContactShadow(1.45, 1.45, fk, 0.25);
    root.add(shadow);
    const plates: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.Mesh(
        createRoundedSlab(1.72, 1.72, 0.09, 0.14),
        createMat(i === 2 ? p.mid : p.primary, { transparent: true, opacity: 0.52, depthWrite: false })
      );
      pl.position.y = 0.28 + i * 0.42;
      addInkOutline(pl, fk, { skipHull: true });
      root.add(pl);
      plates.push(pl);
    }
    const halo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.58, 0.062, 12, 36)),
      createMat(p.glow, { emissive: p.glow, emissiveIntensity: 0.65 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.62;
    addInkOutline(halo, fk, { skipCrease: true, thickness: 0.68 });
    root.add(halo);
    root.userData.update = (t: number) => {
      const bob = Math.sin(t * 2.0);
      plates.forEach((pl, i) => {
        pl.position.y = 0.28 + i * 0.42 + Math.sin(t * 2.0 + i * 0.7) * 0.04;
      });
      halo.position.y = 1.62 + bob * 0.07;
      shadow.scale.setScalar(1 - bob * 0.05);
    };
    return root;
  };

  const buildTelemetryEval = (): THREE.Group => {
    const [fk, p] = palOf('measurement');
    const root = new THREE.Group();
    root.add(addContactShadow(1.72, 1.25, fk, 0.24));
    const base = new THREE.Mesh(createRoundedSlab(2.15, 1.48, 0.2, 0.15), createMat(p.light));
    base.position.y = 0.11;
    addInkOutline(base, fk);
    root.add(base);
    const sc = document.createElement('canvas');
    sc.width = 320;
    sc.height = 180;
    const c2d = sc.getContext('2d')!;
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    scope.ownedTextures.push(tex);
    const draw = (t: number) => {
      c2d.fillStyle = '#FFF8F1';
      c2d.fillRect(0, 0, 320, 180);
      const pulse = Math.sin(t * 3.0) * 0.5 + 0.5;
      c2d.fillStyle = pulse > 0.8 ? '#FEE2E2' : '#FFEDD5';
      c2d.fillRect(0, 0, 320, 28);
      c2d.fillStyle = pulse > 0.8 ? '#DC2626' : '#EA580C';
      c2d.font = 'bold 12px monospace';
      c2d.fillText('TRACE SPANS  ok · 142ms', 12, 18);
      [
        { y: 42, x: 14, w: 280, c: '#F97316' },
        { y: 66, x: 26, w: 96, c: '#2563EB' },
        { y: 90, x: 110, w: 120, c: '#7C3AED' },
        { y: 114, x: 130, w: 68, c: '#10B981' },
        { y: 138, x: 192, w: 96, c: '#FDBA74' },
      ].forEach((sp, i) => {
        c2d.fillStyle = 'rgba(124,45,18,0.08)';
        c2d.fillRect(14, sp.y, 292, 16);
        c2d.fillStyle = sp.c;
        c2d.fillRect(sp.x, sp.y, Math.max(18, sp.w * (0.72 + Math.sin(t * 2.8 + i * 0.9) * 0.25)), 16);
      });
      tex.needsUpdate = true;
    };
    draw(0);
    const mon = new THREE.Mesh(createRoundedBox(1.56, 0.94, 0.12, 0.06), createMat(p.primary));
    mon.position.set(0.05, 0.74, -0.22);
    mon.rotation.x = -0.24;
    addInkOutline(mon, fk);
    const scrMat = new THREE.MeshBasicMaterial({ map: tex });
    scope.ownedMats.push(scrMat);
    const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.38, 0.76)), scrMat);
    scr.position.set(0, 0, 0.066);
    mon.add(scr);
    root.add(mon);
    for (let i = 0; i < 3; i++) {
      const ind = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.045, 8, 8)),
        createMat(i === 0 ? '#10B981' : '#F97316')
      );
      ind.position.set(-0.62 + i * 0.2, 0.24, 0.44);
      root.add(ind);
    }
    let lastDraw = -1;
    root.userData.update = (t: number) => {
      if (t - lastDraw > 0.05) {
        draw(t);
        lastDraw = t;
      }
    };
    return root;
  };

  const buildHumanApproval = (): THREE.Group => {
    const [fk, p] = palOf('measurement');
    const root = new THREE.Group();
    root.add(addContactShadow(1.6, 1.25, fk, 0.24));
    const person = new THREE.Group();
    person.position.set(0.32, 0.82, -0.54);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.23, 18, 18)), createMat('#F6D5B6'));
    head.position.y = 0.56;
    addInkOutline(head, fk, { skipCrease: true, thickness: 0.78 });
    const torso = new THREE.Mesh(createRoundedBox(0.54, 0.64, 0.34, 0.16), createMat(p.mid));
    torso.position.y = 0.04;
    addInkOutline(torso, fk, { thickness: 0.78 });
    person.add(head, torso);
    root.add(person);
    const top = new THREE.Mesh(createRoundedSlab(2.05, 1.12, 0.13, 0.12), createMat(p.light));
    top.position.y = 0.72;
    addInkOutline(top, fk);
    const body = new THREE.Mesh(createRoundedBox(1.82, 0.65, 0.88, 0.08), createMat(p.primary));
    body.position.y = 0.34;
    addInkOutline(body, fk);
    root.add(top, body);
    const doc = new THREE.Mesh(createRoundedSlab(0.68, 0.8, 0.03, 0.04), createMat('#ffffff'));
    doc.position.set(0.36, 0.81, 0.08);
    const seal = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 20)),
      createMat('#10B981', { emissive: '#10B981', emissiveIntensity: 0.3 })
    );
    seal.position.set(0, 0.025, 0.06);
    doc.add(seal);
    root.add(doc);
    const stamp = new THREE.Group();
    stamp.position.set(-0.44, 0.88, 0.06);
    stamp.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.23, 0.11, 18)), createMat(p.ink)));
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 0.34, 12)), createMat(p.primary));
    stem.position.y = 0.21;
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 14, 14)), createMat(p.primary));
    knob.position.y = 0.4;
    stamp.add(stem, knob);
    root.add(stamp);
    root.userData.update = (t: number) => {
      stamp.position.y = 0.88 + Math.max(0, Math.sin(t * 2.2)) * 0.22;
      person.position.y = 0.82 + Math.sin(t * 1.8) * 0.025;
    };
    return root;
  };

  const buildClientDevice = (): THREE.Group => {
    const [fk, p] = palOf('actors');
    const root = new THREE.Group();
    root.add(addContactShadow(1.25, 1.0, fk, 0.22));
    const stand = new THREE.Mesh(createRoundedSlab(0.68, 0.48, 0.07, 0.06), createMat(p.mid));
    stand.position.y = 0.05;
    addInkOutline(stand, fk, { thickness: 0.7 });
    const neck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.38, 0.1)), createMat(p.primary));
    neck.position.set(0, 0.25, -0.08);
    const mon = new THREE.Mesh(createRoundedBox(1.36, 0.9, 0.11, 0.08), createMat(p.light));
    mon.position.set(0, 0.78, -0.14);
    addInkOutline(mon, fk);
    const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 0.72)), createMat(p.ink));
    scr.position.set(0, 0, 0.062);
    mon.add(scr);
    const kb = new THREE.Mesh(createRoundedSlab(1.06, 0.34, 0.055, 0.045), createMat(p.light));
    kb.position.set(-0.08, 0.05, 0.46);
    addInkOutline(kb, fk, { thickness: 0.7 });
    root.add(stand, neck, mon, kb);
    return root;
  };

  const buildUserCrowd = (): THREE.Group => {
    const [fk, p] = palOf('actors');
    const root = new THREE.Group();
    root.add(addContactShadow(1.35, 1.15, fk, 0.23));
    const plat = new THREE.Mesh(createRoundedSlab(1.62, 1.38, 0.15, 0.18), createMat(p.light));
    plat.position.y = 0.09;
    addInkOutline(plat, fk);
    root.add(plat);
    const pawns: { g: THREE.Group; ph: number }[] = [];
    [[0, 0], [-0.46, -0.28], [0.46, -0.28], [-0.46, 0.28], [0.46, 0.28], [0, -0.44]].forEach(([x, z], i) => {
      const g = new THREE.Group();
      g.position.set(x, 0.17, z);
      const body = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 0.42, 12)),
        createMat(i === 0 ? p.primary : p.mid)
      );
      body.position.y = 0.21;
      addInkOutline(body, fk, { skipCrease: true, thickness: 0.7 });
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 14, 14)), createMat(p.light));
      head.position.y = 0.52;
      addInkOutline(head, fk, { skipCrease: true, thickness: 0.7 });
      g.add(body, head);
      root.add(g);
      pawns.push({ g, ph: i * 0.85 });
    });
    root.userData.update = (t: number) => {
      pawns.forEach((pw) => {
        pw.g.position.y = 0.17 + Math.sin(t * 2.4 + pw.ph) * 0.04;
      });
    };
    return root;
  };

  const buildPoisonedDoc = (): THREE.Group => {
    const tr = PALETTES.threats;
    const root = new THREE.Group();
    const shadow = addContactShadow(1.0, 0.75, 'threats', 0.24);
    root.add(shadow);
    const dg = new THREE.Group();
    dg.position.y = 0.9;
    const page = new THREE.Mesh(createRoundedBox(1.06, 1.36, 0.07, 0.06), createMat('#FFF5F5'));
    page.rotation.z = -0.06;
    addInkOutline(page, 'threats');
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.66, 0.08, 0.09)),
        createMat(i === 1 ? tr.primary : tr.mid)
      );
      b.position.set(0, 0.34 - i * 0.22, 0);
      page.add(b);
    }
    dg.add(page);
    const ts = new THREE.Shape();
    ts.moveTo(0, 0.36);
    ts.lineTo(0.34, -0.24);
    ts.lineTo(-0.34, -0.24);
    ts.closePath();
    const tGeo = trackGeo(
      new THREE.ExtrudeGeometry(ts, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
    );
    tGeo.center();
    const badge = new THREE.Mesh(tGeo, createMat(tr.primary, { emissive: tr.glow, emissiveIntensity: 0.35 }));
    badge.position.set(0.42, -0.22, 0.16);
    addInkOutline(badge, 'threats', { thickness: 0.78 });
    const ex1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.2, 0.15)), createMat('#ffffff'));
    ex1.position.set(0, 0.04, 0.04);
    const ex2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.065, 0.15)), createMat('#ffffff'));
    ex2.position.set(0, -0.12, 0.04);
    badge.add(ex1, ex2);
    dg.add(badge);
    root.add(dg);
    root.userData.update = (t: number) => {
      const bob = Math.sin(t * 2.3);
      dg.position.y = 0.9 + bob * 0.08;
      badge.scale.setScalar(1 + Math.sin(t * 4.0) * 0.07);
      shadow.scale.setScalar(1 - bob * 0.08);
    };
    return root;
  };

  const buildActorsThreatsTrio = (): THREE.Group => {
    const root = new THREE.Group();
    const c = buildClientDevice();
    c.position.x = -1.95;
    const u = buildUserCrowd();
    u.position.x = 0;
    const d = buildPoisonedDoc();
    d.position.x = 1.95;
    root.add(c, u, d);
    root.userData.update = (t: number) => {
      u.userData.update?.(t);
      d.userData.update?.(t);
    };
    return root;
  };

  let group: THREE.Group;
  switch (id) {
    case 'llm-engine':      group = buildLlmEngine(); break;
    case 'agent-loop':      group = buildAgentLoop(); break;
    case 'planner-dag':     group = buildPlannerDAG(); break;
    case 'policy-gate':     group = buildPolicyGate(); break;
    case 'router-switch':   group = buildRouterSwitch(); break;
    case 'harness-orch':    group = buildHarnessOrch(); break;
    case 'budget-gauge':    group = buildBudgetGauge(); break;
    case 'sandbox-cage':    group = buildSandboxCage(); break;
    case 'auth-db':         group = buildAuthDb(); break;
    case 'hybrid-index':    group = buildHybridIndex(); break;
    case 'context-window':  group = buildContextWindow(); break;
    case 'durable-queue':   group = buildDurableQueue(); break;
    case 'oracle-verifier': group = buildOracleVerifier(); break;
    case 'telemetry-eval':  group = buildTelemetryEval(); break;
    case 'human-approval':  group = buildHumanApproval(); break;
    case 'actors-threats':  group = buildActorsThreatsTrio(); break;
    case 'client-device':   group = buildClientDevice(); break;
    case 'user-crowd':      group = buildUserCrowd(); break;
    case 'poisoned-doc':    group = buildPoisonedDoc(); break;
  }

  group.userData.scope = scope;
  group.userData.inks = scope.inks;
  return group;
}
