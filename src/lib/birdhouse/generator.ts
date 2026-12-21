import type { BirdhouseParams, CorkVariant } from "./params";

/**
 * Reale Weinkorken-Maße in Szenen-Einheiten (1 Einheit = 1 cm).
 * Typischer Weinkorken: Radius ~0,95 cm (Ø 1,9 cm), Höhe ~4,5 cm.
 */
export const CORK_RADIUS = 0.95;
export const CORK_DIAMETER = CORK_RADIUS * 2;
export const CORK_LENGTH = 4.5;

export interface CorkInstanceData {
  id: string;
  section: "floor" | "front" | "back" | "left" | "right" | "roof";
  /** Grundposition [x, y, z] in cm */
  position: [number, number, number];
  /** Euler-Rotation [rx, ry, rz] in Radiant */
  rotation: [number, number, number];
  /** Richtungsvektor für die Explosionsansicht */
  explodeOffset: [number, number, number];
  /** Farb-Nuance pro Korken für natürlichen Look */
  colorShade: number;
  /** Beispiel-Herkunft für den Klick-Tooltip */
  originLabel: string;
}

export interface BirdhouseModelData {
  corks: CorkInstanceData[];
  /** Position und Maße der hölzernen Sitzstange */
  perch: {
    position: [number, number, number];
    length: number;
    radius: number;
  };
  /** Außenmaße für Kamera-Zentrierung */
  bounds: {
    width: number;
    depth: number;
    wallHeight: number;
    totalHeight: number;
  };
  /** Einflugloch-Position auf der Vorderseite */
  hole: {
    x: number;
    y: number;
    z: number;
    radius: number;
  };
  /** Statistik nach Bauteilen */
  counts: {
    total: number;
    floor: number;
    walls: number;
    roof: number;
  };
}

const SAMPLE_ORIGINS = [
  "Rioja Reserva 2019",
  "Mosel Riesling 2021",
  "Bordeaux Supérieur 2018",
  "Chianti Classico 2020",
  "Spätburgunder Baden 2022",
  "Barolo DOCG 2017",
  "Grüner Veltliner Wachau 2021",
  "Châteauneuf-du-Pape 2019",
  "Grauburgunder Pfalz 2022",
  "Brunello di Montalcino 2018",
];

/**
 * Deterministischer Pseudo-Zufallsgenerator (Mulberry32),
 * damit sich die Korken-Positionen beim Neu-Rendern nicht hektisch verschieben.
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Prozeduraler Generator für das Korken-Vogelhaus.
 * Erzeugt jeden einzelnen Weinkorken als positioniertes 3D-Element mit:
 * - Bodenplatte aus dicht liegenden Korken
 * - Versetzten Wänden (Mauerverband) in horizontaler oder vertikaler Ausrichtung
 * - Freigelassenem Einflugloch auf der Vorderseite
 * - Giebel-, Pult- oder Flachdach
 * - Sitzstange unter dem Einflugloch
 */
