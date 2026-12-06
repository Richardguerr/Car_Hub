"use client";

import { Suspense, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { CarProps } from "@/types";
import CarModel3D from "./CarModel3D";
import MiamiScene from "./MiamiScene";

type Scene = "miami" | "studio";
const SPEED = 10;
import { BODY_LABELS, BodyType, bodyTypeFromClass } from "@/utils/bodyType";

const PAINTS = [
  { name: "Azul", value: "#2B59FF" },
  { name: "Rojo", value: "#c1121f" },
  { name: "Negro", value: "#14161a" },
  { name: "Blanco", value: "#f2f2f2" },
  { name: "Plata", value: "#a9adb3" },
  { name: "Naranja", value: "#f79761" },
  { name: "Verde", value: "#1f6f50" },
];

interface Car3DViewerProps {
  car: CarProps;
}

const Car3DViewer = ({ car }: Car3DViewerProps) => {
  const [bodyType, setBodyType] = useState<BodyType>(() => bodyTypeFromClass(car.class, car.make, car.model));
  const [color, setColor] = useState(PAINTS[0].value);
  const [autoRotate, setAutoRotate] = useState(true);
  const [headlights, setHeadlights] = useState(true);
  const [driving, setDriving] = useState(true);
  const [scene, setScene] = useState<Scene>("miami");
  const isMiami = scene === "miami";

  return (
    <div className="flex flex-col gap-3">
      <div
        className={`relative w-full aspect-[16/10] rounded-xl overflow-hidden ${
          isMiami ? "bg-gradient-to-b from-[#2a0b4f] via-[#a32c7c] to-[#ff9a5a]" : "bg-gradient-to-b from-[#eef2ff] to-[#dfe5f5]"
        }`}
      >
        <Canvas
          key={scene}
          shadows
          dpr={[1, 1.75]}
          camera={{ position: isMiami ? [6.5, 2.2, 6] : [6, 2.6, 6], fov: 38, far: 1000 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
        >
          <Suspense fallback={null}>
            <CarModel3D bodyType={bodyType} color={color} headlights={headlights} driving={driving} speed={SPEED} />
            {isMiami ? (
              <>
                <MiamiScene moving={driving} speed={SPEED} />
                <ContactShadows position={[0, 0.013, 0]} opacity={0.6} scale={10} blur={2.2} far={2.5} color="#12061f" />
                <EffectComposer multisampling={4}>
                  <Bloom mipmapBlur luminanceThreshold={1} intensity={0.8} radius={0.7} />
                </EffectComposer>
              </>
            ) : (
              <>
                <color attach="background" args={[headlights ? "#1a1f2e" : "#e9edf7"]} />
                <ambientLight intensity={headlights ? 0.15 : 0.4} />
                <directionalLight position={[5, 8, 4]} intensity={headlights ? 0.3 : 1.4} castShadow shadow-mapSize={[1024, 1024]} />
                {/* Iluminación de estudio generada localmente (sin descargar HDRIs) */}
                <Environment resolution={256} frames={1}>
                  <Lightformer intensity={2} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
                  <Lightformer intensity={1.5} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
                  <Lightformer intensity={1.5} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 2, 1]} />
                  <Lightformer intensity={0.8} position={[0, 2, -6]} scale={[10, 2, 1]} />
                </Environment>
                <ContactShadows position={[0, 0.001, 0]} opacity={0.55} scale={12} blur={2.4} far={3} />
                <mesh rotation-x={-Math.PI / 2} receiveShadow>
                  <circleGeometry args={[9, 64]} />
                  <meshStandardMaterial color={headlights ? "#202634" : "#dde3f0"} roughness={0.95} />
                </mesh>
              </>
            )}
          </Suspense>
          <OrbitControls
            makeDefault
            enablePan={false}
            minDistance={4.5}
            maxDistance={isMiami ? 10 : 12}
            maxPolarAngle={Math.PI / 2.08}
            autoRotate={autoRotate}
            autoRotateSpeed={isMiami ? 0.6 : 1.2}
            target={[0, 0.7, 0]}
          />
        </Canvas>

        {/* Selector de escenario */}
        <div className="absolute top-3 right-3 flex rounded-full bg-black/35 backdrop-blur-md p-1 border border-white/15">
          {([
            ["miami", "🌴 Miami 80s"],
            ["studio", "Estudio"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setScene(value);
                setHeadlights(value === "miami"); // atardecer con luces; estudio a plena luz
              }}
              className={`text-xs font-bold rounded-full px-3 py-1 transition ${
                scene === value ? "bg-white text-black-100 shadow" : "text-white/85 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <span className="absolute top-3 left-3 text-xs font-semibold bg-white/80 text-black-100 px-2 py-1 rounded-full">
          Arrastra para girar · Rueda para acercar
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PAINTS.map((p) => (
          <button
            key={p.value}
            type="button"
            title={p.name}
            aria-label={`Color ${p.name}`}
            onClick={() => setColor(p.value)}
            className={`w-7 h-7 rounded-full border border-black/10 transition ${
              color === p.value ? "ring-2 ring-primary-blue ring-offset-2 scale-110" : "hover:scale-110"
            }`}
            style={{ background: p.value }}
          />
        ))}
        <label className="w-7 h-7 rounded-full border border-dashed border-grey flex-center cursor-pointer text-grey text-sm" title="Color personalizado">
          +
          <input type="color" className="sr-only" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <Toggle active={autoRotate} onClick={() => setAutoRotate((v) => !v)}>
          ⟳ Rotación
        </Toggle>
        <Toggle active={headlights} onClick={() => setHeadlights((v) => !v)}>
          💡 Luces
        </Toggle>
        <Toggle active={driving} onClick={() => setDriving((v) => !v)}>
          🛞 En marcha
        </Toggle>
        <select
          value={bodyType}
          onChange={(e) => setBodyType(e.target.value as BodyType)}
          className="ml-auto text-sm rounded-full border border-black/10 px-3 py-1.5 bg-white"
          aria-label="Tipo de carrocería"
        >
          {Object.entries(BODY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-grey">
        Modelo 3D ilustrativo generado según la clase del vehículo ({car.class}). Para ver el carro real, usa la pestaña “Fotos reales”.
      </p>
    </div>
  );
};

const Toggle = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-sm font-semibold rounded-full px-3 py-1.5 border transition ${
      active ? "bg-primary-blue text-white border-primary-blue" : "bg-white text-black-100 border-black/10 hover:border-primary-blue"
    }`}
  >
    {children}
  </button>
);

export default Car3DViewer;
