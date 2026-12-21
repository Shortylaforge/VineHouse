"use client";

import * as THREE from "three";
import { VARIANT_COLORS } from "@/lib/birdhouse/generator";
import type { CorkVariant } from "@/lib/birdhouse/params";

/**
 * Erzeugt eine prozedurale Kork-Textur (Canvas-basiert) mit porösen Flecken.
 * `porosity` (0..1) steuert die Dichte und Tiefe der Poren sowie die Rauheit.
 */
export function createCorkTexture(
  variant: CorkVariant,
  porosity: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const palette = VARIANT_COLORS[variant];
  if (ctx) {
    // Basisfarbe
    ctx.fillStyle = palette.base;
    ctx.fillRect(0, 0, size, size);

    // Feine Kork-Körnung
    const speckleCount = Math.round(400 + porosity * 1800);
    for (let i = 0; i < speckleCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 1 + Math.random() * (2 + porosity * 4);
      const h = 1 + Math.random() * (1.5 + porosity * 3);
      ctx.fillStyle = Math.random() > 0.35 ? palette.pore : "#e2c39d";
      ctx.globalAlpha = 0.12 + Math.random() * (0.28 + porosity * 0.35);
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stärkere dunkle Poren-Krater bei hoher Porosität
    const poreCount = Math.round(35 + porosity * 160);
    ctx.fillStyle = palette.pore;
    for (let i = 0; i < poreCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 0.8 + Math.random() * (1.6 + porosity * 2.8);
      ctx.globalAlpha = 0.35 + porosity * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
