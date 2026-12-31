const links = [...document.querySelectorAll("nav a")];
const topics = {
  "#dashboard": "Bestand und Verfügbarkeit",
  "#inventar": "Inventarpositionen",
  "#lagerorte": "Standorte, Lagerbereiche und Lagerplätze",
  "#stammdaten": "Kategorien und Einheiten",
  "#datensicherung": "Sicherung und Wiederherstellung"
};

function showPage() {
  const active = links.find(link => link.hash === location.hash) || links[0];
  for (const link of links) link.removeAttribute("aria-current");
  active.setAttribute("aria-current", "page");
  document.querySelector("h1").textContent = active.textContent;
  const catalogs = active.hash === "#stammdaten";
  const places = active.hash === "#lagerorte";
  const inventory = active.hash === "#inventar";
  document.querySelector("#inventory").hidden = !inventory;
  if (inventory) inventoryView.load();
  document.querySelector("#placeholder").hidden = catalogs || places || inventory;
  document.querySelector("#places").hidden = !places;
  if (places) locationView.load();
  document.querySelector("#catalogs").hidden = !catalogs;
  if (catalogs) masterData.load();
  document.title = active.textContent + " – Stolze-Husaren-Lagerverwaltung";
  document.querySelector("#topic").textContent = topics[active.hash];
  document.querySelector("#description").textContent = active === links[0]
    ? "Probieren Sie die fünf Bereiche der Navigation aus. Die Bestandsübersicht folgt später."
    : "Dieser Bereich ist für einen späteren Sprint vorgesehen.";
}
window.addEventListener("hashchange", showPage);
showPage();
