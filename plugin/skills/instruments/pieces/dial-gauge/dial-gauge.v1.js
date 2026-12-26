/* v1: <dial-gauge value="62">: conic-gradient arc, needle eased by a CSS transition. Kept for comparison. */
customElements.define('dial-gauge', class extends HTMLElement {
  static observedAttributes = ['value'];
  connectedCallback() {
    if (this.face) return;
    this.classList.add('dial-gauge');
    this.face = this.appendChild(document.createElement('span'));
    this.face.className = 'dial-gauge__face';
    this.text = this.appendChild(document.createElement('span'));
    this.value = this.getAttribute('value') || 0;
  }
  attributeChangedCallback(_, __, v) { if (this.face) this.value = v; }
  set value(v) {
    this.style.setProperty('--dial-gauge-angle', `${-120 + 2.4 * Math.min(100, Math.max(0, v))}deg`);
    this.text.textContent = v;
  }
});
