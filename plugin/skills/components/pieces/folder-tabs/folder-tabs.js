/* folderTabs(root)  root: .folder-tabs holding a [role="tablist"] and one [role="tabpanel"] per tab, in order. */
(function () {
  let uid = 0;
  function folderTabs(root) {
    const tabs = [...root.querySelectorAll('[role="tab"]')], panels = [...root.querySelectorAll('[role="tabpanel"]')];
    if (!tabs.length || tabs.length !== panels.length) throw new Error(`folderTabs: ${tabs.length} tabs but ${panels.length} panels`);
    const select = (i) => tabs.forEach((tab, j) => {
      tab.setAttribute('aria-selected', String(i === j));
      tab.tabIndex = i === j ? 0 : -1;
      panels[j].hidden = i !== j;
    });
    tabs.forEach((tab, i) => {
      tab.id ||= `folder-tabs-tab-${++uid}`;
      panels[i].id ||= `folder-tabs-panel-${uid}`;
      tab.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('aria-labelledby', tab.id);
      panels[i].tabIndex = 0;
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const next = (to + tabs.length) % tabs.length;
        select(next);
        tabs[next].focus();
      });
    });
    select(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')));
    return { select };
  }
  window.folderTabs = folderTabs;
})();
