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

type Motif =
  | DishCategory
  | 'FISH'
  | 'RIBS'
  | 'BEEF'
  | 'CHICKEN'
  | 'SHRIMP'
  | 'SEAFOOD'
  | 'EGG'
  | 'TOFU'
  | 'DUMPLING'
  | 'NOODLE';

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

const MOTIF_RULES: Array<[Motif, RegExp]> = [
  ['FISH', /鱼(?!香)/],
  ['RIBS', /排骨|肋排/],
  ['BEEF', /牛/],
  ['CHICKEN', /鸡(?!蛋)|鸭(?!蛋)|鹅(?!蛋)/],
  ['SHRIMP', /虾|蟹/],
  ['SEAFOOD', /海蛎|生蚝|牡蛎|蛤|蚬|蛏|螺|扇贝|鱿鱼|墨鱼|章鱼|海参|海鲜/],
  ['TOFU', /豆腐/],
  ['DUMPLING', /饺|馄饨|云吞|馒头|烧麦|小笼包|灌汤包/],
  ['NOODLE', /面(?!包)|米线|河粉|粉条|粉丝/],
  ['EGG', /蛋/],
];

function motifOf(category: DishCategory, name: string): Motif {
  if (category === 'SOUP' || category === 'DESSERT') return category;
  for (const [motif, pattern] of MOTIF_RULES) {
    if (pattern.test(name)) return motif;
  }
  return category;
}

