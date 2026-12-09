import { createContext, useContext, useId } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { crestTier, lockedTone, mixHex as mix } from '@/lib/dashboard/kingdom-worlds';
import type { Kingdom, KingdomEmblem as EmblemKind } from '@/lib/dashboard/kingdoms';

/**
 * A university's crest, ported from simplytk.com's KingdomEmblem: a sculpted heraldic shield
 * with a bevelled metal rim, a deep enamel field in the university's colour and its campus in
 * miniature as an embossed charge, from Oxbridge's spires and punt to Derbypool's trophy. The
 * crest grows grander up the road: silver first, then gold, then laurels, a crown, jewels and,
 * for Derbypool alone, rays. Drawn on the site's 64 unit grid with react-native-svg; every
 * gradient id comes from useId, so any number of crests can share a screen.
 *
 * A locked crest keeps its shape in cool grey with a small padlock, so the road ahead still
 * reads. The site greys it with an SVG filter; here every colour goes through the same sums
 * (`lockedTone`), since native SVG filters are patchy. The site's soft drop shadow is a dark
 * copy of the shield a little lower.
 */

/** Every colour of a crest passes through this: as drawn, or greyed while locked. */
const ToneContext = createContext<(colour: string) => string>((colour) => colour);
function useTone() {
  return useContext(ToneContext);
}

