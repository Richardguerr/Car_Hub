"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, OrbitControls } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import CarModel3D from "./CarModel3D";
import MiamiScene from "./MiamiScene";

const SPEED = 11;
const CAMERA_BASE = new THREE.Vector3(6.4, 1.9, 5.6);

/** La cámara sigue suavemente al cursor (parallax). */
const CameraRig = () => {
  useFrame(({ camera, pointer }) => {
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, CAMERA_BASE.x + pointer.x * 1.4, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, CAMERA_BASE.y + pointer.y * 0.7, 0.04);
    camera.lookAt(0, 0.75, 0);
  });
  return null;
};

const PAINTS = [
  { name: "Rosa neón", value: "#ff3d9a" },
  { name: "Azul", value: "#2B59FF" },
  { name: "Turquesa", value: "#19c3c9" },
  { name: "Blanco", value: "#f2f2f2" },
  { name: "Negro", value: "#14161a" },
];

const HeroScene = () => {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [color, setColor] = useState(PAINTS[0].value);
  const [interacting, setInteracting] = useState(false);

  // Pausa el render cuando el hero no está en pantalla (ahorra batería/CPU)
  useEffect(() => {
    if (!container.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className="relative w-full h-full">
      <Canvas
        shadows
        dpr={[1, 1.6]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: CAMERA_BASE.toArray(), fov: 36, far: 1000 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
        className="!touch-pan-y"
      >
        <Suspense fallback={null}>
          <MiamiScene moving speed={SPEED} />
          <Float speed={3} rotationIntensity={0.03} floatIntensity={0.15} floatingRange={[0, 0.04]}>
            <CarModel3D bodyType="sports" color={color} headlights driving speed={SPEED} />
          </Float>
          <ContactShadows position={[0, 0.013, 0]} opacity={0.6} scale={10} blur={2.2} far={2.5} color="#12061f" />
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={1} intensity={0.85} radius={0.7} />
            <Vignette offset={0.3} darkness={0.55} />
          </EffectComposer>
        </Suspense>
        {!interacting && <CameraRig />}
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 3.4}
          maxPolarAngle={Math.PI / 2.1}
          onStart={() => setInteracting(true)}
          onEnd={() => setInteracting(false)}
          target={[0, 0.75, 0]}
        />
      </Canvas>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-black/40 backdrop-blur-md border border-white/15 px-3 py-2 shadow-lg animate-fade-up [animation-delay:900ms]">
        <span className="text-[11px] font-semibold text-white/80 pr-1">Pintura</span>
        {PAINTS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => setColor(p.value)}
            aria-label={`Pintar de ${p.name}`}
            title={p.name}
            className={`w-5 h-5 rounded-full border border-white/30 transition-transform duration-200 hover:scale-125 ${color === p.value ? "ring-2 ring-white ring-offset-2 ring-offset-transparent scale-110" : ""}`}
            style={{ background: p.value }}
          />
        ))}
      </div>
    </div>
  );
};

export default HeroScene;
