"use client";

import { useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { type CorkInstanceData } from "@/lib/birdhouse/generator";

interface CorkProps {
  data: CorkInstanceData;
  geometry: THREE.BufferGeometry;
  texture: THREE.CanvasTexture;
  isSelected: boolean;
  onSelect: (cork: CorkInstanceData) => void;
}

export function Cork({
  data,
  geometry,
  texture,
  isSelected,
  onSelect,
}: CorkProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  // Sanftes Einblenden/Pop-in wenn ein neuer Korken hinzukommt
  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const t = Math.min(1, delta * 8);
    const targetScale = hovered ? 1.04 : 1;
    meshRef.current.scale.setScalar(
      THREE.MathUtils.lerp(meshRef.current.scale.x, targetScale, t)
    );
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(data);
  };

  const shade = Math.min(1.06, Math.max(0.92, data.colorShade));
  const color = isSelected
    ? "#fde68a"
    : hovered
      ? "#fef3c7"
      : new THREE.Color(shade, shade * 0.99, shade * 0.97);

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={data.position}
      rotation={data.rotation}
      scale={0.01}
      castShadow
      receiveShadow
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <meshStandardMaterial
        map={texture}
        color={color}
        roughness={0.82}
        metalness={0}
      />
    </mesh>
  );
}
