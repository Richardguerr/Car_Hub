import { CarProps, FilterProps } from "@/types";
import { localCars } from "@/constants/cars";
import { fetchFuelEconomyCars } from "./fueleconomy";

function matchesFilters(car: CarProps, { manufacturer, year, model, fuel }: FilterProps) {
    const norm = (v: unknown) => String(v ?? "").toLowerCase().trim();
    if (manufacturer && norm(car.make) !== norm(manufacturer)) return false;
    if (model && !norm(car.model).includes(norm(model))) return false;
    if (year && Number(car.year) !== Number(year)) return false;
    if (fuel && norm(car.fuel_type) !== norm(fuel)) return false;
    return true;
}

/**
 * Datos en vivo de fueleconomy.gov (gratis, sin API key).
 * Si la API no responde, se usa el catálogo local como respaldo.
 */
export async function fetchCars(filters: FilterProps): Promise<CarProps[]> {
    let cars: CarProps[] = [];
    try {
        cars = await fetchFuelEconomyCars(filters);
    } catch (error) {
        console.error("Error consultando fueleconomy.gov; usando catálogo local", error);
    }
    if (!cars.length) {
        cars = localCars.filter((car) => matchesFilters(car, filters)).slice(0, Number(filters.limit) || 10);
    }
    return withPhotos(cars);
}

const WIKI_HEADERS = { "User-Agent": "CarHub/1.0 (catalogo de carros)" };

/** Títulos probables del artículo de Wikipedia: "Toyota 4Runner", "Tesla Model 3", "Nissan Ariya"… */
function wikipediaTitles(car: CarProps): string[] {
    const tokens = car.model.split(" ");
    const family = tokens[1] && /^(\d+|[A-Za-z])$/.test(tokens[1]) ? `${tokens[0]} ${tokens[1]}` : tokens[0];
    const capitalize = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    const make = car.make.split(" ").map((w) => (w.length > 3 && w === w.toLowerCase() ? capitalize(w) : w)).join(" ");
    const titles = [`${make} ${family}`, `${capitalize(make)} ${family.split(" ").map(capitalize).join(" ")}`];
    // Nomenclaturas numéricas: BMW "740i" -> "BMW 7 Series", Mercedes "C300" -> "Mercedes-Benz C-Class"
    const bmw = /^bmw$/i.test(car.make) && car.model.match(/^(\d)\d\d/);
    if (bmw) titles.push(`BMW ${bmw[1]} Series`);
    const benz = /^mercedes/i.test(car.make) && car.model.match(/^([A-Z]{1,3})\s?\d{2,3}/i);
    if (benz) titles.push(`Mercedes-Benz ${benz[1].toUpperCase()}-Class`);
    return titles.filter((t, i) => titles.indexOf(t) === i);
}

/**
 * Foto principal de cada carro con UNA sola petición: la imagen del artículo de
 * Wikipedia de cada modelo (admite 50 títulos a la vez). Así no se satura la API.
 */
async function wikipediaLeadImages(cars: CarProps[]): Promise<(string | undefined)[]> {
    const candidates = cars.map(wikipediaTitles);
    const allTitles = Array.from(new Set(candidates.flat())).slice(0, 50);
    const params = new URLSearchParams({
        action: "query",
        format: "json",
        prop: "pageimages",
        piprop: "thumbnail",
        pithumbsize: "640",
        redirects: "1",
        titles: allTitles.join("|"),
    });
    const response = await fetchWithRetry(`https://en.wikipedia.org/w/api.php?${params}`, {
        headers: WIKI_HEADERS,
        next: { revalidate: 86400 },
    } as RequestInit);
    if (!response.ok) throw new Error(`Wikipedia respondió ${response.status}`);
    const query = (await response.json())?.query ?? {};

    // Sigue normalizaciones y redirecciones ("Mazda 3" -> "Mazda3")
    const alias = new Map<string, string>();
    for (const { from, to } of [...(query.normalized ?? []), ...(query.redirects ?? [])]) alias.set(from, to);
    const resolve = (title: string) => {
        for (let i = 0; i < 3 && alias.has(title); i++) title = alias.get(title)!;
        return title;
    };
    const images = new Map<string, string>();
    for (const page of Object.values<any>(query.pages ?? {})) {
        if (page.thumbnail?.source) images.set(page.title, page.thumbnail.source);
    }
    return candidates.map((titles) => titles.map((t) => images.get(resolve(t))).find(Boolean));
}

/** Añade a cada carro su foto real principal (Wikipedia / Wikimedia Commons). */
async function withPhotos(cars: CarProps[]): Promise<CarProps[]> {
    let images: (string | undefined)[] = [];
    try {
        images = await wikipediaLeadImages(cars);
    } catch (error) {
        console.error("No se pudieron cargar las fotos de Wikipedia", error);
    }

    // Los que no tienen artículo se buscan en Commons, uno a la vez para no saturar la API
    const result: CarProps[] = [];
    for (let i = 0; i < cars.length; i++) {
        const car = cars[i];
        let image = images[i];
        if (!image) {
            try {
                image = (await fetchCarPhotos(car, 1))[0]?.thumbUrl;
            } catch {
                // sin foto: la tarjeta muestra un marcador
            }
        }
        result.push(image ? { ...car, image } : car);
    }
    return result;
}

