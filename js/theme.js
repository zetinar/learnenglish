// Runs in the head so the page never flashes in the wrong theme.
// Order: the visitor's own choice, then the device setting.
(() => {
  const root = document.documentElement, system = matchMedia("(prefers-color-scheme: dark)");
  let saved = "";
  try { saved = localStorage.getItem("zetinar.theme") || ""; } catch { /* storage blocked */ }
  const apply = () => { root.dataset.theme = saved || (system.matches ? "dark" : "light"); };
  apply();
  system.addEventListener("change", apply);
  window.Theme = {
    get dark() { return root.dataset.theme === "dark"; },
    toggle() {
      saved = this.dark ? "light" : "dark";
      try { localStorage.setItem("zetinar.theme", saved); } catch { /* storage blocked */ }
      apply();
    }
  };
})();
