"use client";

/**
 * Escenario original de estilo "Miami años 80" / synthwave: atardecer, sol a rayas,
 * mar, palmeras, neón y edificios art déco. Todo se genera con código (sin modelos externos).
 *
 * Ejes: la carretera corre a lo largo de X (el carro mira hacia +X y está en z = 0).
 * El mar y el sol quedan hacia -Z; los edificios hacia +Z.
 */

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

const LOOP = 90; // largo del "tapiz" que se repite
const ROAD = { far: -4.4, near: 5.2 }; // bordes de la carretera en Z (el carro va por el carril derecho, z = 0)

/* ---------------------------- Cielo y sol ---------------------------- */

const Sky = () => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color("#0d0426") },
          mid: { value: new THREE.Color("#5b1a8a") },
          horizon: { value: new THREE.Color("#ff4f8b") },
          glow: { value: new THREE.Color("#ffb05e") },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 glow;
          varying vec3 vDir;
          void main() {
            float h = vDir.y;
            vec3 c = mix(horizon, mid, smoothstep(0.02, 0.22, h));
            c = mix(c, top, smoothstep(0.22, 0.65, h));
            c = mix(glow, c, smoothstep(-0.01, 0.07, h));
            // estrellas tenues arriba
            float star = step(0.9975, fract(sin(dot(floor(vDir.xz * 420.0), vec2(12.9898, 78.233))) * 43758.5453));
            c += star * smoothstep(0.3, 0.7, h) * 0.8;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    []
  );
  return (
    <mesh material={material} frustumCulled={false}>
      <sphereGeometry args={[400, 48, 24]} />
    </mesh>
  );
};

