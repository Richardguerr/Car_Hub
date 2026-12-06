"use client";

import { useCatalog } from "./CatalogProvider";

export const CarCardSkeleton = ({ index = 0 }: { index?: number }) => (
  <div
    className="rounded-[28px] bg-white p-3 shadow-[0_2px_20px_-8px_rgba(43,89,255,.15)] animate-fade-up"
    style={{ animationDelay: `${index * 60}ms` }}
    aria-hidden
  >
    <div className="h-52 rounded-[22px] skeleton" />
    <div className="p-3 flex flex-col gap-3">
      <div className="h-3 w-16 rounded-full skeleton" />
      <div className="h-5 w-3/4 rounded-full skeleton" />
      <div className="flex gap-2 mt-1">
        <div className="h-8 flex-1 rounded-xl skeleton" />
        <div className="h-8 flex-1 rounded-xl skeleton" />
        <div className="h-8 flex-1 rounded-xl skeleton" />
      </div>
      <div className="h-11 rounded-full skeleton mt-1" />
    </div>
  </div>
);

/** Cuadrícula de carros con estados de carga: atenúa al filtrar y añade esqueletos al cargar más. */
const CarsGrid = ({ children }: { children: React.ReactNode }) => {
  const { loadingKind } = useCatalog();
  const filtering = loadingKind === "filter";

  return (
    <div className="relative">
      <div
        className={`home__cars-wrapper transition-all duration-300 ${filtering ? "opacity-40 blur-[2px] pointer-events-none" : ""}`}
        aria-busy={loadingKind !== null}
      >
        {children}
        {loadingKind === "more" && Array.from({ length: 6 }).map((_, i) => <CarCardSkeleton key={i} index={i} />)}
      </div>

      {filtering && (
        <div className="absolute inset-x-0 top-24 flex justify-center pointer-events-none">
          <div className="flex items-center gap-3 rounded-full bg-white/90 backdrop-blur px-5 py-3 shadow-xl animate-pop-in">
            <span className="w-5 h-5 rounded-full border-[3px] border-primary-blue/20 border-t-primary-blue animate-spin" />
            <span className="text-sm font-semibold text-black-100">Buscando carros…</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CarsGrid;
