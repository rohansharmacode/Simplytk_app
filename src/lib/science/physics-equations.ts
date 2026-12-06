/**
 * The equations GCSE and A-Level physics courses use, as data, and the
 * filter the reference screen runs on. Ported from simplytk.com
 * (src/lib/physics-equations.ts); keep the two in step.
 *
 * Each equation is written in plain text with Unicode (no markup), and
 * every symbol in it is explained with its SI unit. The level says which
 * course meets it: GCSE, A-Level, or both. It deliberately says nothing
 * about which exam board gives an equation on its sheet and which expects it
 * to be recalled: that differs by board and by year, and cannot be checked
 * from here. Letters differ between boards too (extension is e on one sheet
 * and x or ΔL on another); the commonest is used.
 */

export type EquationLevel = 'gcse' | 'a-level' | 'both';
export type LevelFilter = 'all' | 'gcse' | 'a-level';

export type EquationTopic =
  | 'forces-and-motion'
  | 'energy'
  | 'waves'
  | 'electricity'
  | 'magnetism'
  | 'thermal'
  | 'nuclear'
  | 'space'
  | 'circular-motion'
  | 'simple-harmonic-motion'
  | 'fields'
  | 'capacitors'
  | 'quantum'
  | 'materials';

export interface EquationSymbol {
  symbol: string;
  meaning: string;
  /** SI unit, or "no unit" for a ratio or a pure number. */
  unit: string;
}

export interface PhysicsEquation {
  id: string;
  name: string;
  /** The equation in readable plain text. */
  equation: string;
  topic: EquationTopic;
  level: EquationLevel;
  symbols: EquationSymbol[];
  /** One line on when it applies, where that is easy to get wrong. */
  note?: string;
}

export const TOPIC_ORDER: EquationTopic[] = [
  'forces-and-motion',
  'energy',
  'waves',
  'electricity',
  'magnetism',
  'thermal',
  'nuclear',
  'space',
  'circular-motion',
  'simple-harmonic-motion',
  'fields',
  'capacitors',
  'quantum',
  'materials',
];

export const TOPIC_LABELS: Record<EquationTopic, string> = {
  'forces-and-motion': 'Forces and motion',
  energy: 'Energy, work and power',
  waves: 'Waves and optics',
  electricity: 'Electricity',
  magnetism: 'Magnetism and electromagnetism',
  thermal: 'Particle model, gases and thermal physics',
  nuclear: 'Atomic and nuclear physics',
  space: 'Space and astrophysics',
  'circular-motion': 'Circular motion',
  'simple-harmonic-motion': 'Simple harmonic motion',
  fields: 'Gravitational and electric fields',
  capacitors: 'Capacitors',
  quantum: 'Quantum physics',
  materials: 'Materials',
};

export const LEVEL_LABELS: Record<EquationLevel, string> = {
  gcse: 'GCSE',
  'a-level': 'A-Level',
  both: 'GCSE and A-Level',
};

type SymbolRow = [symbol: string, meaning: string, unit: string];

function eq(
  id: string,
  topic: EquationTopic,
  level: EquationLevel,
  name: string,
  equation: string,
  symbols: SymbolRow[],
  note?: string,
): PhysicsEquation {
  return {
    id,
    name,
    equation,
    topic,
    level,
    symbols: symbols.map(([symbol, meaning, unit]) => ({ symbol, meaning, unit })),
    ...(note ? { note } : {}),
  };
}

const NO_UNIT = 'no unit';

