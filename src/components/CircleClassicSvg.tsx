import { CIRCLE_POSITIONS, CircleChordItem, CircleQuality } from '../music/circle';
import { BaseLetter, NOTE_COLORS } from '../music/theory';

interface CircleClassicSvgProps {
  direction: 'quintas' | 'cuartas';
  selectedIndex: number;
  selectedQuality: CircleQuality;
  neighborIndices: number[];
  familyChords: CircleChordItem[];
  playingChord: CircleChordItem | null;
  onSelectSector: (index: number, quality: CircleQuality) => void;
}

const CX = 280;
const CY = 280;

const R_OUTER = 236;
const R_MID_OUTER = 172;
const R_MID_INNER = 118;
const R_INNER = 72;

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

function describeArcPath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  sweepFlag: 0 | 1
): string {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 0 ${sweepFlag} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function CircleClassicSvg({
  direction,
  selectedIndex,
  selectedQuality,
  neighborIndices,
  familyChords,
  playingChord,
  onSelectSector,
}: CircleClassicSvgProps) {
  const neighborSet = new Set(neighborIndices);

  const findRoman = (index: number, ring: 'major' | 'minor') => {
    const match = familyChords.find((c) => c.circleIndex === index && c.ring === ring);
    return match?.roman ?? null;
  };

  const isQuintas = direction === 'quintas';

  return (
    <div className="w-full max-w-[540px] mx-auto select-none">
      <svg
        viewBox="0 0 560 560"
        className="w-full h-auto"
        role="img"
        aria-label="Rueda interactiva del Círculo de Quintas y Cuartas de 3 anillos concéntricos"
      >
        <defs>
          {BASE_LETTERS.map((letter) => {
            const spec = NOTE_COLORS[letter];
            const stripeColor = spec.isLightSurface
              ? 'rgba(17, 19, 24, 0.24)'
              : 'rgba(0, 0, 0, 0.30)';
            return (
              <pattern
                key={`hatch-${letter}`}
                id={`circle-hatch-${letter}`}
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
            id="dir-arrow-gold"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#E5A93B" />
          </marker>

          <marker
            id="dir-arrow-sky"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#38BDF8" />
          </marker>
        </defs>

        {/* Arcos direccionales exteriores (fija la rueda, cambian flechas y etiquetas) */}
        {isQuintas ? (
          <g>
            <path
              d={describeArcPath(CX, CY, 254, 16, 74, 1)}
              fill="none"
              stroke="#E5A93B"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#dir-arrow-gold)"
            />
            <path
              d={describeArcPath(CX, CY, 254, 196, 254, 1)}
              fill="none"
              stroke="#E5A93B"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#dir-arrow-gold)"
              opacity="0.55"
            />
            <text
              x={CX + 188}
              y={CY - 196}
              textAnchor="middle"
              fill="#E5A93B"
              fontSize="11.5"
              fontWeight="600"
              className="font-mono"
            >
              +5ª · Sostenidos (#)
            </text>
          </g>
        ) : (
          <g>
            <path
              d={describeArcPath(CX, CY, 254, 344, 286, 0)}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#dir-arrow-sky)"
            />
            <path
              d={describeArcPath(CX, CY, 254, 164, 106, 0)}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#dir-arrow-sky)"
              opacity="0.55"
            />
            <text
              x={CX - 188}
              y={CY - 196}
              textAnchor="middle"
              fill="#38BDF8"
              fontSize="11.5"
              fontWeight="600"
              className="font-mono"
            >
              +4ª · Bemoles (b)
            </text>
          </g>
        )}

        {/* Base circular oscura */}
        <circle cx={CX} cy={CY} r={R_OUTER + 3} fill="#0B0C10" stroke="#242836" strokeWidth="1.5" />

        {/* 12 Sectores de 3 Anillos Concéntricos */}
        {CIRCLE_POSITIONS.map((pos) => {
          const centerAngle = pos.index * 30;
          const startAngle = centerAngle - 15;
          const endAngle = centerAngle + 15;

          const isInFamily = neighborSet.has(pos.index);
          const isMajorSelected = pos.index === selectedIndex && selectedQuality === 'mayor';
          const isMinorSelected = pos.index === selectedIndex && selectedQuality === 'menor';

          const isMajorPlaying =
            playingChord?.circleIndex === pos.index && playingChord.ring === 'major';
          const isMinorPlaying =
            playingChord?.circleIndex === pos.index && playingChord.ring === 'minor';

          const majorRoman = findRoman(pos.index, 'major');
          const minorRoman = findRoman(pos.index, 'minor');

          const majorSpec = NOTE_COLORS[pos.majorBaseLetter];
          const minorSpec = NOTE_COLORS[pos.minorBaseLetter];

          const majorFill = pos.majorIsAccidental
            ? `url(#circle-hatch-${pos.majorBaseLetter})`
            : majorSpec.bgHex;
          const minorFill = pos.minorIsAccidental
            ? `url(#circle-hatch-${pos.minorBaseLetter})`
            : minorSpec.bgHex;

          const majorPos = polarToCartesian(CX, CY, (R_OUTER + R_MID_OUTER) / 2, centerAngle);
          const minorPos = polarToCartesian(CX, CY, (R_MID_OUTER + R_MID_INNER) / 2, centerAngle);
          const sigPos = polarToCartesian(CX, CY, (R_MID_INNER + R_INNER) / 2, centerAngle);

          return (
            <g key={pos.index}>
              {/* ANILLO EXTERIOR: Tonalidades Mayores */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${pos.majorSpanish} (${pos.majorLabel}) — ${pos.accidentalFull}`}
                onClick={() => onSelectSector(pos.index, 'mayor')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSector(pos.index, 'mayor');
                  }
                }}
                className="cursor-pointer transition-opacity duration-150 focus:outline-none"
                opacity={isInFamily || isMajorPlaying ? 1 : 0.38}
              >
                <path
                  d={describeRingSector(CX, CY, R_MID_OUTER + 1.5, R_OUTER, startAngle, endAngle)}
                  fill={majorFill}
                  stroke={
                    isMajorPlaying
                      ? '#FFFFFF'
                      : isMajorSelected
                        ? '#E5A93B'
                        : isInFamily
                          ? '#0B0C10'
                          : '#0B0C10'
                  }
                  strokeWidth={isMajorPlaying ? 4 : isMajorSelected ? 3.5 : 2}
                />
                <text
                  x={majorPos.x}
                  y={majorRoman ? majorPos.y - 4 : majorPos.y + 4}
                  textAnchor="middle"
                  fill={majorSpec.textHex}
                  fontSize={pos.majorLabel.length > 3 ? '12.5' : '16'}
                  fontWeight="700"
                  className="pointer-events-none"
                >
                  {pos.majorLabel}
                </text>
                {majorRoman && (
                  <text
                    x={majorPos.x}
                    y={majorPos.y + 13}
                    textAnchor="middle"
                    fill={majorSpec.textHex}
                    fontSize="11"
                    fontWeight="700"
                    opacity="0.92"
                    className="font-mono pointer-events-none"
                  >
                    {majorRoman}
                  </text>
                )}
              </g>

              {/* ANILLO MEDIO: Relativos Menores */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`${pos.minorSpanish} (${pos.minorLabel})`}
                onClick={() => onSelectSector(pos.index, 'menor')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSector(pos.index, 'menor');
                  }
                }}
                className="cursor-pointer transition-opacity duration-150 focus:outline-none"
                opacity={isInFamily || isMinorPlaying ? 1 : 0.36}
              >
                <path
                  d={describeRingSector(CX, CY, R_MID_INNER + 1.5, R_MID_OUTER - 1.5, startAngle, endAngle)}
                  fill={minorFill}
                  stroke={isMinorPlaying ? '#FFFFFF' : isMinorSelected ? '#E5A93B' : '#0B0C10'}
                  strokeWidth={isMinorPlaying ? 4 : isMinorSelected ? 3.5 : 2}
                />
                <text
                  x={minorPos.x}
                  y={minorRoman ? minorPos.y - 3 : minorPos.y + 4}
                  textAnchor="middle"
                  fill={minorSpec.textHex}
                  fontSize={pos.minorLabel.length > 4 ? '9.8' : '12.5'}
                  fontWeight="700"
                  className="pointer-events-none"
                >
                  {pos.minorLabel}
                </text>
                {minorRoman && (
                  <text
                    x={minorPos.x}
                    y={minorPos.y + 11}
                    textAnchor="middle"
                    fill={minorSpec.textHex}
                    fontSize="10"
                    fontWeight="700"
                    opacity="0.9"
                    className="font-mono pointer-events-none"
                  >
                    {minorRoman}
                  </text>
                )}
              </g>

              {/* ANILLO INTERIOR: Armaduras (# / b) */}
              <g
                role="button"
                tabIndex={0}
                aria-label={`Armadura de ${pos.majorSpanish}: ${pos.accidentalFull}`}
                onClick={() => onSelectSector(pos.index, selectedQuality)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSector(pos.index, selectedQuality);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <path
                  d={describeRingSector(CX, CY, R_INNER + 1, R_MID_INNER - 1.5, startAngle, endAngle)}
                  fill={pos.index === selectedIndex ? '#23283A' : isInFamily ? '#171B26' : '#101219'}
                  stroke="#0B0C10"
                  strokeWidth="1.5"
                />
                <text
                  x={sigPos.x}
                  y={sigPos.y + 4}
                  textAnchor="middle"
                  fill={pos.index === selectedIndex ? '#E5A93B' : isInFamily ? '#E5E7EB' : '#71717A'}
                  fontSize={pos.accidentalShort.length > 3 ? '9.5' : '11.5'}
                  fontWeight="600"
                  className="font-mono pointer-events-none"
                >
                  {pos.accidentalShort}
                </text>
              </g>
            </g>
          );
        })}

        {/* Marco brillante agrupando los 6 vecinos diatónicos */}
        {(() => {
          const prevStart = ((selectedIndex + 11) % 12) * 30 - 15;
          const nextEnd = prevStart + 90;
          return (
            <path
              d={describeRingSector(CX, CY, R_MID_INNER + 1, R_OUTER + 1, prevStart, nextEnd)}
              fill="none"
              stroke="#E5A93B"
              strokeWidth="3"
              strokeLinejoin="round"
              className="pointer-events-none"
            />
          );
        })()}

        {/* Centro informativo de la rueda */}
        <circle cx={CX} cy={CY} r={R_INNER - 2} fill="#0F1117" stroke="#282E3E" strokeWidth="1.5" />
        <text
          x={CX}
          y={CY - 15}
          textAnchor="middle"
          fill="#9CA3AF"
          fontSize="10"
          fontWeight="600"
          className="font-mono"
        >
          {isQuintas ? 'QUINTAS ↻' : 'CUARTAS ↺'}
        </text>
        <text
          x={CX}
          y={CY + 8}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="20"
          fontWeight="700"
        >
          {selectedQuality === 'mayor'
            ? CIRCLE_POSITIONS[selectedIndex].majorLabel
            : CIRCLE_POSITIONS[selectedIndex].minorLabel}
        </text>
        <text
          x={CX}
          y={CY + 28}
          textAnchor="middle"
          fill="#E5A93B"
          fontSize="11"
          fontWeight="600"
          className="font-mono"
        >
          {CIRCLE_POSITIONS[selectedIndex].accidentalShort}
        </text>
      </svg>
    </div>
  );
}