export function KingdomCrest({
  kingdom,
  locked = false,
  size = 64,
  label,
}: {
  kingdom: Kingdom;
  locked?: boolean;
  size?: number;
  /** When set, the crest is read out with this name; otherwise it is decorative. */
  label?: string;
}) {
  const id = `crest${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  const u = (name: string) => `url(#${id}-${name})`;
  const t = locked ? lockedTone : (colour: string) => colour;
  const tier = crestTier(kingdom.id);
  const metal = tier >= 2 ? GOLD : SILVER;
  const c = kingdom.colour;
  const depth = FIELD_DEPTH[kingdom.emblem];
  const field = depth ? mix(c, depth[0], depth[1]) : c;

  const outer = shield(0);
  const bevel = shield(1.5);
  const enamel = shield(2.8);

  const palette: Palette = {
    m: u('charge'),
    d: t(metal.flat),
    r: t(mix(field, '#000000', 0.55)),
    e: t(mix(field, '#ffffff', 0.3)),
    l: t('#fff7d6'),
  };

  return (
    <ToneContext.Provider value={t}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        style={{ overflow: 'visible' }}
        accessible={!!label}
        accessibilityRole={label ? 'image' : undefined}
        accessibilityLabel={label}
        accessibilityElementsHidden={!label}
        importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}>
        <Defs>
          <LinearGradient id={`${id}-rim`} x1="0.1" y1="0" x2="0.9" y2="1">
            <Stop offset="0" stopColor={t(metal.hi)} />
            <Stop offset="0.2" stopColor={t(metal.a)} />
            <Stop offset="0.48" stopColor={t(metal.b)} />
            <Stop offset="0.74" stopColor={t(metal.c)} />
            <Stop offset="0.88" stopColor={t(metal.a)} />
            <Stop offset="1" stopColor={t(metal.c)} />
          </LinearGradient>
          <LinearGradient id={`${id}-bevel`} x1="0.2" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor={t(metal.d)} />
            <Stop offset="0.45" stopColor={t(metal.c)} />
            <Stop offset="1" stopColor={t(metal.a)} />
          </LinearGradient>
          <LinearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t(metal.hi)} />
            <Stop offset="0.35" stopColor={t(metal.a)} />
            <Stop offset="0.7" stopColor={t(metal.b)} />
            <Stop offset="1" stopColor={t(metal.c)} />
          </LinearGradient>
          <LinearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t(GOLD.hi)} />
            <Stop offset="0.35" stopColor={t(GOLD.a)} />
            <Stop offset="0.7" stopColor={t(GOLD.b)} />
            <Stop offset="1" stopColor={t(GOLD.c)} />
          </LinearGradient>
          <LinearGradient id={`${id}-charge`} gradientUnits="userSpaceOnUse" x1="0" y1="11" x2="0" y2="37">
            <Stop offset="0" stopColor={t(metal.hi)} />
            <Stop offset="0.3" stopColor={t(metal.a)} />
            <Stop offset="0.68" stopColor={t(metal.b)} />
            <Stop offset="1" stopColor={t(metal.c)} />
          </LinearGradient>
          <RadialGradient id={`${id}-field`} cx="0.5" cy="0.3" r="0.78">
            <Stop offset="0" stopColor={t(mix(field, '#ffffff', 0.32))} />
            <Stop offset="0.38" stopColor={t(field)} />
            <Stop offset="0.78" stopColor={t(mix(field, '#000000', 0.38))} />
            <Stop offset="1" stopColor={t(mix(field, '#000000', 0.62))} />
          </RadialGradient>
          <LinearGradient id={`${id}-edge`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t('#ffffff')} stopOpacity="0.95" />
            <Stop offset="0.35" stopColor={t('#ffffff')} stopOpacity="0" />
            <Stop offset="0.6" stopColor={t(metal.edge)} stopOpacity="0" />
            <Stop offset="1" stopColor={t(metal.edge)} stopOpacity="0.9" />
          </LinearGradient>
          <LinearGradient id={`${id}-gloss`} x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0" stopColor={t('#ffffff')} stopOpacity="0.55" />
            <Stop offset="1" stopColor={t('#ffffff')} stopOpacity="0.02" />
          </LinearGradient>
          <RadialGradient id={`${id}-gem`} cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor={t('#ffffff')} />
            <Stop offset="0.25" stopColor={t('#ff8fa6')} />
            <Stop offset="0.6" stopColor={t('#d1173f')} />
            <Stop offset="1" stopColor={t('#5c0418')} />
          </RadialGradient>
          <RadialGradient id={`${id}-sapphire`} cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor={t('#ffffff')} />
            <Stop offset="0.25" stopColor={t('#9cc4ff')} />
            <Stop offset="0.6" stopColor={t('#2459d6')} />
            <Stop offset="1" stopColor={t('#0b1d5c')} />
          </RadialGradient>
          <RadialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={t('#fff2b8')} stopOpacity="0.95" />
            <Stop offset="0.55" stopColor={t('#ffcf4a')} stopOpacity="0.6" />
            <Stop offset="1" stopColor={t('#ffb300')} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`${id}-rays`} gradientUnits="userSpaceOnUse" cx="32" cy="34" r="32">
            <Stop offset="0.3" stopColor={t('#fff3c4')} stopOpacity="1" />
            <Stop offset="0.75" stopColor={t('#ffd24a')} stopOpacity="0.75" />
            <Stop offset="1" stopColor={t('#ffc21a')} stopOpacity="0" />
          </RadialGradient>
          <Pattern id={`${id}-diaper`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45 32 32)">
            <Path d="M0 0h4v4" fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="0.5" />
          </Pattern>
          <ClipPath id={`${id}-clip-outer`}>
            <Path d={outer} />
          </ClipPath>
          <ClipPath id={`${id}-clip-field`}>
            <Path d={enamel} />
          </ClipPath>
        </Defs>

        {tier >= 7 && <Radiance u={u} />}

        {/* The site's drop shadow, as a soft dark copy of the shield a little lower. */}
        <Path d={outer} fill="#000000" opacity={0.22} transform="translate(0 1.6)" />
        <Path d={outer} fill="#000000" opacity={0.12} transform="translate(0 2.4) scale(1.02) translate(-0.64 0)" />

        {tier >= 4 && <Laurels u={u} ribbon={t(field)} gems={tier >= 6} />}

        {/* The rim: polished metal with a chamfer, bright above, dark below. */}
        <Path d={outer} fill={u('rim')} stroke={t(metal.edge)} strokeWidth="0.6" />
        <Path d={bevel} fill={u('bevel')} />
        <Path d={outer} fill="none" stroke={u('edge')} strokeWidth="0.7" />

        {/* The enamel field: the university's colour, lit from above, deep at the edges. */}
        <Path d={enamel} fill={u('field')} />
        <Path d={enamel} fill={u('diaper')} />
        <G clipPath={u('clip-field')}>
          <Path d={enamel} fill="none" stroke="#000" strokeOpacity="0.45" strokeWidth="2.4" />
          <Path d={enamel} fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="0.8" transform="translate(0 -0.6)" />
        </G>

        {/* The charge, embossed: a shadow below, a highlight above, then the metal. */}
        <G transform="translate(32 35.5) scale(1.12) translate(-24 -23.4)">
          <G transform="translate(0 0.85)" opacity="0.6">
            <Glyph kind={kingdom.emblem} p={mono(t(mix(field, '#000000', 0.82)))} />
          </G>
          <G transform="translate(0 -0.45)" opacity="0.7">
            <Glyph kind={kingdom.emblem} p={mono(t('#ffffff'))} />
          </G>
          <Glyph kind={kingdom.emblem} p={palette} />
        </G>

        {tier >= 1 && <Studs u={u} gems={tier >= 6} />}

        {/* A gloss sweep across the top of the shield. */}
        <G clipPath={u('clip-outer')}>
          <Path d="M8 6H56V24.5C47 21 31 22.5 8 31.5Z" fill={u('gloss')} />
        </G>

        {tier >= 5 && <Crown u={u} gems={tier >= 6} field={t(field)} />}

        {locked && <Padlock />}
      </Svg>
    </ToneContext.Provider>
  );
}

