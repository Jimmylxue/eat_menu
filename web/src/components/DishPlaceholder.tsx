import type { DishCategory } from '@eatmenu/shared';
import { cn } from '../lib/cn';

interface Palette {
  bg: string;
  blob: string;
  plate: string;
  food: string;
  foodDeep: string;
  accent: string;
  leaf: string;
}

const PALETTES: Palette[] = [
  {
    bg: '#F7E3D7',
    blob: '#EFC7B5',
    plate: '#FFF9F0',
    food: '#C9553F',
    foodDeep: '#A83F2E',
    accent: '#E9A15C',
    leaf: '#6F8C6E',
  },
  {
    bg: '#F4EAD8',
    blob: '#E7D1A9',
    plate: '#FFFDF7',
    food: '#B56A3C',
    foodDeep: '#8F4E28',
    accent: '#D98A3D',
    leaf: '#7A8F69',
  },
  {
    bg: '#E9F0E4',
    blob: '#CFDEC7',
    plate: '#FBFDF8',
    food: '#5F7D60',
    foodDeep: '#46634A',
    accent: '#A6B88E',
    leaf: '#7F9B77',
  },
  {
    bg: '#F6E6DE',
    blob: '#E9C7C0',
    plate: '#FFF9F6',
    food: '#A63F32',
    foodDeep: '#7F2D23',
    accent: '#D98A6C',
    leaf: '#698666',
  },
  {
    bg: '#F3ECDF',
    blob: '#E3D2B9',
    plate: '#FFFDF7',
    food: '#7A6A5A',
    foodDeep: '#5C4F43',
    accent: '#C9A15F',
    leaf: '#82906E',
  },
  {
    bg: '#F6E9E0',
    blob: '#E9CDB9',
    plate: '#FFF9F1',
    food: '#B85C45',
    foodDeep: '#8F3E2D',
    accent: '#D9A05B',
    leaf: '#78906F',
  },
];

function hashString(value: string): number {
  let hash = 0;
  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  }
  return hash;
}

