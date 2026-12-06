"use client";

import { createContext, useCallback, useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type LoadingKind = "filter" | "more" | null;

interface CatalogContextValue {
  isPending: boolean;
  /** Qué disparó la carga: un filtro/búsqueda (reemplaza resultados) o "mostrar más" (añade). */
  loadingKind: LoadingKind;
  navigate: (url: string, kind?: Exclude<LoadingKind, null>) => void;
}

const CatalogContext = createContext<CatalogContextValue>({
  isPending: false,
  loadingKind: null,
  navigate: () => {},
});

export const useCatalog = () => useContext(CatalogContext);

/**
 * Envuelve el catálogo: todas las navegaciones (filtros, búsqueda, "mostrar más")
 * pasan por la misma transición, así la cuadrícula sabe cuándo está cargando.
 */
const CatalogProvider = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [kind, setKind] = useState<LoadingKind>(null);

  const navigate = useCallback(
    (url: string, nextKind: Exclude<LoadingKind, null> = "filter") => {
      setKind(nextKind);
      startTransition(() => router.push(url, { scroll: false }));
    },
    [router]
  );

  return (
    <CatalogContext.Provider value={{ isPending, loadingKind: isPending ? kind : null, navigate }}>
      {/* Barra de progreso superior */}
      <div
        aria-hidden
        className={`fixed top-0 inset-x-0 z-[60] h-1 overflow-hidden transition-opacity duration-300 ${isPending ? "opacity-100" : "opacity-0"}`}
      >
        <div className="h-full w-full bg-gradient-to-r from-transparent via-primary-blue to-transparent animate-progress" />
      </div>
      {children}
    </CatalogContext.Provider>
  );
};

export default CatalogProvider;
