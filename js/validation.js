function validateLabel(input) {
  const name = input.normalize("NFC").trim();
  if (!name) throw new Error("Bitte geben Sie eine Bezeichnung ein.");
  if ([...name].length > 64) throw new Error("Höchstens 64 Zeichen sind erlaubt.");
  const key = name.toLocaleLowerCase("de").toLocaleUpperCase("de");
  return { name, key };
}
