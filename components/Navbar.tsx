"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);

  // Al hacer scroll la barra se vuelve "vidrio" con desenfoque y sombra
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled ? "bg-white/75 backdrop-blur-xl shadow-[0_8px_30px_-12px_rgba(43,89,255,.25)] py-0" : "bg-transparent py-2"
      }`}
    >
      <nav className="max-w-[1440px] mx-auto flex justify-between items-center sm:px-16 px-6 py-4">
        <Link href="/" className="flex justify-center items-center transition-transform hover:scale-105 active:scale-95">
          <Image src="/logo.svg" alt="Car Hub Logo" width={118} height={18} className="object-contain" priority />
        </Link>

        <div className="flex items-center gap-2">
          <a href="#discover" className="hidden sm:inline-flex nav-link">
            Catálogo
          </a>
          <button type="button" className="btn-nav group">
            <svg className="w-4 h-4 transition-transform group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0116 0" strokeLinecap="round" />
            </svg>
            Iniciar sesión
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
