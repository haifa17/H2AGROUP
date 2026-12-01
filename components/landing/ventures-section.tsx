"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";

export function VenturesSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.1 },
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="ventures"
      ref={sectionRef}
      className="relative py-24 lg:py-32 overflow-hidden"
    >
      <div
        className={`max-w-[1400px] mx-auto px-6 lg:px-12 transition-all duration-700 ${
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      >
        <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
          <span className="w-8 h-px bg-foreground/30" />
          OUR VENTURES
        </span>
        <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-8">
          Born in the{" "}
          <span className="bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent">
            studio
          </span>
          ,
          <br />
          <span className="text-muted-foreground">built for the field.</span>
        </h2>
        <p className="text-xl text-muted-foreground mb-12 leading-relaxed max-w-2xl">
          Products engineered end to end at H2A and taken to market under their
          own brand.
        </p>

        <a
          href="https://pvospro.com"
          target="_blank"
          rel="noopener"
          className="group grid lg:grid-cols-2 border border-foreground/10 bg-white hover:shadow-lg transition-all duration-300"
        >
          {/* The logo is white on transparent, so it sits on a dark panel. */}
          <div className="flex items-center justify-center overflow-hidden bg-stone-900 px-10 py-14 lg:p-16">
            <img
              src="/ventures/pvos-pro-logo.png"
              alt=""
              width={1600}
              height={488}
              className="w-full max-w-sm h-auto group-hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="flex flex-col justify-center p-8 lg:p-12">
            <span className="text-sm font-mono text-muted-foreground mb-4">
              SOLAR PV SOFTWARE · TUNISIA
            </span>
            <h3 className="text-2xl lg:text-3xl font-semibold mb-4">PVOS Pro</h3>
            <p className="text-muted-foreground leading-relaxed mb-8">
              The operating system for solar PV in Tunisia: PV study, 3D panel
              layout, costing, quotes, invoices and the STEG technical file in
              one tool for installers.
            </p>
            <span className="inline-flex items-center gap-2 text-blue-700 font-medium">
              Visit pvospro.com
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </span>
          </div>
        </a>
      </div>
    </section>
  );
}
