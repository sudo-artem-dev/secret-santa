/** Le grand sapin : une boule par membre, allumée quand son énigme est résolue. */
export function Tree({ total, lit }: { total: number; lit: number }) {
  const pts: [number, number][] = [];
  const rows = [[100, 70], [80, 100], [120, 100], [65, 135], [100, 130], [135, 135], [50, 170], [85, 165], [118, 168], [150, 172], [40, 205], [75, 200], [108, 203], [140, 200], [165, 207]];
  for (let i = 0; i < Math.min(total, rows.length); i++) pts.push(rows[i] as [number, number]);
  return (
    <svg viewBox="0 0 200 250" role="img" aria-label={`${lit} boules allumées sur ${total}`} style={{ width: "100%", maxWidth: 220, display: "block", margin: "0 auto" }}>
      <rect x="88" y="215" width="24" height="28" fill="#6B4423" rx="3" />
      <polygon points="100,30 30,120 60,120 20,180 55,180 15,225 185,225 145,180 180,180 140,120 170,120" fill="#0F5132" />
      <polygon points="100,30 100,225 185,225 145,180 180,180 140,120 170,120" fill="#0B4229" />
      <polygon points="100,8 106,24 123,24 109,33 114,49 100,39 86,49 91,33 77,24 94,24" fill={lit === total && total > 0 ? "#F1CF6A" : "#D4A017"} />
      {pts.map(([x, y], i) => (
        <g key={i}>
          {i < lit && <circle cx={x} cy={y} r="13" fill="#F1CF6A" opacity=".35" />}
          <circle cx={x} cy={y} r="7.5" fill={i < lit ? "#F1CF6A" : "#8E0E24"} stroke={i < lit ? "#FFF8E7" : "#5a0a18"} strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}
