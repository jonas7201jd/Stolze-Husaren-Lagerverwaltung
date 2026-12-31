const backupView = (() => {
  const el = id => document.getElementById(id);
  const status = el("backupStatus");
  const fileInput = el("backupFile");
  const dialog = el("restoreDialog");
  const note = el("restoreStatus");
  let pending;
  let restoring = false;

  function download(data, csv = false) {
    const link = document.createElement("a");
    const timestamp = data.createdAt.replaceAll(":", "-");
    const content = csv ? backupModel.csv(data) : JSON.stringify(data, null, 2);
    const type = csv ? "text/csv;charset=utf-8" : "application/json";
    const url = URL.createObjectURL(new Blob([content], { type }));
    link.href = url;
    link.download = "Stolze-Husaren-" + (csv ? "Inventar-" : "Sicherung-") + timestamp + (csv ? ".csv" : ".json");
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return "Download angefordert. Bitte prüfen Sie die Datei im Downloadordner.";
  }

  function busy(value) {
    for (const button of el("backup").querySelectorAll("button")) button.disabled = value;
  }

  async function exportFile(csv) {
    busy(true);
    status.textContent = "Datei wird erstellt …";
    try {
      status.textContent = download(await catalogDB.backup(), csv);
    } catch (problem) {
      status.textContent = "Export fehlgeschlagen. " + problem.message;
    } finally {
      busy(false);
    }
  }

  function preview(name, file, before) {
    el("restoreSource").textContent = name + " · " + new Date(file.createdAt).toLocaleString("de-DE");
    const body = el("comparison");
    body.replaceChildren();
    for (const [key, title] of Object.entries({
      inventory: "Positionen", categories: "Kategorien", units: "Einheiten", locations: "Lagerorte"
    })) {
      const row = body.insertRow();
      row.insertCell().textContent = title;
      row.insertCell().textContent = before[key].length;
      row.insertCell().textContent = file[key].length;
    }
    note.textContent = "";
    pending = { file, before };
    dialog.showModal();
  }

  el("exportJson").onclick = () => exportFile(false);
  el("exportCsv").onclick = () => exportFile(true);
  el("chooseBackup").onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const source = fileInput.files[0];
    if (!source) return;
    fileInput.value = "";
    busy(true);
    status.textContent = "Sicherung wird geprüft …";
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await source.arrayBuffer());
      const file = backupModel.parse(text);
      const before = await catalogDB.backup();
      status.textContent = "";
      preview(source.name, file, before);
    } catch (problem) {
      const reason = problem instanceof TypeError ? "Ungültiges Dateiformat." : problem.message;
      status.textContent = "Prüfung fehlgeschlagen. " + reason + " Der Bestand bleibt unverändert.";
    } finally {
      busy(false);
    }
  };

  el("saveBefore").onclick = () => {
    try {
      note.textContent = download(pending.before);
    } catch {
      note.textContent = "Download fehlgeschlagen. Bitte brechen Sie die Wiederherstellung ab.";
    }
  };
  // Direkt beim Abbrechen zurücksetzen. Ein späteres close-Ereignis kann
  // bereits nach der nächsten Dateiauswahl eintreffen.
  function cancelRestore(event) {
    event.preventDefault();
    if (restoring) return;
    pending = null;
    status.textContent = "Abgebrochen. Der Bestand bleibt unverändert.";
    dialog.close();
  }
  dialog.oncancel = el("cancelRestore").onclick = cancelRestore;
  el("confirmRestore").onclick = async () => {
    if (!pending || restoring) return;
    restoring = true;
    for (const button of dialog.querySelectorAll("button")) button.disabled = true;
    note.textContent = "Bestand wird wiederhergestellt …";
    try {
      await catalogDB.restore(pending.file, pending.before);
      status.textContent = "Sicherung wiederhergestellt. Bitte laden Sie weitere geöffnete Fenster der Anwendung neu.";
    } catch (problem) {
      status.textContent = "Wiederherstellung fehlgeschlagen. " + problem.message + " Der Bestand bleibt unverändert.";
      return;
    } finally {
      pending = null;
      restoring = false;
      for (const button of dialog.querySelectorAll("button")) button.disabled = false;
      dialog.close();
    }
    inventoryTable.resetAfterRestore();
  };
})();
