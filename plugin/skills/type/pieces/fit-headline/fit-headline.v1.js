/* fit-headline v1 (superseded): measure once at 100px and scale by the ratio. */
customElements.define('fit-headline', class extends HTMLElement {
  connectedCallback() {
    const span = this.span ||= document.createElement('span');
    if (!span.isConnected) { span.className = 'fit-headline__text'; span.append(...this.childNodes); this.append(span); }
    this.ro = new ResizeObserver(() => {
      this.style.fontSize = '100px';
      this.style.fontSize = `${100 * this.clientWidth / span.getBoundingClientRect().width}px`;
    });
    this.ro.observe(this);
  }
  disconnectedCallback() { this.ro.disconnect(); }
});
