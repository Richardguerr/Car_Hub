import { CarCard, Hero, SearchBar, CustomFilter, ShowMore } from "@/components";
import CatalogProvider from "@/components/CatalogProvider";
import CarsGrid from "@/components/CarsGrid";
import Reveal from "@/components/Reveal";
import BrandMarquee from "@/components/BrandMarquee";
import { fuels, yearsOfProduction } from "@/constants";
import { HomeProps } from "@/types";
import { fetchCars } from "@/utils";

export default async function Home({ searchParams }: HomeProps) {
  const limit = Number(searchParams.limit) || 10;
  const allCars = await fetchCars({
    manufacturer: searchParams.manufacturer || "",
    year: searchParams.year || "",
    fuel: searchParams.fuel || "",
    limit,
    model: searchParams.model || "",
  });

  const isDataEmpty = allCars.length < 1;

  return (
    <main className="overflow-hidden">
      <Hero />
      <BrandMarquee />

      <CatalogProvider>
        <section className="mt-16 padding-x padding-y max-width scroll-mt-20" id="discover">
          <Reveal className="home__text-container">
            <span className="text-xs font-bold uppercase tracking-[.2em] text-primary-blue">Catálogo</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Encuentra tu próximo carro</h2>
            <p className="text-grey max-w-xl">Filtra por marca, modelo, combustible o año. Pasa el mouse sobre las tarjetas y ábrelas para ver fotos reales y el modelo en 3D.</p>
          </Reveal>

          <Reveal delay={120} className="home__filters">
            <SearchBar />
            <div className="home__filter-container">
              <CustomFilter title="fuel" options={fuels} />
              <CustomFilter title="year" options={yearsOfProduction} />
            </div>
          </Reveal>

          {!isDataEmpty ? (
            <>
              <CarsGrid>
                {allCars.map((car, i) => (
                  <CarCard key={`${car.make}-${car.model}-${car.year}-${i}`} car={car} index={i} />
                ))}
              </CarsGrid>
              <ShowMore pageNumber={limit / 10} isNext={limit > allCars.length} />
            </>
          ) : (
            <div className="home__error-container animate-fade-up">
              <div className="w-20 h-20 rounded-full bg-primary-blue-100 flex-center text-4xl animate-bounce">🔍</div>
              <h2 className="text-black-100 text-2xl font-extrabold">Sin resultados</h2>
              <p className="text-grey text-center max-w-md">No encontramos carros con esos filtros. Prueba con otra marca, modelo o año.</p>
            </div>
          )}
        </section>
      </CatalogProvider>
    </main>
  );
}
