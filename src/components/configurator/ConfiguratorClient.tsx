"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Download,
  Hammer,
  Layers,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Wine,
  X,
} from "lucide-react";
import {
  generateCorkBirdhouse,
  VARIANT_COLORS,
  type CorkInstanceData,
} from "@/lib/birdhouse/generator";
import {
  paramsToQueryString,
  queryStringToParams,
  type CorkVariant,
  type RoofShape,
} from "@/lib/birdhouse/params";
import { useBirdhouseStore } from "@/lib/store/birdhouseStore";
import { CorkBirdhouseCanvas } from "@/components/three/CorkBirdhouse";
import type { AuthUser } from "@/lib/auth";

interface ConfiguratorClientProps {
  user: AuthUser | null;
  stockCount: number;
}

export function ConfiguratorClient({
  user,
  stockCount,
}: ConfiguratorClientProps) {
  const { params, setParam, setParams, resetParams } = useBirdhouseStore();
  const [selectedCork, setSelectedCork] = useState<CorkInstanceData | null>(null);
  const [activeTab, setActiveTab] = useState<"controls" | "recipe">("controls");
  const [copied, setCopied] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(
    Boolean(user && !user.onboarded)
  );
  const exportFnRef = useRef<(() => string | null) | null>(null);

  // Query-Parameter beim ersten Laden übernehmen
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.has("w") || sp.has("d") || sp.has("h") || sp.has("r")) {
      setParams(queryStringToParams(sp));
    }
  }, [setParams]);

  const model = useMemo(() => generateCorkBirdhouse(params), [params]);

  const enoughStock = stockCount >= model.counts.total;
  const missingCorks = Math.max(0, model.counts.total - stockCount);

  const handleShare = async () => {
    const url = `${window.location.origin}/?${paramsToQueryString(params)}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: "CorkNest",
            params,
            counts: model.counts,
            boundsCm: model.bounds,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "corknest-konfiguration.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleScreenshot = () => {
    const dataUrl = exportFnRef.current?.();
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "corknest-vogelhaus.png";
    a.click();
  };

  const dismissOnboarding = async () => {
    setShowOnboarding(false);
    if (user) {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onboarded: true }),
      }).catch(() => undefined);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Kopfzeile mit Schnellaktionen */}
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Prozeduraler 3D-Konfigurator
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Drehen, zoomen und einzelnen Korken anklicken — jedes Modell wird live aus{" "}
            <strong className="text-amber-700 dark:text-amber-400">
              {model.counts.total} Weinkorken
            </strong>{" "}
            erzeugt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setParam("explode", params.explode > 0 ? 0 : 1)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              params.explode > 0
                ? "border-amber-600 bg-amber-600 text-white"
                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
            }`}
          >
            <Layers className="h-4 w-4" />
            Explosionsansicht
          </button>

          <button
            type="button"
            onClick={handleScreenshot}
            className="flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            <Camera className="h-4 w-4" />
            PNG
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
          >
            <Download className="h-4 w-4" />
            JSON
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? "Link kopiert!" : "Teilen"}
          </button>
        </div>
      </div>

      {/* Hauptbereich: 3D-Canvas + Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="h-[460px] w-full sm:h-[580px]">
            <CorkBirdhouseCanvas
              model={model}
              params={params}
              selectedCork={selectedCork}
              onSelectCork={setSelectedCork}
              onExportReady={(fn) => {
                exportFnRef.current = fn;
              }}
            />
          </div>

          {/* Statistik-Leiste */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs text-stone-500 dark:text-stone-400">Gesamt</p>
              <p className="text-xl font-bold text-stone-900 dark:text-stone-100">
                {model.counts.total} Korken
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs text-stone-500 dark:text-stone-400">Boden / Wände / Dach</p>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {model.counts.floor} / {model.counts.walls} / {model.counts.roof}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs text-stone-500 dark:text-stone-400">Außenmaße (B×T×H)</p>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {model.bounds.width.toFixed(0)} × {model.bounds.depth.toFixed(0)} ×{" "}
                {model.bounds.totalHeight.toFixed(0)} cm
              </p>
            </div>
            <Link
              href="/collection"
              className={`rounded-xl border p-3 transition-colors ${
                user && enoughStock
                  ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30"
                  : "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30"
              }`}
            >
              <p className="flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-400">
                <Wine className="h-3.5 w-3.5" /> Mein Weinkeller
              </p>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {user
                  ? enoughStock
                    ? `${stockCount} vorhanden (reicht!)`
                    : `${stockCount} da (${missingCorks} fehlen)`
                  : "Anmelden für Abgleich"}
              </p>
            </Link>
          </div>
        </div>

        {/* Rechte Steuerleiste */}
        <aside className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-4">
          <div className="mb-4 flex gap-1 rounded-lg bg-stone-100 p-1 dark:bg-stone-800">
            <button
              type="button"
              onClick={() => setActiveTab("controls")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors ${
                activeTab === "controls"
                  ? "bg-white text-stone-900 shadow-sm dark:bg-stone-950 dark:text-stone-100"
                  : "text-stone-600 hover:text-stone-900 dark:text-stone-400"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Parameter
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("recipe")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors ${
                activeTab === "recipe"
                  ? "bg-white text-stone-900 shadow-sm dark:bg-stone-950 dark:text-stone-100"
                  : "text-stone-600 hover:text-stone-900 dark:text-stone-400"
              }`}
            >
              <Hammer className="h-4 w-4" />
              Bauanleitung
            </button>
          </div>

          {activeTab === "controls" ? (
            <div className="space-y-4">
              {/* Maße */}
              <div className="space-y-3">
                <label className="block">
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span>Breite (Korken)</span>
                    <span className="text-amber-700 dark:text-amber-400">{params.width}</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={6}
                    step={1}
                    value={params.width}
                    onChange={(e) => setParam("width", Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span>Tiefe (Korken)</span>
                    <span className="text-amber-700 dark:text-amber-400">{params.depth}</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={6}
                    step={1}
                    value={params.depth}
                    onChange={(e) => setParam("depth", Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span>Höhe (Lagen)</span>
                    <span className="text-amber-700 dark:text-amber-400">{params.height}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={8}
                    step={1}
                    value={params.height}
                    onChange={(e) => setParam("height", Number(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                </label>
              </div>

              <hr className="border-stone-200 dark:border-stone-800" />

              {/* Ausrichtung */}
              <div>
                <p className="mb-2 text-xs font-medium">Korken-Ausrichtung</p>
                <div className="grid grid-cols-2 gap-2">
                  {(["horizontal", "vertical"] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setParam("orientation", o)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                        params.orientation === o
                          ? "border-amber-600 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                      }`}
                    >
                      {o === "horizontal" ? "Horizontal" : "Vertikal"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dachform */}
              <div>
                <p className="mb-2 text-xs font-medium">Dachform</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "gable", label: "Giebel" },
                      { id: "shed", label: "Pult" },
                      { id: "flat", label: "Flach" },
                    ] as { id: RoofShape; label: string }[]
                  ).map((roof) => (
                    <button
                      key={roof.id}
                      type="button"
                      onClick={() => setParam("roofShape", roof.id)}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                        params.roofShape === roof.id
                          ? "border-amber-600 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                      }`}
                    >
                      {roof.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Einflugloch */}
              <div className="space-y-3">
                <label className="block">
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span>Einflugloch Ø (cm)</span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {params.holeDiameterCm.toFixed(1)} cm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2.5}
                    max={4.0}
                    step={0.1}
                    value={params.holeDiameterCm}
                    onChange={(e) =>
                      setParam("holeDiameterCm", Number(e.target.value))
                    }
                    className="w-full accent-amber-600"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span>Einflugloch-Höhe</span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {Math.round(params.holeHeightRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.45}
                    max={0.78}
                    step={0.01}
                    value={params.holeHeightRatio}
                    onChange={(e) =>
                      setParam("holeHeightRatio", Number(e.target.value))
                    }
                    className="w-full accent-amber-600"
                  />
                </label>
              </div>

              <hr className="border-stone-200 dark:border-stone-800" />

              {/* Material & Porosität */}
              <div>
                <p className="mb-2 text-xs font-medium">Kork-Variante</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["natural", "dark", "aged"] as CorkVariant[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setParam("variant", v)}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[11px] font-medium transition-colors ${
                        params.variant === v
                          ? "border-amber-600 bg-amber-50 dark:bg-amber-950/40"
                          : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                      }`}
                    >
                      <span
                        className="h-4 w-full rounded"
                        style={{ backgroundColor: VARIANT_COLORS[v].base }}
                      />
                      <span>{v === "natural" ? "Natur" : v === "dark" ? "Dunkel" : "Gealtert"}</span>
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="mb-1 flex justify-between text-xs font-medium">
                  <span>Porosität (glatt → porös)</span>
                  <span className="text-amber-700 dark:text-amber-400">
                    {Math.round(params.porosity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={params.porosity}
                  onChange={(e) => setParam("porosity", Number(e.target.value))}
                  className="w-full accent-amber-600"
                />
              </label>

              <button
                type="button"
                onClick={resetParams}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Zurücksetzen
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-stone-700 dark:text-stone-300">
              <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-950/30">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  Materialliste für dein Design
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                  <li>{model.counts.total} saubere, trockene Weinkorken</li>
                  <li>Wetterfester, ungiftiger Kleber (Outdoor-/Heißkleber)</li>
                  <li>1 Holzstäbchen / stabiler Zweig (ca. 6 cm lang)</li>
                  <li>Optional: Draht oder Schnur zum Aufhängen</li>
                </ul>
              </div>

              <ol className="space-y-2.5 text-xs leading-relaxed">
                <li>
                  <strong className="text-stone-900 dark:text-stone-100">
                    1. Boden ({model.counts.floor} Korken):
                  </strong>{" "}
                  Korken dicht nebeneinander auf einer ebenen Unterlage verkleben. Für extra Stabilität kann quer eine zweite Lage ergänzt werden.
                </li>
                <li>
                  <strong className="text-stone-900 dark:text-stone-100">
                    2. Wände ({model.counts.walls} Korken):
                  </strong>{" "}
                  Reihe für Reihe {params.orientation === "horizontal" ? "waagerecht im Mauerverband (versetzt)" : "senkrecht dicht an dicht"} auf den Boden kleben.
                </li>
                <li>
                  <strong className="text-stone-900 dark:text-stone-100">
                    3. Einflugloch ({params.holeDiameterCm.toFixed(1)} cm):
                  </strong>{" "}
                  Auf der Vorderseite auf ca. {Math.round(params.holeHeightRatio * 100)}% Höhe eine Öffnung aussparen (optimal für Meisen: 2,8–3,2 cm).
                </li>
                <li>
                  <strong className="text-stone-900 dark:text-stone-100">
                    4. Sitzstange:
                  </strong>{" "}
                  Den Zweig direkt unter dem Einflugloch festkleben.
                </li>
                <li>
                  <strong className="text-stone-900 dark:text-stone-100">
                    5. Dach ({model.counts.roof} Korken):
                  </strong>{" "}
                  Als {params.roofShape === "gable" ? "Giebeldach" : params.roofShape === "shed" ? "Pultdach" : "Flachdach"} mit kleinem Überstand verkleben, damit Regen gut abläuft.
                </li>
              </ol>
            </div>
          )}
        </aside>
      </div>

      {/* Onboarding-Modal beim ersten Login */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-start justify-between">
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                Willkommen bei CorkNest! 🐦
              </h2>
              <button
                type="button"
                onClick={dismissOnboarding}
                className="text-stone-400 hover:text-stone-700"
                aria-label="Schließen"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-300">
              <li>• Stelle Größe, Dachform & Ausrichtung live im 3D-Konfigurator ein.</li>
              <li>• Klicke auf einzelne Korken für Details oder starte die Explosionsansicht.</li>
              <li>• Trage deine eigenen Korken unter <strong>Weinkeller</strong> ein und prüfe sofort, ob dein Bestand reicht.</li>
            </ul>
            <button
              type="button"
              onClick={dismissOnboarding}
              className="mt-6 w-full rounded-lg bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              Los geht&apos;s
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
