"use client";

import { useEffect, useRef } from "react";

export type DrawFrame = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seconds: number,
) => void;

// Redraws ~30 times a second (plenty for these slow ASCII loops, and far cheaper on
// 120/144 Hz screens), and only while the canvas is on screen, so scrolling stays smooth.
export function AnimatedCanvas({ draw }: { draw: DrawFrame }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    // Measure only on resize; reading the size every frame forced a layout per frame.
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      ({ width, height } = canvas.getBoundingClientRect());
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (now - last < 30) return;
      last = now;
      ctx.clearRect(0, 0, width, height);
      draw(ctx, width, height, now / 1000);
    };

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(render);
    });

    resize();
    window.addEventListener("resize", resize);
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    };
  }, [draw]);

  return (
    <canvas ref={canvasRef} className="w-full h-full" style={{ display: "block" }} />
  );
}
