const masterData = (() => {
  const dialog = document.querySelector("#editor");
  const input = dialog.querySelector("input");
  const error = document.querySelector("#error");
  const notice = document.querySelector("#notice");
  const types = { categories: "Kategorie", units: "Einheit" };
  let editing;
  let busy = false;
  let generation = 0;

  function edit(type, item) {
    if (busy) return;
    editing = { type, item };
    dialog.querySelector("h2").textContent = types[type] + (item ? " bearbeiten" : " anlegen");
    input.value = item?.name || "";
    error.textContent = "";
    notice.textContent = "";
    dialog.showModal();
  }

  function ask(question, consequence, action) {
    const box = document.querySelector("#confirmation");
    box.querySelector("#question").textContent = question;
    box.querySelector("#consequence").textContent = consequence;
    box.querySelector(".action").textContent = action;
    box.returnValue = "cancel";
    return new Promise(resolve => {
      box.addEventListener("close", () => resolve(box.returnValue === "accept"), { once: true });
      box.showModal();
    });
  }

  async function discard(event) {
    event.preventDefault();
    if (busy) return;
    if (input.value !== (editing.item?.name || "")) {
      const confirmed = await ask("Änderungen verwerfen?",
        "Ihre Eingabe geht verloren. Mit „Abbrechen“ können Sie sie weiter bearbeiten.", "Verwerfen");
      if (!confirmed) return;
    }
    dialog.close();
  }
  dialog.oncancel = discard;
  dialog.querySelector("button").onclick = discard;
  dialog.querySelector("form").onsubmit = event => {
    event.preventDefault();
    save(editing.type, editing.item, input.value);
  };

  async function save(type, item, value) {
    if (busy) return;
    const deleting = value === null;
    if (deleting) {
      const confirmed = await ask(types[type] + " löschen?",
        "„" + item.name + "“ wird endgültig gelöscht. Das können Sie nicht rückgängig machen.",
        "Endgültig löschen");
      if (!confirmed) return;
    }
    busy = true;
    const feedback = deleting ? notice : error;
    feedback.textContent = "Bitte warten …";
    input.readOnly = true;
    try {
      await catalogDB.change(type, item, value);
      dialog.close();
      await load(types[type] + (deleting ? " gelöscht." : " gespeichert."));
    } catch (problem) {
      feedback.textContent = problem.message;
      if (!deleting) input.focus();
    } finally {
      input.readOnly = false;
      busy = false;
    }
  }

  function render(type, items) {
    const section = document.getElementById(type);
    const add = section.querySelector("button");
    add.disabled = false;
    add.onclick = () => edit(type);
    const list = section.querySelector("ul");
    list.replaceChildren();
    if (!items.length) list.append("Noch keine Einträge.");
    for (const item of items.sort((a, b) => a.name.localeCompare(b.name, "de"))) {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = item.name;
      row.append(name);
      for (const action of ["Bearbeiten", "Löschen"]) {
        const button = document.createElement("button");
        button.textContent = action;
        button.setAttribute("aria-label", action + " – " + item.name);
        button.onclick = action === "Bearbeiten" ? () => edit(type, item) : () => save(type, item, null);
        row.append(button);
      }
      list.append(row);
    }
  }

  async function load(message = "") {
    const current = ++generation;
    notice.textContent = "Kataloge werden geladen …";
    const keys = Object.keys(types);
    try {
      const lists = await Promise.all(keys.map(catalogDB.list));
      if (current !== generation) return;
      keys.forEach((type, i) => render(type, lists[i]));
      notice.textContent = message;
    } catch (problem) {
      if (current !== generation) return;
      for (const type of keys) {
        const section = document.getElementById(type);
        section.querySelector("ul").replaceChildren();
        section.querySelector("button").disabled = true;
      }
      notice.textContent = [message, problem.message].join(" ");
    }
  }
  return { load };
})();
