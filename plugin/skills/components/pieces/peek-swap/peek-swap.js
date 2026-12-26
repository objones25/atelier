/* peek-swap: the button holds the second view (aria-pressed); the CSS does the rest.
   One listener on the document, so tiles added later work too. */
(function () {
  if (window.peekSwap) return;
  window.peekSwap = true;
  document.addEventListener('click', (e) => {
    const button = e.target.closest?.('.peek-swap__button');
    if (button) button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  });
})();
