export default function VaultMark({ size = 42, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`inline-block shrink-0 fill-none text-press-700 ${className}`}
    >
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="18.5" stroke="currentColor" strokeWidth=".75" />
      <path d="M11 24h3m20 0h3M22 11h4m-4 26h4" stroke="currentColor" />
      <text x="24" y="29" textAnchor="middle" className="fill-current font-display text-[15px] font-black">
        WS
      </text>
    </svg>
  );
}
