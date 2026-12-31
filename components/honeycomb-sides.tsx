/** Decoration for wide screens: a quiet honeycomb whose border follows the shape of its cells. See "Honeycomb sides" in globals.css.
    With `fixed`, it is the background of a whole page and stays still while the page scrolls. */
export function HoneycombSides({ fixed = false }: { fixed?: boolean }) {
  const className = fixed ? "comb comb-fixed" : "comb";
  return (
    <>
      <div className={`${className} comb-left`} aria-hidden="true" />
      <div className={`${className} comb-right`} aria-hidden="true" />
    </>
  );
}
