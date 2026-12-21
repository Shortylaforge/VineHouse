"use client";

import { useEffect, useMemo, useRef, useState, Component, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import type * as THREE from "three";
import {
  CORK_LENGTH,
  CORK_RADIUS,
  type BirdhouseModelData,
  type CorkInstanceData,
} from "@/lib/birdhouse/generator";
import { createCorkGeometry, createCorkTexture } from "./Materials";
import { Cork } from "./Cork";

function PerchedBird({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 1.4) * 0.25;
    groupRef.current.position.y =
      position[1] + Math.abs(Math.sin(clock.elapsedTime * 2.2)) * 0.12;
  });
  return (
    <group ref={groupRef} position={position}>
      {/* Körper */}
      <mesh castShadow>
        <sphereGeometry args={[0.95, 16, 16]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.6} />
      </mesh>
      {/* Kopf */}
      <mesh position={[0, 0.85, 0.45]} castShadow>
        <sphereGeometry args={[0.58, 16, 16]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.6} />
      </mesh>
      {/* Schnabel */}
      <mesh position={[0, 0.82, 1.05]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 0.42, 8]} />
        <meshStandardMaterial color="#ea580c" roughness={0.5} />
      </mesh>
      {/* Augen */}
      <mesh position={[-0.22, 0.96, 0.92]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#1c1917" />
      </mesh>
      <mesh position={[0.22, 0.96, 0.92]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#1c1917" />
      </mesh>
    </group>
  );
}

interface SceneContentProps {
  model: BirdhouseModelData;
  visibleCount: number;
  selectedCorkId: string | null;
  onSelectCork: (cork: CorkInstanceData | null) => void;
}

function SceneContent({
  model,
  visibleCount,
  selectedCorkId,
  onSelectCork,
}: SceneContentProps) {
  const geometry = useMemo(
    () => createCorkGeometry(CORK_RADIUS, CORK_LENGTH),
    []
  );
  const textureWine = useMemo(() => createCorkTexture(true), []);
  const textureNatural = useMemo(() => createCorkTexture(false), []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      textureWine.dispose();
      textureNatural.dispose();
    };
  }, [geometry, textureWine, textureNatural]);

  const centerY = model.bounds.totalHeight / 2;
  const visibleCorks = model.corks.slice(0, visibleCount);
  const isComplete = visibleCount >= model.counts.total;

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight
        position={[18, 28, 22]}
        intensity={1.15}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-15, 12, -10]} intensity={0.5} />
      <Environment preset="park" />

      <group
        position={[0, -centerY * 0.65, 0]}
        onPointerMissed={() => onSelectCork(null)}
      >
        {/* Dezenter Bauplan-Rahmen, damit man auch bei 0 Korken das Haus erkennt */}
        {!isComplete && (
          <mesh position={[0, model.bounds.wallHeight / 2 + 0.5, 0]}>
            <boxGeometry
              args={[
                model.bounds.width,
                model.bounds.wallHeight,
                model.bounds.depth,
              ]}
            />
            <meshBasicMaterial
              color="#c89b6e"
              wireframe
              transparent
              opacity={0.28}
            />
          </mesh>
        )}

        {/* Bereits gesammelte Korken */}
        {visibleCorks.map((cork, idx) => (
          <Cork
            key={cork.id}
            data={cork}
            geometry={geometry}
            texture={idx % 3 === 0 ? textureWine : textureNatural}
            isSelected={selectedCorkId === cork.id}
            onSelect={(c) => onSelectCork(c)}
          />
        ))}

        {/* Kleine hölzerne Sitzstange */}
        <mesh
          position={model.perch.position}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry
            args={[
              model.perch.radius,
              model.perch.radius * 0.85,
              model.perch.length,
              14,
            ]}
          />
          <meshStandardMaterial
            color={visibleCount > 0 ? "#b08968" : "#d6c4b0"}
            roughness={0.85}
            transparent={visibleCount === 0}
            opacity={visibleCount === 0 ? 0.45 : 1}
          />
        </mesh>

        {/* Kleiner animierter Vogel zieht ein, sobald das Haus fertig ist (100%) */}
        {isComplete && (
          <PerchedBird
            position={[
              model.perch.position[0],
              model.perch.position[1] + 1.15,
              model.perch.position[2] + 0.6,
            ]}
          />
        )}

        <ContactShadows
          position={[0, -0.5, 0]}
          opacity={0.32}
          scale={50}
          blur={2.4}
          far={25}
        />
      </group>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={12}
        maxDistance={75}
      />
    </>
  );
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900 dark:bg-amber-950/30">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            3D-Ansicht konnte nicht geladen werden (WebGL erforderlich).
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface CorkBirdhouseCanvasProps {
  model: BirdhouseModelData;
  visibleCount: number;
  selectedCork: CorkInstanceData | null;
  selectedCorkStory?: {
    author_name: string;
    occasion: string;
    comment: string;
  } | null;
  onSelectCork: (cork: CorkInstanceData | null) => void;
}

export function CorkBirdhouseCanvas({
  model,
  visibleCount,
  selectedCork,
  selectedCorkStory,
  onSelectCork,
}: CorkBirdhouseCanvasProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-full w-full animate-pulse items-center justify-center rounded-2xl bg-stone-200 dark:bg-stone-800">
        <span className="text-sm text-stone-500">Vogelhaus wird geladen…</span>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary>
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-stone-200 bg-gradient-to-b from-sky-100 via-amber-50/40 to-stone-100 dark:border-stone-800 dark:from-stone-900 dark:via-stone-950 dark:to-stone-900">
        <Canvas
          shadows
          camera={{ position: [24, 18, 30], fov: 40, near: 0.5, far: 200 }}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          aria-label="Unser gemeinsam wachsendes Korken-Vogelhaus"
        >
          <SceneContent
            model={model}
            visibleCount={visibleCount}
            selectedCorkId={selectedCork?.id ?? null}
            onSelectCork={onSelectCork}
          />
        </Canvas>

        {/* Dezenter Hinweis bei 0 Korken */}
        {visibleCount === 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4">
            <div className="rounded-full bg-white/90 px-4 py-2 text-xs font-medium text-stone-700 shadow-md backdrop-blur dark:bg-stone-900/90 dark:text-stone-200">
              Noch kein Korken drin — trage rechts deine ersten Korken ein!
            </div>
          </div>
        )}

        {selectedCork && (
          <div className="absolute bottom-4 left-4 max-w-xs rounded-xl border border-amber-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur dark:border-amber-800 dark:bg-stone-900/95">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  {selectedCorkStory
                    ? `${selectedCorkStory.author_name} · ${selectedCorkStory.occasion}`
                    : selectedCork.section === "floor"
                      ? "Boden-Korken"
                      : selectedCork.section === "roof"
                        ? "Dach-Korken"
                        : "Wand-Korken"}
                </p>
                <p className="mt-0.5 text-stone-600 dark:text-stone-400">
                  {selectedCorkStory?.comment
                    ? `„${selectedCorkStory.comment}“`
                    : "Naturkork · Teil unseres Vogelhauses"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCork(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </CanvasErrorBoundary>
  );
}
