import { CIRCLE_POSITIONS, HarmonicPathData } from '../music/circle';
import { BaseLetter, NOTE_COLORS } from '../music/theory';

export type HarmonicPathViewType = 'ii-v-i' | 'tritone';

interface HarmonicPathsSvgProps {
  pathType: HarmonicPathViewType;
  pathData: HarmonicPathData;
  activeStepIndex: number | null;
  activeDominantMode: 'original' | 'substitute' | null;
  onSelectTargetKey: (index: number) => void;
}

const CX = 280;
const CY = 280;
const R_OUTER = 232;
const R_INNER = 162;
const R_ARROW = 136;

const BASE_LETTERS: BaseLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeRingSector(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngle: number,
  endAngle: number
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, startAngle);
  const p2 = polarToCartesian(cx, cy, rOuter, endAngle);
  const p3 = polarToCartesian(cx, cy, rInner, endAngle);
  const p4 = polarToCartesian(cx, cy, rInner, startAngle);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function curvedChordJumpPath(fromIndex: number, toIndex: number): string {
  const a1 = fromIndex * 30;
  const a2 = toIndex * 30;
  const start = polarToCartesian(CX, CY, R_ARROW, a1);
  const end = polarToCartesian(CX, CY, R_ARROW, a2);
  // Slight inward curve toward center for clean visual legibility
  const midAngle = (a1 + a2) / 2;
  const diff = Math.abs(a1 - a2);
  const adjustedMidAngle = diff > 180 ? midAngle + 180 : midAngle;
  const ctrl = polarToCartesian(CX, CY, R_ARROW - 38, adjustedMidAngle);
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

export function HarmonicPathsSvg({
  pathType,
  pathData,
  activeStepIndex,
  activeDominantMode,
  onSelectTargetKey,
}: HarmonicPathsSvgProps) {
  const { targetPosition, iiIndex, vIndex, tritoneIndex } = pathData;
  const targetIndex = targetPosition.index;

  const isHighlightedIndex = (idx: number) => {
    if (pathType === 'ii-v-i') {
      return idx === iiIndex || idx === vIndex || idx === targetIndex;
    }
    return idx === vIndex || idx === tritoneIndex || idx === targetIndex || idx === iiIndex;
  };

  const getRoleBadge = (idx: number): string | null => {
    if (idx === targetIndex) return 'I';
    if (idx === vIndex) return 'V7';
    if (pathType === 'ii-v-i' && idx === iiIndex) return 'ii';
    if (pathType === 'tritone' && idx === tritoneIndex) return 'bII7';
    if (pathType === 'tritone' && idx === iiIndex) return 'ii';
    return null;
  };

  const isCurrentlySoundingIndex = (idx: number): boolean => {
    if (activeStepIndex !== null) {
      if (pathType === 'ii-v-i') {
        return (
          (activeStepIndex === 0 && idx === iiIndex) ||
          (activeStepIndex === 1 && idx === vIndex) ||
          (activeStepIndex === 2 && idx === targetIndex)
        );
      }
      if (activeDominantMode === 'substitute') {
        return (
          (activeStepIndex === 0 && idx === iiIndex) ||
          (activeStepIndex === 1 && idx === tritoneIndex) ||
          (activeStepIndex === 2 && idx === targetIndex)
        );
      }
      return (
        (activeStepIndex === 0 && idx === iiIndex) ||
        (activeStepIndex === 1 && idx === vIndex) ||
        (activeStepIndex === 2 && idx === targetIndex)
      );
    }

    if (activeDominantMode === 'original' && idx === vIndex) return true;
    if (activeDominantMode === 'substitute' && idx === tritoneIndex) return true;
    return false;
  };

  const vPoint = polarToCartesian(CX, CY, R_INNER - 14, vIndex * 30);
  const subPoint = polarToCartesian(CX, CY, R_INNER - 14, tritoneIndex * 30);
  const iPoint = polarToCartesian(CX, CY, R_INNER - 14, targetIndex * 30);

  return (
    <div className="w-full max-w-[540px] mx-auto select-none">
      <svg
        viewBox="0 0 560 560"
        className="w-full h-auto"
        role="img"
        aria-label="Mapa de caminos armónicos sobre el Círculo de Quintas y Cuartas"
      >
        <defs>
          {BASE_LETTERS.map((letter) => {
            const spec = NOTE_COLORS[letter];
            const stripeColor = spec.isLightSurface
              ? 'rgba(17, 19, 24, 0.24)'
              : 'rgba(0, 0, 0, 0.30)';
            return (
              <pattern
                key={`path-hatch-${letter}`}
                id={`path-hatch-${letter}`}
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="8" height="8" fill={spec.bgHex} />
                <line x1="0" y1="0" x2="0" y2="8" stroke={stripeColor} strokeWidth="3.2" />
              </pattern>
            );
          })}

          <marker
            id="path-arrow-amber"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#E5A93B" />
          </marker>

          <marker
            id="path-arrow-sky"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#38BDF8" />
          </marker>

          <marker
            id="path-arrow-both"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#38BDF8" />
          </marker>
        </defs>

        <circle cx={CX} cy={CY} r={R_OUTER + 3} fill="#0B0C10" stroke="#242836" strokeWidth="1.5" />
        <circle cx={CX} cy={CY} r={R_INNER - 2} fill="#0F1117" stroke="#222634" strokeWidth="1.5" />

        {/* 12 Sectores de Tonalidad */}
        {CIRCLE_POSITIONS.map((pos) => {
          const centerAngle = pos.index * 30;
          const startAngle = centerAngle - 15;
          const endAngle = centerAngle + 15;
          const spec = NOTE_COLORS[pos.majorBaseLetter];
          const fill = pos.majorIsAccidental
            ? `url(#path-hatch-${pos.majorBaseLetter})`
            : spec.bgHex;

          const active = isHighlightedIndex(pos.index);
          const sounding = isCurrentlySoundingIndex(pos.index);
          const badge = getRoleBadge(pos.index);
          const textPos = polarToCartesian(CX, CY, (R_OUTER + R_INNER) / 2, centerAngle);

          return (
            <g
              key={pos.index}
              role="button"
              tabIndex={0}
              aria-label={`Elegir ${pos.majorSpanish} como tonalidad destino`}
              onClick={() => onSelectTargetKey(pos.index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTargetKey(pos.index);
                }
              }}
              className="cursor-pointer transition-opacity duration-150 focus:outline-none"
              opacity={active || sounding ? 1 : 0.3}
            >
              <path
                d={describeRingSector(CX, CY, R_INNER, R_OUTER, startAngle, endAngle)}
                fill={fill}
                stroke={sounding ? '#FFFFFF' : active ? '#E5A93B' : '#0B0C10'}
                strokeWidth={sounding ? 4 : active ? 2.5 : 2}
              />
              <text
                x={textPos.x}
                y={badge ? textPos.y - 4 : textPos.y + 5}
                textAnchor="middle"
                fill={spec.textHex}
                fontSize={pos.majorLabel.length > 3 ? '12' : '16'}
                fontWeight="700"
                className="pointer-events-none"
              >
                {pos.majorLabel}
              </text>
              {badge && (
                <text
                  x={textPos.x}
                  y={textPos.y + 14}
                  textAnchor="middle"
                  fill={spec.textHex}
                  fontSize="11.5"
                  fontWeight="700"
                  className="font-mono pointer-events-none"
                >
                  {badge}
                </text>
              )}
            </g>
          );
        })}

        {/* Flechas interactivas dentro del círculo */}
        {pathType === 'ii-v-i' ? (
          <g className="pointer-events-none">
            {/* Salto 1: ii -> V7 (por cuartas) */}
            <path
              d={curvedChordJumpPath(iiIndex, vIndex)}
              fill="none"
              stroke="#E5A93B"
              strokeWidth={activeStepIndex === 0 || activeStepIndex === 1 ? '4.5' : '3.5'}
              strokeLinecap="round"
              markerEnd="url(#path-arrow-amber)"
            />
            {/* Salto 2: V7 -> I (por cuartas) */}
            <path
              d={curvedChordJumpPath(vIndex, targetIndex)}
              fill="none"
              stroke="#E5A93B"
              strokeWidth={activeStepIndex === 1 || activeStepIndex === 2 ? '4.5' : '3.5'}
              strokeLinecap="round"
              markerEnd="url(#path-arrow-amber)"
            />

            {/* Etiqueta central de Ruta II-V-I */}
            <circle cx={CX} cy={CY} r="58" fill="#13151C" stroke="#282E3E" strokeWidth="1.5" />
            <text
              x={CX}
              y={CY - 16}
              textAnchor="middle"
              fill="#E5A93B"
              fontSize="11"
              fontWeight="700"
              className="font-mono"
            >
              POR CUARTAS ↺
            </text>
            <text x={CX} y={CY + 6} textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="700">
              II → V → I
            </text>
            <text
              x={CX}
              y={CY + 24}
              textAnchor="middle"
              fill="#9CA3AF"
              fontSize="11"
              className="font-mono"
            >
              en {targetPosition.majorRootSymbol} Mayor
            </text>
          </g>
        ) : (
          <g className="pointer-events-none">
            {/* Línea diametral 180° conectando V7 ↔ bII7 */}
            <line
              x1={vPoint.x}
              y1={vPoint.y}
              x2={subPoint.x}
              y2={subPoint.y}
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              markerStart="url(#path-arrow-both)"
              markerEnd="url(#path-arrow-both)"
            />

            {/* Resolución clásica V7 -> I (punteada ámbar) */}
            <path
              d={curvedChordJumpPath(vIndex, targetIndex)}
              fill="none"
              stroke="#E5A93B"
              strokeWidth="2.5"
              strokeDasharray="6 5"
              markerEnd="url(#path-arrow-amber)"
              opacity="0.85"
            />

            {/* Resolución sustituta bII7 -> I (por semitono descendente) */}
            <path
              d={`M ${subPoint.x.toFixed(1)} ${subPoint.y.toFixed(1)} Q ${CX} ${CY} ${iPoint.x.toFixed(1)} ${iPoint.y.toFixed(1)}`}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              markerEnd="url(#path-arrow-sky)"
              opacity="0.7"
            />

            {/* Medallón central 180° */}
            <circle cx={CX} cy={CY} r="56" fill="#13151C" stroke="#38BDF8" strokeWidth="1.5" />
            <text
              x={CX}
              y={CY - 14}
              textAnchor="middle"
              fill="#38BDF8"
              fontSize="11"
              fontWeight="700"
              className="font-mono"
            >
              OPUESTO 180°
            </text>
            <text x={CX} y={CY + 7} textAnchor="middle" fill="#FFFFFF" fontSize="14.5" fontWeight="700">
              {pathData.dominantOriginal.symbol} ↔ {pathData.dominantSubstitute.symbol}
            </text>
            <text
              x={CX}
              y={CY + 25}
              textAnchor="middle"
              fill="#9CA3AF"
              fontSize="10.5"
              className="font-mono"
            >
              Mismo tritono
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
