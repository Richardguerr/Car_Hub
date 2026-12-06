"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

import { BodyType } from "@/utils/bodyType";

export type { BodyType } from "@/utils/bodyType";
export { bodyTypeFromClass } from "@/utils/bodyType";

interface BodySpec {
  length: number;
  width: number;
  bodyHeight: number;
  clearance: number;
  wheelRadius: number;
  wheelbase: number; // fracción del largo
  cabinRear: number; // fracción del largo, desde atrás (0) hacia adelante (1)
  cabinFront: number;
  roofHeight: number;
  windshield: number; // avance horizontal del parabrisas
  rearGlass: number; // avance horizontal de la luneta
  hood: number; // caída del capó (0 = plano)
  bed?: boolean;
}

const SPECS: Record<BodyType, BodySpec> = {
  sedan:     { length: 4.7,  width: 1.84, bodyHeight: 0.6,  clearance: 0.3,  wheelRadius: 0.34, wheelbase: 0.6,  cabinRear: 0.2,  cabinFront: 0.66, roofHeight: 0.5,  windshield: 0.72, rearGlass: 0.62, hood: 0.06 },
  hatchback: { length: 4.1,  width: 1.78, bodyHeight: 0.62, clearance: 0.3,  wheelRadius: 0.33, wheelbase: 0.64, cabinRear: 0.05, cabinFront: 0.64, roofHeight: 0.56, windshield: 0.62, rearGlass: 0.28, hood: 0.07 },
  wagon:     { length: 4.8,  width: 1.84, bodyHeight: 0.62, clearance: 0.32, wheelRadius: 0.34, wheelbase: 0.6,  cabinRear: 0.05, cabinFront: 0.66, roofHeight: 0.54, windshield: 0.68, rearGlass: 0.16, hood: 0.06 },
  sports:    { length: 4.5,  width: 1.94, bodyHeight: 0.48, clearance: 0.22, wheelRadius: 0.35, wheelbase: 0.58, cabinRear: 0.26, cabinFront: 0.64, roofHeight: 0.4,  windshield: 0.82, rearGlass: 0.78, hood: 0.1  },
  suv:       { length: 4.8,  width: 1.96, bodyHeight: 0.78, clearance: 0.44, wheelRadius: 0.42, wheelbase: 0.6,  cabinRear: 0.05, cabinFront: 0.68, roofHeight: 0.64, windshield: 0.56, rearGlass: 0.16, hood: 0.05 },
  pickup:    { length: 5.5,  width: 2.02, bodyHeight: 0.82, clearance: 0.5,  wheelRadius: 0.44, wheelbase: 0.64, cabinRear: 0.4,  cabinFront: 0.71, roofHeight: 0.66, windshield: 0.5,  rearGlass: 0.06, hood: 0.03, bed: true },
  van:       { length: 5.0,  width: 1.98, bodyHeight: 0.84, clearance: 0.4,  wheelRadius: 0.38, wheelbase: 0.62, cabinRear: 0.03, cabinFront: 0.8,  roofHeight: 0.84, windshield: 0.62, rearGlass: 0.08, hood: 0.05 },
};

const BODY_BEVEL = 0.07;
const CABIN_BEVEL = 0.05;

/* ------------------------------------------------------------------ */
/* Geometrías                                                          */
/* ------------------------------------------------------------------ */

