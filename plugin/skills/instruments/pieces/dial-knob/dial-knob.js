/* dialKnob(root)  root: <label class="dial-knob"> holding a native <input type="range">, which keeps the keyboard,
   the screen-reader slider and the form value. data-unit is written after the number. Drag up or down to turn. */
(function () {
  const SWEEP_DEG = 270, TRAVEL_PX = 200;
  const turn = (value, min, max) => -SWEEP_DEG / 2 + SWEEP_DEG * (max > min ? (value - min) / (max - min) : 0);

  function dialKnob(root) {
    const input = root.querySelector('input[type="range"]');
    if (!input) throw new Error('dialKnob: needs an input type="range"');
    const dial = document.createElement('span');
    dial.className = 'dial-knob__dial';
    dial.setAttribute('aria-hidden', 'true');
    const ticks = Array.from({ length: 11 }, (_, i) => `<line class="dial-knob__tick" x1="0" y1="-47" x2="0" y2="-41" transform="rotate(${-SWEEP_DEG / 2 + SWEEP_DEG * i / 10})"/>`).join('');
    dial.innerHTML = `<svg viewBox="-50 -50 100 100">${ticks}<circle class="dial-knob__cap" r="34"/><line class="dial-knob__pointer" x1="0" y1="-30" x2="0" y2="-12"/></svg>`;
    const output = document.createElement('span');
    output.className = 'dial-knob__value';
    output.setAttribute('aria-hidden', 'true');
    input.before(dial);
    root.append(output);

    const paint = () => {
      const text = `${input.value}${root.dataset.unit ? ` ${root.dataset.unit}` : ''}`;
      output.textContent = text;
      input.setAttribute('aria-valuetext', text);
      root.style.setProperty('--dial-knob-turn', `${turn(Number(input.value), Number(input.min || 0), Number(input.max || 100))}deg`);
    };
    input.addEventListener('input', paint);
    input.form?.addEventListener('reset', () => setTimeout(paint));
    dial.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || input.disabled) return;
      e.preventDefault();
      input.focus({ focusVisible: false });
      const y = e.clientY, start = Number(input.value), before = input.value;
      const span = Number(input.max || 100) - Number(input.min || 0);
      const move = (m) => {
        const was = input.value;
        input.value = start + (y - m.clientY) / TRAVEL_PX * span; /* the range input clamps and snaps to step */
        if (input.value !== was) input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const done = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', done);
        removeEventListener('pointercancel', done);
        if (input.value !== before) input.dispatchEvent(new Event('change', { bubbles: true }));
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', done);
      addEventListener('pointercancel', done);
    });
    paint();
    return { paint };
  }
  window.dialKnob = dialKnob;
})();