export const calculateCarRent = (city_mpg: number | undefined, year: number) => {
    city_mpg = typeof city_mpg === "number" ? city_mpg : 25;
    const basePricePerDay = 50000; // Base rental price per day in dollars
    const mileageFactor = 0.1; // Additional rate per mile driven
    const ageFactor = 0.05; // Additional rate per year of vehicle age
  
    // Calculate additional rate based on mileage and age
    const mileageRate = city_mpg * mileageFactor;
    const ageRate = (new Date().getFullYear() - year) * ageFactor;
  
    // Calculate total rental rate per day
    const rentalRatePerDay = basePricePerDay + mileageRate + ageRate;
  
    return rentalRatePerDay.toFixed(0);
  };

export const updateSearchParams = (type:string, value:string) =>{
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set(type,value);
    const newPathName = `${window.location.pathname}?${searchParams.toString()}`
    return newPathName;
}

// ---------- Galería de fotos reales (Wikimedia Commons, sin API key) ----------

/** fetch que, ante un 429 (demasiadas peticiones), espera lo que pide la API y reintenta. */
async function fetchWithRetry(url: string, init: RequestInit, retries = 2): Promise<Response> {
    const response = await fetch(url, init);
    if (response.status !== 429 || retries <= 0) return response;
    const wait = Math.min(Number(response.headers.get("retry-after")) || 2, 6);
    await new Promise((resolve) => setTimeout(resolve, wait * 1000));
    return fetchWithRetry(url, init, retries - 1);
}

export interface CarPhoto {
    id: string;
    title: string;
    thumbUrl: string;
    fullUrl: string;
    pageUrl: string;
    author: string;
    license: string;
}

const stripHtml = (html?: string) =>
    (html || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

const EXCLUDED_WORDS = /(interior|gauge|engine|logo|badge|emblem|dashboard|seat|wheel|tail ?light|headlight|key|manual|diagram)/i;

async function searchCommons(query: string): Promise<any[]> {
    const params = new URLSearchParams({
        action: "query",
        format: "json",
        origin: "*",
        generator: "search",
        gsrnamespace: "6",
        gsrsearch: `${query} filetype:bitmap`,
        gsrlimit: "40",
        prop: "imageinfo",
        iiprop: "url|extmetadata|mime|size",
        iiurlwidth: "960",
        iiextmetadatafilter: "Artist|LicenseShortName",
    });
    const isServer = typeof window === "undefined";
    const response = await fetchWithRetry(`https://commons.wikimedia.org/w/api.php?${params}`, {
        // En el servidor: identificarse (política de Wikimedia) y cachear 24 h
        ...(isServer ? { headers: WIKI_HEADERS, next: { revalidate: 86400 } } : {}),
    } as RequestInit);
    if (!response.ok) throw new Error("No se pudieron cargar las fotos");
    const data = await response.json();
    return Object.values(data?.query?.pages ?? {});
}

const isUsable = (p: any) => {
    const info = p.imageinfo?.[0];
    return info && /image\/(jpeg|png|webp)/.test(info.mime) && info.width >= 600 && !EXCLUDED_WORDS.test(p.title);
};

export async function fetchCarPhotos(car: Pick<CarProps, "make" | "model" | "year">, limit = 12): Promise<CarPhoto[]> {
    // "Stage 3 F-150 2wd" -> "Stage 3 F-150": quita sufijos de tracción/combustible
    const cleanModel = car.model.replace(/\b(2wd|4wd|awd|fwd|rwd|ffv|hybrid|cng|phev)\b/gi, "").replace(/\s+/g, " ").trim();
    const family = cleanModel.split(" ")[0];

    // De la búsqueda más precisa a la más amplia, hasta tener suficientes fotos
    // Token más distintivo del modelo (letras + números): "f-150", "330i", "cx-5"
    const code = cleanModel.split(" ").filter((t) => /[a-z]/i.test(t) && /\d/.test(t)).sort((a, b) => b.length - a.length)[0];
    const queries = [`${car.make} ${cleanModel}`, code ? `${code} car` : "", `${car.make} ${family}`]
        .filter((q, i, all) => q && all.indexOf(q) === i);
    let pages: any[] = [];
    for (let tier = 0; tier < queries.length; tier++) {
        const query = queries[tier];
        if (pages.length >= 4) break;
        const ids = new Set(pages.map((p) => p.pageid));
        const found = (await searchCommons(query)).filter((p) => isUsable(p) && !ids.has(p.pageid));
        pages = [...pages, ...found.map((p) => ({ ...p, _tier: tier }))];
    }

    const yearOf = (title: string) => {
        const match = title.match(/(19|20)\d{2}/);
        return match ? Number(match[0]) : undefined;
    };

    return pages
        .map((p) => {
            const info = p.imageinfo[0];
            const meta = info.extmetadata ?? {};
            return {
                tier: p._tier as number,
                id: String(p.pageid),
                title: p.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, ""),
                thumbUrl: info.thumburl ?? info.url,
                fullUrl: info.url,
                pageUrl: info.descriptionurl,
                author: stripHtml(meta.Artist?.value) || "Autor desconocido",
                license: stripHtml(meta.LicenseShortName?.value) || "Wikimedia Commons",
            };
        })
        // Primero la búsqueda exacta; dentro de ella, el año más cercano al del carro
        .sort((a, b) => {
            if (a.tier !== b.tier) return a.tier - b.tier;
            const da = Math.abs((yearOf(a.title) ?? 1900) - car.year);
            const db = Math.abs((yearOf(b.title) ?? 1900) - car.year);
            return da - db;
        })
        .slice(0, limit)
        .map(({ tier, ...photo }) => photo as CarPhoto);
}
