export function RobotMascot({ className = "w-24 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="NEXPO Retro Robot Mascot"
    >
      {/* Top Dome Antenna */}
      <path d="M68 38V18C68 11.3726 73.3726 6 80 6C86.6274 6 92 11.3726 92 18V38H68Z" fill="#F2F4F7" />
      {/* Head */}
      <rect x="52" y="38" width="56" height="44" fill="#B5EC16" />
      {/* Sliders */}
      <rect x="58" y="47" width="16" height="3" fill="#F2F4F7" />
      <circle cx="64" cy="48.5" r="3" fill="#0E1118" />
      <rect x="58" y="56" width="16" height="3" fill="#F2F4F7" />
      <circle cx="69" cy="57.5" r="3" fill="#0E1118" />
      {/* Gauge Eye */}
      <circle cx="92" cy="53" r="10" fill="#F2F4F7" />
      <path d="M82 53C82 58.5228 86.4772 63 92 63C97.5228 63 102 58.5228 102 53H82Z" fill="#12D3F5" />
      <line x1="92" y1="53" x2="86" y2="47" stroke="#0E1118" strokeWidth="2.5" strokeLinecap="round" />
      {/* Mouth Grille */}
      <rect x="58" y="70" width="44" height="7" fill="#F2F4F7" />
      <rect x="58" y="70" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="69" y="70" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="80" y="70" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="91" y="70" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="63.5" y="73.5" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="74.5" y="73.5" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="85.5" y="73.5" width="5.5" height="3.5" fill="#12D3F5" />
      <rect x="96.5" y="73.5" width="5.5" height="3.5" fill="#12D3F5" />
      {/* Side Thruster Left */}
      <path d="M36 96H22C16.4772 96 12 100.477 12 106C12 111.523 16.4772 116 22 116H36V96Z" fill="#F2F4F7" />
      <rect x="34" y="92" width="6" height="28" fill="#B5EC16" />
      {/* Torso */}
      <rect x="40" y="82" width="80" height="44" fill="#12D3F5" />
      {/* Lever Arm Right */}
      <path d="M120 96C126.627 96 132 101.373 132 108C132 114.627 126.627 120 120 120V96Z" fill="#B5EC16" />
      <line x1="128" y1="104" x2="146" y2="86" stroke="#2B3741" strokeWidth="3" />
      <circle cx="147" cy="85" r="4" fill="#B5EC16" />
      {/* Chassis Platform */}
      <rect x="32" y="126" width="96" height="6" fill="#12D3F5" />
      {/* Left Leg & Caster */}
      <rect x="44" y="132" width="12" height="30" fill="#F2F4F7" />
      <circle cx="48" cy="168" r="8" fill="#2B3741" />
      <path d="M42 158H58L52 172H42V158Z" fill="#B5EC16" />
      {/* Right Drive Wheel */}
      <rect x="80" y="132" width="40" height="32" fill="#B5EC16" />
      <circle cx="102" cy="156" r="20" fill="#2B3741" />
    </svg>
  );
}