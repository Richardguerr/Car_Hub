"use client";

import { useCallback, useEffect, useState } from "react";
import { Dialog } from "@headlessui/react";
import { CarProps } from "@/types";
import { CarPhoto, fetchCarPhotos } from "@/utils";

interface CarGalleryProps {
  car: CarProps;
}

type Status = "loading" | "ready" | "empty" | "error";

const CarGallery = ({ car }: CarGalleryProps) => {
  const [photos, setPhotos] = useState<CarPhoto[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [mainLoaded, setMainLoaded] = useState(false);
  const [fullLoaded, setFullLoaded] = useState(false);

  useEffect(() => {
    setMainLoaded(false);
    setFullLoaded(false);
  }, [active, photos]);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setActive(0);
    fetchCarPhotos(car)
      .then((result) => {
        if (cancelled) return;
        setPhotos(result);
        setStatus(result.length ? "ready" : "empty");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [car.make, car.model, car.year]);

  const go = useCallback(
    (delta: number) => setActive((i) => (i + delta + photos.length) % photos.length),
    [photos.length]
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, go]);

  if (status === "loading") {
    return (
      <div className="flex flex-col gap-3 animate-pulse">
        <div className="w-full aspect-[16/10] rounded-xl bg-primary-blue-100" />
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-primary-blue-100" />
          ))}
        </div>
      </div>
    );
  }

  if (status !== "ready") {
    return (
      <div className="w-full aspect-[16/10] rounded-xl bg-primary-blue-100 flex-center flex-col gap-2 text-center p-6">
        <p className="font-semibold text-black-100">
          {status === "error" ? "No pudimos cargar las fotos." : "No encontramos fotos reales de este modelo."}
        </p>
        <p className="text-sm text-grey">Prueba la pestaña “Vista 3D” para explorar el carro.</p>
      </div>
    );
  }

  const current = photos[active];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-black group/gallery">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={current.id}
          src={current.thumbUrl}
          alt={current.title}
          className={`w-full h-full object-cover cursor-zoom-in transition-opacity duration-300 ${mainLoaded ? "opacity-100" : "opacity-0"}`}
          onLoad={() => setMainLoaded(true)}
          onClick={() => setLightbox(true)}
        />
        {!mainLoaded && <Spinner />}
        <GalleryArrows onPrev={() => go(-1)} onNext={() => go(1)} />
        <span className="absolute top-3 left-3 text-xs font-semibold bg-black/60 text-white px-2 py-1 rounded-full">
          {active + 1} / {photos.length}
        </span>
        <Attribution photo={current} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
        {photos.map((photo, i) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActive(i)}
            className={`relative shrink-0 w-20 h-16 rounded-lg overflow-hidden snap-start transition ring-offset-2 ${
              i === active ? "ring-2 ring-primary-blue" : "opacity-70 hover:opacity-100"
            }`}
            aria-label={`Ver foto ${i + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.thumbUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>

      {/* Diálogo anidado: Headless UI gestiona Escape/foco sin cerrar el modal padre */}
      <Dialog open={lightbox} onClose={() => setLightbox(false)} className="relative z-[110]">
        <Dialog.Panel
          className="fixed inset-0 bg-black flex-center"
          onClick={(e: React.MouseEvent) => e.target === e.currentTarget && setLightbox(false)}
        >
          <Dialog.Title className="sr-only">{current.title}</Dialog.Title>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="relative flex-center">
            {/* Se muestra la versión mediana al instante y se cambia por la original al cargar */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.thumbUrl} alt={current.title} className={`max-w-[95vw] max-h-[80vh] object-contain ${fullLoaded ? "invisible" : ""}`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={current.fullUrl}
              src={current.fullUrl}
              alt=""
              onLoad={() => setFullLoaded(true)}
              className={`absolute inset-0 m-auto max-w-[95vw] max-h-[80vh] object-contain ${fullLoaded ? "" : "invisible"}`}
            />
          </div>
          <GalleryArrows onPrev={() => go(-1)} onNext={() => go(1)} alwaysVisible />
          <button
            type="button"
            className="absolute top-4 right-4 text-white text-3xl leading-none w-10 h-10 rounded-full bg-white/10 hover:bg-white/20"
            onClick={() => setLightbox(false)}
            aria-label="Cerrar"
          >
            ×
          </button>
          <div className="absolute bottom-4 inset-x-0 text-center text-white/80 text-sm px-4">
            <p className="font-semibold text-white">{current.title}</p>
            <p>
              {current.author} · {current.license} ·{" "}
              <a href={current.pageUrl} target="_blank" rel="noreferrer" className="underline">
                Wikimedia Commons
              </a>
            </p>
          </div>
        </Dialog.Panel>
      </Dialog>
    </div>
  );
};

const Spinner = () => (
  <div className="absolute inset-0 flex-center">
    <div className="w-10 h-10 rounded-full border-4 border-white/20 border-t-white animate-spin" />
  </div>
);

const GalleryArrows = ({
  onPrev,
  onNext,
  alwaysVisible,
}: {
  onPrev: () => void;
  onNext: () => void;
  alwaysVisible?: boolean;
}) => {
  const base = `absolute top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-black-100 text-xl font-bold flex-center shadow transition ${
    alwaysVisible ? "" : "opacity-0 group-hover/gallery:opacity-100"
  }`;
  return (
    <>
      <button type="button" className={`${base} left-3`} onClick={onPrev} aria-label="Anterior">
        ‹
      </button>
      <button type="button" className={`${base} right-3`} onClick={onNext} aria-label="Siguiente">
        ›
      </button>
    </>
  );
};

const Attribution = ({ photo }: { photo: CarPhoto }) => (
  <a
    href={photo.pageUrl}
    target="_blank"
    rel="noreferrer"
    className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent text-white text-[11px] px-3 pt-6 pb-2 truncate"
    title={`${photo.title} — ${photo.author} (${photo.license})`}
  >
    📷 {photo.author} · {photo.license}
  </a>
);

export default CarGallery;
