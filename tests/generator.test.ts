import { describe, expect, it } from "vitest";
import { generateCorkBirdhouse } from "@/lib/birdhouse/generator";
import {
  DEFAULT_BIRDHOUSE_PARAMS,
  paramsToQueryString,
  queryStringToParams,
} from "@/lib/birdhouse/params";

describe("generateCorkBirdhouse", () => {
  it("erzeugt ein valides Modell aus Boden-, Wand- und Dach-Korken", () => {
    const model = generateCorkBirdhouse(DEFAULT_BIRDHOUSE_PARAMS);
    expect(model.counts.total).toBeGreaterThan(50);
    expect(model.counts.floor).toBeGreaterThan(0);
    expect(model.counts.walls).toBeGreaterThan(0);
    expect(model.counts.roof).toBeGreaterThan(0);
    expect(model.counts.floor + model.counts.walls + model.counts.roof).toBe(
      model.counts.total
    );
  });

  it("verändert die Korkenanzahl bei größeren Maßen", () => {
    const small = generateCorkBirdhouse({
      ...DEFAULT_BIRDHOUSE_PARAMS,
      width: 3,
      depth: 3,
      height: 4,
    });
    const large = generateCorkBirdhouse({
      ...DEFAULT_BIRDHOUSE_PARAMS,
      width: 5,
      depth: 5,
      height: 7,
    });
    expect(large.counts.total).toBeGreaterThan(small.counts.total);
  });

  it("unterstützt alle drei Dachformen und beide Ausrichtungen", () => {
    for (const roofShape of ["gable", "shed", "flat"] as const) {
      for (const orientation of ["horizontal", "vertical"] as const) {
        const model = generateCorkBirdhouse({
          ...DEFAULT_BIRDHOUSE_PARAMS,
          roofShape,
          orientation,
        });
        expect(model.corks.length).toBeGreaterThan(20);
      }
    }
  });

  it("serialisiert und deserialisiert Query-Parameter korrekt", () => {
    const custom = {
      ...DEFAULT_BIRDHOUSE_PARAMS,
      width: 5,
      roofShape: "shed" as const,
      variant: "dark" as const,
    };
    const qs = paramsToQueryString(custom);
    const restored = queryStringToParams(new URLSearchParams(qs));
    expect(restored.width).toBe(5);
    expect(restored.roofShape).toBe("shed");
    expect(restored.variant).toBe("dark");
  });
});