/** Perfil lateral suavizado de la carrocería, con los pasos de rueda recortados. */
function bodyGeometry(s: BodySpec) {
  const L = s.length / 2;
  const y0 = s.clearance;
  const h = s.bodyHeight;
  const top = y0 + h;
  const wb = (s.length * s.wheelbase) / 2;
  const arch = s.wheelRadius + 0.08;

  const shape = new THREE.Shape();
  shape.moveTo(-L + 0.12, y0 + 0.04);
  shape.lineTo(-wb - arch, y0 + 0.02);
  shape.absarc(-wb, y0 + 0.02, arch, Math.PI, 0, true);
  shape.lineTo(wb - arch, y0 + 0.02);
  shape.absarc(wb, y0 + 0.02, arch, Math.PI, 0, true);
  shape.lineTo(L - 0.22, y0 + 0.04);
  // Paragolpes delantero y morro
  shape.bezierCurveTo(L + 0.02, y0 + 0.05, L + 0.05, y0 + h * 0.45, L - 0.01, y0 + h * 0.66);
  // Capó (cae un poco hacia el morro)
  shape.bezierCurveTo(L - 0.12, top - s.hood, L - 0.55, top - s.hood * 0.2, L * 0.35, top);
  // Línea de cintura hasta la cola
  shape.lineTo(-L * 0.62, top);
  shape.bezierCurveTo(-L + 0.12, top + 0.01, -L - 0.02, top - 0.05, -L - 0.01, top - 0.2);
  shape.bezierCurveTo(-L - 0.01, y0 + 0.22, -L + 0.02, y0 + 0.07, -L + 0.12, y0 + 0.04);

  const depth = s.width - BODY_BEVEL * 2;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: BODY_BEVEL,
    bevelSize: 0.06,
    bevelSegments: 6,
    curveSegments: 32,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

interface CabinInfo {
  geo: THREE.ExtrudeGeometry;
  windows: THREE.ExtrudeGeometry;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  depth: number; // ancho real del habitáculo (incluye bisel)
}

/** Habitáculo pintado + ventanas laterales separadas por pilares. */
function cabinGeometry(s: BodySpec): CabinInfo {
  const x0 = -s.length / 2 + s.length * s.cabinRear;
  const x1 = -s.length / 2 + s.length * s.cabinFront;
  const y0 = s.clearance + s.bodyHeight - 0.02;
  const y1 = y0 + s.roofHeight;
  const ws = s.windshield;
  const rg = s.rearGlass;

  const shape = new THREE.Shape();
  shape.moveTo(x0, y0);
  shape.lineTo(x1, y0);
  shape.lineTo(x1 - ws + 0.07, y1 - 0.04);
  shape.quadraticCurveTo(x1 - ws, y1, x1 - ws - 0.12, y1);
  shape.lineTo(x0 + rg + 0.12, y1);
  shape.quadraticCurveTo(x0 + rg, y1, x0 + rg - 0.05, y1 - 0.04);
  shape.lineTo(x0, y0);

  const innerDepth = s.width - 0.36;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: CABIN_BEVEL,
    bevelSize: CABIN_BEVEL,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.translate(0, 0, -innerDepth / 2);
  geo.computeVertexNormals();

  // Ventanas: polígonos dentro del perfil, divididos por pilares B (y C si el habitáculo es largo)
  const H = y1 - y0;
  const yb = y0 + 0.07; // línea inferior de las ventanas
  const yt = y1 - 0.07;
  const front = (y: number) => x1 - ws * ((y - y0) / H) - 0.08;
  const rear = (y: number) => x0 + rg * ((y - y0) / H) + 0.08;
  const cabinLength = x1 - x0;
  const panes = cabinLength > 2.6 ? 3 : 2;
  const pillar = 0.09;
  const left = Math.max(rear(yb), rear(yt));
  const right = Math.min(front(yb), front(yt));
  const step = (right - left) / panes;

  const shapes: THREE.Shape[] = [];
  for (let i = 0; i < panes; i++) {
    const isFirst = i === 0;
    const isLast = i === panes - 1;
    const xa = left + step * i + (isFirst ? 0 : pillar / 2);
    const xb = left + step * (i + 1) - (isLast ? 0 : pillar / 2);
    const pane = new THREE.Shape();
    pane.moveTo(isFirst ? rear(yb) : xa, yb);
    pane.lineTo(isLast ? front(yb) : xb, yb);
    pane.lineTo(isLast ? front(yt) : xb, yt);
    pane.lineTo(isFirst ? rear(yt) : xa, yt);
    pane.closePath();
    shapes.push(pane);
  }
  const outer = innerDepth + CABIN_BEVEL * 2 + 0.012;
  const windows = new THREE.ExtrudeGeometry(shapes, { depth: outer, bevelEnabled: false });
  windows.translate(0, 0, -outer / 2);

  return { geo, windows, x0, x1, y0, y1, depth: innerDepth + CABIN_BEVEL * 2 };
}

/** Caja delgada colocada sobre la recta a→b del perfil, desplazada hacia fuera. */
function glassPanel(a: THREE.Vector2, b: THREE.Vector2, outward: number, width: number) {
  const d = new THREE.Vector2().subVectors(b, a);
  const length = d.length();
  const n = new THREE.Vector2(d.y, -d.x).normalize().multiplyScalar(outward);
  const mid = new THREE.Vector2().addVectors(a, b).multiplyScalar(0.5).add(n);
  const angle = Math.atan2(d.y, d.x) - Math.PI / 2;
  return { position: [mid.x, mid.y, 0] as [number, number, number], rotation: angle, length, width };
}

/** Neumático con flancos redondeados (torno). */
function tireGeometry(radius: number, width: number) {
  const rim = radius * 0.68;
  const r = 0.05;
  const pts = [
    new THREE.Vector2(rim, -width / 2),
    new THREE.Vector2(radius - r, -width / 2),
    new THREE.Vector2(radius - r * 0.3, -width / 2 + r * 0.3),
    new THREE.Vector2(radius, -width / 2 + r),
    new THREE.Vector2(radius, width / 2 - r),
    new THREE.Vector2(radius - r * 0.3, width / 2 - r * 0.3),
    new THREE.Vector2(radius - r, width / 2),
    new THREE.Vector2(rim, width / 2),
  ];
  const geo = new THREE.LatheGeometry(pts, 56);
  geo.rotateX(Math.PI / 2);
  return geo;
}

/* ------------------------------------------------------------------ */
/* Materiales                                                          */
/* ------------------------------------------------------------------ */

function useMaterials(color: string, headlights: boolean) {
  const mats = useMemo(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#0b1220", metalness: 0.2, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.88 }),
      trim: new THREE.MeshStandardMaterial({ color: "#121316", roughness: 0.55, metalness: 0.2 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#d9dde3", metalness: 1, roughness: 0.18 }),
      rim: new THREE.MeshStandardMaterial({ color: "#b8bec7", metalness: 1, roughness: 0.28 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.92 }),
      disc: new THREE.MeshStandardMaterial({ color: "#6b6f75", metalness: 0.9, roughness: 0.45 }),
      caliper: new THREE.MeshStandardMaterial({ color: "#d7263d", roughness: 0.4, metalness: 0.3 }),
      head: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#fff4dc"), toneMapped: false }),
      drl: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#cfefff"), toneMapped: false }),
      tail: new THREE.MeshStandardMaterial({ color: "#3a0006", emissive: new THREE.Color("#ff1a2e"), toneMapped: false }),
      plate: new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: "#050506", roughness: 1 }),
    }),
    // Los materiales se crean una vez; color y luces se actualizan en los efectos de abajo
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    mats.paint.color.set(color);
  }, [color, mats]);

  useEffect(() => {
    mats.head.emissiveIntensity = headlights ? 6 : 0.4;
    mats.drl.emissiveIntensity = headlights ? 4 : 2.2;
    mats.tail.emissiveIntensity = headlights ? 4 : 1.2;
  }, [headlights, mats]);

  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

