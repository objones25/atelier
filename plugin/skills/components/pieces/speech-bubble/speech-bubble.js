/* speechBubble(popover, { fallback })  popover: [popover] opened by <button popovertarget="id">.
   Sits above the button, flips below when there is no room, and keeps its tail on the button.
   fallback: true forces the script positioning path (to test it). */
(function () {
  const ANCHORS = CSS.supports('anchor-name: --a') && CSS.supports('position-area: block-start') && CSS.supports('position-try-fallbacks: flip-block');
  let uid = 0;
  function speechBubble(popover, { fallback = false } = {}) {
    const trigger = document.querySelector(`[popovertarget="${popover.id}"]`);
    if (!trigger) throw new Error(`speechBubble: no button with popovertarget="${popover.id}"`);
    popover.classList.add('speech-bubble');
    const tail = document.createElement('span');
    tail.className = 'speech-bubble__tail';
    tail.setAttribute('aria-hidden', 'true');
    popover.append(tail);
    const scripted = fallback || !ANCHORS;
    if (scripted) popover.dataset.fallback = '';
    else {
      const name = `--speech-bubble-${++uid}`;
      trigger.style.anchorName = name;
      popover.style.positionAnchor = name;
    }
    const place = () => {
      if (!popover.matches(':popover-open')) return;
      const t = trigger.getBoundingClientRect();
      if (scripted) {
        const gap = 14, edge = 8, w = popover.offsetWidth, h = popover.offsetHeight;
        const top = t.top - h - gap >= edge ? t.top - h - gap : t.bottom + gap;
        popover.style.top = `${top}px`;
        popover.style.left = `${Math.max(edge, Math.min(t.x + t.width / 2 - w / 2, document.documentElement.clientWidth - w - edge))}px`;
      }
      /* measured without the entry animation's offset */
      const b = popover.getBoundingClientRect(), inset = 18;
      popover.dataset.side = b.top + b.height / 2 < t.top + t.height / 2 ? 'top' : 'bottom';
      popover.style.setProperty('--speech-bubble-tail-x', `${Math.max(inset, Math.min(t.x + t.width / 2 - b.left, b.width - inset))}px`);
    };
    popover.addEventListener('toggle', (e) => { if (e.newState === 'open') { place(); requestAnimationFrame(place); } });
    addEventListener('scroll', place, true);
    addEventListener('resize', place);
    return { destroy() { removeEventListener('scroll', place, true); removeEventListener('resize', place); tail.remove(); } };
  }
  window.speechBubble = speechBubble;
})();