export function generateCorkBirdhouse(params: BirdhouseParams): BirdhouseModelData {
  const rng = createRng(
    params.width * 73856093 ^
      params.depth * 19349663 ^
      params.height * 83492791 ^
      (params.orientation === "horizontal" ? 11 : 29) ^
      (params.roofShape === "gable" ? 3 : params.roofShape === "shed" ? 7 : 13)
  );

  const corks: CorkInstanceData[] = [];
  let idx = 0;

  const jitter = (amount: number) => (rng() - 0.5) * 2 * amount;
  const pickOrigin = () => SAMPLE_ORIGINS[Math.floor(rng() * SAMPLE_ORIGINS.length)] ?? "Naturkork 2021";

  // Außenmaße in cm
  const houseWidth = params.width * CORK_LENGTH;
  const houseDepth = params.depth * CORK_LENGTH;
  const wallHeight = params.height * CORK_DIAMETER;

  const halfW = houseWidth / 2;
  const halfD = houseDepth / 2;

  // 1. BODEN: Korken dicht nebeneinander in Längsrichtung
  const floorRows = Math.max(2, Math.floor(houseDepth / CORK_DIAMETER));
  for (let row = 0; row < floorRows; row++) {
    const z = -halfD + CORK_RADIUS + row * (houseDepth / floorRows);
    for (let col = 0; col < params.width; col++) {
      const x = -halfW + CORK_LENGTH / 2 + col * CORK_LENGTH;
      corks.push({
        id: `cork-${idx++}`,
        section: "floor",
        position: [x + jitter(0.08), CORK_RADIUS + jitter(0.04), z + jitter(0.08)],
        rotation: [jitter(0.02), jitter(0.03), Math.PI / 2 + jitter(0.02)],
        explodeOffset: [0, -7, 0],
        colorShade: 0.9 + rng() * 0.2,
        originLabel: pickOrigin(),
      });
    }
  }

  const baseY = CORK_DIAMETER;

  // Einflugloch-Definition (auf der Vorderseite z = +halfD)
  const holeRadius = params.holeDiameterCm / 2;
  const holeCenterX = 0;
  const holeCenterY = baseY + wallHeight * params.holeHeightRatio;

  const isInsideHole = (x: number, y: number): boolean => {
    const dx = x - holeCenterX;
    const dy = y - holeCenterY;
    return Math.sqrt(dx * dx + dy * dy) < holeRadius + 0.55;
  };

  // 2. WÄNDE: Horizontal (Mauerverband) oder Vertikal
  if (params.orientation === "horizontal") {
    const numLayers = params.height;

    for (let layer = 0; layer < numLayers; layer++) {
      const y = baseY + CORK_RADIUS + layer * CORK_DIAMETER;
      const stagger = layer % 2 === 1 ? CORK_LENGTH * 0.25 : 0;

      // Vorderwand (+Z) mit Einflugloch
      for (let i = 0; i < params.width; i++) {
        const x = -halfW + CORK_LENGTH / 2 + i * CORK_LENGTH + (i === params.width - 1 ? 0 : stagger * 0.25);
        if (isInsideHole(x, y)) continue;
        corks.push({
          id: `cork-${idx++}`,
          section: "front",
          position: [x + jitter(0.06), y + jitter(0.04), halfD - CORK_RADIUS + jitter(0.06)],
          rotation: [jitter(0.02), jitter(0.03), Math.PI / 2 + jitter(0.02)],
          explodeOffset: [0, 0, 8],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }

      // Rückwand (-Z)
      for (let i = 0; i < params.width; i++) {
        const x = -halfW + CORK_LENGTH / 2 + i * CORK_LENGTH;
        corks.push({
          id: `cork-${idx++}`,
          section: "back",
          position: [x + jitter(0.06), y + jitter(0.04), -halfD + CORK_RADIUS + jitter(0.06)],
          rotation: [jitter(0.02), jitter(0.03), Math.PI / 2 + jitter(0.02)],
          explodeOffset: [0, 0, -8],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }

      // Linke Seitenwand (-X)
      for (let i = 0; i < params.depth; i++) {
        const z = -halfD + CORK_LENGTH / 2 + i * CORK_LENGTH;
        corks.push({
          id: `cork-${idx++}`,
          section: "left",
          position: [-halfW + CORK_RADIUS + jitter(0.06), y + jitter(0.04), z + jitter(0.06)],
          rotation: [Math.PI / 2 + jitter(0.02), jitter(0.02), jitter(0.03)],
          explodeOffset: [-8, 0, 0],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }

      // Rechte Seitenwand (+X)
      for (let i = 0; i < params.depth; i++) {
        const z = -halfD + CORK_LENGTH / 2 + i * CORK_LENGTH;
        corks.push({
          id: `cork-${idx++}`,
          section: "right",
          position: [halfW - CORK_RADIUS + jitter(0.06), y + jitter(0.04), z + jitter(0.06)],
          rotation: [Math.PI / 2 + jitter(0.02), jitter(0.02), jitter(0.03)],
          explodeOffset: [8, 0, 0],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }
    }
  } else {
    // Vertikale Ausrichtung: stehende Korken nebeneinander
    const verticalRows = Math.max(1, Math.ceil(wallHeight / CORK_LENGTH));
    const frontCols = Math.max(3, Math.floor(houseWidth / CORK_DIAMETER));
    const sideCols = Math.max(3, Math.floor(houseDepth / CORK_DIAMETER));

    for (let vr = 0; vr < verticalRows; vr++) {
      const y = baseY + CORK_LENGTH / 2 + vr * CORK_LENGTH;

      // Vorderseite (+Z)
      for (let c = 0; c < frontCols; c++) {
        const x = -halfW + CORK_RADIUS + c * (houseWidth / frontCols);
        if (isInsideHole(x, y)) continue;
        corks.push({
          id: `cork-${idx++}`,
          section: "front",
          position: [x + jitter(0.06), y + jitter(0.06), halfD - CORK_RADIUS + jitter(0.05)],
          rotation: [jitter(0.02), jitter(0.02), jitter(0.02)],
          explodeOffset: [0, 0, 8],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }

      // Rückseite (-Z)
      for (let c = 0; c < frontCols; c++) {
        const x = -halfW + CORK_RADIUS + c * (houseWidth / frontCols);
        corks.push({
          id: `cork-${idx++}`,
          section: "back",
          position: [x + jitter(0.06), y + jitter(0.06), -halfD + CORK_RADIUS + jitter(0.05)],
          rotation: [jitter(0.02), jitter(0.02), jitter(0.02)],
          explodeOffset: [0, 0, -8],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }

      // Links & Rechts
      for (let c = 0; c < sideCols; c++) {
        const z = -halfD + CORK_RADIUS + c * (houseDepth / sideCols);
        corks.push({
          id: `cork-${idx++}`,
          section: "left",
          position: [-halfW + CORK_RADIUS + jitter(0.05), y + jitter(0.06), z + jitter(0.06)],
          rotation: [jitter(0.02), jitter(0.02), jitter(0.02)],
          explodeOffset: [-8, 0, 0],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
        corks.push({
          id: `cork-${idx++}`,
          section: "right",
          position: [halfW - CORK_RADIUS + jitter(0.05), y + jitter(0.06), z + jitter(0.06)],
          rotation: [jitter(0.02), jitter(0.02), jitter(0.02)],
          explodeOffset: [8, 0, 0],
          colorShade: 0.88 + rng() * 0.24,
          originLabel: pickOrigin(),
        });
      }
    }
  }

  // 3. DACH
  const actualWallTopY =
    params.orientation === "horizontal"
      ? baseY + params.height * CORK_DIAMETER
      : baseY + Math.max(1, Math.ceil(wallHeight / CORK_LENGTH)) * CORK_LENGTH;

  let totalHeight = actualWallTopY + CORK_DIAMETER;
  const overhang = 1.6;
  const roofWidth = houseWidth + overhang * 2;
  const roofDepth = houseDepth + overhang * 2;
  const roofDepthCount = Math.max(2, Math.round(roofDepth / CORK_LENGTH));

  if (params.roofShape === "gable") {
    const slopeAngle = Math.PI / 5.5; // ~32 Grad
    const halfSlopeLen = (roofWidth / 2) / Math.cos(slopeAngle);
    const numRows = Math.max(3, Math.ceil(halfSlopeLen / CORK_DIAMETER));
    const ridgeHeight = Math.tan(slopeAngle) * (roofWidth / 2);
    totalHeight = actualWallTopY + ridgeHeight + CORK_DIAMETER;

    for (const side of [-1, 1] as const) {
      for (let r = 0; r < numRows; r++) {
        const distFromRidge = CORK_RADIUS + r * (halfSlopeLen / numRows);
        const x = side * distFromRidge * Math.cos(slopeAngle);
        const y = actualWallTopY + ridgeHeight - distFromRidge * Math.sin(slopeAngle) + CORK_RADIUS;

        for (let d = 0; d < roofDepthCount; d++) {
          const z = -roofDepth / 2 + CORK_LENGTH / 2 + d * (roofDepth / roofDepthCount);
          corks.push({
            id: `cork-${idx++}`,
            section: "roof",
            position: [x + jitter(0.05), y + jitter(0.04), z + jitter(0.06)],
            rotation: [Math.PI / 2 + jitter(0.015), 0, -side * slopeAngle],
            explodeOffset: [side * 4, 10, 0],
            colorShade: 0.85 + rng() * 0.25,
            originLabel: pickOrigin(),
          });
        }
      }
    }
  } else if (params.roofShape === "shed") {
    const slopeAngle = Math.PI / 11; // ~16 Grad Pultdach
    const numRows = Math.max(4, Math.ceil(roofDepth / CORK_DIAMETER));
    const roofWidthCount = Math.max(2, Math.round(roofWidth / CORK_LENGTH));
    const heightRise = Math.tan(slopeAngle) * roofDepth;
    totalHeight = actualWallTopY + heightRise + CORK_DIAMETER;

    for (let r = 0; r < numRows; r++) {
      const z = -roofDepth / 2 + CORK_RADIUS + r * (roofDepth / numRows);
      const t = 1 - r / Math.max(1, numRows - 1);
      const y = actualWallTopY + CORK_RADIUS + t * heightRise;

      for (let w = 0; w < roofWidthCount; w++) {
        const x = -roofWidth / 2 + CORK_LENGTH / 2 + w * (roofWidth / roofWidthCount);
        corks.push({
          id: `cork-${idx++}`,
          section: "roof",
          position: [x + jitter(0.05), y + jitter(0.04), z + jitter(0.05)],
          rotation: [slopeAngle, 0, Math.PI / 2 + jitter(0.015)],
          explodeOffset: [0, 10, 0],
          colorShade: 0.85 + rng() * 0.25,
          originLabel: pickOrigin(),
        });
      }
    }
  } else {
    // Flachdach
    const numRows = Math.max(4, Math.ceil(roofDepth / CORK_DIAMETER));
    const roofWidthCount = Math.max(2, Math.round(roofWidth / CORK_LENGTH));
    for (let r = 0; r < numRows; r++) {
      const z = -roofDepth / 2 + CORK_RADIUS + r * (roofDepth / numRows);
      for (let w = 0; w < roofWidthCount; w++) {
        const x = -roofWidth / 2 + CORK_LENGTH / 2 + w * (roofWidth / roofWidthCount);
        corks.push({
          id: `cork-${idx++}`,
          section: "roof",
          position: [x + jitter(0.05), actualWallTopY + CORK_RADIUS + jitter(0.04), z + jitter(0.05)],
          rotation: [0, 0, Math.PI / 2 + jitter(0.015)],
          explodeOffset: [0, 10, 0],
          colorShade: 0.85 + rng() * 0.25,
          originLabel: pickOrigin(),
        });
      }
    }
  }

  const floorCount = corks.filter((c) => c.section === "floor").length;
  const roofCount = corks.filter((c) => c.section === "roof").length;
  const wallsCount = corks.length - floorCount - roofCount;

  return {
    corks,
    perch: {
      position: [holeCenterX, holeCenterY - holeRadius - 1.2, halfD + 2.1],
      length: 5.5,
      radius: 0.35,
    },
    bounds: {
      width: houseWidth,
      depth: houseDepth,
      wallHeight: actualWallTopY,
      totalHeight,
    },
    hole: {
      x: holeCenterX,
      y: holeCenterY,
      z: halfD,
      radius: holeRadius,
    },
    counts: {
      total: corks.length,
      floor: floorCount,
      walls: wallsCount,
      roof: roofCount,
    },
  };
}

export const VARIANT_COLORS: Record<CorkVariant, { base: string; pore: string; label: string }> = {
  natural: { base: "#c89b6e", pore: "#7f5539", label: "Naturkork" },
  dark: { base: "#7c5032", pore: "#3e2214", label: "Dunkel (Rotwein)" },
  aged: { base: "#a98f76", pore: "#5e4c3e", label: "Gealtert" },
};
