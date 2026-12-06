export type BodyType = "sedan" | "suv" | "pickup" | "sports" | "van" | "wagon" | "hatchback";

export const BODY_LABELS: Record<BodyType, string> = {
  sedan: "Sedán",
  hatchback: "Hatchback",
  wagon: "Station wagon",
  sports: "Deportivo",
  suv: "SUV",
  pickup: "Pickup",
  van: "Van",
};

/** Traduce la clase EPA (p. ej. "midsize cars", "small sport utility vehicle 4wd") a un tipo de carrocería. */
export function bodyTypeFromClass(carClass = "", make = "", model = ""): BodyType {
  const c = carClass.toLowerCase();
  if (c.includes("pickup")) return "pickup";
  if (c.includes("sport utility") || c.includes("suv") || c.includes("special purpose")) return "suv";
  if (c.includes("van")) return "van";
  if (c.includes("wagon")) return "wagon";
  if (c.includes("two seater")) return "sports";
  if (/(ferrari|lamborghini|mclaren|porsche|aston martin)/i.test(make)) return "sports";
  if (/(mustang|camaro|corvette|supra|gt-r|mx-5|miata|challenger)/i.test(model)) return "sports";
  if (c.includes("minicompact") || c.includes("subcompact")) return "hatchback";
  return "sedan";
}
