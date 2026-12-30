/* Turning a creature-runtime model like a 3D one: a sideways drag, a "Turn" slider and a reset button set the
   element's `turn` attribute, and the side it is seen from is named. A pointer resting on the picture still
   flies the piece, after a pause long enough that reaching in to drag does not.
   Classic script, after creature-base.js and before the piece:

     const SIDES = ['right', 'front right', 'front', 'front left', 'left', 'rear left', 'rear', 'rear right'];
     C.AtelierCreature.define('my-piece', C.turntable(MyPiece, { sides: SIDES, reset: 'Front view' }));

   sides: eight names by camera bearing (view.yaw + turn) from 0 in steps of 45 degrees.
   reset: the button's label; it goes back to turn 0, the piece's own view.
   The piece's step(dt_s, held) gets `held` true for focus, its action button, a tap, or a rested pointer.
   The piece keeps: framing that holds at every angle, anything lit or mapped for one view, and the side in its
   describe(), with C.turntable.viewedFrom(SIDES, this.view.yaw + this.turn). Taken names on the element:
   slider, resetter, press, spent, rested_s. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const DWELL_s = 0.4, SLOP_px = 4;

  const wrap = (deg) => ((deg + 180) % 360 + 360) % 360 - 180;
  /* a drag across the whole picture is one full turn; rightwards brings the near side round to the right */
  const draggedTo = (turn_deg, dx_px, width_px) => wrap(turn_deg - dx_px / width_px * 360);
  const viewedFrom = (sides, bearing_deg) => sides[Math.round(((bearing_deg % 360 + 360) % 360) / 45) % 8];

  let styled = false;
  function addStyle() {
    if (styled) return;
    styled = true;
    const style = document.createElement('style');
    style.textContent = `
      .turntable .creature__stage { cursor: grab; touch-action: pan-y; user-select: none; }
      .turntable--dragging .creature__stage { cursor: grabbing; }
      .turntable__view { margin-top: var(--space-2); font-size: var(--text-xs); color: var(--ink-2); }
      .turntable__view label { display: flex; align-items: center; gap: var(--space-2); }
      .turntable__view input { width: 10rem; min-height: 28px; margin: 0; accent-color: var(--accent); }
      .turntable__view input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }`;
    document.head.append(style);
  }

  function turntable(Piece, { sides, reset = 'Front view' }) {
    if (sides?.length !== 8) throw new RangeError('turntable: sides takes eight names, one for each 45 degrees of bearing');
    return class extends Piece {
      markup() {
        super.markup();
        addStyle();
        const view = this.appendChild(document.createElement('div'));
        view.className = 'creature__bar turntable__view';
        view.innerHTML = '<label>Turn <input type="range" min="-180" max="180" step="5"></label><button type="button"></button><span>or drag the picture sideways</span>';
        [this.slider, this.resetter] = view.querySelectorAll('input, button');
        this.resetter.textContent = reset;
      }

      connectedCallback() {
        super.connectedCallback();
        this.classList.add('turntable');
        const signal = this.abort.signal, on = (el, type, fn) => el.addEventListener(type, fn, { signal });
        this.press = null;
        this.spent = false;
        this.rested_s = 0;
        on(this.stage, 'pointerdown', (e) => {
          if (e.button) return;
          this.press = { x: e.clientX, y: e.clientY, turn: this.turn, moved: false };
        });
        on(this.stage, 'pointermove', (e) => {
          const press = this.press;
          if (!press) return;
          if (!e.buttons) { this.press = null; return; } /* let go of off the picture, where nothing here heard it */
          const dx = e.clientX - press.x;
          if (!press.moved) {
            if (Math.abs(dx) < SLOP_px || Math.abs(dx) < Math.abs(e.clientY - press.y)) return;
            press.moved = this.spent = true;
            this.stage.setPointerCapture(e.pointerId);
            this.classList.add('turntable--dragging');
          }
          this.setAttribute('turn', Math.round(draggedTo(press.turn, dx, this.stage.clientWidth)));
        });
        const release = (e) => {
          /* a tap flies, as it did before the picture could be dragged */
          if (e.type === 'pointerup' && this.press && !this.press.moved) {
            if (e.pointerType === 'touch') this.burst_s = 0.2; else this.spent = true;
          }
          this.press = null;
          this.classList.remove('turntable--dragging');
        };
        on(this.stage, 'pointerup', release);
        on(this.stage, 'pointercancel', release);
        on(this.stage, 'pointerleave', () => { this.spent = false; });
        on(this.slider, 'input', () => this.setAttribute('turn', -this.slider.value));
        on(this.resetter, 'click', () => this.setAttribute('turn', 0));
        this.showView();
      }

      showView() {
        /* -180 and 180 are one view: the slider stays at the end it is at */
        const at = -wrap(this.turn);
        if (Math.abs(at) < 180 || Math.abs(this.slider.value) < 180) this.slider.value = at;
        this.slider.setAttribute('aria-valuetext', `seen from the ${viewedFrom(sides, this.view.yaw + this.turn)}`);
      }

      /* a pointer that is dragging, or has dragged and not left, is turning the view and does not fly */
      step(dt_s) {
        this.rested_s = this.hover && !this.press && !this.spent ? this.rested_s + dt_s : 0;
        super.step(dt_s, this.focused || this.burst_s > 0 || this.rested_s >= DWELL_s);
      }

      attributeChangedCallback(name, was, value) {
        if (name === 'turn' && this.abort) this.showView();
        super.attributeChangedCallback?.(name, was, value);
      }
    };
  }

  C.turntable = Object.assign(turntable, { draggedTo, viewedFrom });
})();