function Dumpling({
  transform,
  fill,
  stroke,
}: {
  transform: string;
  fill: string;
  stroke: string;
}) {
  return (
    <g transform={transform}>
      <path
        d="M-28 0c0-15 13-26 28-26s28 11 28 26c-9 7-47 7-56 0Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.5"
      />
      <path
        d="M-18-20c2 4 3 7 3 11M-2-26c2 4 2 8 2 13M14-24c1 4 1 8 0 12"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function FoodShapes({
  motif,
  palette,
}: {
  motif: Motif;
  palette: Palette;
}) {
  switch (motif) {
    case 'FISH':
      return (
        <g>
          <ellipse
            cx="160"
            cy="150"
            rx="66"
            ry="17"
            fill={palette.foodDeep}
            opacity="0.28"
          />
          <path d="M205 138l28-21-6 21 6 21-28-21Z" fill={palette.foodDeep} />
          <path
            d="M98 138c10-20 34-29 58-27 24 2 42 12 52 27-10 15-28 25-52 27-24 2-48-7-58-27Z"
            fill={palette.food}
          />
          <path
            d="M120 122c-4 10-4 22 0 32"
            stroke={palette.foodDeep}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            opacity="0.5"
          />
          <circle cx="110" cy="134" r="3.6" fill="#FFF6E8" />
          <circle cx="110.5" cy="134" r="1.6" fill={palette.foodDeep} />
          <path
            d="M140 120c-3 12-3 24 0 36M160 117c-3 14-3 28 0 42M180 120c-3 12-3 26 0 38"
            stroke="#F6D3B6"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.6"
          />
          <path
            d="M130 114c10-6 20-8 30-6M170 112c8-2 15 0 21 3"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="150" cy="110" r="3" fill={palette.accent} />
          <circle cx="192" cy="116" r="2.6" fill={palette.accent} />
        </g>
      );
    case 'RIBS':
      return (
        <g>
          <ellipse
            cx="160"
            cy="150"
            rx="64"
            ry="18"
            fill={palette.foodDeep}
            opacity="0.28"
          />
          <g transform="rotate(-6 136 128)">
            <rect
              x="108"
              y="116"
              width="56"
              height="24"
              rx="11"
              fill={palette.food}
            />
            <circle cx="106" cy="128" r="7" fill="#F7EBDD" />
            <circle
              cx="106"
              cy="128"
              r="3.2"
              fill={palette.foodDeep}
              opacity="0.35"
            />
            <path
              d="M122 122c8-3 16-3 24-1"
              stroke="#F3C7A8"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.6"
            />
          </g>
          <g transform="rotate(4 166 140)">
            <rect
              x="136"
              y="128"
              width="58"
              height="25"
              rx="12"
              fill={palette.foodDeep}
            />
            <circle cx="192" cy="140" r="7" fill="#F7EBDD" />
            <circle
              cx="192"
              cy="140"
              r="3.2"
              fill={palette.foodDeep}
              opacity="0.35"
            />
            <path
              d="M152 134c8-3 16-3 24-1"
              stroke="#F3C7A8"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.5"
            />
          </g>
          <g transform="rotate(-3 178 118)">
            <rect
              x="156"
              y="106"
              width="52"
              height="22"
              rx="10"
              fill={palette.food}
            />
            <circle cx="204" cy="117" r="6.5" fill="#F7EBDD" />
            <path
              d="M168 112c7-2 14-2 21 0"
              stroke="#F3C7A8"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
          </g>
          <circle cx="128" cy="110" r="2.2" fill="#FFF6E8" />
          <circle cx="172" cy="102" r="2" fill="#FFF6E8" />
          <path
            d="M106 150c4-6 9-9 15-10M214 144c-3-6-8-9-14-11"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'BEEF':
      return (
        <g>
          <ellipse
            cx="160"
            cy="160"
            rx="70"
            ry="14"
            fill={palette.foodDeep}
            opacity="0.24"
          />
          <path
            d="M102 128c0 28 26 42 58 42s58-14 58-42H102Z"
            fill={palette.plate}
          />
          <path
            d="M116 140c6 14 23 23 44 23s38-9 44-23"
            stroke={palette.bg}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            opacity="0.6"
          />
          <path
            d="M106 128c6-15 27-24 54-24s48 9 54 24c-12 7-96 7-108 0Z"
            fill={palette.foodDeep}
          />
          <rect
            x="124"
            y="102"
            width="25"
            height="18"
            rx="6"
            fill={palette.foodDeep}
            transform="rotate(-8 136 111)"
          />
          <rect
            x="148"
            y="98"
            width="23"
            height="17"
            rx="6"
            fill="#F6D9B8"
            transform="rotate(6 159 106)"
          />
          <rect
            x="170"
            y="103"
            width="23"
            height="17"
            rx="6"
            fill={palette.food}
            transform="rotate(-4 181 111)"
          />
          <circle cx="142" cy="96" r="4.2" fill={palette.accent} />
          <circle cx="180" cy="95" r="3.8" fill={palette.accent} />
          <path
            d="M112 116c5-5 12-8 19-9"
            stroke="#F3C7A8"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            opacity="0.5"
          />
        </g>
      );
    case 'CHICKEN':
      return (
        <g>
          <ellipse
            cx="150"
            cy="152"
            rx="58"
            ry="16"
            fill={palette.foodDeep}
            opacity="0.26"
          />
          <path
            d="M175 143 205 164"
            stroke="#F7EBDD"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <circle cx="209" cy="167" r="8" fill="#F7EBDD" />
          <circle cx="202" cy="172" r="5.5" fill="#F7EBDD" />
          <ellipse
            cx="138"
            cy="120"
            rx="44"
            ry="31"
            fill={palette.food}
            transform="rotate(-22 138 120)"
          />
          <path
            d="M158 136c9 7 17 11 22 12-2 6-9 10-17 9-7-1-12-5-14-10Z"
            fill={palette.food}
          />
          <path
            d="M110 102c10-10 24-15 38-14"
            stroke="#F3C7A8"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.65"
          />
          <path
            d="M112 136c10-6 23-7 34-3"
            stroke={palette.foodDeep}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.3"
          />
          <circle cx="150" cy="103" r="2.4" fill="#FFF6E8" />
          <circle cx="166" cy="114" r="2.2" fill="#FFF6E8" />
          <path
            d="M102 148c4-6 9-10 16-12"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'SHRIMP':
      return (
        <g>
          <ellipse
            cx="158"
            cy="142"
            rx="56"
            ry="16"
            fill={palette.foodDeep}
            opacity="0.24"
          />
          <path
            d="M112 156c-24-8-35-30-27-50 7-18 27-27 46-21"
            stroke={palette.food}
            strokeWidth="20"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M112 156c-24-8-35-30-27-50 7-18 27-27 46-21"
            stroke={palette.foodDeep}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
            opacity="0.18"
          />
          <path
            d="M100 128c6 3 12 3 18 1M110 110c5 2 11 1 15-1M126 97c5 0 9-2 13-5"
            stroke="#F7D9C4"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
          <ellipse
            cx="134"
            cy="86"
            rx="13"
            ry="10"
            fill={palette.foodDeep}
            transform="rotate(-32 134 86)"
          />
          <circle cx="138.5" cy="83.5" r="2.2" fill="#FFF6E8" />
          <path
            d="M129 78c-3-5-6-8-10-10M142 74c0-5 2-9 4-12"
            stroke={palette.foodDeep}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
          />
          <path
            d="M112 158l-16 4 9 9-10 8 18-1Z"
            fill={palette.foodDeep}
          />
          <circle cx="176" cy="118" r="2.4" fill={palette.leaf} />
          <circle cx="186" cy="132" r="2.1" fill={palette.leaf} />
        </g>
      );
    case 'SEAFOOD':
      return (
        <g>
          <ellipse
            cx="160"
            cy="150"
            rx="66"
            ry="18"
            fill={palette.foodDeep}
            opacity="0.24"
          />
          <g transform="rotate(14 196 118)">
            <path
              d="M196 132c-14-2-24-10-24-20 0-8 8-14 24-14s24 6 24 14c0 10-10 18-24 20Z"
              fill="#F3D9C4"
            />
            <path
              d="M196 132v-32M186 129c-3-8-4-16-3-24M206 129c3-8 4-16 3-24"
              stroke={palette.accent}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
          </g>
          <g transform="rotate(-6 138 128)">
            <path
              d="M138 148c-17-3-30-13-30-26 0-10 10-18 30-18s30 8 30 18c0 13-13 23-30 26Z"
              fill="#F7EBDD"
            />
            <path
              d="M138 148v-42M124 144c-4-10-5-20-4-30M152 144c4-10 5-20 4-30"
              stroke={palette.accent}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.5"
            />
            <path
              d="M138 118c-9 0-15 6-15 13 0 6 7 11 15 11s15-5 15-11c0-7-6-13-15-13Z"
              fill={palette.food}
            />
            <circle cx="133" cy="126" r="3.2" fill="#F3C7A8" opacity="0.85" />
            <circle cx="142" cy="131" r="2.2" fill="#F3C7A8" opacity="0.7" />
            <circle cx="150" cy="121" r="2.6" fill="#FFF6E8" />
          </g>
          <circle
            cx="196"
            cy="146"
            r="3"
            fill="none"
            stroke={palette.accent}
            strokeWidth="2"
            opacity="0.6"
          />
          <circle
            cx="206"
            cy="138"
            r="2.2"
            fill="none"
            stroke={palette.accent}
            strokeWidth="1.8"
            opacity="0.5"
          />
          <path
            d="M104 112c4-5 10-8 16-8"
            stroke={palette.leaf}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'EGG':
      return (
        <g>
          <ellipse
            cx="160"
            cy="150"
            rx="64"
            ry="18"
            fill={palette.foodDeep}
            opacity="0.24"
          />
          <circle cx="121" cy="136" r="10" fill={palette.food} />
          <circle cx="199" cy="134" r="9" fill={palette.foodDeep} />
          <path
            d="M117 132c3-2 6-2 9 0M195 130c2-2 5-2 8 0"
            stroke="#F1C4AC"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
          <path
            d="M118 139c-14-10-12-27 4-34 10-5 18-2 26 0 6-12 24-16 34-6 5 5 6 10 5 15 12 2 20 12 17 22-4 12-18 17-30 14-6 8-18 10-27 5-8-4-10-11-9-16-8 3-16 2-20 0Z"
            fill="#FFF8EC"
          />
          <circle cx="162" cy="123" r="13" fill={palette.accent} />
          <circle cx="157" cy="118" r="4" fill="#FBE3B8" opacity="0.9" />
          <circle cx="146" cy="145" r="2.4" fill={palette.leaf} />
          <circle cx="174" cy="144" r="2.2" fill={palette.leaf} />
        </g>
      );
    case 'TOFU':
      return (
        <g>
          <ellipse
            cx="160"
            cy="149"
            rx="64"
            ry="18"
            fill={palette.foodDeep}
            opacity="0.26"
          />
          <ellipse
            cx="160"
            cy="138"
            rx="58"
            ry="17"
            fill={palette.food}
            opacity="0.9"
          />
          <g transform="rotate(-6 130 127)">
            <rect
              x="112"
              y="112"
              width="36"
              height="30"
              rx="7"
              fill="#FFF7E7"
            />
            <rect
              x="112"
              y="136"
              width="36"
              height="8"
              rx="4"
              fill={palette.foodDeep}
              opacity="0.35"
            />
          </g>
          <g transform="rotate(5 167 122)">
            <rect
              x="148"
              y="102"
              width="38"
              height="32"
              rx="7"
              fill="#FFFBEF"
            />
            <rect
              x="148"
              y="128"
              width="38"
              height="8"
              rx="4"
              fill={palette.foodDeep}
              opacity="0.35"
            />
          </g>
          <g transform="rotate(-3 196 134)">
            <rect
              x="180"
              y="120"
              width="34"
              height="28"
              rx="7"
              fill="#FFF7E7"
            />
            <rect
              x="180"
              y="142"
              width="34"
              height="7"
              rx="3.5"
              fill={palette.foodDeep}
              opacity="0.35"
            />
          </g>
          <circle cx="150" cy="143" r="2.2" fill={palette.foodDeep} />
          <circle cx="170" cy="145" r="2" fill={palette.foodDeep} />
          <circle cx="188" cy="148" r="2.2" fill={palette.foodDeep} />
          <path
            d="M126 96c8-4 16-5 24-3"
            stroke={palette.leaf}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'DUMPLING':
      return (
        <g>
          <ellipse
            cx="160"
            cy="148"
            rx="66"
            ry="18"
            fill={palette.foodDeep}
            opacity="0.24"
          />
          <Dumpling
            transform="translate(134 146) rotate(-6)"
            fill="#FFFAEC"
            stroke={palette.accent}
          />
          <Dumpling
            transform="translate(190 142) rotate(5)"
            fill="#FFF6E2"
            stroke={palette.accent}
          />
          <Dumpling
            transform="translate(162 126) rotate(-1)"
            fill="#FFFBEF"
            stroke={palette.food}
          />
          <circle cx="120" cy="108" r="2.4" fill={palette.leaf} />
          <circle cx="206" cy="118" r="2.2" fill={palette.leaf} />
          <path
            d="M96 124c4-6 9-9 15-10"
            stroke={palette.leaf}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.8"
          />
        </g>
      );
    case 'NOODLE':
      return (
        <g>
          <ellipse
            cx="160" cy="158"
            rx="70"
            ry="15"
            fill={palette.foodDeep}
            opacity="0.24"
          />
          <path
            d="M100 126c0 32 27 48 60 48s60-16 60-48H100Z"
            fill={palette.plate}
          />
          <path
            d="M114 140c6 17 24 27 46 27s40-10 46-27"
            stroke={palette.bg}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            opacity="0.6"
          />
          <ellipse
            cx="160"
            cy="126"
            rx="58"
            ry="16"
            fill={palette.accent}
            opacity="0.35"
          />
          <path
            d="M112 124c8-6 18-6 26 0 8 6 18 6 26 0 8-6 18-6 26 0"
            stroke="#FBEBD2"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M118 115c7-5 16-5 23 0 7 5 16 5 23 0 7-5 16-5 23 0"
            stroke="#FFF6E4"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />
          <circle cx="192" cy="110" r="9" fill="#FFF8EC" />
          <circle cx="192" cy="110" r="4.5" fill={palette.accent} />
          <path
            d="M126 106c4-4 9-6 14-6"
            stroke={palette.leaf}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M168 100c4-3 8-4 13-4"
            stroke={palette.leaf}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
        </g>
      );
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
  const motif = motifOf(category, name);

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
        <FoodShapes motif={motif} palette={palette} />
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
