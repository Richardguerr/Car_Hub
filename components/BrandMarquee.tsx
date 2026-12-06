import { manufacturers } from "@/constants";

/** Cinta infinita con las marcas disponibles (se pausa al pasar el mouse). */
const BrandMarquee = () => {
  const brands = [...manufacturers, ...manufacturers];
  return (
    <div className="relative mt-16 xl:mt-0 py-6 border-y border-black/5 overflow-hidden group [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max gap-12 animate-marquee group-hover:[animation-play-state:paused]">
        {brands.map((brand, i) => (
          <span
            key={`${brand}-${i}`}
            className="text-lg font-extrabold uppercase tracking-widest text-black-100/25 hover:text-primary-blue transition-colors duration-300 whitespace-nowrap"
          >
            {brand}
          </span>
        ))}
      </div>
    </div>
  );
};

export default BrandMarquee;
