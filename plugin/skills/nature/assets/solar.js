/* Where the sun is, and how squarely it strikes a slope. Pure; angles in degrees, vectors east, north, up.
   Source: NOAA, https://gml.noaa.gov/grad/solcalc/solareqns.PDF. Hours are solar time: 12 is the sun due south
   (north of the tropics), so the equation of time and the longitude correction are not needed. */
(function () {
  const N = (globalThis.atelierNature ??= {});
  const RAD = Math.PI / 180;

  function sun(lat_deg, day, hour) {
    const g = 2 * Math.PI / 365 * (day - 1 + (hour - 12) / 24);
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const ha = (hour - 12) * 15 * RAD, L = lat_deg * RAD;
    const east = -Math.cos(decl) * Math.sin(ha);
    const north = Math.sin(decl) * Math.cos(L) - Math.cos(decl) * Math.cos(ha) * Math.sin(L);
    const up = Math.sin(L) * Math.sin(decl) + Math.cos(L) * Math.cos(decl) * Math.cos(ha);
    return { east, north, up, elevation: Math.asin(up) / RAD, azimuth: (Math.atan2(east, north) / RAD + 360) % 360 };
  }

  /* Height of the sun's centre at a real instant (ms since 1970, UTC), longitude east positive. sun() above takes a
     day of the year and is up to 0.4 degrees out in declination, which near a pole decides whether the sun sets.
     NOAA's Julian-century method (after Meeus): https://gml.noaa.gov/grad/solcalc/main.js. No refraction. */
  function elevationAt(lat_deg, lon_deg, ms) {
    const t = (ms / 864e5 + 2440587.5 - 2451545) / 36525;
    const mean = (280.46646 + t * (36000.76983 + t * 0.0003032)) * RAD;
    const anomaly = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD;
    const ecc = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const centre = Math.sin(anomaly) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * anomaly) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomaly) * 0.000289;
    const node = (125.04 - 1934.136 * t) * RAD;
    const lambda = mean + (centre - 0.00569 - 0.00478 * Math.sin(node)) * RAD;
    const tilt = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(node)) * RAD;
    const decl = Math.asin(Math.sin(tilt) * Math.sin(lambda));
    const y = Math.tan(tilt / 2) ** 2;
    const eq_min = 4 / RAD * (y * Math.sin(2 * mean) - 2 * ecc * Math.sin(anomaly) + 4 * ecc * y * Math.sin(anomaly) * Math.cos(2 * mean)
      - 0.5 * y * y * Math.sin(4 * mean) - 1.25 * ecc * ecc * Math.sin(2 * anomaly));
    const ha = ((ms / 6e4 % 1440 + eq_min + 4 * lon_deg) / 4 - 180) * RAD, L = lat_deg * RAD;
    return Math.asin(Math.sin(L) * Math.sin(decl) + Math.cos(L) * Math.cos(decl) * Math.cos(ha)) / RAD;
  }

  /* cosine of incidence on a surface with unit normal (e, n, u): 0 in self-shade or with the sun down. No cast shadows. */
  const cosine = (e, n, u, s) => s.up <= 0 ? 0 : Math.max(0, e * s.east + n * s.north + u * s.up);
  const incidence = (slope_deg, aspect_deg, s) => {
    const sl = slope_deg * RAD, a = aspect_deg * RAD;
    return cosine(Math.sin(sl) * Math.sin(a), Math.sin(sl) * Math.cos(a), Math.cos(sl), s);
  };

  N.solar = { sun, elevationAt, cosine, incidence };
})();
