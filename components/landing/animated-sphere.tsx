"use client";

import { AnimatedCanvas, type DrawFrame } from "./animated-canvas";

const chars = "░▒▓█▀▄▌▐│─┤├┴┬╭╮╰╯";

const drawSphere: DrawFrame = (ctx, width, height, seconds) => {
  const time = seconds * 1.2; // the speed it had at 60 fps, now independent of refresh rate
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.525;

  ctx.font = "12px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";

  const points: { x: number; y: number; z: number; char: string }[] = [];

  // Generate sphere points
  for (let phi = 0; phi < Math.PI * 2; phi += 0.15) {
    for (let theta = 0; theta < Math.PI; theta += 0.15) {
      const x = Math.sin(theta) * Math.cos(phi + time * 0.5);
      const y = Math.sin(theta) * Math.sin(phi + time * 0.5);
      const z = Math.cos(theta);

      // Rotate around Y axis
      const rotY = time * 0.3;
      const newX = x * Math.cos(rotY) - z * Math.sin(rotY);
      const newZ = x * Math.sin(rotY) + z * Math.cos(rotY);

      // Rotate around X axis
      const rotX = time * 0.2;
      const newY = y * Math.cos(rotX) - newZ * Math.sin(rotX);
      const finalZ = y * Math.sin(rotX) + newZ * Math.cos(rotX);

      const depth = (finalZ + 1) / 2;
      const charIndex = Math.floor(depth * (chars.length - 1));

      points.push({
        x: centerX + newX * radius,
        y: centerY + newY * radius,
        z: finalZ,
        char: chars[charIndex],
      });
    }
  }

  // Sort by z for depth
  points.sort((a, b) => a.z - b.z);

  // Draw points
  for (const point of points) {
    ctx.globalAlpha = Math.min(1, 0.2 + (point.z + 1) * 0.4);
    ctx.fillText(point.char, point.x, point.y);
  }
  ctx.globalAlpha = 1;
};

export function AnimatedSphere() {
  return <AnimatedCanvas draw={drawSphere} />;
}
