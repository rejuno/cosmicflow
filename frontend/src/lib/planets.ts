/*
 * ONDE CADA PLANETA ESTÁ e se dá para ver à noite na Chapada: regra pura, sem tela e sem relógio.
 * Usa os elementos orbitais médios da NASA/JPL ("Approximate Positions of the Planets", válidos de
 * 1800 a 2050, erro de poucos minutos de arco). Resolve a equação de Kepler para cada planeta,
 * calcula a posição em volta do Sol e compara com a da Terra.
 */
const RAD = Math.PI / 180;

export type PlanetKey = "mercury" | "venus" | "earth" | "mars" | "jupiter" | "saturn";
export type VisiblePlanet = Exclude<PlanetKey, "earth">;

// [distância do Sol em UA, excentricidade, inclinação, longitude média, do periélio e do nó]
type Elements = [number, number, number, number, number, number];
type Planet = { color: string; size: number; elements: Elements; perCentury: Elements };

const PLANETS: Record<PlanetKey, Planet> = {
  mercury: {
    color: "#b9b3c4",
    size: 5,
    elements: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    perCentury: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  },
  venus: {
    color: "#f2dcb3",
    size: 8,
    elements: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    perCentury: [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  },
  earth: {
    color: "#7fb4ff",
    size: 8,
    elements: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    perCentury: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  },
  mars: {
    color: "#ef8a6f",
    size: 6,
    elements: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    perCentury: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  },
  jupiter: {
    color: "#e9c9a0",
    size: 13,
    elements: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    perCentury: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  },
  saturn: {
    color: "#f2d58a",
    size: 11,
    elements: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    perCentury: [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  },
};
const ORDER = Object.keys(PLANETS) as PlanetKey[];

type Point = { x: number; y: number; z: number };

// Às 20h de Brasília da data
const evening = (date: string) => new Date(`${date}T23:00:00Z`);

// Em volta do Sol, em UA, no plano da órbita da Terra
function position(key: PlanetKey, date: string): Point {
  const { elements, perCentury } = PLANETS[key];
  const centuries = (evening(date).getTime() / 864e5 + 2440587.5 - 2451545) / 36525;
  const [a, e, tilt, mean, perihelion, node] = elements.map(
    (value, i) => value + perCentury[i] * centuries,
  );
  const anomaly = ((((mean - perihelion) % 360) + 540) % 360) - 180; // entre -180 e 180
  const M = anomaly * RAD;
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); // Newton
  const along = a * (Math.cos(E) - e);
  const across = a * Math.sqrt(1 - e * e) * Math.sin(E);

  const [w, o, i] = [(perihelion - node) * RAD, node * RAD, tilt * RAD];
  const [cw, sw, co, so, ci, si] = [
    Math.cos(w),
    Math.sin(w),
    Math.cos(o),
    Math.sin(o),
    Math.cos(i),
    Math.sin(i),
  ];
  return {
    x: (cw * co - sw * so * ci) * along + (-sw * co - cw * so * ci) * across,
    y: (cw * so + sw * co * ci) * along + (-sw * so + cw * co * ci) * across,
    z: sw * si * along + cw * si * across,
  };
}

const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const length = ({ x, y, z }: Point) => Math.hypot(x, y, z);

// Em UA (1 UA = a distância da Terra ao Sol)
export const distanceFromEarth = (key: PlanetKey, date: string) =>
  length(minus(position(key, date), position("earth", date)));

// A hora é aproximada: o céu gira 15° por hora, o Sol se põe perto das 18h30 e nasce perto das 5h30
export type Sighting =
  | { when: "hidden" } // perto demais do Sol
  | { when: "all_night" }
  | { when: "until"; hour: number }
  | { when: "from"; hour: number };

export type PlanetNow = {
  key: PlanetKey;
  color: string;
  size: number;
  longitude: number; // o ângulo em volta do Sol, para o mapa
  visible: boolean; // dá para ver sem madrugar
  sighting: Sighting;
};

function sightingOf(key: PlanetKey, planet: Point, earth: Point): Sighting {
  const seen = minus(planet, earth);
  const sun = { x: -earth.x, y: -earth.y, z: -earth.z };
  const cosine = (seen.x * sun.x + seen.y * sun.y + seen.z * sun.z) / (length(seen) * length(sun));
  const fromSun = Math.acos(Math.max(-1, Math.min(1, cosine))) / RAD;
  if (fromSun < (key === "mercury" ? 18 : 15)) return { when: "hidden" };
  if (fromSun > 150) return { when: "all_night" };

  // A leste do Sol, aparece no fim da tarde. A oeste, só nasce de madrugada
  const turn = ((Math.atan2(seen.y, seen.x) - Math.atan2(sun.y, sun.x)) / RAD + 720) % 360;
  return turn < 180
    ? { when: "until", hour: Math.floor(Math.min(23.9, 18.5 + fromSun / 15)) }
    : { when: "from", hour: Math.floor((5.5 - fromSun / 15 + 24) % 24) };
}

export function planetsOn(date: string): PlanetNow[] {
  const earth = position("earth", date);
  return ORDER.map((key) => {
    const point = position(key, date);
    const sighting: Sighting = key === "earth" ? { when: "hidden" } : sightingOf(key, point, earth);
    return {
      key,
      color: PLANETS[key].color,
      size: PLANETS[key].size,
      longitude: Math.atan2(point.y, point.x),
      visible:
        sighting.when === "from"
          ? sighting.hour >= 18 || sighting.hour < 2
          : sighting.when !== "hidden",
      sighting,
    };
  });
}

export type SkyPlanet = PlanetNow & { key: VisiblePlanet };
export const skyPlanetsOn = (date: string) =>
  planetsOn(date).filter((planet): planet is SkyPlanet => planet.key !== "earth");

// O que abre a página: o mais bonito entre os que dá para ver
const FAVORITES: VisiblePlanet[] = ["jupiter", "saturn", "mars", "venus", "mercury"];
export function favoritePlanet(date: string): VisiblePlanet {
  const planets = skyPlanetsOn(date);
  return (
    FAVORITES.find((key) => planets.some((planet) => planet.key === key && planet.visible)) ??
    "jupiter"
  );
}
