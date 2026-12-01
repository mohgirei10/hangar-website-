export type GarmentSilhouette = "coat" | "overshirt" | "knit" | "trouser";
export type GarmentSize = "XS" | "S" | "M" | "L" | "XL";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  silhouette: GarmentSilhouette;
  fabricTone: "wine" | "sageDeep" | "wineSoft" | "emberDark";
  sizes: GarmentSize[];
  soldOutSizes: GarmentSize[];
  material: string;
  care: string;
  sizeNote: string;
  railOffset: number;
}

export const PRODUCTS: Product[] = [
  {
    id: "hg-01",
    slug: "atelier-drape-coat",
    name: "Atelier drape coat",
    category: "Outerwear",
    price: 340,
    silhouette: "coat",
    fabricTone: "wine",
    sizes: ["XS", "S", "M", "L", "XL"],
    soldOutSizes: ["XS"],
    material: "78% brushed virgin wool, 22% cupro lining with hand-bound seams.",
    care: "Dry clean only with low steam. Store on a wide contoured hanger.",
    sizeNote: "Relaxed architectural shoulder; take your usual size for clean layering.",
    railOffset: -4.8,
  },
  {
    id: "hg-02",
    slug: "field-twill-overshirt",
    name: "Field twill overshirt",
    category: "Shirting",
    price: 195,
    silhouette: "overshirt",
    fabricTone: "sageDeep",
    sizes: ["S", "M", "L", "XL"],
    soldOutSizes: [],
    material: "310 gsm compact organic cotton twill with horn-style buttons.",
    care: "Machine wash cold inside out on gentle cycle. Line dry in shade.",
    sizeNote: "Boxy mid-weight cut designed to wear open over knitwear or buttoned.",
    railOffset: -1.6,
  },
  {
    id: "hg-03",
    slug: "merino-rib-crew",
    name: "Merino rib crew",
    category: "Knitwear",
    price: 225,
    silhouette: "knit",
    fabricTone: "wineSoft",
    sizes: ["XS", "S", "M", "L"],
    soldOutSizes: ["L"],
    material: "100% extra-fine 5-gauge merino wool with reinforced collar rib.",
    care: "Hand wash in cool water with wool wash. Reshape and dry flat.",
    sizeNote: "Structured rib holds its shape without clinging; size up for a looser drape.",
    railOffset: 1.6,
  },
  {
    id: "hg-04",
    slug: "pleated-rail-trouser",
    name: "Pleated rail trouser",
    category: "Bottoms",
    price: 245,
    silhouette: "trouser",
    fabricTone: "emberDark",
    sizes: ["S", "M", "L", "XL"],
    soldOutSizes: ["S", "M", "L", "XL"],
    material: "Crisp high-twist wool blend with deep front pleats and blind hem.",
    care: "Dry clean recommended. Light press on reverse with pressing cloth.",
    sizeNote: "Mid-to-high waist with a clean wide leg that pools lightly at the shoe.",
    railOffset: 4.8,
  },
];

export const FREE_SHIPPING_THRESHOLD = 400;