const Sun = ({ position }: { position: [number, number, number] }) => {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        fog: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: { time: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float time; varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5;
            float d = length(p);
            if (d > 0.5) discard;
            float y = vUv.y;
            vec3 c = mix(vec3(1.0, 0.18, 0.55), vec3(1.0, 0.86, 0.32), smoothstep(0.1, 0.9, y));
            if (y < 0.5) {
              float band = fract(y * 11.0 - time * 0.25);
              float gap = mix(0.55, 0.06, y / 0.5);
              if (band < gap) discard;
            }
            float edge = smoothstep(0.5, 0.47, d);
            gl_FragColor = vec4(c * 1.15, edge);
          }`,
      }),
    []
  );
  const { camera } = useThree();
  useEffect(() => {
    ref.current?.lookAt(camera.position.x, position[1], camera.position.z);
  }, [camera, position]);
  useFrame((_, delta) => {
    material.uniforms.time.value += delta;
  });
  return (
    <mesh ref={ref} position={position} material={material} renderOrder={-1}>
      <planeGeometry args={[58, 58]} />
    </mesh>
  );
};

/* ---------------------------- Suelo ---------------------------- */

const Ground = () => (
  <group>
    {/* Asfalto */}
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, (ROAD.far + ROAD.near) / 2]} receiveShadow>
      <planeGeometry args={[400, ROAD.near - ROAD.far]} />
      <meshStandardMaterial color="#26212f" roughness={0.85} metalness={0.1} />
    </mesh>
    {/* Andenes con bordillo */}
    {[
      { z: ROAD.far - 0.6, color: "#d9a6c8" },
      { z: ROAD.near + 0.6, color: "#d9a6c8" },
    ].map(({ z, color }) => (
      <mesh key={z} position={[0, 0.07, z]} receiveShadow>
        <boxGeometry args={[400, 0.14, 1.2]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
    ))}
    {/* Playa */}
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, ROAD.far - 4.6]} receiveShadow>
      <planeGeometry args={[400, 6.8]} />
      <meshStandardMaterial color="#e2a27f" roughness={1} />
    </mesh>
    {/* Mar */}
    <mesh rotation-x={-Math.PI / 2} position={[-40, -0.02, ROAD.far - 158]}>
      <planeGeometry args={[800, 300]} />
      <meshStandardMaterial color="#1b0f4a" roughness={0.18} metalness={0.85} />
    </mesh>
    {/* Destellos del sol sobre el agua */}
    {Array.from({ length: 16 }).map((_, i) => (
      <mesh key={i} rotation-x={-Math.PI / 2} position={[-30 - i * 7, 0.0, ROAD.far - 14 - i * 7.5]} rotation-z={0.86}>
        <planeGeometry args={[3 + i * 0.9, 0.12 + i * 0.02]} />
        <meshBasicMaterial color="#ff7ab6" transparent opacity={0.55 - i * 0.025} toneMapped={false} />
      </mesh>
    ))}
    {/* Zona urbana al otro lado */}
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, ROAD.near + 11]}>
      <planeGeometry args={[400, 20]} />
      <meshStandardMaterial color="#3a2a4a" roughness={1} />
    </mesh>
  </group>
);

/* ---------------------------- Elementos que se mueven ---------------------------- */

/** Desplaza a sus hijos en -X y los recicla al salir del tramo visible. */
const Treadmill = ({ moving, speed, children }: { moving: boolean; speed: number; children: React.ReactNode }) => {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!moving || !group.current) return;
    const d = Math.min(delta, 0.05) * speed;
    group.current.children.forEach((child) => {
      child.position.x -= d;
      if (child.position.x < -LOOP / 2) child.position.x += LOOP;
    });
  });
  return <group ref={group}>{children}</group>;
};

const neon = (color: string, intensity = 3) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} toneMapped={false} />
);

const RoadMarkings = ({ moving, speed }: { moving: boolean; speed: number }) => {
  const dashes = Math.round(LOOP / 4);
  return (
    <>
      {/* Bordes de neón y doble línea central (fijos: se ven continuos) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, ROAD.far + 0.12]}>
        <planeGeometry args={[400, 0.1]} />
        {neon("#ff2bd6", 2.6)}
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, ROAD.near - 0.12]}>
        <planeGeometry args={[400, 0.1]} />
        {neon("#22e4ff", 2.6)}
      </mesh>
      {[-1.12, -1.28].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.011, z]}>
          <planeGeometry args={[400, 0.07]} />
          <meshStandardMaterial color="#ffd23f" emissive="#ffb000" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {/* Líneas discontinuas: se mueven */}
      <Treadmill moving={moving} speed={speed}>
        {Array.from({ length: dashes }).map((_, i) => (
          <group key={i} position={[-LOOP / 2 + i * 4, 0.012, 0]}>
            {[2.1, -2.85].map((z) => (
              <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0, z]}>
                <planeGeometry args={[1.8, 0.09]} />
                <meshStandardMaterial color="#f5f0ff" emissive="#ffffff" emissiveIntensity={0.25} />
              </mesh>
            ))}
          </group>
        ))}
      </Treadmill>
    </>
  );
};

/** Hoja de palmera: forma alargada que cae por su propio peso. */
function frondGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.8, 0.22, 1.9, 0);
  shape.quadraticCurveTo(0.8, -0.22, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 12);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setY(i, pos.getY(i) - 0.55 * (x / 1.9) ** 2);
  }
  geo.computeVertexNormals();
  return geo;
}

const Palm = ({ height = 5, lean = 0.12, seed = 0 }: { height?: number; lean?: number; seed?: number }) => {
  const frond = useMemo(frondGeometry, []);
  const segments = 7;
  const seg = height / segments;
  const crown = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (crown.current) crown.current.rotation.z = Math.sin(clock.elapsedTime * 1.3 + seed) * 0.04;
  });

  // Tronco curvado: segmentos que se inclinan progresivamente
  const trunk: { pos: [number, number, number]; rot: number; r: number }[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < segments; i++) {
    const angle = lean * (i / segments) * 1.6;
    trunk.push({ pos: [x + Math.sin(angle) * seg * 0.5, y + Math.cos(angle) * seg * 0.5, 0], rot: -angle, r: 0.16 - i * 0.012 });
    x += Math.sin(angle) * seg;
    y += Math.cos(angle) * seg;
  }

  return (
    <group>
      {trunk.map((t, i) => (
        <mesh key={i} position={t.pos} rotation-z={t.rot} castShadow>
          <cylinderGeometry args={[t.r * 0.92, t.r, seg * 1.02, 8]} />
          <meshStandardMaterial color={i % 2 ? "#5a3a3a" : "#4a2f33"} roughness={1} />
        </mesh>
      ))}
      <group ref={crown} position={[x, y, 0]}>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} geometry={frond} rotation={[0, (i * Math.PI * 2) / 9 + seed, 0.25]} castShadow>
            <meshStandardMaterial color={i % 2 ? "#123f35" : "#0e3029"} side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.2, 10, 8]} />
          <meshStandardMaterial color="#3b2a1e" />
        </mesh>
      </group>
    </group>
  );
};

const StreetLight = () => (
  <group>
    <mesh position={[0, 2.3, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 4.6, 8]} />
      <meshStandardMaterial color="#2a2438" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 4.55, 0.55]} rotation-x={Math.PI / 2}>
      <cylinderGeometry args={[0.035, 0.035, 1.1, 6]} />
      <meshStandardMaterial color="#2a2438" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 4.48, 1.08]}>
      <boxGeometry args={[0.36, 0.08, 0.2]} />
      {neon("#ffb36b", 4)}
    </mesh>
  </group>
);

const BUILDING_COLORS = ["#f7a8c4", "#7fd6c9", "#c7a6ff", "#ffd1a1", "#9ad0ff"];
const NEON_COLORS = ["#ff2bd6", "#22e4ff", "#ff7a3d", "#b04dff"];

/** Edificio art déco: volumen pastel escalonado con franjas de neón y ventanas. */
const Building = ({ i }: { i: number }) => {
  const w = 5 + (i % 3) * 1.6;
  const h = 4.5 + ((i * 37) % 5) * 1.3;
  const d = 4;
  const color = BUILDING_COLORS[i % BUILDING_COLORS.length];
  const glow = NEON_COLORS[i % NEON_COLORS.length];
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, h + 0.6, 0]}>
        <boxGeometry args={[w * 0.6, 1.2, d * 0.7]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, h + 1.5, 0]}>
        <boxGeometry args={[w * 0.25, 0.6, d * 0.4]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} />
      </mesh>
      {/* Franjas de neón en la fachada (mira hacia la carretera, -Z) */}
      {[h * 0.36, h * 0.7].map((y) => (
        <mesh key={y} position={[0, y, -d / 2 - 0.02]}>
          <boxGeometry args={[w * 0.92, 0.07, 0.03]} />
          {neon(glow, 3)}
        </mesh>
      ))}
      <mesh position={[0, h + 0.02, -d / 2 - 0.02]}>
        <boxGeometry args={[w, 0.06, 0.03]} />
        {neon(glow, 2.5)}
      </mesh>
      {/* Ventanas iluminadas */}
      {Array.from({ length: Math.floor(h / 1.4) }).map((_, row) =>
        Array.from({ length: Math.floor(w / 1.3) }).map((__, col) => {
          const lit = (row * 7 + col * 3 + i) % 4 !== 0;
          return (
            <mesh key={`${row}-${col}`} position={[-w / 2 + 0.75 + col * 1.3, 0.9 + row * 1.4, -d / 2 - 0.015]}>
              <planeGeometry args={[0.6, 0.7]} />
              <meshStandardMaterial
                color={lit ? "#ffe3b0" : "#2a2240"}
                emissive={lit ? "#ffcf7a" : "#000000"}
                emissiveIntensity={lit ? 1.2 : 0}
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })
      )}
    </group>
  );
};

/* ---------------------------- Escena completa ---------------------------- */

interface MiamiSceneProps {
  /** Si el paisaje avanza (el carro "conduce"). */
  moving: boolean;
  /** Velocidad en unidades/segundo; debe coincidir con la del carro. */
  speed?: number;
  /** Dirección hacia la que mira la cámara, para colocar el sol detrás del carro. */
  sunDirection?: [number, number];
}

const MiamiScene = ({ moving, speed = 9, sunDirection = [-0.75, -0.66] }: MiamiSceneProps) => {
  const sunPos = useMemo<[number, number, number]>(() => {
    const [dx, dz] = sunDirection;
    const len = Math.hypot(dx, dz) || 1;
    return [(dx / len) * 170, 10, Math.min(-120, (dz / len) * 170)];
  }, [sunDirection]);

  const palms = Math.round(LOOP / 7.5);
  const lights = Math.round(LOOP / 15);
  const buildings = Math.round(LOOP / 9);

  return (
    <>
      <fog attach="fog" args={["#b8367e", 22, 85]} />
      <Sky />
      <Sun position={sunPos} />

      <hemisphereLight args={["#ff8cc6", "#2b1a5c", 0.75]} />
      <ambientLight intensity={0.25} color="#8f6bff" />
      <directionalLight
        position={[sunPos[0] * 0.08, 9, sunPos[2] * 0.06]}
        intensity={1.6}
        color="#ffb38a"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      {/* Reflejos de neón sobre la pintura */}
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={3} color="#ff3d9a" position={[-8, 3, -4]} rotation-y={Math.PI / 3} scale={[14, 3, 1]} />
        <Lightformer intensity={3} color="#22e4ff" position={[8, 3, 4]} rotation-y={-Math.PI / 1.5} scale={[14, 3, 1]} />
        <Lightformer intensity={2.2} color="#ffb05e" position={[0, 6, -8]} scale={[16, 4, 1]} />
        <Lightformer intensity={1} color="#7a3cff" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      </Environment>

      <Ground />
      <RoadMarkings moving={moving} speed={speed} />

      {/* Palmeras en el andén de la playa */}
      <Treadmill moving={moving} speed={speed}>
        {Array.from({ length: palms }).map((_, i) => (
          <group key={i} position={[-LOOP / 2 + i * 7.5, 0.14, ROAD.far - 0.7]} rotation-y={(i * 1.7) % Math.PI}>
            <Palm height={4.6 + (i % 3) * 0.7} lean={0.1 + (i % 4) * 0.05} seed={i} />
          </group>
        ))}
      </Treadmill>

      {/* Postes de luz */}
      <Treadmill moving={moving} speed={speed}>
        {Array.from({ length: lights }).map((_, i) => (
          <group key={i} position={[-LOOP / 2 + i * 15 + 3.7, 0.14, ROAD.far - 0.35]}>
            <StreetLight />
          </group>
        ))}
      </Treadmill>

      {/* Palmeras y edificios del lado urbano */}
      <Treadmill moving={moving} speed={speed}>
        {Array.from({ length: buildings }).map((_, i) => (
          <group key={i} position={[-LOOP / 2 + i * 9, 0, ROAD.near + 6 + (i % 2) * 1.5]}>
            <Building i={i} />
          </group>
        ))}
      </Treadmill>
      <Treadmill moving={moving} speed={speed}>
        {Array.from({ length: palms }).map((_, i) => (
          <group key={i} position={[-LOOP / 2 + i * 7.5 + 3, 0.14, ROAD.near + 0.8]} rotation-y={(i * 2.3) % Math.PI}>
            <Palm height={4.2 + (i % 2) * 0.8} lean={0.08 + (i % 3) * 0.05} seed={i + 10} />
          </group>
        ))}
      </Treadmill>
    </>
  );
};

export default MiamiScene;
