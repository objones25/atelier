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
