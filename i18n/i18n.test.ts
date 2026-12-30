import { expect, it } from "vitest";
import { en } from "./en";
import { es } from "./es";
import { formatters } from "./format";

/** Every text as "path: value"; functions are called with sample values. */
function flatten(value: unknown, path = ""): string[] {
  if (typeof value === "function") return [`${path}: ${value(2, 3, 4)}`];
  if (typeof value === "object" && value !== null) return Object.entries(value).flatMap(([key, one]) => flatten(one, `${path}/${key}`));
  return [`${path}: ${value}`];
}

it("has no empty or broken texts in either language", () => {
  for (const line of [...flatten(en), ...flatten(es)]) expect(line).not.toMatch(/: $|undefined|NaN/);
});

it("writes money and dates the way each language does", () => {
  expect(formatters("en").money(17.9)).toBe("€17.90");
  expect(formatters("es").money(17.9)).toBe("17,90 €");
  expect(formatters("en").dayAndMonth("2027-01-06")).toBe("January 6");
  expect(formatters("es").dayAndMonth("2027-01-06")).toBe("6 de enero");
  expect(formatters("es").list(["Azul", "Catan", "Dixit"])).toBe("Azul, Catan y Dixit");
});
