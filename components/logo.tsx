import { useId } from "react";
import { Hexagon } from "./hexagon";

const MEEPLE =
  "M50 12a12 12 0 0 1 12 12c0 5-3 8-5 10l16 6c5 2 6 8 1 10l-10 3l9 18c2 4-1 7-5 7h-10l-8-13l-8 13h-10c-4 0-7-3-5-7l9-18l-10-3c-5-2-4-8 1-10l16-6c-2-2-5-5-5-10a12 12 0 0 1 12-12z";

/** Symbol A: a bee meeple cut out of a honey hexagon. */
export function Symbol({ size }: { size: number }) {
  const clip = useId();
  const side = Math.round(size * 0.6);
  return (
    <Hexagon size={size}>
      <svg className="symbol" width={side} height={side} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <clipPath id={clip}><path d={MEEPLE} /></clipPath>
        </defs>
        <g transform="translate(0 9)" fill="#fff8eb">
          <g fill="none" stroke="#fff8eb" strokeWidth="3.2">
            <ellipse cx="30" cy="32" rx="10" ry="16" transform="rotate(-42 30 32)" />
            <ellipse cx="70" cy="32" rx="10" ry="16" transform="rotate(42 70 32)" />
            <path d="M46 14Q43 6 37 5M54 14Q57 6 63 5" strokeLinecap="round" />
          </g>
          <circle cx="37" cy="5" r="3.4" />
          <circle cx="63" cy="5" r="3.4" />
          <path d={MEEPLE} stroke="#f5a524" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" />
          <g clipPath={`url(#${clip})`} fill="#f5a524">
            <rect y="45" width="100" height="5.5" />
            <rect y="57" width="100" height="5.5" />
          </g>
        </g>
      </svg>
    </Hexagon>
  );
}

/** Wordmark 1: MIPOLHIVE as one word in two colors. */
export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? "logo logo-large" : "logo"} role="img" aria-label="MIPOL HIVE">
      <Symbol size={large ? 56 : 40} />
      <span aria-hidden="true">MIPOL<b>HIVE</b></span>
    </span>
  );
}