function FoodShapes({
  category,
  palette,
}: {
  category: DishCategory;
  palette: Palette;
}) {
  switch (category) {
    case 'MEAT':
      return (
        <g>
          <ellipse
            cx="160"
            cy="148"
            rx="63"
            ry="20"
            fill={palette.foodDeep}
            opacity="0.3"
          />
          <rect
            x="103"
            y="119"
            width="43"
            height="31"
            rx="12"
            fill={palette.food}
            transform="rotate(-8 124 134)"
          />
          <rect
            x="142"
            y="111"
            width="47"
            height="34"
            rx="13"
            fill={palette.foodDeep}
            transform="rotate(4 164 128)"
          />
          <rect
            x="179"
            y="122"
            width="40"
            height="29"
            rx="12"
            fill={palette.food}
            transform="rotate(-5 199 136)"
          />
          <path
            d="M112 130c10-9 22-10 34-4"
            stroke="#F3C7A8"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.65"
          />
          <path
            d="M156 124c8-6 16-7 24-2"
            stroke="#F3C7A8"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            opacity="0.5"
          />
          <path
            d="M99 151c5-9 11-13 19-15"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M219 147c-4-9-10-13-18-15"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'VEGETABLE':
      return (
        <g>
          <path
            d="M131 157c-19-9-25-28-13-39 13-13 26 3 27 24-5 15-15 21-14 15Z"
            fill={palette.leaf}
          />
          <path
            d="M160 160c-16-15-16-36-2-46 15-10 27 7 23 27-4 17-16 25-21 19Z"
            fill={palette.food}
          />
          <path
            d="M188 158c9-19 27-25 39-13 12 12-3 26-24 28-14-4-20-10-15-15Z"
            fill={palette.leaf}
            opacity="0.85"
          />
          <path
            d="M128 145c7 4 10 10 11 17M161 142c4 6 5 13 4 20M190 146c-6 4-9 10-10 16"
            stroke="#F7F1DF"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
          <circle cx="109" cy="120" r="5" fill={palette.accent} />
          <circle cx="213" cy="119" r="4" fill={palette.accent} />
        </g>
      );
    case 'SOUP':
      return (
        <g>
          <ellipse
            cx="160"
            cy="137"
            rx="74"
            ry="24"
            fill={palette.foodDeep}
            opacity="0.18"
          />
          <ellipse cx="160" cy="133" rx="72" ry="26" fill={palette.accent} />
          <ellipse cx="160" cy="129" rx="62" ry="20" fill={palette.food} />
          <path
            d="M112 128c12-12 27-8 33 2 7-11 23-14 34-3 10-10 26-11 34-1"
            stroke="#F8E7D5"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.65"
          />
          <circle cx="132" cy="118" r="6" fill="#F4C6AF" />
          <circle cx="190" cy="140" r="5" fill="#F4C6AF" />
          <path
            d="M212 111c12-2 17-8 18-16"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'STAPLE':
      return (
        <g>
          <ellipse
            cx="160"
            cy="140"
            rx="68"
            ry="26"
            fill={palette.plate}
            stroke={palette.accent}
            strokeWidth="2"
            opacity="0.9"
          />
          <path
            d="M108 141c2-26 24-40 52-40s49 14 52 40c-12 13-92 13-104 0Z"
            fill="#FFFDF2"
          />
          <path
            d="M120 132c7-3 16-3 23 0M154 121c8-3 18-2 26 2M180 136c7-2 14 0 19 3M141 143c9-2 18-1 26 2"
            stroke={palette.accent}
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
          />
          <path
            d="M228 76 264 150M236 72 276 140"
            stroke={palette.foodDeep}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      );
    case 'COLD':
      return (
        <g>
          <ellipse cx="160" cy="143" rx="70" ry="25" fill={palette.plate} />
          <circle cx="128" cy="135" r="17" fill={palette.leaf} />
          <circle cx="128" cy="135" r="10" fill="#EAF0D8" opacity="0.9" />
          <circle cx="164" cy="145" r="16" fill={palette.food} />
          <circle cx="164" cy="145" r="9" fill="#F4D7C4" opacity="0.9" />
          <circle cx="197" cy="133" r="15" fill={palette.leaf} />
          <circle cx="197" cy="133" r="8" fill="#EAF0D8" opacity="0.9" />
          <path
            d="M111 107c10-5 18-4 26 2M193 105c8-4 16-3 23 2"
            stroke={palette.accent}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'DESSERT':
      return (
        <g>
          <ellipse cx="160" cy="143" rx="68" ry="24" fill={palette.plate} />
          <circle cx="130" cy="132" r="18" fill="#FFF8EE" />
          <circle cx="160" cy="126" r="19" fill="#FFF8EE" />
          <circle cx="191" cy="133" r="17" fill="#FFF8EE" />
          <path
            d="M116 122c6-8 14-11 23-8"
            stroke="#F5C6B5"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M148 114c7-7 16-8 24-4"
            stroke="#F5C6B5"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M180 123c6-6 13-7 20-4"
            stroke="#F5C6B5"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="160" cy="106" r="4" fill={palette.accent} />
          <circle cx="206" cy="113" r="3" fill={palette.accent} />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="160" cy="143" rx="70" ry="24" fill={palette.plate} />
          <path
            d="M119 139c0-13 10-22 23-22 12 0 21 9 21 22-9 7-35 7-44 0Z"
            fill="#FFF7E7"
            stroke={palette.accent}
            strokeWidth="1.5"
          />
          <path
            d="M154 137c0-14 11-24 25-24s24 10 24 24c-10 8-39 8-49 0Z"
            fill={palette.food}
          />
          <path
            d="M164 123c4-3 9-3 13 0M176 133c4-2 8-1 11 1"
            stroke="#F4D3B8"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M104 105c5-9 11-12 19-13M218 101c6 2 10 7 11 13"
            stroke={palette.accent}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
        </g>
      );
  }
}

export function DishPlaceholder({
  category,
  name,
  className,
}: {
  category: DishCategory;
  name: string;
  className?: string;
}) {
  const palette = PALETTES[hashString(name) % PALETTES.length];
  const tilt = (hashString(name) % 7) - 3;

  return (
    <svg
      viewBox="0 0 320 240"
      preserveAspectRatio="xMidYMid slice"
      className={cn('h-full w-full', className)}
      aria-hidden="true"
    >
      <rect width="320" height="240" fill={palette.bg} />
      <ellipse
        cx="58"
        cy="38"
        rx="92"
        ry="66"
        fill={palette.blob}
        opacity="0.55"
      />
      <ellipse
        cx="280"
        cy="208"
        rx="88"
        ry="62"
        fill={palette.blob}
        opacity="0.42"
      />
      <circle cx="262" cy="52" r="6" fill={palette.accent} opacity="0.55" />
      <circle cx="61" cy="193" r="4" fill={palette.food} opacity="0.4" />
      <circle cx="238" cy="192" r="3" fill={palette.food} opacity="0.35" />
      <path
        d="M76 72c8-7 18-8 26-2M218 74c8-6 17-6 24 0"
        stroke={palette.accent}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity="0.35"
      />

      <g transform={`rotate(${tilt} 160 150)`}>
        <ellipse cx="160" cy="158" rx="102" ry="38" fill="#FFFFFF" opacity="0.2" />
        <ellipse
          cx="160"
          cy="152"
          rx="96"
          ry="34"
          fill={palette.plate}
          opacity="0.95"
        />
        <ellipse
          cx="160"
          cy="150"
          rx="81"
          ry="27"
          fill={palette.bg}
          opacity="0.55"
        />
        <FoodShapes category={category} palette={palette} />
      </g>

      <path
        d="M137 83c-4-9 3-14 0-22M160 80c-4-10 4-15 0-24M183 83c-4-9 3-14 0-22"
        stroke={palette.plate}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        opacity="0.72"
      />
    </svg>
  );
}