/** How much darker than its colour each field is drawn, so a gold charge reads on it. */
const FIELD_DEPTH: Partial<Record<EmblemKind, [string, number]>> = {
  'arts-block': ['#3a0c00', 0.18],
  trophy: ['#3d0a02', 0.58],
};

interface Metal {
  hi: string;
  a: string;
  b: string;
  c: string;
  d: string;
  flat: string;
  edge: string;
}

const GOLD: Metal = {
  hi: '#fffbe8',
  a: '#ffe08a',
  b: '#e3aa31',
  c: '#a2680f',
  d: '#6b4106',
  flat: '#b87d16',
  edge: '#4a2c02',
};

const SILVER: Metal = {
  hi: '#ffffff',
  a: '#eef2f7',
  b: '#bcc6d2',
  c: '#7b8696',
  d: '#4b5462',
  flat: '#8f99a7',
  edge: '#323843',
};

/** The shield outline, inset by i units: a heater shield with a raised top edge, on a 64 unit grid. */
function shield(i: number): string {
  const l = 15 + i;
  const r = 49 - i;
  const t = 14 + i;
  const b = 59 - i * 1.35;
  const top = t - 3.4 + i * 0.15;
  return [
    `M${l} ${t}`,
    `Q32 ${top} ${r} ${t}`,
    `V${t + 16}`,
    `C${r} ${t + 30 - i * 0.6} ${r - 7 + i * 0.4} ${b - 5} 32 ${b}`,
    `C${l + 7 - i * 0.4} ${b - 5} ${l} ${t + 30 - i * 0.6} ${l} ${t + 16}`,
    'Z',
  ].join('');
}

type Ref = (name: string) => string;

/** Derbypool's radiance: a warm glow and a burst of rays behind the shield. */
function Radiance({ u }: { u: Ref }) {
  const rays: string[] = [];
  const count = 24;
  for (let n = 0; n < count; n++) {
    const a = (n / count) * Math.PI * 2;
    const len = n % 2 === 0 ? 31.5 : 25;
    const w = n % 2 === 0 ? 0.1 : 0.07;
    const pt = (angle: number, radius: number) =>
      `${(32 + Math.cos(angle) * radius).toFixed(2)} ${(34 + Math.sin(angle) * radius).toFixed(2)}`;
    rays.push(`M${pt(a - w, 6)}L${pt(a, len)}L${pt(a + w, 6)}Z`);
  }
  const t = useTone();
  return (
    <G>
      <Circle cx="32" cy="34" r="30" fill={u('glow')} />
      <Path d={rays.join('')} fill={u('rays')} />
      {(
        [
          [8.5, 11, 1.2],
          [56, 9.5, 1],
          [58, 47, 0.8],
        ] as const
      ).map(([x, y, k]) => (
        <Path
          key={x}
          d="M0-3.2Q.4-.4 3.2 0Q.4.4 0 3.2Q-.4.4-3.2 0Q-.4-.4 0-3.2Z"
          transform={`translate(${x} ${y}) scale(${k})`}
          fill={t('#fffbe6')}
        />
      ))}
    </G>
  );
}

