export function GiftLogo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="10" width="26" height="19" rx="3" fill="#B3122E" />
      <rect x="14" y="10" width="4" height="19" fill="#D4A017" />
      <rect x="3" y="15" width="26" height="3" fill="#D4A017" />
      <path d="M16 10c-2-5-8-6-8-2 0 2 4 2 8 2zm0 0c2-5 8-6 8-2 0 2-4 2-8 2z" fill="none" stroke="#D4A017" strokeWidth="2" />
    </svg>
  );
}
