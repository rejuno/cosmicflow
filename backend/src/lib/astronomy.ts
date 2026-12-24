// Hora sideral local (0–24h): qual ascensão reta está bem em cima
// de quem está na longitude "lon" neste momento.
export function localSiderealTime(lon: number, date = new Date()): number {
  const julianDay = date.getTime() / 86400000 + 2440587.5;
  const gmst = 18.697374558 + 24.06570982441908 * (julianDay - 2451545.0);
  return (((gmst + lon / 15) % 24) + 24) % 24;
}
