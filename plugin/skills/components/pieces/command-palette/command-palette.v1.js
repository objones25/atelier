/* v1, kept for comparison: substring filter in source order. See README "Versions". */
(function () {
  function commandPaletteV1({ commands, parent = document.body }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'command-palette';
    dialog.setAttribute('aria-label', 'Command palette');
    const input = document.createElement('input');
    input.className = 'command-palette__input';
    input.setAttribute('aria-label', 'Filter commands');
    const list = document.createElement('div');
    list.className = 'command-palette__list';
    dialog.append(input, list);
    parent.append(dialog);
    let shown = [], active = 0;
    const run = (cmd) => { dialog.close(); cmd.run?.(); };
    function render() {
      shown = commands.filter((c) => c.title.toLowerCase().includes(input.value.toLowerCase()));
      list.replaceChildren(...shown.map((c, i) => {
        const o = document.createElement('div');
        o.className = 'command-palette__option';
        o.setAttribute('aria-selected', String(i === active));
        o.textContent = c.title;
        o.onclick = () => run(c);
        return o;
      }));
    }
    input.oninput = () => { active = 0; render(); };
    input.onkeydown = (e) => {
      if (e.key === 'ArrowDown') active = Math.min(active + 1, shown.length - 1);
      else if (e.key === 'ArrowUp') active = Math.max(active - 1, 0);
      else if (e.key === 'Enter' && shown[active]) return run(shown[active]);
      else return;
      e.preventDefault();
      render();
    };
    return { open() { input.value = ''; active = 0; render(); dialog.showModal(); }, destroy() { dialog.remove(); } };
  }
  window.commandPaletteV1 = commandPaletteV1;
})();
