"use client";

import { useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { type CorkInstanceData } from "@/lib/birdhouse/generator";

export type PieceType = "cork" | "cap" | "water";

interface CorkProps {
  data: CorkInstanceData;
  pieceType?: PieceType;
  geometry: THREE.BufferGeometry;
  capGeometry: THREE.BufferGeometry;
  waterGeometry: THREE.BufferGeometry;
  texture: THREE.CanvasTexture;
  isSelected: boolean;
  onSelect: (cork: CorkInstanceData) => void;
}

const CAP_COLORS = ["#eab308", "#dc2626", "#16a34a", "#b45309", "#94a3b8"];
const WATER_COLORS = ["#0284c7", "#0ea5e9", "#0d9488", "#38bdf8", "#e2e8f0"];

/**
 * Deterministischer Hash aus der Korken-ID, damit Farbe, schiefe Lage
 * und leichte Größenabweichung bei jedem F5-Reload exakt gleich bleiben.
 */
function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

export function Cork({
  data,
  pieceType = "cork",
  geometry,
  capGeometry,
  waterGeometry,
  texture,
  isSelected,
  onSelect,
}: CorkProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const seedA = hashId(data.id);
  const seedB = hashId(`${data.id}-b`);
  const baseScale = 0.93 + seedA * 0.14;

  // Sanftes Einblenden/Pop-in wenn ein neuer Korken hinzukommt
  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const t = Math.min(1, delta * 8);
    const targetScale = hovered ? baseScale * 1.05 : baseScale;
    meshRef.current.scale.setScalar(
      THREE.MathUtils.lerp(meshRef.current.scale.x, targetScale, t)
    );
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(data);
  };

  const shade = Math.min(1.06, Math.max(0.9, data.colorShade));
  const activeGeometry =
    pieceType === "cap"
      ? capGeometry
      : pieceType === "water"
        ? waterGeometry
        : geometry;

  const isMetalCap = pieceType === "cap";
  const isWaterCap = pieceType === "water";

  const color = isSelected
    ? "#fde68a"
    : hovered
      ? "#fef3c7"
      : isMetalCap
        ? (CAP_COLORS[Math.floor(seedB * CAP_COLORS.length)] ?? "#eab308")
        : isWaterCap
          ? (WATER_COLORS[Math.floor(seedB * WATER_COLORS.length)] ?? "#0ea5e9")
          : new THREE.Color(shade, shade * 0.99, shade * 0.97);

  // Physikalisch sinnvolle Ausrichtung:
  // Kronkorken & Wasserdeckel liegen auf dem Boden flach (nicht hochkant!)
  // und kleben an den Wänden mit der flachen Seite zur Wand.
  let baseRot: [number, number, number] = data.rotation;
  if (isMetalCap || isWaterCap) {
    if (data.section === "floor") {
      baseRot = [0, seedB * Math.PI * 2, 0];
    } else if (data.section === "front" || data.section === "back") {
      baseRot = [Math.PI / 2, 0, seedB * Math.PI * 2];
    } else if (data.section === "left" || data.section === "right") {
      baseRot = [0, seedB * Math.PI * 2, Math.PI / 2];
    } else {
      // Dach: flach der Dachschräge folgen
      baseRot = [0, seedB * Math.PI * 2, data.rotation[2]];
    }
  }

  // Leichte, dauerhaft konsistente Schiefstellung pro Baustein
  const rotation: [number, number, number] = [
    baseRot[0] + (seedA - 0.5) * 0.08,
    baseRot[1] + (seedB - 0.5) * 0.08,
    baseRot[2] + (seedA - 0.5) * 0.06,
  ];

  return (
    <mesh
      ref={meshRef}
      geometry={activeGeometry}
      position={data.position}
      rotation={rotation}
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
        map={pieceType === "cork" ? texture : undefined}
        color={color}
        roughness={isMetalCap ? 0.3 : isWaterCap ? 0.4 : 0.82}
        metalness={isMetalCap ? 0.72 : 0}
      />
    </mesh>
  );
}
