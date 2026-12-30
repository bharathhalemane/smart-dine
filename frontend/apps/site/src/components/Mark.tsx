/** The SmartDine mark: three finder squares of a QR code and a small cluster of data modules. */
export const Mark = ({ className = "size-9" }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    <rect width="32" height="32" rx="8" fill="#00355f" />
    <g fill="#fff">
      <rect x="6" y="6" width="8" height="8" rx="1.5" />
      <rect x="18" y="6" width="8" height="8" rx="1.5" />
      <rect x="6" y="18" width="8" height="8" rx="1.5" />
    </g>
    <g fill="#86f2e4">
      <rect x="18" y="18" width="3.5" height="3.5" />
      <rect x="22.5" y="22.5" width="3.5" height="3.5" />
    </g>
  </svg>
);
