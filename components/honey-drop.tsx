/** Decoration: a drop falls from the honeycomb into the pool. The movement is in globals.css. */
export function HoneyDrop() {
  return (
    <div className="honey" aria-hidden="true">
      <svg className="drop" width="14" height="21" viewBox="0 0 14 21">
        <path d="M7 0C7 6 14 10 14 14A7 7 0 0 1 0 14C0 10 7 6 7 0Z" fill="#f5a524" />
        <ellipse cx="4.6" cy="14" rx="1.6" ry="2.6" fill="#ffd98a" />
      </svg>
      <svg className="pool" viewBox="0 0 390 120" preserveAspectRatio="none">
        <path d="M0 120L0 80C40 72 72 86 122 78C172 70 204 54 262 51C312 48 342 40 390 44L390 120Z" fill="#f5a524" />
        <path d="M0 120L0 104C100 96 252 90 390 82L390 120Z" fill="var(--honey)" />
        <path d="M168 70C200 61 228 56 262 56M300 52C320 50 334 47 350 46" fill="none" stroke="#ffd98a" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="ripple" />
      <span className="splash splash-left" />
      <span className="splash splash-right" />
    </div>
  );
}
