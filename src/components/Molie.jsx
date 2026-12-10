export default function Molie({ size = 140, className = '' }) {
  return (
    <svg
      className={`molie ${className}`}
      viewBox="0 0 200 210"
      width={size}
      height={size * 1.05}
      aria-hidden="true"
      style={{ display: 'block', filter: 'drop-shadow(0 10px 12px rgba(0,0,0,.14))' }}
    >
      <ellipse cx="100" cy="196" rx="54" ry="10" fill="rgba(0,0,0,.10)" />
      <ellipse cx="78" cy="180" rx="17" ry="11" fill="#8B5E34" />
      <ellipse cx="122" cy="180" rx="17" ry="11" fill="#8B5E34" />
      <ellipse cx="100" cy="140" rx="50" ry="44" fill="#A9714B" />
      <ellipse cx="100" cy="148" rx="31" ry="29" fill="#E8C39E" />
      <circle cx="56" cy="74" r="19" fill="#A9714B" />
      <circle cx="56" cy="74" r="10" fill="#F4B6A0" />
      <circle cx="144" cy="74" r="19" fill="#A9714B" />
      <circle cx="144" cy="74" r="10" fill="#F4B6A0" />
      <circle cx="100" cy="92" r="47" fill="#A9714B" />
      <circle cx="66" cy="104" r="11" fill="#FF9EB5" opacity=".9" />
      <circle cx="134" cy="104" r="11" fill="#FF9EB5" opacity=".9" />
      <ellipse cx="100" cy="118" rx="27" ry="18" fill="#E8C39E" />
      <ellipse cx="100" cy="107" rx="8" ry="6" fill="#4A2C00" />
      <path d="M100 113 q-10 13 -19 5" stroke="#4A2C00" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M100 113 q10 13 19 5" stroke="#4A2C00" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <circle cx="82" cy="86" r="13" fill="#fff" />
      <circle cx="118" cy="86" r="13" fill="#fff" />
      <circle cx="84" cy="88" r="6.2" fill="#2A1A00" />
      <circle cx="120" cy="88" r="6.2" fill="#2A1A00" />
      <circle cx="86" cy="85.5" r="2.2" fill="#fff" />
      <circle cx="122" cy="85.5" r="2.2" fill="#fff" />
      <circle cx="82" cy="86" r="16" fill="none" stroke="#4A2C00" strokeWidth="3" />
      <circle cx="118" cy="86" r="16" fill="none" stroke="#4A2C00" strokeWidth="3" />
      <path d="M98 86 h4" stroke="#4A2C00" strokeWidth="3" strokeLinecap="round" />
      <path d="M52 64 a48 42 0 0 1 96 0 z" fill="#FFC93C" />
      <rect x="47" y="60" width="106" height="13" rx="6.5" fill="#F2B705" />
      <line x1="100" y1="20" x2="100" y2="34" stroke="#F2B705" strokeWidth="4" strokeLinecap="round" />
      <circle cx="100" cy="21" r="11" fill="#FFF3B0" opacity=".85" />
      <circle cx="100" cy="21" r="5.5" fill="#FFE066" />
    </svg>
  )
}
