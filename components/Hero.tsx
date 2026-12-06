"use client";

import dynamic from "next/dynamic";

// three.js solo en el navegador; mientras carga se muestra la imagen original
const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => (
    <div className="relative w-full h-full flex-center flex-col gap-3 text-white/80 text-sm">
      <span className="w-8 h-8 rounded-full border-[3px] border-white/25 border-t-white animate-spin" />
      Cargando escena 3D…
    </div>
  ),
});

const STATS = [
  { value: "40+", label: "marcas" },
  { value: "EPA", label: "datos oficiales" },
  { value: "3D", label: "vista interactiva" },
];

const Hero = () => {
  const scrollToCatalog = () => document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });

  return (
    <section className="hero">
      {/* Manchas de color animadas al fondo */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full bg-primary-blue/25 blur-3xl animate-blob" />
        <div className="absolute top-1/3 -left-40 w-[420px] h-[420px] rounded-full bg-secondary-orange/20 blur-3xl animate-blob [animation-delay:-5s]" />
        <div className="absolute bottom-0 right-1/3 w-[360px] h-[360px] rounded-full bg-sky-300/25 blur-3xl animate-blob [animation-delay:-9s]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(43,89,255,.12)_1px,transparent_0)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>

      <div className="flex-1 pt-32 xl:pt-40 padding-x flex flex-col items-start">
        <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-primary-blue/20 bg-white/70 backdrop-blur px-3 py-1.5 text-xs font-semibold text-primary-blue shadow-sm">
          <span className="relative flex w-2 h-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-primary-blue opacity-75 animate-ping" />
            <span className="relative inline-flex w-2 h-2 rounded-full bg-primary-blue" />
          </span>
          Nuevo: fotos reales y vista 3D
        </span>

        <h1 className="hero__title animate-fade-up [animation-delay:120ms]">
          Encuentra, reserva o renta un carro{" "}
          <span className="text-gradient">fácil y rápido</span>
        </h1>

        <p className="hero__subtitle animate-fade-up [animation-delay:240ms]">
          Explora cientos de modelos con datos oficiales, galerías de fotos reales y una vista 3D para conocerlos antes de rentar.
        </p>

        <div className="mt-10 flex flex-wrap gap-3 animate-fade-up [animation-delay:360ms]">
          <button type="button" onClick={scrollToCatalog} className="btn-primary group">
            Explorar catálogo
            <svg className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => document.getElementById("hero-3d")?.scrollIntoView({ behavior: "smooth", block: "center" })}
            className="btn-ghost group"
          >
            <svg className="w-4 h-4 transition-transform duration-500 group-hover:rotate-[360deg]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5" strokeLinejoin="round" />
            </svg>
            Gira el carro
          </button>
        </div>

        <dl className="mt-12 grid grid-cols-3 gap-6 sm:gap-10 animate-fade-up [animation-delay:480ms]">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col">
              <dt className="order-2 text-xs sm:text-sm text-grey">{stat.label}</dt>
              <dd className="order-1 text-2xl sm:text-3xl font-extrabold text-black-100">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div id="hero-3d" className="hero__image-container animate-fade-up [animation-delay:200ms]">
        <div className="hero__image">
          <HeroScene />
        </div>
      </div>
    </section>
  );
};

export default Hero;