/** Two gold laurel branches round the shield, tied with a ribbon in the field's colour. */
function Laurels({ u, ribbon, gems }: { u: Ref; ribbon: string; gems: boolean }) {
  const t = useTone();
  const leaves: { x: number; y: number; rot: number }[] = [];
  const cx = 32;
  const cy = 35;
  const radius = 25.5;
  for (let deg = 112; deg <= 214; deg += 11) {
    const a = (deg * Math.PI) / 180;
    const tangent = deg + 90;
    for (const side of [-1, 1]) {
      const off = 2.1 * side;
      leaves.push({
        x: cx + Math.cos(a) * (radius + off),
        y: cy + Math.sin(a) * (radius + off),
        rot: tangent + 32 * side,
      });
    }
  }
  const tipA = (222 * Math.PI) / 180;
  const tip = {
    x: cx + Math.cos(tipA) * radius,
    y: cy + Math.sin(tipA) * radius,
  };
  const branch = (
    <>
      <Path
        d={`M30.5 61.5A${radius} ${radius} 0 0 1 ${tip.x.toFixed(2)} ${tip.y.toFixed(2)}`}
        fill="none"
        stroke={t(GOLD.c)}
        strokeWidth="1.1"
        strokeLinecap="round"
        transform="translate(1.5 -1.5)"
      />
      {leaves.map(({ x, y, rot }) => (
        <Leaf key={`${x.toFixed(2)},${y.toFixed(2)}`} x={x} y={y} rot={rot} fill={u('gold')} />
      ))}
      <Leaf x={tip.x} y={tip.y} rot={222 + 90} fill={u('gold')} size={0.9} />
    </>
  );
  return (
    <G>
      {branch}
      <G transform="translate(64 0) scale(-1 1)">{branch}</G>
      <Path
        d="M26.5 58.5 32 60.6l5.5-2.1 1.4 4.2-3.2-.6L32 62l-3.7.7-3.2.6Z"
        fill={ribbon}
        stroke={t(GOLD.edge)}
        strokeWidth="0.4"
      />
      <Path d="M28.5 59.4 32 60.8l3.5-1.4" fill="none" stroke={t('#fff')} strokeOpacity="0.35" strokeWidth="0.5" />
      {gems && <Gem x={32} y={60.6} r={1.5} fill={u('gem')} />}
    </G>
  );
}