export const PHYSICS_EQUATIONS: readonly PhysicsEquation[] = [
  /* --------------------------- forces and motion -------------------------- */
  eq('speed', 'forces-and-motion', 'both', 'Speed', 'v = s / t', [
    ['v', 'speed (average speed over the journey)', 'm/s'],
    ['s', 'distance travelled', 'm'],
    ['t', 'time taken', 's'],
  ]),
  eq('acceleration', 'forces-and-motion', 'both', 'Acceleration', 'a = Δv / t', [
    ['a', 'acceleration', 'm/s²'],
    ['Δv', 'change in velocity', 'm/s'],
    ['t', 'time taken', 's'],
  ]),
  eq(
    'suvat-v',
    'forces-and-motion',
    'a-level',
    'Constant acceleration: final velocity',
    'v = u + a t',
    [
      ['v', 'final velocity', 'm/s'],
      ['u', 'initial velocity', 'm/s'],
      ['a', 'acceleration', 'm/s²'],
      ['t', 'time', 's'],
    ],
    'Only for constant acceleration in a straight line.',
  ),
  eq(
    'suvat-average',
    'forces-and-motion',
    'a-level',
    'Constant acceleration: displacement from average velocity',
    's = ½ (u + v) t',
    [
      ['s', 'displacement', 'm'],
      ['u', 'initial velocity', 'm/s'],
      ['v', 'final velocity', 'm/s'],
      ['t', 'time', 's'],
    ],
  ),
  eq(
    'suvat-s',
    'forces-and-motion',
    'a-level',
    'Constant acceleration: displacement',
    's = u t + ½ a t²',
    [
      ['s', 'displacement', 'm'],
      ['u', 'initial velocity', 'm/s'],
      ['a', 'acceleration', 'm/s²'],
      ['t', 'time', 's'],
    ],
  ),
  eq(
    'suvat-v2',
    'forces-and-motion',
    'both',
    'Constant acceleration: velocity and distance',
    'v² = u² + 2 a s',
    [
      ['v', 'final velocity', 'm/s'],
      ['u', 'initial velocity', 'm/s'],
      ['a', 'acceleration', 'm/s²'],
      ['s', 'displacement', 'm'],
    ],
    'At GCSE it is often written v² − u² = 2 a s.',
  ),
  eq('newton-second-law', 'forces-and-motion', 'both', "Newton's second law", 'F = m a', [
    ['F', 'resultant force', 'N'],
    ['m', 'mass', 'kg'],
    ['a', 'acceleration', 'm/s²'],
  ]),
  eq('weight', 'forces-and-motion', 'both', 'Weight', 'W = m g', [
    ['W', 'weight', 'N'],
    ['m', 'mass', 'kg'],
    ['g', 'gravitational field strength', 'N/kg'],
  ]),
  eq('momentum', 'forces-and-motion', 'both', 'Momentum', 'p = m v', [
    ['p', 'momentum', 'kg m/s'],
    ['m', 'mass', 'kg'],
    ['v', 'velocity', 'm/s'],
  ]),
  eq(
    'force-rate-of-change-of-momentum',
    'forces-and-motion',
    'both',
    'Force and change of momentum',
    'F = Δp / Δt',
    [
      ['F', 'resultant force', 'N'],
      ['Δp', 'change in momentum', 'kg m/s'],
      ['Δt', 'time over which it changes', 's'],
    ],
  ),
  eq('impulse', 'forces-and-motion', 'a-level', 'Impulse', 'F Δt = Δ(m v)', [
    ['F', 'force', 'N'],
    ['Δt', 'time the force acts for', 's'],
    ['Δ(m v)', 'change in momentum, which equals the impulse', 'kg m/s (or N s)'],
  ]),
  eq(
    'conservation-of-momentum',
    'forces-and-motion',
    'both',
    'Conservation of momentum (two objects)',
    'm₁ u₁ + m₂ u₂ = m₁ v₁ + m₂ v₂',
    [
      ['m₁, m₂', 'masses of the two objects', 'kg'],
      ['u₁, u₂', 'velocities before the collision', 'm/s'],
      ['v₁, v₂', 'velocities after the collision', 'm/s'],
    ],
    'Holds when no external force acts. Velocities in opposite directions have opposite signs.',
  ),
  eq('moment', 'forces-and-motion', 'both', 'Moment of a force', 'M = F d', [
    ['M', 'moment', 'N m'],
    ['F', 'force', 'N'],
    ['d', 'perpendicular distance from the pivot to the line of action of the force', 'm'],
  ]),
  eq('hookes-law', 'forces-and-motion', 'both', "Hooke's law", 'F = k e', [
    ['F', 'force on the spring', 'N'],
    ['k', 'spring constant', 'N/m'],
    ['e', 'extension (written x or ΔL on some sheets)', 'm'],
  ]),
  eq('pressure', 'forces-and-motion', 'both', 'Pressure', 'p = F / A', [
    ['p', 'pressure', 'Pa'],
    ['F', 'force at right angles to the surface', 'N'],
    ['A', 'area', 'm²'],
  ]),
  eq(
    'pressure-in-a-liquid',
    'forces-and-motion',
    'both',
    'Pressure from a column of liquid',
    'p = h ρ g',
    [
      ['p', 'pressure due to the liquid', 'Pa'],
      ['h', 'height of the column (depth)', 'm'],
      ['ρ', 'density of the liquid', 'kg/m³'],
      ['g', 'gravitational field strength', 'N/kg'],
    ],
  ),
  eq('upthrust', 'forces-and-motion', 'a-level', "Upthrust (Archimedes' principle)", 'F = ρ g V', [
    ['F', 'upthrust', 'N'],
    ['ρ', 'density of the fluid', 'kg/m³'],
    ['g', 'gravitational field strength', 'N/kg'],
    ['V', 'volume of fluid displaced', 'm³'],
  ]),
  eq(
    'components-of-a-force',
    'forces-and-motion',
    'a-level',
    'Resolving a force into components',
    'F_x = F cos θ,  F_y = F sin θ',
    [
      ['F_x, F_y', 'components along and at right angles to the chosen direction', 'N'],
      ['F', 'the force', 'N'],
      ['θ', 'angle between the force and the chosen direction', 'degrees or rad'],
    ],
  ),

  /* --------------------------------- energy -------------------------------- */
  eq('kinetic-energy', 'energy', 'both', 'Kinetic energy', 'Eₖ = ½ m v²', [
    ['Eₖ', 'kinetic energy', 'J'],
    ['m', 'mass', 'kg'],
    ['v', 'speed', 'm/s'],
  ]),
  eq(
    'gravitational-potential-energy',
    'energy',
    'both',
    'Gravitational potential energy',
    'Eₚ = m g h',
    [
      ['Eₚ', 'gravitational potential energy gained', 'J'],
      ['m', 'mass', 'kg'],
      ['g', 'gravitational field strength', 'N/kg'],
      ['h', 'height gained', 'm'],
    ],
    'For heights small enough that g does not change.',
  ),
  eq(
    'elastic-potential-energy',
    'energy',
    'both',
    'Elastic potential energy',
    'Eₑ = ½ k e²',
    [
      ['Eₑ', 'elastic potential energy stored', 'J'],
      ['k', 'spring constant', 'N/m'],
      ['e', 'extension', 'm'],
    ],
    'Only up to the limit of proportionality.',
  ),
  eq('work-done', 'energy', 'both', 'Work done', 'W = F s', [
    ['W', 'work done', 'J'],
    ['F', 'force', 'N'],
    ['s', 'distance moved in the direction of the force', 'm'],
  ]),
  eq(
    'work-done-at-an-angle',
    'energy',
    'a-level',
    'Work done by a force at an angle',
    'W = F s cos θ',
    [
      ['W', 'work done', 'J'],
      ['F', 'force', 'N'],
      ['s', 'distance moved', 'm'],
      ['θ', 'angle between the force and the direction of motion', 'degrees or rad'],
    ],
  ),
  eq('power', 'energy', 'both', 'Power', 'P = E / t', [
    ['P', 'power', 'W'],
    ['E', 'energy transferred (or work done)', 'J'],
    ['t', 'time taken', 's'],
  ]),
  eq('power-force-velocity', 'energy', 'a-level', 'Power from force and velocity', 'P = F v', [
    ['P', 'power', 'W'],
    ['F', 'force in the direction of motion', 'N'],
    ['v', 'velocity', 'm/s'],
  ]),
  eq(
    'efficiency',
    'energy',
    'both',
    'Efficiency',
    'efficiency = useful output energy / total input energy',
    [
      ['useful output energy', 'energy transferred usefully', 'J'],
      ['total input energy', 'all the energy supplied', 'J'],
      ['efficiency', 'a ratio, often given as a percentage', NO_UNIT],
    ],
    'Works the same with power in place of energy.',
  ),

  /* ---------------------------------- waves -------------------------------- */
  eq('wave-speed', 'waves', 'both', 'Wave speed', 'v = f λ', [
    ['v', 'wave speed', 'm/s'],
    ['f', 'frequency', 'Hz'],
    ['λ', 'wavelength', 'm'],
  ]),
  eq('period-and-frequency', 'waves', 'both', 'Period and frequency', 'T = 1 / f', [
    ['T', 'period', 's'],
    ['f', 'frequency', 'Hz'],
  ]),
  eq(
    'magnification',
    'waves',
    'gcse',
    'Magnification',
    'magnification = image height / object height',
    [
      ['image height', 'height of the image', 'm'],
      ['object height', 'height of the object, in the same unit', 'm'],
      ['magnification', 'a ratio', NO_UNIT],
    ],
  ),
  eq('refractive-index', 'waves', 'a-level', 'Refractive index', 'n = c / v', [
    ['n', 'refractive index of the material', NO_UNIT],
    ['c', 'speed of light in a vacuum', 'm/s'],
    ['v', 'speed of light in the material', 'm/s'],
  ]),
  eq('snells-law', 'waves', 'a-level', "Law of refraction (Snell's law)", 'n₁ sin θ₁ = n₂ sin θ₂', [
    ['n₁, n₂', 'refractive indices of the two materials', NO_UNIT],
    ['θ₁', 'angle to the normal in the first material', 'degrees'],
    ['θ₂', 'angle to the normal in the second material', 'degrees'],
  ]),
  eq(
    'critical-angle',
    'waves',
    'a-level',
    'Critical angle',
    'sin θ_c = n₂ / n₁',
    [
      ['θ_c', 'critical angle', 'degrees'],
      ['n₁', 'refractive index of the material the light is in', NO_UNIT],
      ['n₂', 'refractive index of the material beyond the boundary', NO_UNIT],
    ],
    'Needs n₁ greater than n₂. Into air it becomes sin θ_c = 1 / n.',
  ),
  eq(
    'double-slit',
    'waves',
    'a-level',
    'Double slit fringe spacing',
    'w = λ D / s',
    [
      ['w', 'fringe spacing', 'm'],
      ['λ', 'wavelength', 'm'],
      ['D', 'distance from the slits to the screen', 'm'],
      ['s', 'slit separation', 'm'],
    ],
    'Some sheets write the same thing as λ = a x / D.',
  ),
  eq('diffraction-grating', 'waves', 'a-level', 'Diffraction grating', 'd sin θ = n λ', [
    ['d', 'spacing between adjacent slits', 'm'],
    ['θ', 'angle of the maximum from the straight-through direction', 'degrees'],
    ['n', 'order of the maximum (0, 1, 2 ...)', NO_UNIT],
    ['λ', 'wavelength', 'm'],
  ]),
  eq('intensity', 'waves', 'a-level', 'Intensity', 'I = P / A', [
    ['I', 'intensity', 'W/m²'],
    ['P', 'power', 'W'],
    ['A', 'area the power is spread over, at right angles to the wave', 'm²'],
  ]),
  eq(
    'first-harmonic-on-a-string',
    'waves',
    'a-level',
    'First harmonic on a stretched string',
    'f = (1 / 2L) √(T / μ)',
    [
      ['f', 'frequency of the first harmonic', 'Hz'],
      ['L', 'length of the string', 'm'],
      ['T', 'tension', 'N'],
      ['μ', 'mass per unit length', 'kg/m'],
    ],
  ),

  /* ------------------------------- electricity ----------------------------- */
  eq('charge-flow', 'electricity', 'both', 'Charge flow', 'Q = I t', [
    ['Q', 'charge', 'C'],
    ['I', 'current', 'A'],
    ['t', 'time', 's'],
  ]),
  eq(
    'potential-difference-current-resistance',
    'electricity',
    'both',
    'Potential difference, current and resistance',
    'V = I R',
    [
      ['V', 'potential difference', 'V'],
      ['I', 'current', 'A'],
      ['R', 'resistance', 'Ω'],
    ],
  ),
  eq('electrical-power', 'electricity', 'both', 'Electrical power', 'P = V I', [
    ['P', 'power', 'W'],
    ['V', 'potential difference', 'V'],
    ['I', 'current', 'A'],
  ]),
  eq(
    'power-current-resistance',
    'electricity',
    'both',
    'Power from current and resistance',
    'P = I² R',
    [
      ['P', 'power', 'W'],
      ['I', 'current', 'A'],
      ['R', 'resistance', 'Ω'],
    ],
  ),
  eq(
    'power-voltage-resistance',
    'electricity',
    'a-level',
    'Power from potential difference and resistance',
    'P = V² / R',
    [
      ['P', 'power', 'W'],
      ['V', 'potential difference', 'V'],
      ['R', 'resistance', 'Ω'],
    ],
  ),
  eq('energy-power-time', 'electricity', 'both', 'Energy transferred by an appliance', 'E = P t', [
    ['E', 'energy transferred', 'J'],
    ['P', 'power', 'W'],
    ['t', 'time', 's'],
  ]),
  eq('energy-charge-voltage', 'electricity', 'both', 'Energy transferred by a charge', 'E = Q V', [
    ['E', 'energy transferred (work done)', 'J'],
    ['Q', 'charge', 'C'],
    ['V', 'potential difference', 'V'],
  ]),
  eq('resistors-in-series', 'electricity', 'both', 'Resistors in series', 'R = R₁ + R₂ + ...', [
    ['R', 'total resistance', 'Ω'],
    ['R₁, R₂', 'resistances of the separate resistors', 'Ω'],
  ]),
  eq(
    'resistors-in-parallel',
    'electricity',
    'a-level',
    'Resistors in parallel',
    '1 / R = 1 / R₁ + 1 / R₂ + ...',
    [
      ['R', 'total resistance', 'Ω'],
      ['R₁, R₂', 'resistances of the separate resistors', 'Ω'],
    ],
  ),
  eq('resistivity', 'electricity', 'a-level', 'Resistivity', 'ρ = R A / L', [
    ['ρ', 'resistivity of the material', 'Ω m'],
    ['R', 'resistance', 'Ω'],
    ['A', 'cross-sectional area', 'm²'],
    ['L', 'length', 'm'],
  ]),
  eq(
    'emf-and-internal-resistance',
    'electricity',
    'a-level',
    'emf and internal resistance',
    'ε = I (R + r)',
    [
      ['ε', 'electromotive force (emf)', 'V'],
      ['I', 'current', 'A'],
      ['R', 'resistance of the external circuit', 'Ω'],
      ['r', 'internal resistance of the source', 'Ω'],
    ],
    'The same statement as ε = V + I r, with V the terminal potential difference.',
  ),
  eq(
    'potential-divider',
    'electricity',
    'a-level',
    'Potential divider',
    'V_out = V_in × R₂ / (R₁ + R₂)',
    [
      ['V_out', 'potential difference across R₂', 'V'],
      ['V_in', 'potential difference across both resistors', 'V'],
      ['R₁, R₂', 'the two resistances in series', 'Ω'],
    ],
    'Assumes no current is drawn from the output.',
  ),
  eq('drift-velocity', 'electricity', 'a-level', 'Current and drift velocity', 'I = n A v q', [
    ['I', 'current', 'A'],
    ['n', 'number of charge carriers per unit volume', 'm⁻³'],
    ['A', 'cross-sectional area', 'm²'],
    ['v', 'mean drift velocity', 'm/s'],
    ['q', 'charge on each carrier', 'C'],
  ]),

  /* ----------------------- magnetism and electromagnetism ------------------ */
  eq(
    'force-on-a-conductor',
    'magnetism',
    'both',
    'Force on a current-carrying conductor',
    'F = B I L',
    [
      ['F', 'force', 'N'],
      ['B', 'magnetic flux density', 'T'],
      ['I', 'current', 'A'],
      ['L', 'length of conductor in the field', 'm'],
    ],
    'For a conductor at right angles to the field.',
  ),
  eq(
    'transformer-turns',
    'magnetism',
    'both',
    'Transformer turns and potential difference',
    'Vₚ / Vₛ = Nₚ / Nₛ',
    [
      ['Vₚ, Vₛ', 'potential differences across the primary and secondary coils', 'V'],
      ['Nₚ, Nₛ', 'numbers of turns on the primary and secondary coils', NO_UNIT],
    ],
  ),
  eq(
    'transformer-power',
    'magnetism',
    'both',
    'Transformer power (100% efficient)',
    'Vₚ Iₚ = Vₛ Iₛ',
    [
      ['Vₚ, Vₛ', 'potential differences across the primary and secondary coils', 'V'],
      ['Iₚ, Iₛ', 'currents in the primary and secondary coils', 'A'],
    ],
  ),
  eq(
    'force-on-a-moving-charge',
    'magnetism',
    'a-level',
    'Force on a moving charge',
    'F = B Q v',
    [
      ['F', 'force', 'N'],
      ['B', 'magnetic flux density', 'T'],
      ['Q', 'charge', 'C'],
      ['v', 'speed of the charge', 'm/s'],
    ],
    'For a charge moving at right angles to the field.',
  ),
  eq(
    'radius-of-path-in-a-field',
    'magnetism',
    'a-level',
    "Radius of a charge's path in a magnetic field",
    'r = m v / (B Q)',
    [
      ['r', 'radius of the circular path', 'm'],
      ['m', 'mass of the particle', 'kg'],
      ['v', 'speed', 'm/s'],
      ['B', 'magnetic flux density', 'T'],
      ['Q', 'charge', 'C'],
    ],
  ),
  eq(
    'magnetic-flux',
    'magnetism',
    'a-level',
    'Magnetic flux',
    'Φ = B A',
    [
      ['Φ', 'magnetic flux', 'Wb'],
      ['B', 'magnetic flux density', 'T'],
      ['A', 'area', 'm²'],
    ],
    'For a field at right angles to the area.',
  ),
  eq('flux-linkage', 'magnetism', 'a-level', 'Magnetic flux linkage', 'N Φ = B A N cos θ', [
    ['N Φ', 'flux linkage', 'Wb (Wb turns)'],
    ['B', 'magnetic flux density', 'T'],
    ['A', 'area of the coil', 'm²'],
    ['N', 'number of turns', NO_UNIT],
    ['θ', 'angle between the field and the normal to the coil', 'degrees or rad'],
  ]),
  eq(
    'faradays-law',
    'magnetism',
    'a-level',
    "Induced emf (Faraday's law)",
    'ε = N ΔΦ / Δt',
    [
      ['ε', 'magnitude of the induced emf', 'V'],
      ['N', 'number of turns', NO_UNIT],
      ['ΔΦ', 'change in magnetic flux through each turn', 'Wb'],
      ['Δt', 'time over which it changes', 's'],
    ],
    "The induced emf acts to oppose the change that causes it (Lenz's law).",
  ),
  eq(
    'emf-in-a-rotating-coil',
    'magnetism',
    'a-level',
    'emf induced in a rotating coil',
    'ε = B A N ω sin ω t',
    [
      ['ε', 'induced emf', 'V'],
      ['B', 'magnetic flux density', 'T'],
      ['A', 'area of the coil', 'm²'],
      ['N', 'number of turns', NO_UNIT],
      ['ω', 'angular speed of the coil', 'rad/s'],
      ['t', 'time', 's'],
    ],
  ),
  eq(
    'rms-values',
    'magnetism',
    'a-level',
    'Root mean square current and potential difference',
    'I_rms = I₀ / √2,  V_rms = V₀ / √2',
    [
      ['I_rms, V_rms', 'root mean square current and potential difference', 'A, V'],
      ['I₀, V₀', 'peak current and peak potential difference', 'A, V'],
    ],
    'For a sinusoidal alternating supply.',
  ),

  /* -------------------- particle model and thermal physics ----------------- */
  eq('density', 'thermal', 'both', 'Density', 'ρ = m / V', [
    ['ρ', 'density', 'kg/m³'],
    ['m', 'mass', 'kg'],
    ['V', 'volume', 'm³'],
  ]),
  eq('specific-heat-capacity', 'thermal', 'both', 'Specific heat capacity', 'ΔE = m c Δθ', [
    ['ΔE', 'change in thermal energy', 'J'],
    ['m', 'mass', 'kg'],
    ['c', 'specific heat capacity', 'J/(kg K) or J/(kg °C)'],
    ['Δθ', 'temperature change', 'K or °C'],
  ]),
  eq('specific-latent-heat', 'thermal', 'both', 'Specific latent heat', 'E = m L', [
    ['E', 'energy for the change of state', 'J'],
    ['m', 'mass', 'kg'],
    ['L', 'specific latent heat (of fusion or of vaporisation)', 'J/kg'],
  ]),
  eq(
    'kelvin-and-celsius',
    'thermal',
    'both',
    'Kelvin and Celsius',
    'T = θ + 273',
    [
      ['T', 'temperature in kelvin', 'K'],
      ['θ', 'temperature in degrees Celsius', '°C'],
    ],
    'More exactly 273.15.',
  ),
  eq(
    'boyles-law',
    'thermal',
    'both',
    "Gas at constant temperature (Boyle's law)",
    'p V = constant',
    [
      ['p', 'pressure', 'Pa'],
      ['V', 'volume', 'm³'],
    ],
    'For a fixed mass of gas at constant temperature, so p₁ V₁ = p₂ V₂.',
  ),
  eq('combined-gas-law', 'thermal', 'a-level', 'Fixed mass of gas', 'p₁ V₁ / T₁ = p₂ V₂ / T₂', [
    ['p₁, p₂', 'pressure before and after', 'Pa'],
    ['V₁, V₂', 'volume before and after', 'm³'],
    ['T₁, T₂', 'temperature before and after, in kelvin', 'K'],
  ]),
  eq('ideal-gas-moles', 'thermal', 'a-level', 'Ideal gas equation (moles)', 'p V = n R T', [
    ['p', 'pressure', 'Pa'],
    ['V', 'volume', 'm³'],
    ['n', 'amount of gas', 'mol'],
    ['R', 'molar gas constant', 'J/(mol K)'],
    ['T', 'temperature in kelvin', 'K'],
  ]),
  eq('ideal-gas-molecules', 'thermal', 'a-level', 'Ideal gas equation (molecules)', 'p V = N k T', [
    ['p', 'pressure', 'Pa'],
    ['V', 'volume', 'm³'],
    ['N', 'number of molecules', NO_UNIT],
    ['k', 'Boltzmann constant', 'J/K'],
    ['T', 'temperature in kelvin', 'K'],
  ]),
  eq('number-of-molecules', 'thermal', 'a-level', 'Number of molecules', 'N = n N_A', [
    ['N', 'number of molecules', NO_UNIT],
    ['n', 'amount of substance', 'mol'],
    ['N_A', 'Avogadro constant', 'mol⁻¹'],
  ]),
  eq('kinetic-theory', 'thermal', 'a-level', 'Kinetic theory of gases', 'p V = ⅓ N m (c_rms)²', [
    ['p', 'pressure', 'Pa'],
    ['V', 'volume', 'm³'],
    ['N', 'number of molecules', NO_UNIT],
    ['m', 'mass of one molecule', 'kg'],
    ['c_rms', 'root mean square speed of the molecules', 'm/s'],
  ]),
  eq(
    'mean-kinetic-energy-of-a-molecule',
    'thermal',
    'a-level',
    'Mean kinetic energy of a gas molecule',
    '½ m (c_rms)² = (3/2) k T',
    [
      ['m', 'mass of one molecule', 'kg'],
      ['c_rms', 'root mean square speed', 'm/s'],
      ['k', 'Boltzmann constant', 'J/K'],
      ['T', 'temperature in kelvin', 'K'],
    ],
  ),

  /* ----------------------------- atomic and nuclear ------------------------ */
  eq('nucleon-number', 'nuclear', 'both', 'Nucleon (mass) number', 'A = Z + N', [
    ['A', 'nucleon number (mass number)', NO_UNIT],
    ['Z', 'proton number (atomic number)', NO_UNIT],
    ['N', 'number of neutrons', NO_UNIT],
  ]),
  eq(
    'half-life-fraction',
    'nuclear',
    'both',
    'Amount left after a number of half-lives',
    'N = N₀ × (½)^n',
    [
      ['N', 'number of undecayed nuclei left (or the activity or count rate)', NO_UNIT],
      ['N₀', 'the number at the start', NO_UNIT],
      ['n', 'number of half-lives that have passed, time ÷ half-life', NO_UNIT],
    ],
  ),
  eq('activity', 'nuclear', 'a-level', 'Activity', 'A = λ N', [
    ['A', 'activity', 'Bq'],
    ['λ', 'decay constant', 's⁻¹'],
    ['N', 'number of undecayed nuclei', NO_UNIT],
  ]),
  eq(
    'radioactive-decay',
    'nuclear',
    'a-level',
    'Radioactive decay',
    'N = N₀ e^(−λ t)',
    [
      ['N', 'number of undecayed nuclei at time t', NO_UNIT],
      ['N₀', 'number of undecayed nuclei at the start', NO_UNIT],
      ['λ', 'decay constant', 's⁻¹'],
      ['t', 'time', 's'],
    ],
    'Activity follows the same curve: A = A₀ e^(−λ t).',
  ),
  eq(
    'half-life',
    'nuclear',
    'a-level',
    'Half-life and decay constant',
    'T½ = ln 2 / λ',
    [
      ['T½', 'half-life', 's'],
      ['λ', 'decay constant', 's⁻¹'],
    ],
    'ln 2 is about 0.693.',
  ),
  eq('mass-energy', 'nuclear', 'a-level', 'Mass and energy', 'E = m c²', [
    ['E', 'energy', 'J'],
    ['m', 'mass (or the change in mass, the mass defect)', 'kg'],
    ['c', 'speed of light in a vacuum', 'm/s'],
  ]),
  eq('nuclear-radius', 'nuclear', 'a-level', 'Nuclear radius', 'R = R₀ A^(1/3)', [
    ['R', 'radius of the nucleus', 'm'],
    ['R₀', 'a constant, roughly the radius of a single nucleon', 'm'],
    ['A', 'nucleon number', NO_UNIT],
  ]),
  /* ---------------------------------- space -------------------------------- */
  eq('orbital-speed', 'space', 'both', 'Orbital speed', 'v = 2 π r / T', [
    ['v', 'orbital speed', 'm/s'],
    ['r', 'radius of the orbit', 'm'],
    ['T', 'time for one orbit (the period)', 's'],
  ]),
  eq(
    'red-shift',
    'space',
    'both',
    'Red shift',
    'z = Δλ / λ ≈ v / c',
    [
      ['z', 'red shift', NO_UNIT],
      ['Δλ', 'change in wavelength', 'm'],
      ['λ', 'wavelength the source emits', 'm'],
      ['v', 'speed of the source along the line of sight', 'm/s'],
      ['c', 'speed of light in a vacuum', 'm/s'],
    ],
    'The link to speed holds only when v is much smaller than c.',
  ),
  eq('hubbles-law', 'space', 'a-level', "Hubble's law", 'v = H₀ d', [
    ['v', 'speed at which the galaxy is receding', 'm/s (often km/s)'],
    ['H₀', 'Hubble constant', 's⁻¹ (often km/s per Mpc)'],
    ['d', 'distance to the galaxy', 'm (often Mpc)'],
  ]),
  eq('age-of-the-universe', 'space', 'a-level', 'Estimated age of the universe', 't ≈ 1 / H₀', [
    ['t', 'age of the universe', 's'],
    ['H₀', 'Hubble constant, in SI units', 's⁻¹'],
  ]),
  eq(
    'wiens-law',
    'space',
    'a-level',
    "Wien's displacement law",
    'λ_max T = 2.9 × 10⁻³ m K',
    [
      ['λ_max', "wavelength at which the star's emission peaks", 'm'],
      ['T', 'surface temperature of the star in kelvin', 'K'],
    ],
    'Treats the star as a black body.',
  ),
  eq('stefans-law', 'space', 'a-level', "Stefan's law", 'P = σ A T⁴', [
    ['P', 'total power radiated (the luminosity)', 'W'],
    ['σ', 'Stefan constant', 'W/(m² K⁴)'],
    ['A', 'surface area, 4 π r² for a star of radius r', 'm²'],
    ['T', 'surface temperature in kelvin', 'K'],
  ]),
  /* ------------------------------ circular motion -------------------------- */
  eq('arc-length', 'circular-motion', 'a-level', 'Arc length and angle in radians', 's = r θ', [
    ['s', 'arc length', 'm'],
    ['r', 'radius', 'm'],
    ['θ', 'angle turned through', 'rad'],
  ]),
  eq('angular-speed', 'circular-motion', 'a-level', 'Angular speed', 'ω = Δθ / Δt', [
    ['ω', 'angular speed', 'rad/s'],
    ['Δθ', 'angle turned through', 'rad'],
    ['Δt', 'time taken', 's'],
  ]),
  eq(
    'angular-speed-and-frequency',
    'circular-motion',
    'a-level',
    'Angular speed, frequency and period',
    'ω = 2 π f = 2 π / T',
    [
      ['ω', 'angular speed', 'rad/s'],
      ['f', 'frequency of rotation', 'Hz'],
      ['T', 'period of rotation', 's'],
    ],
  ),
  eq(
    'linear-and-angular-speed',
    'circular-motion',
    'a-level',
    'Linear and angular speed',
    'v = ω r',
    [
      ['v', 'linear speed', 'm/s'],
      ['ω', 'angular speed', 'rad/s'],
      ['r', 'radius of the circle', 'm'],
    ],
  ),
  eq(
    'centripetal-acceleration',
    'circular-motion',
    'a-level',
    'Centripetal acceleration',
    'a = v² / r = ω² r',
    [
      ['a', 'centripetal acceleration, towards the centre', 'm/s²'],
      ['v', 'linear speed', 'm/s'],
      ['ω', 'angular speed', 'rad/s'],
      ['r', 'radius of the circle', 'm'],
    ],
  ),
  eq(
    'centripetal-force',
    'circular-motion',
    'a-level',
    'Centripetal force',
    'F = m v² / r = m ω² r',
    [
      ['F', 'resultant force towards the centre', 'N'],
      ['m', 'mass', 'kg'],
      ['v', 'linear speed', 'm/s'],
      ['ω', 'angular speed', 'rad/s'],
      ['r', 'radius of the circle', 'm'],
    ],
  ),

  /* -------------------------- simple harmonic motion ----------------------- */
  eq(
    'shm-acceleration',
    'simple-harmonic-motion',
    'a-level',
    'Defining equation of simple harmonic motion',
    'a = −ω² x',
    [
      ['a', 'acceleration', 'm/s²'],
      ['ω', 'angular frequency, 2 π f', 'rad/s'],
      ['x', 'displacement from equilibrium', 'm'],
    ],
  ),
  eq(
    'shm-displacement',
    'simple-harmonic-motion',
    'a-level',
    'Displacement in simple harmonic motion',
    'x = A cos ω t',
    [
      ['x', 'displacement from equilibrium', 'm'],
      ['A', 'amplitude', 'm'],
      ['ω', 'angular frequency', 'rad/s'],
      ['t', 'time', 's'],
    ],
    'For an oscillator released from maximum displacement at t = 0. Work in radians.',
  ),
  eq(
    'shm-velocity',
    'simple-harmonic-motion',
    'a-level',
    'Velocity in simple harmonic motion',
    'v = ± ω √(A² − x²)',
    [
      ['v', 'velocity', 'm/s'],
      ['ω', 'angular frequency', 'rad/s'],
      ['A', 'amplitude', 'm'],
      ['x', 'displacement from equilibrium', 'm'],
    ],
  ),
  eq('shm-maximum-speed', 'simple-harmonic-motion', 'a-level', 'Maximum speed', 'v_max = ω A', [
    ['v_max', 'maximum speed, at the equilibrium position', 'm/s'],
    ['ω', 'angular frequency', 'rad/s'],
    ['A', 'amplitude', 'm'],
  ]),
  eq(
    'shm-maximum-acceleration',
    'simple-harmonic-motion',
    'a-level',
    'Maximum acceleration',
    'a_max = ω² A',
    [
      ['a_max', 'maximum acceleration, at maximum displacement', 'm/s²'],
      ['ω', 'angular frequency', 'rad/s'],
      ['A', 'amplitude', 'm'],
    ],
  ),
  eq(
    'mass-spring-period',
    'simple-harmonic-motion',
    'a-level',
    'Period of a mass on a spring',
    'T = 2 π √(m / k)',
    [
      ['T', 'period', 's'],
      ['m', 'mass', 'kg'],
      ['k', 'spring constant', 'N/m'],
    ],
  ),
  eq(
    'pendulum-period',
    'simple-harmonic-motion',
    'a-level',
    'Period of a simple pendulum',
    'T = 2 π √(l / g)',
    [
      ['T', 'period', 's'],
      ['l', 'length of the pendulum', 'm'],
      ['g', 'gravitational field strength', 'N/kg (or m/s²)'],
    ],
    'For small angles of swing.',
  ),
  eq(
    'shm-energy',
    'simple-harmonic-motion',
    'a-level',
    'Total energy of an oscillator',
    'E = ½ m ω² A²',
    [
      ['E', 'total energy of the oscillation', 'J'],
      ['m', 'mass', 'kg'],
      ['ω', 'angular frequency', 'rad/s'],
      ['A', 'amplitude', 'm'],
    ],
  ),

  /* ---------------------- gravitational and electric fields ---------------- */
  eq(
    'newtons-law-of-gravitation',
    'fields',
    'a-level',
    "Newton's law of gravitation",
    'F = G m₁ m₂ / r²',
    [
      ['F', 'gravitational force between the masses', 'N'],
      ['G', 'gravitational constant', 'N m²/kg²'],
      ['m₁, m₂', 'the two masses', 'kg'],
      ['r', 'distance between their centres', 'm'],
    ],
  ),
  eq(
    'gravitational-field-strength',
    'fields',
    'a-level',
    'Gravitational field strength',
    'g = F / m',
    [
      ['g', 'gravitational field strength', 'N/kg'],
      ['F', 'gravitational force on the mass', 'N'],
      ['m', 'mass placed in the field', 'kg'],
    ],
  ),
  eq(
    'radial-gravitational-field',
    'fields',
    'a-level',
    'Field strength in a radial gravitational field',
    'g = G M / r²',
    [
      ['g', 'gravitational field strength', 'N/kg'],
      ['G', 'gravitational constant', 'N m²/kg²'],
      ['M', 'mass producing the field', 'kg'],
      ['r', 'distance from its centre', 'm'],
    ],
  ),
  eq(
    'gravitational-potential',
    'fields',
    'a-level',
    'Gravitational potential',
    'V = − G M / r',
    [
      ['V', 'gravitational potential', 'J/kg'],
      ['G', 'gravitational constant', 'N m²/kg²'],
      ['M', 'mass producing the field', 'kg'],
      ['r', 'distance from its centre', 'm'],
    ],
    'Zero at infinity, so it is negative everywhere else.',
  ),
  eq(
    'work-done-moving-a-mass',
    'fields',
    'a-level',
    'Work done moving a mass in a gravitational field',
    'ΔW = m ΔV',
    [
      ['ΔW', 'work done', 'J'],
      ['m', 'mass moved', 'kg'],
      ['ΔV', 'change in gravitational potential', 'J/kg'],
    ],
  ),
  eq(
    'field-strength-and-potential-gradient',
    'fields',
    'a-level',
    'Field strength and potential gradient',
    'g = − ΔV / Δr',
    [
      ['g', 'gravitational field strength', 'N/kg'],
      ['ΔV', 'change in gravitational potential', 'J/kg'],
      ['Δr', 'distance over which it changes', 'm'],
    ],
  ),
  eq(
    'keplers-third-law',
    'fields',
    'a-level',
    "Orbital period and radius (Kepler's third law)",
    'T² = 4 π² r³ / (G M)',
    [
      ['T', 'orbital period', 's'],
      ['r', 'radius of the orbit', 'm'],
      ['G', 'gravitational constant', 'N m²/kg²'],
      ['M', 'mass of the body being orbited', 'kg'],
    ],
    'For a circular orbit.',
  ),
  eq('escape-velocity', 'fields', 'a-level', 'Escape velocity', 'v = √(2 G M / r)', [
    ['v', 'escape velocity', 'm/s'],
    ['G', 'gravitational constant', 'N m²/kg²'],
    ['M', 'mass of the planet or star', 'kg'],
    ['r', 'distance from its centre', 'm'],
  ]),
  eq('coulombs-law', 'fields', 'a-level', "Coulomb's law", 'F = Q₁ Q₂ / (4 π ε₀ r²)', [
    ['F', 'force between the charges', 'N'],
    ['Q₁, Q₂', 'the two charges', 'C'],
    ['ε₀', 'permittivity of free space', 'F/m'],
    ['r', 'distance between the charges', 'm'],
  ]),
  eq('electric-field-strength', 'fields', 'a-level', 'Electric field strength', 'E = F / Q', [
    ['E', 'electric field strength', 'N/C'],
    ['F', 'force on the charge', 'N'],
    ['Q', 'charge placed in the field', 'C'],
  ]),
  eq(
    'uniform-electric-field',
    'fields',
    'a-level',
    'Uniform electric field between parallel plates',
    'E = V / d',
    [
      ['E', 'electric field strength', 'V/m'],
      ['V', 'potential difference between the plates', 'V'],
      ['d', 'separation of the plates', 'm'],
    ],
  ),
  eq(
    'radial-electric-field',
    'fields',
    'a-level',
    'Field strength in a radial electric field',
    'E = Q / (4 π ε₀ r²)',
    [
      ['E', 'electric field strength', 'N/C'],
      ['Q', 'charge producing the field', 'C'],
      ['ε₀', 'permittivity of free space', 'F/m'],
      ['r', 'distance from the charge', 'm'],
    ],
  ),
  eq('electric-potential', 'fields', 'a-level', 'Electric potential', 'V = Q / (4 π ε₀ r)', [
    ['V', 'electric potential', 'V'],
    ['Q', 'charge producing the field', 'C'],
    ['ε₀', 'permittivity of free space', 'F/m'],
    ['r', 'distance from the charge', 'm'],
  ]),
  eq(
    'work-done-moving-a-charge',
    'fields',
    'a-level',
    'Work done moving a charge in an electric field',
    'ΔW = Q ΔV',
    [
      ['ΔW', 'work done', 'J'],
      ['Q', 'charge moved', 'C'],
      ['ΔV', 'change in electric potential', 'V'],
    ],
  ),

  /* -------------------------------- capacitors ----------------------------- */
  eq('capacitance', 'capacitors', 'a-level', 'Capacitance', 'C = Q / V', [
    ['C', 'capacitance', 'F'],
    ['Q', 'charge stored', 'C'],
    ['V', 'potential difference across the capacitor', 'V'],
  ]),
  eq(
    'capacitor-energy',
    'capacitors',
    'a-level',
    'Energy stored by a capacitor',
    'E = ½ Q V = ½ C V² = Q² / (2 C)',
    [
      ['E', 'energy stored', 'J'],
      ['Q', 'charge stored', 'C'],
      ['V', 'potential difference across the capacitor', 'V'],
      ['C', 'capacitance', 'F'],
    ],
  ),
  eq(
    'parallel-plate-capacitor',
    'capacitors',
    'a-level',
    'Capacitance of parallel plates',
    'C = ε₀ εᵣ A / d',
    [
      ['C', 'capacitance', 'F'],
      ['ε₀', 'permittivity of free space', 'F/m'],
      ['εᵣ', 'relative permittivity of the material between the plates', NO_UNIT],
      ['A', 'area of overlap of the plates', 'm²'],
      ['d', 'separation of the plates', 'm'],
    ],
  ),
  eq('time-constant', 'capacitors', 'a-level', 'Time constant', 'τ = R C', [
    ['τ', 'time constant', 's'],
    ['R', 'resistance of the circuit', 'Ω'],
    ['C', 'capacitance', 'F'],
  ]),
  eq(
    'capacitor-discharge',
    'capacitors',
    'a-level',
    'Capacitor discharging',
    'Q = Q₀ e^(−t / RC)',
    [
      ['Q', 'charge left at time t', 'C'],
      ['Q₀', 'charge at the start', 'C'],
      ['t', 'time', 's'],
      ['R', 'resistance', 'Ω'],
      ['C', 'capacitance', 'F'],
    ],
    'Current and potential difference fall the same way.',
  ),
  eq(
    'capacitor-charging',
    'capacitors',
    'a-level',
    'Capacitor charging',
    'Q = Q₀ (1 − e^(−t / RC))',
    [
      ['Q', 'charge stored at time t', 'C'],
      ['Q₀', 'final charge', 'C'],
      ['t', 'time', 's'],
      ['R', 'resistance', 'Ω'],
      ['C', 'capacitance', 'F'],
    ],
    'The potential difference rises the same way; the current falls exponentially.',
  ),
  eq(
    'capacitors-in-parallel',
    'capacitors',
    'a-level',
    'Capacitors in parallel',
    'C = C₁ + C₂ + ...',
    [
      ['C', 'total capacitance', 'F'],
      ['C₁, C₂', 'the separate capacitances', 'F'],
    ],
  ),
  eq(
    'capacitors-in-series',
    'capacitors',
    'a-level',
    'Capacitors in series',
    '1 / C = 1 / C₁ + 1 / C₂ + ...',
    [
      ['C', 'total capacitance', 'F'],
      ['C₁, C₂', 'the separate capacitances', 'F'],
    ],
  ),

  /* ---------------------------------- quantum ------------------------------ */
  eq('photon-energy', 'quantum', 'a-level', 'Photon energy', 'E = h f', [
    ['E', 'energy of one photon', 'J'],
    ['h', 'Planck constant', 'J s'],
    ['f', 'frequency', 'Hz'],
  ]),
  eq(
    'photon-energy-wavelength',
    'quantum',
    'a-level',
    'Photon energy from wavelength',
    'E = h c / λ',
    [
      ['E', 'energy of one photon', 'J'],
      ['h', 'Planck constant', 'J s'],
      ['c', 'speed of light in a vacuum', 'm/s'],
      ['λ', 'wavelength', 'm'],
    ],
  ),
  eq(
    'photoelectric-equation',
    'quantum',
    'a-level',
    'Photoelectric equation',
    'h f = φ + Eₖ(max)',
    [
      ['h', 'Planck constant', 'J s'],
      ['f', 'frequency of the light', 'Hz'],
      ['φ', 'work function of the metal', 'J'],
      ['Eₖ(max)', 'maximum kinetic energy of the emitted electrons', 'J'],
    ],
  ),
  eq('threshold-frequency', 'quantum', 'a-level', 'Threshold frequency', 'f₀ = φ / h', [
    ['f₀', 'threshold frequency', 'Hz'],
    ['φ', 'work function of the metal', 'J'],
    ['h', 'Planck constant', 'J s'],
  ]),
  eq(
    'energy-levels',
    'quantum',
    'a-level',
    'Photon from a change of energy level',
    'h f = E₁ − E₂',
    [
      ['h', 'Planck constant', 'J s'],
      ['f', 'frequency of the photon emitted or absorbed', 'Hz'],
      ['E₁, E₂', 'the two energy levels', 'J'],
    ],
  ),
  eq(
    'de-broglie-wavelength',
    'quantum',
    'a-level',
    'de Broglie wavelength',
    'λ = h / p = h / (m v)',
    [
      ['λ', 'de Broglie wavelength', 'm'],
      ['h', 'Planck constant', 'J s'],
      ['p', 'momentum', 'kg m/s'],
      ['m', 'mass of the particle', 'kg'],
      ['v', 'speed of the particle', 'm/s'],
    ],
  ),
  eq(
    'accelerated-charge',
    'quantum',
    'a-level',
    'Electron accelerated through a potential difference',
    'e V = ½ m v²',
    [
      ['e', 'charge on the electron', 'C'],
      ['V', 'accelerating potential difference', 'V'],
      ['m', 'mass of the electron', 'kg'],
      ['v', 'speed gained from rest', 'm/s'],
    ],
    'For speeds well below the speed of light.',
  ),

  /* --------------------------------- materials ----------------------------- */
  eq('stress', 'materials', 'a-level', 'Tensile stress', 'σ = F / A', [
    ['σ', 'tensile stress', 'Pa'],
    ['F', 'force', 'N'],
    ['A', 'cross-sectional area', 'm²'],
  ]),
  eq('strain', 'materials', 'a-level', 'Tensile strain', 'ε = ΔL / L', [
    ['ε', 'tensile strain', NO_UNIT],
    ['ΔL', 'extension', 'm'],
    ['L', 'original length', 'm'],
  ]),
  eq(
    'young-modulus',
    'materials',
    'a-level',
    'Young modulus',
    'E = σ / ε = F L / (A ΔL)',
    [
      ['E', 'Young modulus', 'Pa'],
      ['σ', 'tensile stress', 'Pa'],
      ['ε', 'tensile strain', NO_UNIT],
      ['F', 'force', 'N'],
      ['L', 'original length', 'm'],
      ['A', 'cross-sectional area', 'm²'],
      ['ΔL', 'extension', 'm'],
    ],
    'Only within the limit of proportionality.',
  ),
  eq(
    'elastic-strain-energy',
    'materials',
    'a-level',
    'Elastic strain energy',
    'E = ½ F ΔL',
    [
      ['E', 'energy stored', 'J'],
      ['F', 'force', 'N'],
      ['ΔL', 'extension', 'm'],
    ],
    'The area under a force-extension graph, up to the limit of proportionality.',
  ),
];

