import { formatWeight, plateColor, textColorFor } from "../utils/barbell";

// SVG drawing of a loaded barbell (2 sides) or a T-bar style lever (1 side).
// Tapping a plate calls onRemove(index).
const VIEW_W = 400;
const VIEW_H = 160;
const MID_Y = VIEW_H / 2;
const COLLAR_L = 125; // where the left sleeve starts (inner side)
const COLLAR_R = VIEW_W - COLLAR_L;
const SLEEVE_SPACE = COLLAR_L - 8; // room for plates on one side

export default function BarbellDrawing({ plates, unit, availablePlates, onRemove, sides = 2 }) {
  const heaviest = Math.max(...availablePlates, ...plates, 1);

  // Heavier plates are taller and thicker.
  const sizes = plates.map((w) => {
    const ratio = Math.sqrt(w / heaviest);
    return { height: 44 + 104 * ratio, width: 8 + 12 * ratio };
  });

  // Squeeze the plates if they don't fit on the sleeve.
  const needed = sizes.reduce((sum, s) => sum + s.width + 1, 0);
  const squeeze = Math.min(1, SLEEVE_SPACE / needed);

  let offset = 0;
  const placed = plates.map((weight, i) => {
    const width = sizes[i].width * squeeze;
    const item = { weight, index: i, width, height: sizes[i].height, offset };
    offset += width + 1 * squeeze;
    return item;
  });

  const oneSide = sides === 1;

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="barbell-svg" role="img"
      aria-label={plates.length
        ? `Loaded with ${plates.map(formatWeight).join(", ")}${oneSide ? "" : " per side"}`
        : "No plates loaded"}>
      {oneSide ? (
        <>
          {/* Pivot on the floor + long lever arm + sleeve with a collar */}
          <path d={`M14 ${MID_Y + 30} L34 ${MID_Y + 30} L24 ${MID_Y + 8} Z`} fill="#4b5563" />
          <circle cx={24} cy={MID_Y} r={9} fill="#6b7280" />
          <rect x={24} y={MID_Y - 4} width={COLLAR_R - 24} height={8} rx={2} fill="#9ca3af" />
          <rect x={COLLAR_R - 60} y={MID_Y - 24} width={8} height={20} rx={2} fill="#6b7280" />
          <rect x={COLLAR_R - 76} y={MID_Y - 28} width={40} height={7} rx={3} fill="#9ca3af" />
          <rect x={COLLAR_R} y={MID_Y - 7} width={COLLAR_L - 2} height={14} rx={3} fill="#d1d5db" />
          <rect x={COLLAR_R} y={MID_Y - 13} width={6} height={26} rx={1} fill="#6b7280" />
        </>
      ) : (
      <>
      {/* Shaft */}
      <rect x={COLLAR_L} y={MID_Y - 4} width={COLLAR_R - COLLAR_L} height={8} rx={2} fill="#9ca3af" />
      {/* Knurling marks */}
      <rect x={COLLAR_L + 30} y={MID_Y - 4} width={COLLAR_R - COLLAR_L - 60} height={8} fill="url(#knurl)" />
      {/* Sleeves */}
      <rect x={2} y={MID_Y - 7} width={COLLAR_L - 2} height={14} rx={3} fill="#d1d5db" />
      <rect x={COLLAR_R} y={MID_Y - 7} width={COLLAR_L - 2} height={14} rx={3} fill="#d1d5db" />
      {/* Collars */}
      <rect x={COLLAR_L - 6} y={MID_Y - 13} width={6} height={26} rx={1} fill="#6b7280" />
      <rect x={COLLAR_R} y={MID_Y - 13} width={6} height={26} rx={1} fill="#6b7280" />

      <defs>
        <pattern id="knurl" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 4 L4 0" stroke="#6b7280" strokeWidth="0.6" />
        </pattern>
      </defs>
      </>
      )}

      {placed.map((p) => {
        const color = plateColor(p.weight, unit, availablePlates);
        const y = MID_Y - p.height / 2;
        const leftX = COLLAR_L - 6 - p.offset - p.width;
        const rightX = COLLAR_R + 6 + p.offset;
        const remove = () => onRemove?.(p.index);
        return (
          <g key={p.index} className="plate" onClick={remove}>
            <title>{`${formatWeight(p.weight)} ${unit}: tap to remove`}</title>
            {!oneSide && (
              <rect x={leftX} y={y} width={p.width} height={p.height} rx={2} fill={color} stroke="#000" strokeOpacity="0.4" />
            )}
            <rect x={rightX} y={y} width={p.width} height={p.height} rx={2} fill={color} stroke="#000" strokeOpacity="0.4" />
            {p.width >= 10 && (
              <text x={rightX + p.width / 2} y={MID_Y} fill={textColorFor(color)} fontSize="9" fontWeight="700"
                textAnchor="middle" dominantBaseline="middle"
                transform={`rotate(-90 ${rightX + p.width / 2} ${MID_Y})`}>
                {formatWeight(p.weight)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
