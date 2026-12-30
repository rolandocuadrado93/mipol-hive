import type { Plan } from "@/rules/types";

export const plans: Plan[] = [
  { id: "scout", name: { en: "Scout", es: "Exploradora" }, maxGames: 1, maxWeight: 2.5, price: 9.9 },
  { id: "worker", name: { en: "Worker", es: "Obrera" }, maxGames: 2, maxWeight: 3.5, price: 17.9 },
  { id: "queen", name: { en: "Queen", es: "Reina" }, maxGames: 3, maxWeight: 5, price: 27.9 },
];
