"use client";

import { useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  CORK_LENGTH,
  CORK_RADIUS,
  type CorkInstanceData,
} from "@/lib/birdhouse/generator";

interface CorkProps {
  data: CorkInstanceData;
  geometry: THREE.CylinderGeometry;
  texture: THREE.CanvasTexture;
  explode: number;
  porosity: number;
  isSelected: boolean;
  onSelect: (cork: CorkInstanceData) => void;
}

export function Cork({
  data,
  geometry,
  texture,
  explode,
  porosity,
  isSelected,
  onSelect,
}: CorkProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const targetX = data.position[0] + data.explodeOffset[0] * explode;
  const targetY = data.position[1] + data.explodeOffset[1] * explode;
  const targetZ = data.position[2] + data.explodeOffset[2] * explode;

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const t = Math.min(1, delta * 8);
    meshRef.current.position.x = THREE.MathUtils.lerp(
      meshRef.current.position.x,
      targetX,
      t
    );
    meshRef.current.position.y = THREE.MathUtils.lerp(
      meshRef.current.position.y,
      targetY,
      t
    );
    meshRef.current.position.z = THREE.MathUtils.lerp(
      meshRef.current.position.z,
      targetZ,
      t
    );
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(data);
  };

  // Leichte Helligkeitsvariation pro Korken für natürlichen Look
  const shade = Math.min(1.15, Math.max(0.75, data.colorShade));
  const color = isSelected
    ? "#fbbf24"
    : hovered
      ? "#fde68a"
      : new THREE.Color(shade, shade * 0.98, shade * 0.95);

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={data.position}
      rotation={data.rotation}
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
      userData={{ corkId: data.id, radius: CORK_RADIUS, length: CORK_LENGTH }}
    >
      <meshStandardMaterial
        map={texture}
        color={color}
        roughness={0.72 + porosity * 0.23}
        metalness={0}
      />
    </mesh>
  );
}
