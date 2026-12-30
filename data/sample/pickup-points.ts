import type { PickupPoint } from "@/rules/types";

export const pickupPoints: PickupPoint[] = [
  {
    id: "downtown",
    name: { en: "Downtown Point", es: "Punto Centro" },
    openingHours: { en: "Monday to Saturday, 10:00 am to 8:00 pm", es: "Lunes a sábado, de 10:00 a 20:00" },
  },
  {
    id: "north",
    name: { en: "North Point", es: "Punto Norte" },
    openingHours: { en: "Monday to Friday, 9:00 am to 7:00 pm", es: "Lunes a viernes, de 9:00 a 19:00" },
  },
  {
    id: "station",
    name: { en: "Station Locker", es: "Taquilla Estación" },
    openingHours: { en: "Open 24 hours", es: "Abierta las 24 horas" },
  },
];
