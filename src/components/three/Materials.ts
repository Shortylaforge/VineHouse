"use client";

import * as THREE from "three";

/**
 * Erzeugt eine helle, warme, realistische Naturkork-Textur (kein dunkles Pressholz).
 * Am unteren Ende wird optional eine dezente Rotwein-Spur angedeutet,
 * damit die Zylinder sofort als echte Weinkorken erkennbar sind.
 */
export function createCorkTexture(withWineTip = true): THREE.CanvasTexture {
  const width = 256;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Warmer, heller Naturkork-Grundton
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, "#e7cca2");
    grad.addColorStop(0.5, "#dfc091");
    grad.addColorStop(1, "#d8b482");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Feine Kork-Maserringe und helle Fasern
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const w = 2 + Math.random() * 5;
      const h = 1 + Math.random() * 2;
      ctx.fillStyle = Math.random() > 0.45 ? "#c59e6d" : "#f3dfc0";
      ctx.globalAlpha = 0.18 + Math.random() * 0.22;
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dezente, typische kleine Kork-Poren
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const r = 0.7 + Math.random() * 1.4;
      ctx.fillStyle = "#9c744c";
      ctx.globalAlpha = 0.22 + Math.random() * 0.22;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.6, r * 0.8, (Math.random() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtile Wein-Färbung an einem Ende für sofortige Weinkorken-Optik
    if (withWineTip) {
      const wineGrad = ctx.createLinearGradient(0, height * 0.84, 0, height);
      wineGrad.addColorStop(0, "rgba(114, 47, 55, 0)");
      wineGrad.addColorStop(1, "rgba(114, 47, 55, 0.35)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = wineGrad;
      ctx.fillRect(0, height * 0.84, width, height * 0.16);
    }

    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Erzeugt eine sanft abgerundete Weinkorken-Geometrie (leicht gefaste Kanten),
 * damit Licht weich über die Kanten läuft statt scharfe Brikett-Ecken zu zeigen.
 */
export function createCorkGeometry(radius: number, length: number): THREE.LatheGeometry {
  const half = length / 2;
  const bevel = 0.14;
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0, -half),
    new THREE.Vector2(radius - bevel, -half),
    new THREE.Vector2(radius, -half + bevel),
    new THREE.Vector2(radius * 1.01, -half * 0.3),
    new THREE.Vector2(radius * 1.01, half * 0.3),
    new THREE.Vector2(radius, half - bevel),
    new THREE.Vector2(radius - bevel, half),
    new THREE.Vector2(0, half),
  ];
  return new THREE.LatheGeometry(points, 24);
}
