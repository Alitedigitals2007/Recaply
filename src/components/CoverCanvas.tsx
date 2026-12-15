"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";

function Card({ color, accent }: { color: string; accent: string }) {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    const { x, y } = state.pointer;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, x * 0.45, 4, delta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -y * 0.32, 4, delta);
  });

  return (
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.55} floatingRange={[-0.08, 0.08]}>
      <group ref={group}>
        <RoundedBox args={[2.25, 3.15, 0.14]} radius={0.14} smoothness={6}>
          <meshPhysicalMaterial
            color={color}
            roughness={0.18}
            metalness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.12}
            iridescence={0.85}
            iridescenceIOR={1.3}
          />
        </RoundedBox>
        <Sparkles count={55} scale={[4.6, 4.6, 1.6]} size={2.2} speed={0.35} color={accent} opacity={0.75} />
      </group>
      <mesh position={[2.05, 1.45, -0.9]} rotation={[0.6, 0.4, 0]}>
        <torusGeometry args={[0.34, 0.11, 16, 40]} />
        <meshStandardMaterial color={accent} roughness={0.25} metalness={0.35} />
      </mesh>
      <mesh position={[-2.05, -1.35, -0.7]}>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshStandardMaterial color={accent} roughness={0.2} metalness={0.2} />
      </mesh>
      <mesh position={[-1.85, 1.55, -1.1]} rotation={[0.4, 0.6, 0]}>
        <octahedronGeometry args={[0.24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.15} metalness={0.1} />
      </mesh>
      <Sparkles count={35} scale={[6, 6, 2]} size={1.4} speed={0.25} color="#ffffff" opacity={0.5} />
    </Float>
  );
}

export default function CoverCanvas({ color, accent }: { color: string; accent: string }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.2], fov: 42 }}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      aria-hidden="true"
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 6]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-5, -3, 4]} intensity={1.1} color={accent} />
      <pointLight position={[0, 0, 4]} intensity={12} color={accent} />
      <Card color={color} accent={accent} />
    </Canvas>
  );
}
