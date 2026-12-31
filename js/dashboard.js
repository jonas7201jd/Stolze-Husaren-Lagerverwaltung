const dashboardView = (() => {
  const el = id => document.getElementById(id);
  const number = new Intl.NumberFormat("de-DE");
  const percent = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1 });
  let generation = 0;

  function summarize({ positions, rows, categories }) {
    const counts = new Map(categories.map(category => [category.id, 0]));
    let available = 0;
    for (const item of positions) {
      counts.set(item.categoryId, counts.get(item.categoryId) + 1);
      if (item.availability === "AVAILABLE") available++;
    }
    const groups = categories.map(({ id, name }) => ({ name, count: counts.get(id) }));
    groups.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "de"));
    return {
      total: positions.length,
      sites: rows.filter(row => row.parentId === null).length,
      available,
      unavailable: positions.length - available,
      groups
    };
  }

  function drawCategories(groups) {
    const bars = el("categoryBars");
    bars.replaceChildren();
    el("emptyCategories").hidden = groups.length > 0;
    const maximum = groups[0]?.count || 1;
    for (const { name, count } of groups) {
      const row = document.createElement("div");
      const label = document.createElement("dt");
      label.textContent = name;
      const value = document.createElement("dd");
      const bar = document.createElement("span");
      bar.setAttribute("aria-hidden", "true");
      bar.style.setProperty("--width", (100 * count / maximum) + "%");
      value.append(bar, number.format(count));
      row.append(label, value);
      bars.append(row);
    }
  }

  function render({ total, sites, available, unavailable, groups }) {
    el("totalCount").textContent = number.format(total);
    el("siteCount").textContent = number.format(sites);
    el("availableCount").textContent = number.format(available);
    el("unavailableCount").textContent = number.format(unavailable);
    drawCategories(groups);

    // Beide angezeigten Anteile ergänzen sich auch nach Rundung auf 100 %.
    const tenths = total ? Math.round(1000 * available / total) : 0;
    const share = percent.format(tenths / 1000);
    const rest = percent.format(total ? (1000 - tenths) / 1000 : 0);
    el("ring").classList.toggle("empty", total === 0);
    el("ring").style.setProperty("--share", (total ? 100 * available / total : 0) + "%");
    el("share").textContent = share;
    el("availableShare").textContent = number.format(available) + " · " + share;
    el("unavailableShare").textContent = number.format(unavailable) + " · " + rest;
    el("countNote").textContent = total
      ? "Jede Inventarnummer zählt einmal, unabhängig von Menge und Einheit."
      : "Noch keine Inventarpositionen. Unter „Inventar“ können Sie die erste Position anlegen.";
  }

  async function load() {
    const current = ++generation;
    el("overview").hidden = true;
    el("dashboardStatus").textContent = "Bestand wird geladen …";
    try {
      const data = await catalogDB.inventory();
      if (generation !== current) return;
      render(summarize(data));
      el("dashboardStatus").textContent = "";
      el("overview").hidden = false;
    } catch (problem) {
      if (generation === current) {
        el("dashboardStatus").textContent = "Dashboard konnte nicht geladen werden. " + problem.message;
      }
    }
  }

  window.addEventListener("focus", () => {
    if (!el("dashboard").hidden) load();
  });
  return { load };
})();
