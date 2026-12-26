/* <label-morph reserve="Confirm|Publishing">Continue</label-morph>, then el.label = 'Confirm'.
   Shared start and end stay; only the middle cross-fades. The new label is announced once, whole.
   reserve lists the other labels, so the control keeps one size. labelMorph.split(a, b) is the diff. */
(function () {
  const graphemes = (s) => Array.from(new Intl.Segmenter().segment(s), (part) => part.segment);
  function split(from, to) {
    const a = graphemes(from), b = graphemes(to);
    let start = 0, end = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
    return { prefix: a.slice(0, start).join(''), from: a.slice(start, a.length - end).join(''), to: b.slice(start, b.length - end).join(''), suffix: a.slice(a.length - end).join('') };
  }
  const el = (cls, text) => {
    const node = document.createElement('span');
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  // one live region per place: a modal dialog makes everything outside it silent
  function region(near) {
    const home = near.closest('dialog') || document.body;
    let live = home.querySelector(':scope > .label-morph__live');
    if (!live) {
      live = el('label-morph__live');
      live.setAttribute('role', 'status');
      home.append(live);
    }
    return live;
  }

  class LabelMorph extends HTMLElement {
    connectedCallback() {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true });
      else {
        if (!this.text) this.build();
        region(this);
      }
    }

    build() {
      const label = this.textContent.trim();
      this.text = el('label-morph__text', label); // the real string: names the button, survives copy
      this.art = el('label-morph__art', label);
      this.art.setAttribute('aria-hidden', 'true');
      const ghosts = (this.getAttribute('reserve') || '').split('|').filter(Boolean).concat(label).map((word) => {
        const ghost = el('label-morph__ghost');
        ghost.dataset.label = word; // drawn by CSS, so it is in no text or accessible name
        ghost.setAttribute('aria-hidden', 'true');
        return ghost;
      });
      this.replaceChildren(this.text, this.art, ...ghosts);
    }

    get label() { return this.text ? this.text.textContent : this.textContent.trim(); }

    set label(next) {
      if (!this.text) this.build();
      const was = this.text.textContent;
      if (next === was) return;
      clearTimeout(this.timer);
      const { prefix, from, to, suffix } = split(was, next);
      const style = getComputedStyle(this.art);
      const ms = parseFloat(style.transitionDuration) * 1000;
      const lefts = (node) => [node.querySelector('.label-morph__prefix'), node.querySelector('.label-morph__suffix')].map((p) => p?.getBoundingClientRect().left);
      const parts = (middle) => [el('label-morph__part label-morph__prefix', prefix), el('label-morph__part label-morph__middle', middle), el('label-morph__part label-morph__suffix', suffix)];
      this.text.textContent = next;
      region(this).textContent = next;
      if (!ms) { this.art.textContent = next; return; }

      this.art.replaceChildren(...parts(from));
      const before = lefts(this.art);
      const old = this.art.children[1];
      const oldAt = old.getBoundingClientRect().left;
      this.art.replaceChildren(...parts(to));
      const after = lefts(this.art);
      const timing = { duration: ms, easing: style.transitionTimingFunction };
      [this.art.children[0], this.art.children[2]].forEach((part, i) => {
        if (before[i] !== after[i]) part.animate({ transform: [`translateX(${before[i] - after[i]}px)`, 'translateX(0px)'] }, timing);
      });
      const fresh = this.art.children[1];
      fresh.animate({ transform: ['translateY(0.6em)', 'translateY(0em)'], opacity: [0, 1] }, timing);
      old.classList.add('label-morph__old');
      this.art.append(old);
      old.style.left = `${oldAt - this.art.getBoundingClientRect().left}px`;
      old.animate({ transform: ['translateY(0em)', 'translateY(-0.6em)'], opacity: [1, 0] }, { ...timing, fill: 'forwards' });
      this.timer = setTimeout(() => { this.art.textContent = next; }, ms); // back to one run of text, with its kerning
    }
  }
  window.labelMorph = { split };
  customElements.define('label-morph', LabelMorph);
})();
