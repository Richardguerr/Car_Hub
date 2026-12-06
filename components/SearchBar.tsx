"use client";
import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { manufacturers } from "@/constants";
import SearchManufacturer from "./SearchManufacturer";
import { useCatalog } from "./CatalogProvider";

const SearchBar = () => {
  const searchParams = useSearchParams();
  const { navigate, loadingKind } = useCatalog();

  // Precarga lo que ya está en la URL (la API usa minúsculas; se muestra el nombre bonito)
  const initialMake = searchParams.get("manufacturer") ?? "";
  const [manufacturer, setManufacturer] = useState(
    manufacturers.find((m) => m.toLowerCase() === initialMake.toLowerCase()) ?? initialMake
  );
  const [model, setModel] = useState(searchParams.get("model") ?? "");
  const [shake, setShake] = useState(false);

  const searching = loadingKind === "filter";
  const hasFilters = Boolean(searchParams.get("manufacturer") || searchParams.get("model"));

  const go = (make: string, mdl: string) => {
    const params = new URLSearchParams(window.location.search);
    make ? params.set("manufacturer", make.toLowerCase()) : params.delete("manufacturer");
    mdl ? params.set("model", mdl.toLowerCase()) : params.delete("model");
    params.delete("limit");
    navigate(`${window.location.pathname}?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!manufacturer && !model) {
      // Microinteracción en lugar de alert(): la barra "niega con la cabeza"
      setShake(true);
      return;
    }
    go(manufacturer, model.trim());
  };

  const clear = () => {
    setManufacturer("");
    setModel("");
    go("", "");
  };

  return (
    <form
      className={`searchbar ${shake ? "animate-shake" : ""}`}
      onSubmit={handleSearch}
      onAnimationEnd={() => setShake(false)}
    >
      <SearchManufacturer manufacturer={manufacturer} setManufacturer={setManufacturer} />

      <span className="hidden sm:block w-px h-7 bg-black/10" aria-hidden />

      <div className="searchbar__item">
        <svg className="absolute left-4 w-5 h-5 text-primary-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 7h16M4 12h10M4 17h7" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          name="model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="Modelo (ej. Corolla)"
          className="searchbar__input"
        />
      </div>

      <div className="flex items-center gap-1 max-sm:w-full">
        {hasFilters && (
          <button
            type="button"
            onClick={clear}
            className="px-3 h-11 rounded-full text-sm font-semibold text-grey hover:text-black-100 hover:bg-black/5 transition max-sm:flex-1"
          >
            Limpiar
          </button>
        )}
        <button
          type="submit"
          disabled={searching}
          className="group h-11 px-5 rounded-full bg-primary-blue text-white font-semibold text-sm flex-center gap-2 shadow-lg shadow-primary-blue/30 transition-all hover:shadow-primary-blue/50 hover:brightness-110 active:scale-95 disabled:cursor-wait max-sm:flex-1"
          aria-label="Buscar"
        >
          {searching ? (
            <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : (
            <svg className="w-4 h-4 transition-transform group-hover:scale-110 group-hover:-rotate-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          )}
          <span>Buscar</span>
        </button>
      </div>
    </form>
  );
};

export default SearchBar;