/* ---------------------------------- filter --------------------------------- */

export interface EquationFilter {
  level: LevelFilter;
  topic: EquationTopic | 'all';
  query: string;
}

export const NO_FILTER: EquationFilter = { level: 'all', topic: 'all', query: '' };

/** Whether any filter is on, which is when "Reset filters" has a job to do. */
export function isFiltered(filter: EquationFilter): boolean {
  return filter.level !== 'all' || filter.topic !== 'all' || filter.query.trim() !== '';
}

/** An equation tagged for both courses shows under either level. */
export function matchesLevel(equation: PhysicsEquation, level: LevelFilter): boolean {
  return level === 'all' || equation.level === 'both' || equation.level === level;
}

function fold(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** The separate symbols an entry explains: "m₁, m₂" is two of them. */
function symbolTokens(equation: PhysicsEquation): string[] {
  return equation.symbols.flatMap((entry) => entry.symbol.split(/[,\s]+/).filter(Boolean));
}

/**
 * Whether an equation answers a search. Every word typed has to match, in
 * any order. A word of three letters or more matches anywhere in the name,
 * the equation, the topic, a symbol or a meaning, whatever the case. One or
 * two characters are read as a symbol and have to be one exactly, capitals
 * included, because f (frequency) and F (force) are different things and a
 * bare letter would otherwise match nearly every equation; failing that
 * they match a whole word of the name. An empty search matches everything.
 */
export function matchesEquationQuery(equation: PhysicsEquation, query: string): boolean {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fold(
    [
      equation.name,
      equation.equation,
      TOPIC_LABELS[equation.topic],
      ...equation.symbols.flatMap((entry) => [entry.symbol, entry.meaning]),
    ].join(' '),
  );
  const symbols = symbolTokens(equation);
  const nameWords = fold(equation.name).split(' ');
  return words.every((word) =>
    [...word].length <= 2
      ? symbols.includes(word) || nameWords.includes(word.toLowerCase())
      : haystack.includes(word.toLowerCase()),
  );
}

export function filterEquations(
  equations: readonly PhysicsEquation[],
  filter: EquationFilter,
): PhysicsEquation[] {
  return equations.filter(
    (equation) =>
      matchesLevel(equation, filter.level) &&
      (filter.topic === 'all' || equation.topic === filter.topic) &&
      matchesEquationQuery(equation, filter.query),
  );
}

/** Equations under their topics, in the page's topic order, empty ones left out. */
export function groupByTopic(
  equations: readonly PhysicsEquation[],
): { topic: EquationTopic; equations: PhysicsEquation[] }[] {
  return TOPIC_ORDER.map((topic) => ({
    topic,
    equations: equations.filter((equation) => equation.topic === topic),
  })).filter((group) => group.equations.length > 0);
}

/* ------------------------------ app additions ------------------------------ */
/* What the site keeps in its page component, kept here so it can be tested. */

export const LEVELS: { id: LevelFilter; label: string }[] = [
  { id: 'all', label: 'All levels' },
  { id: 'gcse', label: 'GCSE' },
  { id: 'a-level', label: 'A-Level' },
];

export const BOARD_NOTE =
  "Which equations the exam gives you and which you must recall depends on your exam board, and boards use different letters for the same quantity. Your board's equation sheet is the final word.";

/** A quantity written out in words ("useful output energy") reads as text, not as a symbol. */
export function isWordSymbol(symbol: string): boolean {
  return /^[a-z]{2,}( [a-z]+)*$/.test(symbol);
}

/** What is applied, in words: "GCSE, Waves and optics, matching "lens"". */
export function appliedFilters(filter: EquationFilter): string[] {
  const out: string[] = [];
  if (filter.level !== 'all') out.push(LEVELS.find((level) => level.id === filter.level)?.label ?? filter.level);
  if (filter.topic !== 'all') out.push(TOPIC_LABELS[filter.topic]);
  if (filter.query.trim() !== '') out.push(`matching "${filter.query.trim()}"`);
  return out;
}