/** One pointed laurel leaf with a midrib, centred on (x, y). */
function Leaf({ x, y, rot, fill, size = 1 }: { x: number; y: number; rot: number; fill: string; size?: number }) {
  const t = useTone();
  return (
    <G transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(${size})`}>
      <Path d="M-3.6 0Q-.6-1.9 3.6 0Q-.6 1.9-3.6 0Z" fill={fill} stroke={t(GOLD.edge)} strokeOpacity="0.6" strokeWidth="0.3" />
      <Path d="M-2.8 0H2.6" stroke={t(GOLD.c)} strokeOpacity="0.7" strokeWidth="0.25" />
    </G>
  );
}

/** Rivets on the rim, or jewels on the grandest crests. */
function Studs({ u, gems }: { u: Ref; gems: boolean }) {
  const at: [number, number][] = [
    [16.5, 30],
    [47.5, 30],
    [17.4, 16.4],
    [46.6, 16.4],
  ];
  const t = useTone();
  return (
    <G>
      {at.map(([x, y], n) =>
        gems && n < 2 ? (
          <Gem key={`${x},${y}`} x={x} y={y} r={1.15} fill={u('sapphire')} />
        ) : (
          <G key={`${x},${y}`}>
            <Circle cx={x} cy={y + 0.25} r="0.85" fill={t('#000')} opacity="0.35" />
            <Circle cx={x} cy={y} r="0.8" fill={u('metal')} />
            <Circle cx={x - 0.25} cy={y - 0.28} r="0.28" fill={t('#fff')} opacity="0.9" />
          </G>
        ),
      )}
    </G>
  );
}

/** A faceted jewel with a bright point of light. */
function Gem({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const t = useTone();
  return (
    <G>
      <Circle cx={x} cy={y} r={r + 0.35} fill={t(GOLD.c)} stroke={t(GOLD.edge)} strokeWidth="0.25" />
      <Circle cx={x} cy={y} r={r} fill={fill} />
      <Circle cx={x - r * 0.35} cy={y - r * 0.38} r={r * 0.28} fill={t('#fff')} opacity="0.95" />
    </G>
  );
}

/** A gold crown worn on the shield's top edge, set with jewels on the grandest crests. */
function Crown({ u, gems, field }: { u: Ref; gems: boolean; field: string }) {
  const t = useTone();
  return (
    <G>
      <Path
        d="M21.6 14.6 20.3 5.4l5.6 4.7L32 2.6l6.1 7.5 5.6-4.7-1.3 9.2Z"
        fill={u('gold')}
        stroke={t(GOLD.edge)}
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      <Path d="M23.3 13.2 22.6 8.4l3.4 2.9L32 5.4" fill="none" stroke={t('#fff')} strokeOpacity="0.6" strokeWidth="0.45" />
      <Path d="M21.4 12.2h21.2v3.8H21.4Z" fill={field} stroke={t(GOLD.edge)} strokeWidth="0.5" />
      <Path d="M21.4 12.2h21.2v1.1H21.4ZM21.4 14.9h21.2v1.1H21.4Z" fill={u('gold')} />
      <G>
        {[
          [20.3, 5.4],
          [32, 2.6],
          [43.7, 5.4],
        ].map(([x, y]) => (
          <G key={x}>
            <Circle cx={x} cy={y} r="1.35" fill={u('gold')} stroke={t(GOLD.edge)} strokeWidth="0.35" />
            <Circle cx={x - 0.4} cy={y - 0.45} r="0.4" fill={t('#fff')} opacity="0.9" />
          </G>
        ))}
      </G>
      {gems ? (
        <>
          <Gem x={26.4} y={14.1} r={0.85} fill={u('sapphire')} />
          <Gem x={32} y={14.1} r={1.05} fill={u('gem')} />
          <Gem x={37.6} y={14.1} r={0.85} fill={u('sapphire')} />
        </>
      ) : (
        <G fill={u('gold')}>
          <Circle cx="26.4" cy="14.1" r="0.7" />
          <Circle cx="32" cy="14.1" r="0.85" />
          <Circle cx="37.6" cy="14.1" r="0.7" />
        </G>
      )}
    </G>
  );
}

/** A small padlock in the corner of a crest still to be reached. */
function Padlock() {
  return (
    <G>
      <Circle cx="50.5" cy="52.5" r="6.4" fill="#2c313a" stroke="#c7ced8" strokeWidth="0.8" />
      <Circle cx="50.5" cy="52.5" r="5.6" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="0.5" />
      <Path d="M48.9 52v-1.7a1.6 1.6 0 0 1 3.2 0V52" fill="none" stroke="#e6ebf1" strokeWidth="0.95" />
      <Rect x="47.6" y="51.8" width="5.8" height="4.3" rx="0.7" fill="#e6ebf1" />
      <Circle cx="50.5" cy="53.6" r="0.55" fill="#2c313a" />
      <Path d="M50.5 53.8v1.1" stroke="#2c313a" strokeWidth="0.5" />
    </G>
  );
}

/**
 * The colours a charge is drawn in: m the polished metal, d a darker metal,
 * r the recess cut into it (windows, doors), e a lit tint of the field and
 * l a bright point of light. The emboss passes draw it in one colour.
 */
interface Palette {
  m: string;
  d: string;
  r: string;
  e: string;
  l: string;
}

function mono(colour: string): Palette {
  return { m: colour, d: colour, r: colour, e: colour, l: colour };
}

/** Small arched windows, cut into the stone. */
function Lights({ at, fill }: { at: [number, number][]; fill: string }) {
  return (
    <G fill={fill}>
      {at.map(([x, y]) => (
        <Path key={`${x},${y}`} d={`M${x - 0.6} ${y + 1.8}v-1.2a.6.6 0 0 1 1.2 0v1.2Z`} />
      ))}
    </G>
  );
}

/** Each university's charge, on a 48 unit grid centred on (24, 23.4). */
function Glyph({ kind, p }: { kind: EmblemKind; p: Palette }) {
  switch (kind) {
    // Oxbridge: two dreaming spires over a quad, and a punt on the river.
    case 'spires':
      return (
        <>
          <Path d="M15.8 30.5v-8.4l2-1.8v-1l1-7.4 1 7.4v1l2 1.8v8.4Z" fill={p.m} />
          <Path d="M25.6 30.5v-9.8l2.1-1.9v-1.2l1.1-8.4 1.1 8.4v1.2l2.1 1.9v9.8Z" fill={p.m} />
          <Path d="M21 30.5v-5.8l2.7-2.1 2.7 2.1v5.8Z" fill={p.d} />
          <Lights
            at={[
              [18.8, 24],
              [18.8, 27.3],
              [28.8, 22.8],
              [28.8, 26.6],
              [23.7, 26.8],
            ]}
            fill={p.r}
          />
          <Path
            d="M14.2 32.8c1.6-1 3.2-1 4.8 0s3.2 1 4.8 0 3.2-1 4.8 0 3.2 1 4.8 0"
            fill="none"
            stroke={p.e}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <Path d="M18.2 34.4h10.6l-1.2 1.7h-8.2Z" fill={p.m} />
          <Path d="m27.6 34.4 2.8-7.8" stroke={p.d} strokeWidth="0.8" strokeLinecap="round" />
          <Circle cx="26.9" cy="32.9" r="0.95" fill={p.m} />
        </>
      );
    // Koxbridge: a Strand portico joined to a fenland spire.
    case 'portico':
      return (
        <>
          <Path d="M13.8 19.6 21.4 14.6l7.6 5Z" fill={p.m} />
          <Path d="M17.6 18.6 21.4 16.2l3.8 2.4Z" fill={p.r} />
          <Rect x="13.8" y="19.6" width="15.2" height="1.8" fill={p.d} />
          <G fill={p.m}>
            <Rect x="14.9" y="21.9" width="1.7" height="8.6" />
            <Rect x="18.5" y="21.9" width="1.7" height="8.6" />
            <Rect x="22.1" y="21.9" width="1.7" height="8.6" />
            <Rect x="25.7" y="21.9" width="1.7" height="8.6" />
          </G>
          <Rect x="13.4" y="30.5" width="16" height="1.4" fill={p.d} />
          <Rect x="12.6" y="31.9" width="17.6" height="1.6" fill={p.m} />
          <Path d="M30 33.5V20.4l1.7-1.5V18l.95-7.4.95 7.4v.9l1.7 1.5v13.1Z" fill={p.m} />
          <Lights
            at={[
              [32.65, 22.4],
              [32.65, 26.6],
            ]}
            fill={p.r}
          />
          <Circle cx="32.65" cy="10.3" r="0.8" fill={p.l} />
        </>
      );
    // Oxbrimp: an old spire beside a glass and steel tower with a copper cap.
    case 'glass-tower':
      return (
        <>
          <Path d="M14.8 34V22.6l1.9-1.7v-1.2l1.1-7.8 1.1 7.8v1.2l1.9 1.7V34Z" fill={p.m} />
          <Lights
            at={[
              [17.8, 24.4],
              [17.8, 28.4],
            ]}
            fill={p.r}
          />
          <Path d="M23.4 16.6h9v17.4h-9Z" fill={p.m} />
          <G stroke={p.r} strokeWidth="0.5">
            <Path d="M26.4 16.6v17.4M29.4 16.6v17.4" />
            <Path d="M23.4 19.6h9M23.4 22.6h9M23.4 25.6h9M23.4 28.6h9M23.4 31.6h9" />
          </G>
          <Path d="M23.4 16.6h1.6v17.4h-1.6Z" fill={p.l} opacity="0.55" />
          <Path d="M24.3 16.6a3.6 3.6 0 0 1 7.2 0Z" fill={p.d} />
          <Path d="M27.9 13v-2.6" stroke={p.m} strokeWidth="0.9" strokeLinecap="round" />
          <Rect x="12.8" y="34" width="22.4" height="1.6" rx="0.8" fill={p.m} />
        </>
      );
    // Woxbridge: a concrete arts centre beside a college spire.
    case 'arts-block':
      return (
        <>
          <Rect x="13.6" y="25.4" width="14" height="8.6" fill={p.m} />
          <Rect x="15.4" y="19.8" width="14" height="5.6" fill={p.d} />
          <Rect x="18.4" y="14.8" width="5.6" height="5" fill={p.m} />
          <Rect x="15.4" y="22" width="14" height="1.3" fill={p.l} opacity="0.85" />
          <G fill={p.r}>
            <Rect x="15.6" y="27.4" width="1.1" height="5" />
            <Rect x="18.2" y="27.4" width="1.1" height="5" />
            <Rect x="20.8" y="27.4" width="1.1" height="5" />
            <Rect x="23.4" y="27.4" width="1.1" height="5" />
          </G>
          <Path d="M29.4 34V21.4l1.7-1.5V19l1.05-8 1.05 8v.9l1.7 1.5V34Z" fill={p.m} />
          <Lights
            at={[
              [32.15, 23.2],
              [32.15, 27.4],
            ]}
            fill={p.r}
          />
          <Rect x="12.6" y="34" width="23" height="1.6" rx="0.8" fill={p.m} />
        </>
      );
    // Mimperial: a great dome on its portico, joined to a campanile.
    case 'great-dome':
      return (
        <>
          <Path d="M14.2 22.6a7.3 7.3 0 0 1 14.6 0Z" fill={p.m} />
          <Path d="M16.6 21.4a5.2 5.2 0 0 1 4.4-4.4" fill="none" stroke={p.l} strokeWidth="0.7" />
          <Rect x="20.6" y="13.9" width="1.8" height="1.8" fill={p.m} />
          <Rect x="13.2" y="22.6" width="16.6" height="2" fill={p.d} />
          <G fill={p.m}>
            <Rect x="14.3" y="25.1" width="1.5" height="6.1" />
            <Rect x="17.3" y="25.1" width="1.5" height="6.1" />
            <Rect x="20.3" y="25.1" width="1.5" height="6.1" />
            <Rect x="23.3" y="25.1" width="1.5" height="6.1" />
            <Rect x="26.3" y="25.1" width="1.5" height="6.1" />
          </G>
          <Rect x="12.8" y="31.2" width="17.4" height="1.8" fill={p.m} />
          <Rect x="30.6" y="16.4" width="3.8" height="16.6" fill={p.m} />
          <Path d="M30.3 16.4a2.2 2.5 0 0 1 4.4 0Z" fill={p.d} />
          <Path d="M32.5 13.9v-2.6" stroke={p.m} strokeWidth="0.9" strokeLinecap="round" />
          <Lights
            at={[
              [32.5, 18.4],
              [32.5, 22.8],
            ]}
            fill={p.r}
          />
        </>
      );
    // Stanbridge: a palm tree leaning on a chapel with four pinnacles.
    case 'palm-chapel':
      return (
        <>
          <Rect x="21.4" y="21.2" width="12.4" height="12.2" fill={p.m} />
          <Path d="M21 21.2 27.6 16.2l6.6 5Z" fill={p.d} />
          <G fill={p.m}>
            <Path d="M20.5 33.4V17.8l.85-2.8.85 2.8v15.6Z" />
            <Path d="M33 33.4V17.8l.85-2.8.85 2.8v15.6Z" />
          </G>
          <G fill={p.r}>
            <Path d="M23.4 31.6v-6.2a.8.8 0 0 1 1.6 0v6.2Z" />
            <Path d="M26.8 31.6v-6.2a.8.8 0 0 1 1.6 0v6.2Z" />
            <Path d="M30.2 31.6v-6.2a.8.8 0 0 1 1.6 0v6.2Z" />
          </G>
          <Path d="M17.4 34c.4-4.8.1-9.6-1.2-14.6" fill="none" stroke={p.d} strokeWidth="1.6" strokeLinecap="round" />
          <G fill={p.m}>
            <Path d="M16.2 19.4c-1.7-2.7-3.8-3.1-5.3-1.6 2.1-.2 3.6.4 5.3 1.6Z" />
            <Path d="M16.2 19.4c.4-3.1 2.5-4.6 4.8-4-1.9.6-3.3 1.9-4.8 4Z" />
            <Path d="M16.2 19.4c2.7-1 4.8-.2 5.6 1.9-1.7-1.3-3.5-1.7-5.6-1.9Z" />
            <Path d="M16.2 19.4c-2.7-.6-4.6.6-5 2.7 1.5-1.5 3.1-2.3 5-2.7Z" />
            <Path d="M16.2 19.4c-.8-2.9-.2-4.8 1.5-5.6-.6 1.7-1 3.5-1.5 5.6Z" />
          </G>
          <Circle cx="16.6" cy="20.2" r="0.75" fill={p.l} />
          <Rect x="12.8" y="33.4" width="22.6" height="1.6" rx="0.8" fill={p.m} />
        </>
      );
    // Harvford: a domed library rotunda over an open book.
    case 'rotunda':
      return (
        <>
          <Path d="M17.4 20.6a6.6 6.6 0 0 1 13.2 0Z" fill={p.m} />
          <Path d="M19.5 19.4a4.7 4.7 0 0 1 3.5-3.7" fill="none" stroke={p.l} strokeWidth="0.7" />
          <Rect x="22.8" y="12.2" width="2.4" height="2.3" fill={p.m} />
          <Path d="M24 12.2v-1.8" stroke={p.m} strokeWidth="0.85" strokeLinecap="round" />
          <Rect x="16.2" y="20.6" width="15.6" height="1.7" fill={p.d} />
          <G fill={p.m}>
            <Rect x="17" y="22.7" width="1.4" height="5" />
            <Rect x="20.05" y="22.7" width="1.4" height="5" />
            <Rect x="23.3" y="22.7" width="1.4" height="5" />
            <Rect x="26.55" y="22.7" width="1.4" height="5" />
            <Rect x="29.6" y="22.7" width="1.4" height="5" />
          </G>
          <Rect x="15.4" y="27.7" width="17.2" height="1.5" fill={p.d} />
          <Path d="M14.2 30.4c3.3-.9 6.6-.6 9.8 1v4.6c-3.2-1.6-6.5-1.9-9.8-1Z" fill={p.m} />
          <Path d="M33.8 30.4c-3.3-.9-6.6-.6-9.8 1v4.6c3.2-1.6 6.5-1.9 9.8-1Z" fill={p.m} />
          <Path d="M24 31.4v4.6" stroke={p.r} strokeWidth="0.6" />
          <Path
            d="M16 32.3c2.3-.4 4.6-.1 6.6.8M16 33.8c2.3-.4 4.6-.1 6.6.8M32 32.3c-2.3-.4-4.6-.1-6.6.8M32 33.8c-2.3-.4-4.6-.1-6.6.8"
            fill="none"
            stroke={p.r}
            strokeOpacity="0.55"
            strokeWidth="0.35"
          />
        </>
      );
    // Derbypool: the trophy, number 1, obviously.
    case 'trophy':
      return (
        <>
          <Path d="M17.6 12.6h12.8v6.2c0 4.8-2.9 8-6.4 8s-6.4-3.2-6.4-8Z" fill={p.m} />
          <Path
            d="M17.8 14.6c-4-.4-5.1 5.2-.2 6.5M30.2 14.6c4-.4 5.1 5.2.2 6.5"
            fill="none"
            stroke={p.m}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <Path d="M17.6 12.6h12.8v1.3H17.6Z" fill={p.d} />
          <Rect x="22.9" y="26.6" width="2.2" height="2.8" fill={p.m} />
          <Path d="M19.4 32.2h9.2l-1.2-2.9h-6.8Z" fill={p.m} />
          <Path d="M16.6 32.2h14.8v2.4H16.6Z" fill={p.d} />
          <SvgText x="24" y="22.9" textAnchor="middle" fontSize="8" fontWeight="800" fill={p.r}>
            1
          </SvgText>
          <Path d="m24 6.6.85 1.75 1.9.25-1.4 1.3.35 1.9L24 10.9l-1.7.9.35-1.9-1.4-1.3 1.9-.25Z" fill={p.l} />
        </>
      );
  }
}
