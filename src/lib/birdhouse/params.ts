export type CorkOrientation = "horizontal" | "vertical";
export type RoofShape = "gable" | "shed" | "flat";
export type CorkVariant = "natural" | "dark" | "aged";

export interface BirdhouseParams {
  /** Breite in Korken-Einheiten (Typisch: 3-6) */
  width: number;
  /** Tiefe in Korken-Einheiten (Typisch: 3-6) */
  depth: number;
  /** Höhe in Korken-Einheiten (Typisch: 4-8) */
  height: number;
  /** Ausrichtung der Wand-Korken */
  orientation: CorkOrientation;
  /** Dachform */
  roofShape: RoofShape;
  /** Einflugloch-Durchmesser in cm (fachlich: 2.5 - 3.8 cm) */
  holeDiameterCm: number;
  /** Vertikale Position des Einfluglochs (0.45 - 0.80 der Wandhöhe) */
  holeHeightRatio: number;
  /** Korken-Textur-Variante */
  variant: CorkVariant;
  /** Porosität der Kork-Textur (0 = glatt, 1 = sehr porös) */
  porosity: number;
  /** Explosionsansicht (0 = zusammengebaut, 1 = auseinandergezogen) */
  explode: number;
}

export const DEFAULT_BIRDHOUSE_PARAMS: BirdhouseParams = {
  width: 4,
  depth: 4,
  height: 6,
  orientation: "horizontal",
  roofShape: "gable",
  holeDiameterCm: 3.2,
  holeHeightRatio: 0.62,
  variant: "natural",
  porosity: 0.65,
  explode: 0,
};

export function paramsToQueryString(params: BirdhouseParams): string {
  const sp = new URLSearchParams({
    w: String(params.width),
    d: String(params.depth),
    h: String(params.height),
    o: params.orientation,
    r: params.roofShape,
    hd: String(params.holeDiameterCm),
    hh: String(params.holeHeightRatio),
    v: params.variant,
    p: String(params.porosity),
  });
  return sp.toString();
}

export function queryStringToParams(sp: URLSearchParams): BirdhouseParams {
  const num = (key: string, fallback: number, min: number, max: number) => {
    const raw = sp.get(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  const o = sp.get("o");
  const r = sp.get("r");
  const v = sp.get("v");

  return {
    width: Math.round(num("w", DEFAULT_BIRDHOUSE_PARAMS.width, 3, 6)),
    depth: Math.round(num("d", DEFAULT_BIRDHOUSE_PARAMS.depth, 3, 6)),
    height: Math.round(num("h", DEFAULT_BIRDHOUSE_PARAMS.height, 4, 8)),
    orientation: o === "vertical" ? "vertical" : "horizontal",
    roofShape: r === "shed" || r === "flat" ? r : "gable",
    holeDiameterCm: Number(num("hd", DEFAULT_BIRDHOUSE_PARAMS.holeDiameterCm, 2.2, 4.5).toFixed(1)),
    holeHeightRatio: Number(num("hh", DEFAULT_BIRDHOUSE_PARAMS.holeHeightRatio, 0.4, 0.8).toFixed(2)),
    variant: v === "dark" || v === "aged" ? v : "natural",
    porosity: Number(num("p", DEFAULT_BIRDHOUSE_PARAMS.porosity, 0, 1).toFixed(2)),
    explode: 0,
  };
}
