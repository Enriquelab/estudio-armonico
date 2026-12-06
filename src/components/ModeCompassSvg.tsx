import { MODE_BRIGHTNESS_ORDER } from '../music/circle';

interface ModeCompassSvgProps {
  selectedScaleId: string;
  rootLabel: string;
  onSelectMode: (scaleId: string) => void;
}

const CX = 340;
const CY = 282;
const ARC_RADIUS = 216;

// 7 modos distribuidos de izquierda (-78°) a derecha (+78°) en un arco semicircular elegante
function getModeAngle(rank: number): number {
  return -78 + rank * 26;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

const MODE_NODE_COLORS = [
  '#FACC15', // Lidio (más luminoso)
  '#F59E0B', // Jónico
  '#FB923C', // Mixolidio
  '#38BDF8', // Dórico (equilibrio central)
  '#6366F1', // Eólico
  '#9333EA', // Frigio
  '#64748B', // Locrio (más oscuro)
];

const STEP_CHANGE_LABELS = ['4', 'b7', 'b3', 'b6', 'b2', 'b5'];

export function ModeCompassSvg({
  selectedScaleId,
  rootLabel,
  onSelectMode,
}: ModeCompassSvgProps) {
  const activeMode =
    MODE_BRIGHTNESS_ORDER.find((m) => m.scaleId === selectedScaleId) ?? MODE_BRIGHTNESS_ORDER[0];
  const needleAngle = getModeAngle(activeMode.brightnessRank);
  const needleTip = polarToCartesian(CX, CY, ARC_RADIUS - 42, needleAngle);

  const arcStart = polarToCartesian(CX, CY, ARC_RADIUS, -78);
  const arcEnd = polarToCartesian(CX, CY, ARC_RADIUS, 78);

  return (
    <div className="w-full max-w-[660px] mx-auto select-none">
      <svg
        viewBox="0 0 680 330"
        className="w-full h-auto"
        role="img"
        aria-label="Brújula circular de los 7 modos griegos ordenados del más brillante al más oscuro"
      >
        <defs>
          <linearGradient id="brightness-arc-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FACC15" />
            <stop offset="35%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="80%" stopColor="#9333EA" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        {/* Etiquetas polares de brillo */}
        <text x="64" y="294" textAnchor="start" fill="#FACC15" fontSize="12" fontWeight="700">
          MÁS BRILLANTE (#4)
        </text>
        <text x="616" y="294" textAnchor="end" fill="#94A3B8" fontSize="12" fontWeight="700">
          MÁS OSCURO (b2, b5)
        </text>

        {/* Arco guía interior sutil */}
        <path
          d={`M ${polarToCartesian(CX, CY, ARC_RADIUS - 32, -78).x.toFixed(1)} ${polarToCartesian(CX, CY, ARC_RADIUS - 32, -78).y.toFixed(1)} A ${ARC_RADIUS - 32} ${ARC_RADIUS - 32} 0 0 1 ${polarToCartesian(CX, CY, ARC_RADIUS - 32, 78).x.toFixed(1)} ${polarToCartesian(CX, CY, ARC_RADIUS - 32, 78).y.toFixed(1)}`}
          fill="none"
          stroke="#1F2433"
          strokeWidth="1.5"
          strokeDasharray="4 5"
        />

        {/* Arco principal de espectro lumínico */}
        <path
          d={`M ${arcStart.x.toFixed(1)} ${arcStart.y.toFixed(1)} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${arcEnd.x.toFixed(1)} ${arcEnd.y.toFixed(1)}`}
          fill="none"
          stroke="url(#brightness-arc-gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Etiquetas de alteración entre modos consecutivos (bajando por cuartas) */}
        {STEP_CHANGE_LABELS.map((stepText, idx) => {
          const midAngle = (getModeAngle(idx) + getModeAngle(idx + 1)) / 2;
          const pos = polarToCartesian(CX, CY, ARC_RADIUS - 24, midAngle);
          return (
            <text
              key={stepText}
              x={pos.x}
              y={pos.y + 4}
              textAnchor="middle"
              fill="#71717A"
              fontSize="10.5"
              fontWeight="600"
              className="font-mono"
            >
              ↓{stepText}
            </text>
          );
        })}

        {/* Aguja de la brújula apuntando al modo activo */}
        <line
          x1={CX}
          y1={CY}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="#E5A93B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={CX} cy={CY} r="44" fill="#13151C" stroke="#2D3345" strokeWidth="2" />
        <text
          x={CX}
          y={CY - 8}
          textAnchor="middle"
          fill="#9CA3AF"
          fontSize="10"
          fontWeight="600"
          className="font-mono"
        >
          RAÍZ {rootLabel}
        </text>
        <text x={CX} y={CY + 14} textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700">
          {activeMode.shortName}
        </text>

        {/* 7 Nodos clicables de los modos */}
        {MODE_BRIGHTNESS_ORDER.map((mode) => {
          const angle = getModeAngle(mode.brightnessRank);
          const nodePos = polarToCartesian(CX, CY, ARC_RADIUS, angle);
          const labelPos = polarToCartesian(CX, CY, ARC_RADIUS + 42, angle);
          const isSelected = mode.scaleId === selectedScaleId;
          const color = MODE_NODE_COLORS[mode.brightnessRank];

          return (
            <g
              key={mode.scaleId}
              role="button"
              tabIndex={0}
              aria-label={`${mode.name} — ${mode.brightnessLabel}`}
              onClick={() => onSelectMode(mode.scaleId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectMode(mode.scaleId);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              {isSelected && (
                <circle
                  cx={nodePos.x}
                  cy={nodePos.y}
                  r="24"
                  fill={color}
                  opacity="0.22"
                />
              )}
              <circle
                cx={nodePos.x}
                cy={nodePos.y}
                r={isSelected ? 18 : 14}
                fill={isSelected ? color : '#151822'}
                stroke={isSelected ? '#FFFFFF' : color}
                strokeWidth={isSelected ? 3 : 2.5}
              />
              <text
                x={nodePos.x}
                y={nodePos.y + 4}
                textAnchor="middle"
                fill={isSelected && mode.brightnessRank <= 3 ? '#111318' : '#FFFFFF'}
                fontSize="10.5"
                fontWeight="700"
                className="font-mono pointer-events-none"
              >
                {mode.brightnessRank + 1}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 4}
                textAnchor="middle"
                fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                fontSize={isSelected ? '13.5' : '12'}
                fontWeight={isSelected ? '700' : '600'}
                className="pointer-events-none"
              >
                {mode.shortName}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
