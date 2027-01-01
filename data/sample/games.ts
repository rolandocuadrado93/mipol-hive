// The same games as db/02-sample-data.sql. Used when there is no database, and in the tests.
import type { Game } from "@/rules/types";

export const games: Game[] = [
  {
    slug: "azul",
    name: { en: "Azul", es: "Azul" },
    description: {
      en: "Draft tiles from the center of the table and decorate the palace wall. Five minutes to explain, and tense right to the end.",
      es: "Coge azulejos del centro de la mesa y decora el muro del palacio. Las reglas se explican en cinco minutos y las partidas son muy tensas.",
    },
    type: "base", baseGameSlug: null, category: "family", image: "/covers/azul",
    minPlayers: 2, maxPlayers: 4, minPlaytime: 30, maxPlaytime: 45, minAge: 8, weight: 1.8, value: 40,
    availableCopies: 3, isNew: false,
  },
  {
    slug: "catan",
    name: { en: "Catan", es: "Catan" },
    description: {
      en: "Settle an island, trade with everyone else and build roads and towns. The classic way into modern board games.",
      es: "Coloniza una isla, negocia con el resto y construye pueblos y caminos. El clásico para empezar a jugar en serio.",
    },
    type: "base", baseGameSlug: null, category: "family", image: "/covers/catan",
    minPlayers: 3, maxPlayers: 4, minPlaytime: 60, maxPlaytime: 120, minAge: 10, weight: 2.3, value: 45,
    availableCopies: 2, isNew: false,
  },
  {
    slug: "dixit",
    name: { en: "Dixit", es: "Dixit" },
    description: {
      en: "Give a clue about an illustrated card so the others can find it. Not too clear, not too odd: that's the fun of it.",
      es: "Da una pista sobre una carta ilustrada para que los demás la encuentren. Ni muy clara ni muy rara: ahí está la gracia.",
    },
    type: "base", baseGameSlug: null, category: "party", image: "/covers/dixit",
    minPlayers: 3, maxPlayers: 8, minPlaytime: 30, maxPlaytime: 30, minAge: 8, weight: 1.2, value: 35,
    availableCopies: 4, isNew: false,
  },
  {
    slug: "wingspan",
    name: { en: "Wingspan", es: "Wingspan" },
    description: {
      en: "Attract birds to your habitats and chain their powers. Lovely to look at, and deeper than it seems.",
      es: "Atrae aves a tus hábitats y encadena sus poderes. Precioso de ver y más profundo de lo que parece.",
    },
    type: "base", baseGameSlug: null, category: "strategy", image: "/covers/wingspan",
    minPlayers: 1, maxPlayers: 5, minPlaytime: 40, maxPlaytime: 70, minAge: 10, weight: 2.5, value: 60,
    availableCopies: 1, isNew: false,
  },
  {
    slug: "codenames",
    name: { en: "Codenames", es: "Código Secreto" },
    description: {
      en: "Two teams, one-word clues and plenty of ways to mess it up. Perfect for big groups.",
      es: "Dos equipos, una palabra de pista y muchas formas de liarla. Perfecto para grupos grandes.",
    },
    type: "base", baseGameSlug: null, category: "party", image: "/covers/codenames",
    minPlayers: 2, maxPlayers: 8, minPlaytime: 15, maxPlaytime: 15, minAge: 10, weight: 1.3, value: 20,
    availableCopies: 5, isNew: false,
  },
  {
    slug: "terraforming-mars",
    name: { en: "Terraforming Mars", es: "Terraforming Mars" },
    description: {
      en: "Run a corporation and make Mars habitable: oxygen, oceans, cities and lots of cards.",
      es: "Dirige una corporación y vuelve Marte habitable: oxígeno, océanos, ciudades y muchas cartas.",
    },
    type: "base", baseGameSlug: null, category: "strategy", image: "/covers/terraforming-mars",
    minPlayers: 1, maxPlayers: 5, minPlaytime: 120, maxPlaytime: 120, minAge: 12, weight: 3.3, value: 70,
    availableCopies: 0, isNew: true,
  },
  {
    slug: "gloomhaven",
    name: { en: "Gloomhaven", es: "Gloomhaven" },
    description: {
      en: "A dungeon campaign with dozens of scenarios. A huge box for groups that keep coming back.",
      es: "Campaña de mazmorras con decenas de escenarios. Una caja enorme para grupos con constancia.",
    },
    type: "base", baseGameSlug: null, category: "strategy", image: "/covers/gloomhaven",
    minPlayers: 1, maxPlayers: 4, minPlaytime: 60, maxPlaytime: 120, minAge: 14, weight: 3.9, value: 140,
    availableCopies: 1, isNew: true,
  },
  {
    slug: "carcassonne",
    name: { en: "Carcassonne", es: "Carcassonne" },
    description: {
      en: "Place tiles, build cities and roads, and choose where your meeples go.",
      es: "Coloca losetas, construye ciudades y caminos, y reparte tus meeples con cabeza.",
    },
    type: "base", baseGameSlug: null, category: "family", image: "/covers/carcassonne",
    minPlayers: 2, maxPlayers: 5, minPlaytime: 35, maxPlaytime: 35, minAge: 7, weight: 1.9, value: 35,
    availableCopies: 3, isNew: true,
  },
  {
    slug: "wingspan-european-expansion",
    name: { en: "Wingspan: European Expansion", es: "Wingspan: Expansión Europa" },
    description: {
      en: "Adds European birds and new powers to your games of Wingspan.",
      es: "Suma aves europeas y poderes nuevos a tus partidas de Wingspan.",
    },
    type: "expansion", baseGameSlug: "wingspan", category: "strategy", image: "/covers/wingspan-european-expansion",
    minPlayers: 1, maxPlayers: 5, minPlaytime: 40, maxPlaytime: 70, minAge: 10, weight: 2.4, value: 30,
    availableCopies: 2, isNew: false,
  },
];
