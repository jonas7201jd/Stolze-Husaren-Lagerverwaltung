const links = [...document.querySelectorAll("nav a")];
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
  const dashboard = active.hash === "#dashboard";
  document.querySelector("#dashboard").hidden = !dashboard;
  if (dashboard) dashboardView.load();
  document.querySelector("#placeholder").hidden = active.hash !== "#datensicherung";
  document.querySelector("#places").hidden = !places;
  if (places) locationView.load();
  document.querySelector("#catalogs").hidden = !catalogs;
  if (catalogs) masterData.load();
  document.title = active.textContent + " – Stolze-Husaren-Lagerverwaltung";
  document.querySelector("#topic").textContent = "Sicherung und Wiederherstellung";
  document.querySelector("#description").textContent = "Dieser Bereich ist für einen späteren Sprint vorgesehen.";
}
window.addEventListener("hashchange", showPage);
showPage();
