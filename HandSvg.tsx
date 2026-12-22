import React, { useId } from 'react';
import { EmblemId, HAND_SKINS, HandSkinDef } from './constants';

export interface HandSvgProps {
  value: number; // 0 = closed fist, 1..5 = fingers, 6 = thumbs up
  skinId: string;
  orientation?: 'north' | 'south';
  cuffColorOverride?: string;
  className?: string;
  size?: number;
}

export function getSkinById(skinId: string): HandSkinDef {
  return HAND_SKINS.find((s) => s.id === skinId) ?? HAND_SKINS[0];
}

/**
 * Bespoke modern-vector SVG hand supporting closed fist (0), 1-5 fingers,
 * and 6 (thumbs up) across all hand skins, facing 12 o'clock North (player)
 * or 6 o'clock South (CPU rival).
 */
export const HandSvg: React.FC<HandSvgProps> = ({
  value,
  skinId,
  orientation = 'north',
  cuffColorOverride,
  className = '',
  size = 156,
}) => {
  const uid = useId().replace(/:/g, '');
  const skin = getSkinById(skinId);
  const cuffFill = cuffColorOverride || skin.cuffColor;
  const gradId = `handGrad_${uid}`;
  const glowId = `handGlow_${uid}`;
  const isSouth = orientation === 'south';
  const v = Math.max(0, Math.min(6, Math.round(value)));

  // Extended finger flags for poses 0..6
  const showIndex = v >= 1 && v <= 5;
  const showMiddle = v >= 2 && v <= 5;
  const showRing = v >= 3 && v <= 5;
  const showPinky = v >= 4 && v <= 5;
  const showOpenThumb = v === 5;
  const showThumbsUp = v === 6;

  const isGlowing =
    skin.pattern === 'neon' ||
    skin.pattern === 'floodlight' ||
    skin.pattern === 'magma' ||
    skin.pattern === 'obsidian';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{
        transform: isSouth ? 'rotate(180deg)' : undefined,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="35" y1="20" x2="145" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={skin.highlightColor} />
          <stop offset="48%" stopColor={skin.baseColor} />
          <stop offset="100%" stopColor={skin.shadeColor} />
        </linearGradient>
        {isGlowing && (
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      <g filter={isGlowing ? `url(#${glowId})` : undefined}>
        {/* Wrist & Team Jersey Cuff */}
        <path
          d="M61 154 L119 154 L124 196 C124 198 122 200 119 200 L61 200 C58 200 56 198 56 196 Z"
          fill={cuffFill}
          stroke={skin.outlineColor}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Cuff Broadcast Trim */}
        <rect
          x="61"
          y="162"
          width="58"
          height="9"
          rx="4"
          fill={skin.highlightColor}
          fillOpacity="0.85"
        />
        <rect
          x="66"
          y="178"
          width="48"
          height="5"
          rx="2.5"
          fill="#0B1220"
          fillOpacity="0.35"
        />

        {/* Pose 6: THUMBS UP */}
        {showThumbsUp ? (
          <g>
            {/* Tall heroic thumb pointing North */}
            <path
              d="M78 96 L78 30 C78 16 90 10 100 15 C108 19 111 28 109 42 L106 86 Z"
              fill={`url(#${gradId})`}
              stroke={skin.outlineColor}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Thumb nail */}
            <rect
              x="85"
              y="20"
              width="16"
              height="18"
              rx="7"
              fill={skin.nailColor}
              stroke={skin.outlineColor}
              strokeWidth="2"
              opacity="0.9"
            />
            {/* Fist body */}
            <rect
              x="46"
              y="84"
              width="88"
              height="76"
              rx="28"
              fill={`url(#${gradId})`}
              stroke={skin.outlineColor}
              strokeWidth="4.5"
            />
            {/* Four curled fingers stacked cleanly on right side */}
            {[92, 108, 124, 140].map((cy, idx) => (
              <rect
                key={cy}
                x={idx === 3 ? 88 : 84}
                y={cy - 6}
                width={idx === 3 ? 44 : 50}
                height="15"
                rx="7.5"
                fill={`url(#${gradId})`}
                stroke={skin.outlineColor}
                strokeWidth="3.5"
              />
            ))}
            {/* Accent star badge for 6 */}
            <circle
              cx="65"
              cy="122"
              r="11"
              fill={skin.highlightColor}
              fillOpacity="0.28"
            />
          </g>
        ) : (
          <g>
            {/* Open Thumb for pose 5 */}
            {showOpenThumb && (
              <g>
                <path
                  d="M52 126 L22 92 C14 83 18 70 29 68 C37 67 44 72 52 84 L62 104 Z"
                  fill={`url(#${gradId})`}
                  stroke={skin.outlineColor}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <ellipse
                  cx="28"
                  cy="79"
                  rx="6"
                  ry="8"
                  transform="rotate(-35 28 79)"
                  fill={skin.nailColor}
                  stroke={skin.outlineColor}
                  strokeWidth="1.8"
                  opacity="0.9"
                />
              </g>
            )}

            {/* Extended Fingers (1..5) */}
            {showIndex && (
              <g>
                <rect
                  x="50"
                  y="24"
                  width="21"
                  height="78"
                  rx="10.5"
                  fill={`url(#${gradId})`}
                  stroke={skin.outlineColor}
                  strokeWidth="4.2"
                />
                <rect
                  x="55"
                  y="29"
                  width="11"
                  height="14"
                  rx="5"
                  fill={skin.nailColor}
                  opacity="0.88"
                />
              </g>
            )}

            {showMiddle && (
              <g>
                <rect
                  x="72"
                  y="14"
                  width="22"
                  height="88"
                  rx="11"
                  fill={`url(#${gradId})`}
                  stroke={skin.outlineColor}
                  strokeWidth="4.2"
                />
                <rect
                  x="77.5"
                  y="19"
                  width="11"
                  height="15"
                  rx="5"
                  fill={skin.nailColor}
                  opacity="0.88"
                />
              </g>
            )}

            {showRing && (
              <g>
                <rect
                  x="95"
                  y="22"
                  width="21"
                  height="80"
                  rx="10.5"
                  fill={`url(#${gradId})`}
                  stroke={skin.outlineColor}
                  strokeWidth="4.2"
                />
                <rect
                  x="100"
                  y="27"
                  width="11"
                  height="14"
                  rx="5"
                  fill={skin.nailColor}
                  opacity="0.88"
                />
              </g>
            )}

            {showPinky && (
              <g>
                <rect
                  x="117"
                  y="40"
                  width="19"
                  height="64"
                  rx="9.5"
                  fill={`url(#${gradId})`}
                  stroke={skin.outlineColor}
                  strokeWidth="4.2"
                />
                <rect
                  x="121.5"
                  y="45"
                  width="10"
                  height="12"
                  rx="4.5"
                  fill={skin.nailColor}
                  opacity="0.88"
                />
              </g>
            )}

            {/* Palm */}
            <path
              d="M48 92 C48 80 58 76 70 76 L112 76 C126 76 135 84 135 98 L135 126 C135 148 118 160 92 160 C64 160 48 148 48 126 Z"
              fill={`url(#${gradId})`}
              stroke={skin.outlineColor}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />

            {/* Curled Finger Knuckles for tucked fingers */}
            {!showIndex && (
              <rect
                x="50"
                y="74"
                width="21"
                height="28"
                rx="9.5"
                fill={`url(#${gradId})`}
                stroke={skin.outlineColor}
                strokeWidth="3.8"
              />
            )}
            {!showMiddle && (
              <rect
                x="72"
                y="73"
                width="22"
                height="29"
                rx="10"
                fill={`url(#${gradId})`}
                stroke={skin.outlineColor}
                strokeWidth="3.8"
              />
            )}
            {!showRing && (
              <rect
                x="95"
                y="74"
                width="21"
                height="28"
                rx="9.5"
                fill={`url(#${gradId})`}
                stroke={skin.outlineColor}
                strokeWidth="3.8"
              />
            )}
            {!showPinky && (
              <rect
                x="116"
                y="78"
                width="19"
                height="26"
                rx="9"
                fill={`url(#${gradId})`}
                stroke={skin.outlineColor}
                strokeWidth="3.8"
              />
            )}

            {/* Tucked Thumb across palm for poses 0..4 */}
            {!showOpenThumb && (
              <path
                d="M46 116 C44 102 58 95 75 98 L94 102 C104 104 107 115 98 121 C90 126 72 126 56 124 C49 123 47 120 46 116 Z"
                fill={`url(#${gradId})`}
                stroke={skin.outlineColor}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            )}
          </g>
        )}

        {/* Bespoke Skin Surface Details */}
        {skin.pattern === 'glove' && (
          <g opacity="0.65">
            <line x1="60" y1="132" x2="122" y2="132" stroke={skin.outlineColor} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="64" y1="142" x2="118" y2="142" stroke={skin.nailColor} strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {skin.pattern === 'gold' && (
          <g>
            <path d="M72 135 L91 124 L110 135 L91 146 Z" fill="#FFFBEB" fillOpacity="0.45" stroke="#78350F" strokeWidth="1.5" />
          </g>
        )}
        {skin.pattern === 'floodlight' && (
          <g opacity="0.8">
            <circle cx="91" cy="133" r="14" fill="#FFFFFF" fillOpacity="0.35" />
            <circle cx="91" cy="133" r="7" fill="#FFFFFF" fillOpacity="0.8" />
          </g>
        )}
        {skin.pattern === 'neon' && (
          <g stroke="#22D3EE" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M64 146 L78 132 L104 132 L118 146" />
            <circle cx="91" cy="132" r="5" fill="#F472B6" stroke="none" />
          </g>
        )}
        {skin.pattern === 'chrome' && (
          <g>
            <rect x="74" y="127" width="34" height="16" rx="4" fill="#0F172A" fillOpacity="0.4" stroke="#38BDF8" strokeWidth="1.8" />
            <circle cx="84" cy="135" r="3" fill="#38BDF8" />
            <circle cx="98" cy="135" r="3" fill="#38BDF8" />
          </g>
        )}
        {skin.pattern === 'magma' && (
          <g stroke="#FDE047" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M64 145 L79 133 L89 141 L104 126 L118 138" />
            <path d="M84 120 L92 134" stroke="#FB923C" />
          </g>
        )}
        {skin.pattern === 'frost' && (
          <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
            <line x1="91" y1="120" x2="91" y2="148" />
            <line x1="77" y1="134" x2="105" y2="134" />
            <line x1="81" y1="124" x2="101" y2="144" />
            <line x1="101" y1="124" x2="81" y2="144" />
          </g>
        )}
        {skin.pattern === 'obsidian' && (
          <g stroke="#FBBF24" strokeWidth="2.2" fill="none">
            <polygon points="91,119 105,134 91,149 77,134" fill="#F59E0B" fillOpacity="0.22" />
            <circle cx="91" cy="134" r="4" fill="#FDE68A" stroke="none" />
          </g>
        )}
      </g>
    </svg>
  );
};

export interface EmblemSvgProps {
  emblem: EmblemId;
  color: string;
  size?: number;
  className?: string;
}

export const EmblemSvg: React.FC<EmblemSvgProps> = ({
  emblem,
  color,
  size = 22,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {emblem === 'shark' && (
        <path
          d="M5 23 C8 13 15 7 25 6 C21 12 21 17 24 23 L17 20 L13 24 Z"
          fill={color}
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {emblem === 'lion' && (
        <g>
          <polygon
            points="16,4 21,8 27,8 25,14 28,20 22,23 16,28 10,23 4,20 7,14 5,8 11,8"
            fill={color}
            stroke="#F8FAFC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="15" r="1.6" fill="#0B1220" />
          <circle cx="19" cy="15" r="1.6" fill="#0B1220" />
          <polygon points="16,18 14,20.5 18,20.5" fill="#0B1220" />
        </g>
      )}
      {emblem === 'bolt' && (
        <polygon
          points="18,3 7,18 15,18 13,29 25,14 17,14"
          fill={color}
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {emblem === 'comet' && (
        <g>
          <path d="M5 26 L16 14 L18 18 L5 26 Z" fill="#F8FAFC" opacity="0.85" />
          <circle cx="21" cy="11" r="6" fill={color} stroke="#F8FAFC" strokeWidth="1.6" />
        </g>
      )}
      {emblem === 'shield' && (
        <path
          d="M16 4 L26 8 V16 C26 22 21 26 16 28 C11 26 6 22 6 16 V8 Z"
          fill={color}
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {emblem === 'wolf' && (
        <path
          d="M7 6 L12 12 H20 L25 6 L26 19 L16 27 L6 19 Z"
          fill={color}
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {emblem === 'crown' && (
        <path
          d="M5 23 L7 10 L13 15 L16 7 L19 15 L25 10 L27 23 Z"
          fill={color}
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {emblem === 'star' && (
        <polygon
          points="16,4 19.6,11.6 28,12.6 21.8,18.4 23.4,26.8 16,22.6 8.6,26.8 10.2,18.4 4,12.6 12.4,11.6"
          fill={color}
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};
