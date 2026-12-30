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

  /* cosine of incidence on a surface with unit normal (e, n, u): 0 in self-shade or with the sun down. No cast shadows. */
  const cosine = (e, n, u, s) => s.up <= 0 ? 0 : Math.max(0, e * s.east + n * s.north + u * s.up);
  const incidence = (slope_deg, aspect_deg, s) => {
    const sl = slope_deg * RAD, a = aspect_deg * RAD;
    return cosine(Math.sin(sl) * Math.sin(a), Math.sin(sl) * Math.cos(a), Math.cos(sl), s);
  };

  N.solar = { sun, cosine, incidence };
})();
