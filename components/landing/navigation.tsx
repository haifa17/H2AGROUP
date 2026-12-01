"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navLinks = [
  { name: "Features", href: "#features" },
  { name: "How we work", href: "#how-it-works" },
  // { name: "Impact", href: "#impact" },
  { name: "What we build", href: "#integrations" },
  { name: "Security", href: "#security" },
  { name: "Vision & RoadMap", href: "#roadmap" },
  { name: "Our Ventures", href: "#ventures" },
  { name: "Internships", href: "/candidature" },
];

export function Navigation({ solid = false }: { solid?: boolean }) {
  const pathname = usePathname();
  const homeHref = (href: string) => pathname !== "/" && href.startsWith("#") ? `/${href}` : href;
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed z-50 transition-all duration-500 ${solid && !isScrolled ? "bg-white" : ""} ${
        isScrolled ? "top-4  left-4 right-4" : "top-0 left-0 right-0"
      }`}
    >
      <nav
        className={`mx-auto transition-all duration-500 ${
          isScrolled || isMobileMenuOpen
            ? "bg-stone-800 text-white  backdrop-blur-xl border border-foreground/10 rounded-2xl shadow-lg max-w-[1200px]"
            : `${solid ? "bg-white" : "bg-transparent"} max-w-[1400px]`
        }`}
      >
        <div
          className={`flex items-center justify-between transition-all duration-500 px-6 lg:px-8 ${
            isScrolled ? "h-14" : "h-20"
          }`}
        >
          {/* Logo */}
          <Link href={pathname === "/" ? "#" : "/"} className="flex items-center gap-2 group">
            <span
              className={`font-display tracking-tight transition-all duration-500 ${isScrolled ? "text-xl" : "text-2xl"}`}
            >
              H2A{" "}
            </span>
            <span
              className={` font-mono transition-all duration-500 ${isScrolled ? "text-[10px] mt-0.5 text-white" : "text-xs mt-1 text-muted-foreground"}`}
            >
              Group
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden xl:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={homeHref(link.href)}
                className={`text-sm transition-colors duration-300 relative group ${isScrolled ? "text-white hover:font-semibold" : "text-foreground/70 hover:text-foreground"}`}
              >
                {link.name}
                <span
                  className={`absolute -bottom-1 block  left-0 w-0 h-px  ${isScrolled ? "bg-white" : "bg-foreground"} transition-all duration-300 group-hover:w-full`}
                />
              </Link>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden xl:flex items-center gap-4">
            <Link href={homeHref("#contact")} passHref>
              <Button
                size="sm"
                className={`bg-blue-700 cursor-pointer hover:bg-foreground/90 text-background rounded-full transition-all duration-500 ${isScrolled ? "px-4 h-8 text-xs" : "px-6"}`}
              >
                Contact
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="xl:hidden p-2"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6 text-black" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Menu - Full Screen Overlay */}
      <div
        className={`xl:hidden fixed inset-0 bg-background z-40 transition-all duration-500 ${
          isMobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        style={{ top: 0 }}
      >
        <div className="flex flex-col h-full px-8 pt-28 pb-8">
          {/* Navigation Links */}
          <div className="flex-1 flex flex-col justify-center gap-8">
            {navLinks.map((link, i) => (
              <a
                key={link.name}
                href={homeHref(link.href)}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`text-2xl font-display text-foreground hover:text-muted-foreground transition-all duration-500 ${
                  isMobileMenuOpen
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
                style={{
                  transitionDelay: isMobileMenuOpen ? `${i * 75}ms` : "0ms",
                }}
              >
                {link.name}
              </a>
            ))}
          </div>

          {/* Bottom CTAs */}
          <div
            className={`flex gap-4 pt-8 border-t border-foreground/10 transition-all duration-500 ${
              isMobileMenuOpen
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
            style={{ transitionDelay: isMobileMenuOpen ? "300ms" : "0ms" }}
          >
            <Link href={homeHref("#contact")} passHref>
              <Button
                size="sm"
                className={`bg-blue-700 cursor-pointer hover:bg-foreground/90 text-background rounded-full w-52 transition-all duration-500 rounded-full h-14`}
              >
                Contact
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