type Mats = ReturnType<typeof useMaterials>;

/* ------------------------------------------------------------------ */
/* Ruedas                                                              */
/* ------------------------------------------------------------------ */

interface WheelProps {
  position: [number, number, number];
  radius: number;
  side: 1 | -1;
  spinning: boolean;
  speed: number;
  mats: Mats;
}

const Wheel = ({ position, radius, side, spinning, speed, mats }: WheelProps) => {
  const ref = useRef<THREE.Group>(null);
  const width = radius * 0.72;
  const tire = useMemo(() => tireGeometry(radius, width), [radius, width]);
  const rimR = radius * 0.68;

  useEffect(() => () => tire.dispose(), [tire]);

  // Giro acorde a la velocidad lineal: ω = v / r
  useFrame((_, delta) => {
    if (spinning && ref.current) ref.current.rotation.z -= (delta * speed) / radius;
  });

  const face = side * (width / 2 - 0.02);
  return (
    <group position={position}>
      {/* Pinza de freno: no gira con la rueda */}
      <mesh material={mats.caliper} position={[-rimR * 0.45, rimR * 0.45, side * (width / 2 - 0.09)]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[rimR * 0.5, 0.11, 0.07]} />
      </mesh>
      <group ref={ref}>
        <mesh geometry={tire} material={mats.rubber} castShadow />
        {/* Disco de freno */}
        <mesh material={mats.disc} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, side * (width / 2 - 0.12)]}>
          <cylinderGeometry args={[rimR * 0.82, rimR * 0.82, 0.03, 40]} />
        </mesh>
        {/* Barril de la llanta */}
        <mesh material={mats.dark} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, side * 0.02]}>
          <cylinderGeometry args={[rimR, rimR, width - 0.08, 40, 1, true]} />
        </mesh>
        <mesh material={mats.rim} position={[0, 0, face]}>
          <torusGeometry args={[rimR - 0.015, 0.022, 10, 48]} />
        </mesh>
        {/* Radios dobles */}
        {Array.from({ length: 5 }).map((_, i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 5]} position={[0, 0, face]}>
            <mesh material={mats.rim} position={[rimR * 0.5, 0.035, 0]} rotation={[0, 0, 0.06]}>
              <boxGeometry args={[rimR * 0.95, 0.045, 0.035]} />
            </mesh>
            <mesh material={mats.rim} position={[rimR * 0.5, -0.035, 0]} rotation={[0, 0, -0.06]}>
              <boxGeometry args={[rimR * 0.95, 0.045, 0.035]} />
            </mesh>
          </group>
        ))}
        <mesh material={mats.chrome} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, face + side * 0.015]}>
          <cylinderGeometry args={[rimR * 0.22, rimR * 0.22, 0.04, 24]} />
        </mesh>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Carro                                                               */
