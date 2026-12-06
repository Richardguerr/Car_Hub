"use client";

import { useRef, useState } from "react";
import { CarProps } from "@/types";
import { calculateCarRent } from "@/utils";
import { BODY_LABELS, bodyTypeFromClass } from "@/utils/bodyType";
import CarDetails from "./CarDetails";

interface CarCardProps {
  car: CarProps;
  index?: number;
}

const formatCOP = (value: string) => new Intl.NumberFormat("es-CO").format(Number(value));

const CarCard = ({ car, index = 0 }: CarCardProps) => {
  const { city_mpg, year, make, model, transmission, drive, fuel_type } = car;
  const carRent = calculateCarRent(city_mpg, year);
  const isEV = fuel_type === "electricity";
  const bodyLabel = BODY_LABELS[bodyTypeFromClass(car.class, make, model)];

  const [isOpen, setIsOpen] = useState(false);
  const [initialTab, setInitialTab] = useState(0);
  const cardRef = useRef<HTMLElement>(null);

  // Inclinación 3D que sigue al cursor (variables CSS: sin re-render en cada movimiento)
  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
    el.style.setProperty("--gx", `${x * 100}%`);
    el.style.setProperty("--gy", `${y * 100}%`);
  };
  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const open = (tab: number) => {
    setInitialTab(tab);
    setIsOpen(true);
  };

  const specs = [
    {
      label: transmission === "a" ? "Automático" : "Manual",
      icon: <path d="M6 4v16M12 4v16M18 4v8H6" strokeLinecap="round" strokeLinejoin="round" />,
    },
    {
      label: drive?.toUpperCase() ?? "—",
      icon: (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 4v5.5M12 14.5V20M4 12h5.5M14.5 12H20" />
        </>
      ),
    },
    {
      label: `${city_mpg ?? "—"} ${isEV ? "MPGe" : "MPG"}`,
      icon: isEV ? (
        <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" strokeLinejoin="round" />
      ) : (
        <path d="M4 20V6a2 2 0 012-2h6a2 2 0 012 2v14M3 20h12M14 10h2a2 2 0 012 2v4a1.5 1.5 0 003 0V9l-3-3M7 8h4" strokeLinecap="round" strokeLinejoin="round" />
      ),
    },
  ];

  return (
    <div className="animate-card-in [perspective:1000px]" style={{ animationDelay: `${(index % 10) * 70}ms` }}>
      <article
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className="car-card group"
      >
        {/* Brillo que sigue al cursor */}
        <div className="car-card__glare" aria-hidden />

        <div className="car-card__media">
          {car.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={car.image}
              alt={`${make} ${model}`}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          ) : (
            <div className="w-full h-full flex-center flex-col gap-2 text-grey text-sm bg-gradient-to-br from-primary-blue-100 to-white">
              <svg className="w-12 h-12 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M5 13l1.5-4.5A2 2 0 018.4 7h7.2a2 2 0 011.9 1.5L19 13M5 13h14v4H5v-4zM7 17v2M17 17v2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Sin foto disponible
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />

          <div className="absolute top-3 inset-x-3 flex justify-between items-start [transform:translateZ(40px)]">
            <span className="car-card__chip">{bodyLabel}</span>
            {isEV ? (
              <span className="car-card__chip !bg-emerald-400/90 !text-emerald-950 flex items-center gap-1">
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>
                Eléctrico
              </span>
            ) : (
              <span className="car-card__chip">{year}</span>
            )}
          </div>

          <div className="absolute bottom-3 left-3 car-card__price [transform:translateZ(50px)]">
            <span className="text-[10px] font-semibold opacity-80">COP</span>
            <span className="text-xl font-extrabold tracking-tight">${formatCOP(carRent)}</span>
            <span className="text-[11px] opacity-80">/día</span>
          </div>

          {/* Acceso rápido a la vista 3D */}
          <button
            type="button"
            onClick={() => open(1)}
            className="absolute bottom-3 right-3 car-card__chip !py-1.5 flex items-center gap-1.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:none)]:translate-y-0 transition-all duration-300 hover:!bg-white hover:!text-primary-blue [transform:translateZ(50px)]"
            aria-label={`Ver ${make} ${model} en 3D`}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5" strokeLinejoin="round" />
            </svg>
            3D
          </button>
        </div>

        <div className="px-2 pt-4 pb-1 flex flex-col gap-3 [transform:translateZ(20px)]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.18em] text-primary-blue">{make}</p>
            <h2 className="car-card__content-title line-clamp-1" title={model}>
              {model}
            </h2>
          </div>

          <ul className="flex flex-wrap gap-2">
            {specs.map((spec) => (
              <li key={spec.label} className="car-card__spec">
                <svg className="w-4 h-4 text-primary-blue shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  {spec.icon}
                </svg>
                <span className="truncate">{spec.label}</span>
              </li>
            ))}
          </ul>

          <button type="button" onClick={() => open(0)} className="car-card__cta">
            <span className="absolute inset-0 bg-primary-blue translate-x-[-101%] group-hover:translate-x-0 transition-transform duration-500 ease-out" />
            <span className="relative">Ver detalles</span>
            <span className="relative w-7 h-7 rounded-full bg-white/15 flex-center transition-transform duration-300 group-hover:translate-x-1">
              <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        </div>
      </article>

      <CarDetails isOpen={isOpen} closeModal={() => setIsOpen(false)} car={car} initialTab={initialTab} />
    </div>
  );
};

export default CarCard;
