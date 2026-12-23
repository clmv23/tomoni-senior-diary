/** A closed envelope with a wax seal. Decoration only. */
export function Envelope({ className }: { className?: string }) {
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
