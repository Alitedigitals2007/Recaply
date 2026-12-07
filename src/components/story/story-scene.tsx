"use client";

import { Component, type ReactNode, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import type { Mesh, Group } from "three";

class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function Core({ color }: { color: string }) {
  const mesh = useRef<Mesh>(null);

  useFrame((state, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.x += delta * 0.12;
    mesh.current.rotation.y += delta * 0.17;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 0.7) * 0.035;
    mesh.current.scale.setScalar(pulse);
  });

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1.7, 2]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.4}
        wireframe
        transparent
        opacity={0.28}
      />
    </mesh>
  );
}

function Rings({ color }: { color: string }) {
  const group = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.rotation.z += delta * 0.05;
    group.current.rotation.x += delta * 0.03;
  });

  return (
    <group ref={group}>
      <mesh rotation={[1.2, 0.2, 0]}>
        <torusGeometry args={[2.5, 0.012, 12, 160]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[0.4, 1.1, 0.3]}>
        <torusGeometry args={[3.1, 0.008, 10, 160]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.24} />
      </mesh>
      <mesh rotation={[1.5, 0.6, 0.8]}>
        <torusGeometry args={[2, 0.006, 8, 140]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

function Fallback({ color }: { color: string }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${color}33, transparent 46%), radial-gradient(circle at 70% 70%, #22d3ee1f, transparent 42%)`,
      }}
    />
  );
}

export function StoryScene({ accent }: { accent: string }) {
  const color = useMemo(() => accent || "#8b5cf6", [accent]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <Fallback color={color} />
      <SceneBoundary fallback={null}>
        <Canvas
          dpr={[1, 1.6]}
          camera={{ position: [0, 0, 7], fov: 46 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          className="!absolute inset-0 opacity-80"
        >
          <ambientLight intensity={0.6} />
          <pointLight position={[4, 4, 6]} intensity={30} color={color} />
          <pointLight position={[-5, -3, 4]} intensity={18} color="#22d3ee" />
          <Float speed={1.1} rotationIntensity={0.35} floatIntensity={0.7}>
            <Core color={color} />
          </Float>
          <Float speed={0.7} rotationIntensity={0.2} floatIntensity={1}>
            <Rings color={color} />
          </Float>
          <Sparkles
            count={90}
            scale={[14, 9, 6]}
            size={1.6}
            speed={0.25}
            opacity={0.55}
            color={color}
          />
          <Sparkles
            count={45}
            scale={[10, 7, 4]}
            size={1}
            speed={0.4}
            opacity={0.35}
            color="#a5f3fc"
          />
        </Canvas>
      </SceneBoundary>
      <div className="absolute inset-0 bg-gradient-to-b from-[#05030d]/40 via-transparent to-[#05030d]/90" />
    </div>
  );
}
