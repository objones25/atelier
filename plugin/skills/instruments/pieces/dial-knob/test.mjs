// Behaviour check for dial-knob. Run from the repo root: node plugin/skills/instruments/pieces/dial-knob/test.mjs
import assert from 'node:assert/strict';
import { harness } from '../../../../scripts/piece-harness.mjs';

const h = await harness(import.meta.url, ['dial-knob.css', 'dial-knob.js']);
const page = await h.open(`<div style="padding:40px"><label class="dial-knob" data-unit="dB"><span class="dial-knob__label">Gain</span><input type="range" min="-12" max="12" step="3" value="0"></label></div>`);
await page.evaluate(() => { window.seen = []; dialKnob(document.querySelector('.dial-knob')); document.querySelector('input').addEventListener('input', (e) => window.seen.push(e.target.value)); });
const value = () => page.inputValue('input');
const text = () => page.textContent('.dial-knob__value');
const angle = () => page.evaluate(() => document.querySelector('.dial-knob').style.getPropertyValue('--dial-knob-turn'));

assert.equal(await text(), '0 dB');
assert.equal(await angle(), '0deg', 'midrange points up');
assert.equal(await page.getAttribute('input', 'aria-valuetext'), '0 dB');
await page.focus('input'); await page.keyboard.press('ArrowUp');
assert.equal(await value(), '3');
assert.equal(await text(), '3 dB');
await page.keyboard.press('End'); assert.equal(await angle(), '135deg');
await page.keyboard.press('Home'); assert.equal(await angle(), '-135deg');
// drag up raises, and the value lands on a step
const k = await page.locator('.dial-knob__dial').boundingBox(), x = k.x + k.width / 2, y = k.y + k.height / 2;
await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - 100); await page.mouse.up();
assert.equal(await value(), '0', '200px of drag is the whole range, so 100px is half');
await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - 1000); await page.mouse.up();
assert.equal(await value(), '12', 'clamped');
assert.ok((await page.evaluate(() => window.seen.length)) >= 3, 'fires input');
await h.done('dial-knob');
