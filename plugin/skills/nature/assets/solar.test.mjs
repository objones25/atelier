import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./solar.js');
const { solar } = globalThis.atelierNature;
const NOAA = 'https://gml.noaa.gov/grad/solcalc/solareqns.PDF';
const TETON = 43.7412;
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, wanted ${b}`);

test(`noon sun at Grand Teton is 90 - latitude + declination (${NOAA})`, () => {
  for (const [day, deg] of [[172, 69.7], [80, 46.3], [355, 22.8]]) near(solar.sun(TETON, day, 12).elevation, deg, 0.3, `day ${day}`);
});

test(`the sun rises in the east, stands south at noon and sets in the west (${NOAA})`, () => {
  assert.ok(solar.sun(TETON, 80, 8).east > 0.5);
  near(solar.sun(TETON, 80, 12).azimuth, 180, 0.5, 'noon azimuth');
  assert.ok(solar.sun(TETON, 80, 16).east < -0.5);
  assert.ok(solar.sun(TETON, 355, 0).up < 0);
});

test(`a 30 degree north face at noon is lit 0.64 in June and not at all in December (${NOAA})`, () => {
  near(solar.incidence(30, 0, solar.sun(TETON, 172, 12)), 0.64, 0.01, 'June');
  assert.equal(solar.incidence(30, 0, solar.sun(TETON, 355, 12)), 0);
});

test(`nothing is lit with the sun down (${NOAA})`, () => {
  assert.equal(solar.incidence(30, 180, solar.sun(TETON, 355, 0)), 0);
});

/* USNO one-day tables, https://aa.usno.navy.mil/api/rstt/oneday, read 30 December 2026: the sun rises and sets
   with its centre 0.833 degrees under the horizon, rounded to the minute */
test('elevationAt gives -0.833 degrees at the instants USNO tabulates for sunrise and sunset (NOAA, https://gml.noaa.gov/grad/solcalc/main.js)', () => {
  const rows = [[78.22, 15.65, '2026-02-16T10:14Z'], [78.22, 15.65, '2026-02-16T12:11Z'], [-77.85, 166.67, '2026-04-22T23:43Z'],
    [69.65, 18.96, '2026-07-25T22:36Z'], [59.91, 10.75, '2026-06-15T01:54Z'], [78.22, 15.65, '2032-02-16T10:28Z']];
  for (const [lat, lon, iso] of rows) near(solar.elevationAt(lat, lon, Date.parse(iso)), -0.833, 0.05, `${lat},${lon} ${iso}`);
});
