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
