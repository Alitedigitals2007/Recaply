"use client";

import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";

interface Card3DProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function Card3D({ children, title, subtitle }: Card3DProps) {
  const meshRef = useRef<THREE.Mesh>(null!);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const time = state.clock.getElapsedTime();
    meshRef.current.rotation.x = Math.sin(time * 0.5) * 0.1;
    meshRef.current.rotation.y = Math.cos(time * 0.5) * 0.1;
  });

  return (
    <Canvas
      shadows
      camera={{ position: [0, 0, 5], fov: 45 }}
      style={{ width: "100%", height: "100%", background: "#0b0714" }}
    >
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={1} />
      <spotLight position={[0, 5, 5]} intensity={1} angle={0.5} penumbra={1} />
      <mesh ref={meshRef} castShadow receiveShadow>
        <boxGeometry args={[2.2, 3.2, 0.4]} />
        <meshStandardMaterial
          color="#1e1b4b"
          roughness={0.3}
          metalness={0.8}
          envMapIntensity={1}
        />
      </mesh>
    </Canvas>
  );
}
