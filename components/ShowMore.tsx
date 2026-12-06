"use client";
import { ShowMoreProps } from "@/types";
import { updateSearchParams } from "@/utils";
import { useCatalog } from "./CatalogProvider";

const ShowMore = ({ pageNumber, isNext }: ShowMoreProps) => {
  const { navigate, loadingKind } = useCatalog();
  const loading = loadingKind === "more";

  const handleNavigation = () => {
    const newLimit = (pageNumber + 1) * 10;
    navigate(updateSearchParams("limit", String(newLimit)), "more");
  };

  if (isNext) {
    return (
      <p className="w-full text-center mt-12 text-sm text-grey">
        Has visto todos los resultados ✨
      </p>
    );
  }

  return (
    <div className="w-full flex-center mt-12">
      <button
        type="button"
        onClick={handleNavigation}
        disabled={loading}
        className="group relative overflow-hidden rounded-full bg-black-100 text-white font-semibold px-8 py-4 min-w-[210px] flex-center gap-3 shadow-lg shadow-black/10 transition-all duration-300 hover:shadow-primary-blue/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[.98] disabled:cursor-wait"
      >
        <span className="absolute inset-0 bg-primary-blue translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
        {loading ? (
          <>
            <span className="relative w-5 h-5 rounded-full border-[3px] border-white/30 border-t-white animate-spin" />
            <span className="relative">Cargando…</span>
          </>
        ) : (
          <>
            <span className="relative">Mostrar más</span>
            <svg className="relative w-4 h-4 transition-transform duration-300 group-hover:translate-y-0.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </>
        )}
      </button>
    </div>
  );
};

export default ShowMore;
