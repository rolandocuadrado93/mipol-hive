/** Decoration for wide screens: a quiet honeycomb whose border follows the shape of its cells. See "Honeycomb sides" in globals.css. */
export function HoneycombSides() {
  return (
    <>
      <div className="comb comb-left" aria-hidden="true" />
      <div className="comb comb-right" aria-hidden="true" />
    </>
  );
}
