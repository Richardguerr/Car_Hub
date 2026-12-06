import { CarProps, FilterProps } from "@/types";

/**
 * API oficial de fueleconomy.gov (Departamento de Energía de EE. UU. / EPA).
 * Gratuita, sin API key. Docs: https://www.fueleconomy.gov/feg/ws/
 *
 * No tiene búsqueda libre, así que el catálogo se arma con sus menús:
 * año -> marcas -> modelos -> opciones (motor/transmisión) -> ficha del vehículo.
 * Las respuestas se cachean 24 h con la caché de fetch de Next.js.
 */
const BASE = "https://www.fueleconomy.gov/ws/rest";

const FEATURED_MAKES = [
  "Toyota", "Honda", "Ford", "Chevrolet", "Tesla", "BMW", "Mazda", "Hyundai",
  "Kia", "Audi", "Mercedes-Benz", "Subaru", "Nissan", "Jeep", "Volkswagen", "Porsche",
];
const EV_MAKES = [
  "Tesla", "Hyundai", "Kia", "Rivian", "Polestar", "Lucid", "Chevrolet", "Ford",
  "BMW", "Nissan", "Volvo", "Audi",
];

const MAX_ATTEMPTS_PER_MAKE = 16;
const BATCH_SIZE = 6;

interface MenuItem {
  text: string;
  value: string;
}

async function getJson(path: string): Promise<any> {
  const response = await fetch(`${BASE}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 86400 },
  });
  if (!response.ok) throw new Error(`fueleconomy.gov respondió ${response.status}`);
  const text = await response.text();
  // Sin resultados la API devuelve "null"
  return text && text !== "null" ? JSON.parse(text) : null;
}

async function menu(path: string): Promise<MenuItem[]> {
  const items = (await getJson(path))?.menuItem;
  if (!items) return [];
  // Con un único resultado la API devuelve un objeto en lugar de un arreglo
  return Array.isArray(items) ? items : [items];
}

const q = encodeURIComponent;

/** "Model 3 Long Range AWD" -> "model 3", "Camry AWD LE/SE" -> "camry", "Ioniq 5" -> "ioniq 5" */
function modelFamily(model: string) {
  const [first, second] = model.toLowerCase().split(" ");
  return second && /^(\d+|[a-z])$/.test(second) ? `${first} ${second}` : first;
}

function mapDrive(drive = "") {
  const d = drive.toLowerCase();
  if (d.includes("front")) return "fwd";
  if (d.includes("rear")) return "rwd";
  if (d.includes("4-wheel")) return "4wd";
  if (d.includes("all-wheel")) return "awd";
  return d || "—";
}

function toCar(v: any): CarProps {
  return {
    make: v.make,
    model: v.model,
    year: Number(v.year),
    class: String(v.VClass ?? "").toLowerCase(),
    cylinders: Number(v.cylinders) || 0,
    displacement: Number(v.displ) || 0,
    drive: mapDrive(v.drive),
    fuel_type: v.atvType === "EV" ? "electricity" : "gas",
    transmission: /^auto/i.test(v.trany ?? "") ? "a" : "m",
    city_mpg: Number(v.city08),
    highway_mpg: Number(v.highway08),
    combination_mpg: Number(v.comb08),
  };
}

/** Elige la opción de motor que encaja con el filtro de combustible (los eléctricos no tienen "cyl"). */
function pickOption(options: MenuItem[], fuel: string) {
  if (fuel === "electricity") return options.find((o) => !/cyl/i.test(o.text));
  if (fuel === "gas") return options.find((o) => /cyl/i.test(o.text));
  return options[0];
}

/** Compara ignorando mayúsculas, espacios y guiones: "f-150" == "F150" */
const loose = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

async function carsForMake(make: string, year: number, model: string, fuel: string, quota: number) {
  let models = (await menu(`/vehicle/menu/model?year=${year}&make=${q(make)}`))
    .map((m) => m.value)
    .filter((m) => !model || loose(m).includes(loose(model)));

  // Buscando un modelo concreto se muestran todas sus versiones (2WD, 4WD, Lightning…);
  // en el catálogo general, una por familia para que haya variedad.
  const onePerFamily = !model;
  const seenFamilies = new Set<string>();
  // Con filtro de combustible se dejan 2 versiones por familia por si solo una encaja.
  if (onePerFamily) {
    const perFamily = new Map<string, number>();
    const maxPerFamily = fuel ? 2 : 1;
    models = models.filter((m) => {
      const family = modelFamily(m);
      const count = perFamily.get(family) ?? 0;
      perFamily.set(family, count + 1);
      return count < maxPerFamily;
    });
  }

  const cars: CarProps[] = [];
  const candidates = models.slice(0, fuel ? MAX_ATTEMPTS_PER_MAKE : quota + 4);

  for (let i = 0; i < candidates.length && cars.length < quota; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE).filter((m) => !(onePerFamily && seenFamilies.has(modelFamily(m))));
    const results = await Promise.all(
      batch.map(async (m) => {
        const options = await menu(`/vehicle/menu/options?year=${year}&make=${q(make)}&model=${q(m)}`);
        const option = pickOption(options, fuel);
        return option ? toCar(await getJson(`/vehicle/${option.value}`)) : null;
      })
    );
    for (const car of results) {
      if (!car || cars.length >= quota) continue;
      const family = modelFamily(car.model);
      if (onePerFamily && seenFamilies.has(family)) continue;
      seenFamilies.add(family);
      cars.push(car);
    }
  }
  return cars;
}

export async function fetchFuelEconomyCars({ manufacturer, year, model, fuel, limit }: FilterProps): Promise<CarProps[]> {
  const max = Number(limit) || 10;
  const fuelType = String(fuel ?? "").toLowerCase();
  const targetYear = Number(year) || new Date().getFullYear() - 1;

  const availableMakes = (await menu(`/vehicle/menu/make?year=${targetYear}`)).map((m) => m.value);

  let makes: string[];
  if (manufacturer) {
    const match = availableMakes.find((m) => m.toLowerCase() === manufacturer.toLowerCase());
    makes = match ? [match] : [];
  } else {
    makes = (fuelType === "electricity" ? EV_MAKES : FEATURED_MAKES).filter((m) => availableMakes.includes(m));
  }
  if (!makes.length) return [];

  // Reparte el límite entre marcas para que el catálogo sea variado
  const quota = Math.ceil(max / makes.length);
  makes = makes.slice(0, Math.ceil(max / quota) + (fuelType ? 2 : 0));

  const perMake = await Promise.all(makes.map((make) => carsForMake(make, targetYear, model, fuelType, quota)));

  // Intercala: un carro de cada marca por turno
  const cars: CarProps[] = [];
  for (let round = 0; cars.length < max && perMake.some((list) => list[round]); round++) {
    for (const list of perMake) if (list[round] && cars.length < max) cars.push(list[round]);
  }
  return cars;
}