/* ------------------------------------------------------------------ */

interface CarModel3DProps {
  bodyType: BodyType;
  color: string;
  headlights: boolean;
  driving: boolean;
  /** Velocidad lineal en unidades/segundo (las ruedas giran acorde a la carretera). */
  speed?: number;
}

const CarModel3D = ({ bodyType, color, headlights, driving, speed = 9 }: CarModel3DProps) => {
  const s = SPECS[bodyType];
  const mats = useMaterials(color, headlights);
  const body = useMemo(() => bodyGeometry(s), [s]);
  const cabin = useMemo(() => cabinGeometry(s), [s]);
  const group = useRef<THREE.Group>(null);

  useEffect(
    () => () => {
      body.dispose();
      cabin.geo.dispose();
      cabin.windows.dispose();
    },
    [body, cabin]
  );

  // Vibración leve de suspensión al "conducir"
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.position.y = driving ? Math.sin(t * 13) * 0.005 + Math.sin(t * 3.1) * 0.004 : 0;
    group.current.rotation.x = driving ? Math.sin(t * 2.3) * 0.004 : 0;
  });

  const L = s.length / 2;
  const W = s.width / 2;
  const wb = (s.length * s.wheelbase) / 2;
  const y0 = s.clearance;
  const top = y0 + s.bodyHeight;
  const arch = s.wheelRadius + 0.08;
  const wheelZ = W - s.wheelRadius * 0.36 - 0.03;
  const headY = y0 + s.bodyHeight * 0.62;

  // Parabrisas y luneta: paneles de vidrio sobre las rectas del perfil del habitáculo
  const windshield = glassPanel(
    new THREE.Vector2(cabin.x1 - 0.04, cabin.y0 + 0.04),
    new THREE.Vector2(cabin.x1 - s.windshield + 0.06, cabin.y1 - 0.05),
    CABIN_BEVEL + 0.006,
    cabin.depth - 0.16
  );
  const rearGlass = glassPanel(
    new THREE.Vector2(cabin.x0 + s.rearGlass - 0.04, cabin.y1 - 0.05),
    new THREE.Vector2(cabin.x0 + 0.05, cabin.y0 + 0.05),
    CABIN_BEVEL + 0.006,
    cabin.depth - 0.18
  );
  const bPillarX = (cabin.x0 + cabin.x1) / 2;
  const doorTop = top - 0.04;
  const doorBottom = y0 + 0.14;

  return (
    <group ref={group}>
      {/* Carrocería y habitáculo pintados */}
      <mesh geometry={body} material={mats.paint} castShadow receiveShadow />
      <mesh geometry={cabin.geo} material={mats.paint} castShadow />
      <mesh geometry={cabin.windows} material={mats.glass} />
      <mesh material={mats.glass} position={windshield.position} rotation={[0, 0, windshield.rotation]}>
        <boxGeometry args={[0.012, windshield.length, windshield.width]} />
      </mesh>
      <mesh material={mats.glass} position={rearGlass.position} rotation={[0, 0, rearGlass.rotation]}>
        <boxGeometry args={[0.012, rearGlass.length, rearGlass.width]} />
      </mesh>

      {/* Interior oscuro de los pasos de rueda y bajos (evita ver a través del carro) */}
      {[wb, -wb].map((x) => (
        <mesh key={`arch${x}`} material={mats.dark} position={[x, y0 + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[arch - 0.01, arch - 0.01, s.width - 0.5, 32, 1, false, Math.PI / 2, Math.PI]} />
        </mesh>
      ))}
      <mesh material={mats.dark} position={[0, y0 + 0.06, 0]}>
        <boxGeometry args={[s.length - 0.4, 0.08, s.width - 0.5]} />
      </mesh>

      {/* Caja de la pickup */}
      {s.bed && (
        <mesh material={mats.trim} position={[-L + (s.length * s.cabinRear) / 2 + 0.02, top + 0.004, 0]}>
          <boxGeometry args={[s.length * s.cabinRear - 0.32, 0.02, s.width - 0.3]} />
        </mesh>
      )}

      {/* Frontal: parrilla, toma inferior, faros y luz diurna */}
      <mesh material={mats.trim} position={[L + 0.01, y0 + s.bodyHeight * 0.38, 0]}>
        <boxGeometry args={[0.05, s.bodyHeight * 0.26, s.width * 0.46]} />
      </mesh>
      {Array.from({ length: 4 }).map((_, i) => (
        <mesh key={`g${i}`} material={mats.chrome} position={[L + 0.04, y0 + s.bodyHeight * (0.29 + i * 0.06), 0]}>
          <boxGeometry args={[0.01, 0.012, s.width * 0.44]} />
        </mesh>
      ))}
      <mesh material={mats.trim} position={[L - 0.12, y0 + 0.05, 0]}>
        <boxGeometry args={[0.3, 0.06, s.width - 0.12]} />
      </mesh>
      {[1, -1].map((side) => (
        <group key={`hl${side}`}>
          <mesh material={mats.head} position={[L - 0.02, headY, side * (W - 0.32)]} rotation={[0, side * -0.12, 0]}>
            <boxGeometry args={[0.07, 0.06, 0.4]} />
          </mesh>
          <mesh material={mats.drl} position={[L, headY - 0.06, side * (W - 0.3)]} rotation={[0, side * -0.12, 0]}>
            <boxGeometry args={[0.04, 0.014, 0.42]} />
          </mesh>
        </group>
      ))}
      {headlights && <pointLight position={[L + 1, headY, 0]} intensity={6} distance={7} color="#fff1d2" />}

      {/* Trasera: barra de luz completa, difusor, escapes y placa */}
      <mesh material={mats.tail} position={[-L - 0.02, top - 0.12, 0]}>
        <boxGeometry args={[0.04, 0.035, s.width - 0.3]} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={`tl${side}`} material={mats.tail} position={[-L - 0.015, top - 0.15, side * (W - 0.22)]}>
          <boxGeometry args={[0.05, 0.09, 0.3]} />
        </mesh>
      ))}
      <mesh material={mats.trim} position={[-L + 0.1, y0 + 0.06, 0]}>
        <boxGeometry args={[0.3, 0.08, s.width - 0.14]} />
      </mesh>
      {[0.35, -0.35].map((z) => (
        <mesh key={`ex${z}`} material={mats.chrome} position={[-L - 0.03, y0 + 0.1, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.12, 20, 1, true]} />
        </mesh>
      ))}
      {[L + 0.035, -L - 0.035].map((x) => (
        <mesh key={`pl${x}`} material={mats.plate} position={[x, y0 + s.bodyHeight * (x > 0 ? 0.18 : 0.42), 0]}>
          <boxGeometry args={[0.01, 0.11, 0.42]} />
        </mesh>
      ))}

      {/* Laterales: estribos, líneas de puertas, manijas y espejos */}
      {[1, -1].map((side) => (
        <group key={`side${side}`}>
          <mesh material={mats.trim} position={[0, y0 + 0.07, side * (W + 0.004)]}>
            <boxGeometry args={[Math.max(0.2, wb * 2 - arch * 2 - 0.04), 0.1, 0.02]} />
          </mesh>
          {[bPillarX, cabin.x1 - 0.02, cabin.x0 + 0.1].map((x, i) => (
            <mesh key={`door${i}`} material={mats.dark} position={[x, (doorTop + doorBottom) / 2, side * (W + 0.002)]}>
              <boxGeometry args={[0.008, doorTop - doorBottom, 0.006]} />
            </mesh>
          ))}
          {[bPillarX + 0.25, bPillarX - 0.55].map((x, i) => (
            <mesh key={`h${i}`} material={mats.chrome} position={[x, top - 0.12, side * (W + 0.008)]}>
              <boxGeometry args={[0.16, 0.025, 0.02]} />
            </mesh>
          ))}
          <group position={[cabin.x1 - 0.18, top + 0.07, side * (W - 0.02)]}>
            <mesh material={mats.trim} position={[0, -0.03, -side * 0.05]}>
              <boxGeometry args={[0.06, 0.03, 0.1]} />
            </mesh>
            <mesh material={mats.paint} position={[0, 0.02, side * 0.06]} castShadow>
              <boxGeometry args={[0.14, 0.1, 0.16]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Ruedas */}
      {([
        [wb, 1],
        [wb, -1],
        [-wb, 1],
        [-wb, -1],
      ] as const).map(([x, side]) => (
        <Wheel
          key={`${x}${side}`}
          position={[x, s.wheelRadius, side * wheelZ]}
          radius={s.wheelRadius}
          side={side}
          spinning={driving}
          speed={speed}
          mats={mats}
        />
      ))}
    </group>
  );
};

export default CarModel3D;
