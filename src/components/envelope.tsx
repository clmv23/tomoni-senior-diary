/** An envelope: closed with a wax seal, or open with the letter showing. Decoration only. */
export function Envelope({ open = false, className }: { open?: boolean; className?: string }) {
  if (open) {
    return (
      <svg viewBox="0 -80 300 270" aria-hidden className={className}>
        <path d="M0 6L150 -76L300 6V100H0Z" fill="#c99e66" />
        <path d="M24 -40H276V140H24Z" fill="#fffdf7" stroke="#dccfb6" strokeWidth="2" />
        <path d="M48 -12H252M48 12H252M48 36H200" stroke="#cfdbe3" strokeWidth="4" />
        <path d="M0 6L150 104L300 6V184Q300 190 294 190H6Q0 190 0 184Z" fill="#e2bd88" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 300 190" aria-hidden className={className}>
      <rect width="300" height="190" rx="6" fill="#e2bd88" />
      <path d="M0 6Q0 0 6 0H294Q300 0 300 6L150 118Z" fill="#d5ac74" />
      <circle cx="150" cy="111" r="29" fill="#9e2e26" />
      <circle cx="150" cy="111" r="24" fill="#b8392f" />
      <text x="150" y="122" textAnchor="middle" fill="#fff" fontSize="32" className="font-heading font-bold">
        T
      </text>
    </svg>
  );
}
