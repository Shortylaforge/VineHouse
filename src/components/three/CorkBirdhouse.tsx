"use client";

import { useEffect, useMemo, useRef, useState, Component, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  CORK_LENGTH,
  CORK_RADIUS,
  type BirdhouseModelData,
  type CorkInstanceData,
} from "@/lib/birdhouse/generator";
import type { BirdhouseParams } from "@/lib/birdhouse/params";
import { createCorkTexture } from "./Materials";
import { Cork } from "./Cork";

interface SceneContentProps {
  model: BirdhouseModelData;
  params: BirdhouseParams;
  selectedCorkId: string | null;
  onSelectCork: (cork: CorkInstanceData | null) => void;
  onRegisterExport: (fn: () => string | null) => void;
}

function SceneContent({
  model,
  params,
  selectedCorkId,
  onSelectCork,
  onRegisterExport,
}: SceneContentProps) {
  const { gl, scene, camera } = useThree();

  const geometry = useMemo(
    () => new THREE.CylinderGeometry(CORK_RADIUS, CORK_RADIUS, CORK_LENGTH, 20),
    []
  );

  const texture = useMemo(
    () => createCorkTexture(params.variant, params.porosity),
    [params.variant, params.porosity]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useEffect(() => {
    onRegisterExport(() => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    });
  }, [gl, scene, camera, onRegisterExport]);

  const centerY = model.bounds.totalHeight / 2;

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight
        position={[18, 28, 22]}
        intensity={1.3}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-15, 10, -10]} intensity={0.35} />
      <Environment preset="park" />

      <group
        position={[0, -centerY * 0.65, 0]}
        onPointerMissed={() => onSelectCork(null)}
      >
        {/* Alle prozedural erzeugten Korken-Meshes */}
        {model.corks.map((cork) => (
          <Cork
            key={cork.id}
            data={cork}
            geometry={geometry}
            texture={texture}
            explode={params.explode}
            porosity={params.porosity}
            isSelected={selectedCorkId === cork.id}
            onSelect={(c) => onSelectCork(c)}
          />
        ))}

        {/* Dunkler Innenraum-Hintergrund hinter dem Einflugloch */}
        <mesh
          position={[model.hole.x, model.hole.y, model.hole.z - 2.6]}
          receiveShadow
        >
          <cylinderGeometry args={[model.hole.radius * 1.15, model.hole.radius * 1.15, 0.5, 24]} />
          <meshStandardMaterial color="#1c130d" roughness={1} />
        </mesh>

        {/* Hölzerne Sitzstange unter dem Einflugloch */}
        <mesh
          position={[
            model.perch.position[0],
            model.perch.position[1],
            model.perch.position[2] + params.explode * 8,
          ]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry
            args={[model.perch.radius, model.perch.radius * 0.85, model.perch.length, 14]}
          />
          <meshStandardMaterial color="#5c4033" roughness={0.9} metalness={0} />
        </mesh>

        <ContactShadows
          position={[0, -0.5, 0]}
          opacity={0.4}
          scale={50}
          blur={2.2}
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

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-xl border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900 dark:bg-amber-950/30">
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              3D-Ansicht konnte nicht geladen werden
            </p>
            <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
              Bitte stelle sicher, dass WebGL in deinem Browser aktiviert ist.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface CorkBirdhouseCanvasProps {
  model: BirdhouseModelData;
  params: BirdhouseParams;
  selectedCork: CorkInstanceData | null;
  onSelectCork: (cork: CorkInstanceData | null) => void;
  onExportReady: (fn: () => string | null) => void;
}

export function CorkBirdhouseCanvas({
  model,
  params,
  selectedCork,
  onSelectCork,
  onExportReady,
}: CorkBirdhouseCanvasProps) {
  const [mounted, setMounted] = useState(false);
  const exportRef = useRef<(() => string | null) | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-full w-full animate-pulse items-center justify-center rounded-xl bg-stone-200 dark:bg-stone-800">
        <span className="text-sm text-stone-500 dark:text-stone-400">
          3D-Vogelhaus wird generiert…
        </span>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary>
      <div className="relative h-full w-full overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-b from-sky-100 via-stone-50 to-amber-50 dark:border-stone-800 dark:from-stone-900 dark:via-stone-950 dark:to-stone-900">
        <Canvas
          shadows
          camera={{ position: [26, 20, 32], fov: 40, near: 0.5, far: 200 }}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          aria-label="Interaktives 3D-Vogelhaus aus Weinkorken"
        >
          <SceneContent
            model={model}
            params={params}
            selectedCorkId={selectedCork?.id ?? null}
            onSelectCork={onSelectCork}
            onRegisterExport={(fn) => {
              exportRef.current = fn;
              onExportReady(fn);
            }}
          />
        </Canvas>

        {/* Tooltip für angeklickten Korken */}
        {selectedCork && (
          <div className="pointer-events-auto absolute bottom-4 left-4 max-w-xs rounded-lg border border-amber-300 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-amber-700 dark:bg-stone-900/95">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  {selectedCork.section === "floor"
                    ? "Boden-Korken"
                    : selectedCork.section === "roof"
                      ? "Dach-Korken"
                      : "Wand-Korken"}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {selectedCork.originLabel}
                </p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                  ID: {selectedCork.id} · Ø 1,9 cm × 4,5 cm
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCork(null)}
                className="text-xs text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                aria-label="Tooltip schließen"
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
