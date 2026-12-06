import { CarProps } from "@/types";

/**
 * Catálogo local de modelos reales (valores de referencia EPA aproximados).
 * Respaldo para cuando la API de fueleconomy.gov no está disponible.
 * En eléctricos, los valores "mpg" son MPGe.
 */
type Row = [make: string, model: string, year: number, cls: string, cyl: number, disp: number, drive: string, fuel: string, trans: string, city: number, hwy: number, comb: number];

const ROWS: Row[] = [
  ["toyota", "corolla", 2022, "compact car", 4, 2.0, "fwd", "gas", "a", 31, 40, 34],
  ["toyota", "camry", 2021, "midsize car", 4, 2.5, "fwd", "gas", "a", 28, 39, 32],
  ["toyota", "rav4", 2022, "small sport utility vehicle", 4, 2.5, "awd", "gas", "a", 27, 34, 30],
  ["toyota", "tacoma", 2020, "small pickup truck", 6, 3.5, "4wd", "gas", "a", 18, 22, 20],
  ["honda", "civic", 2022, "compact car", 4, 2.0, "fwd", "gas", "a", 31, 40, 35],
  ["honda", "accord", 2019, "midsize car", 4, 1.5, "fwd", "gas", "a", 30, 38, 33],
  ["honda", "cr-v", 2020, "small sport utility vehicle", 4, 1.5, "awd", "gas", "a", 27, 32, 29],
  ["honda", "odyssey", 2022, "minivan", 6, 3.5, "fwd", "gas", "a", 19, 28, 22],
  ["ford", "mustang", 2021, "subcompact car", 8, 5.0, "rwd", "gas", "m", 15, 24, 18],
  ["ford", "f-150", 2021, "standard pickup truck", 6, 3.5, "4wd", "gas", "a", 18, 23, 20],
  ["ford", "explorer", 2020, "standard sport utility vehicle", 4, 2.3, "rwd", "gas", "a", 21, 28, 24],
  ["chevrolet", "corvette", 2021, "two seater", 8, 6.2, "rwd", "gas", "a", 15, 27, 19],
  ["chevrolet", "silverado", 2022, "standard pickup truck", 8, 5.3, "4wd", "gas", "a", 16, 20, 17],
  ["chevrolet", "bolt ev", 2022, "small station wagon", 0, 0, "fwd", "electricity", "a", 131, 109, 120],
  ["tesla", "model 3", 2022, "midsize car", 0, 0, "awd", "electricity", "a", 134, 126, 131],
  ["tesla", "model y", 2022, "small sport utility vehicle", 0, 0, "awd", "electricity", "a", 127, 117, 122],
  ["bmw", "330i", 2021, "compact car", 4, 2.0, "rwd", "gas", "a", 26, 36, 30],
  ["bmw", "x5", 2022, "standard sport utility vehicle", 6, 3.0, "awd", "gas", "a", 21, 26, 23],
  ["audi", "a4", 2020, "compact car", 4, 2.0, "awd", "gas", "a", 24, 31, 27],
  ["audi", "q5", 2021, "small sport utility vehicle", 4, 2.0, "awd", "gas", "a", 23, 28, 25],
  ["mercedes-benz", "c300", 2021, "compact car", 4, 2.0, "rwd", "gas", "a", 23, 33, 26],
  ["porsche", "911", 2022, "minicompact car", 6, 3.0, "rwd", "gas", "a", 18, 24, 20],
  ["mazda", "cx-5", 2022, "small sport utility vehicle", 4, 2.5, "awd", "gas", "a", 24, 30, 26],
  ["mazda", "mx-5", 2021, "two seater", 4, 2.0, "rwd", "gas", "m", 26, 34, 29],
  ["hyundai", "tucson", 2022, "small sport utility vehicle", 4, 2.5, "fwd", "gas", "a", 26, 33, 29],
  ["kia", "ev6", 2022, "small sport utility vehicle", 0, 0, "awd", "electricity", "a", 116, 94, 105],
  ["nissan", "leaf", 2021, "midsize car", 0, 0, "fwd", "electricity", "a", 123, 99, 111],
  ["jeep", "wrangler", 2021, "small sport utility vehicle", 6, 3.6, "4wd", "gas", "m", 17, 23, 19],
  ["volkswagen", "golf", 2021, "compact car", 4, 1.4, "fwd", "gas", "a", 29, 36, 32],
  ["subaru", "outback", 2022, "midsize station wagon", 4, 2.5, "awd", "gas", "a", 26, 33, 29],
  ["ram", "1500", 2022, "standard pickup truck", 8, 5.7, "4wd", "gas", "a", 17, 22, 19],
  ["lamborghini", "huracan", 2022, "two seater", 10, 5.2, "awd", "gas", "a", 13, 18, 15],
];

export const localCars: CarProps[] = ROWS.map(
  ([make, model, year, cls, cylinders, displacement, drive, fuel_type, transmission, city_mpg, highway_mpg, combination_mpg]) => ({
    make,
    model,
    year,
    class: cls,
    cylinders,
    displacement,
    drive,
    fuel_type,
    transmission,
    city_mpg,
    highway_mpg,
    combination_mpg,
  })
);
