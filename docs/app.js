const tabs = document.querySelectorAll(".tabs button");
const snippets = document.querySelectorAll("pre");
const copy = document.querySelector("#copy");
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    tabs.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      snippets[i].hidden = i !== index;
    });
    copy.textContent = "Copy snippet";
  });
});
async function copyText(button, element, label) {
  try {
    await navigator.clipboard.writeText(element.textContent);
    button.textContent = "Copied ✓";
  } catch {
    window.getSelection().selectAllChildren(element);
    button.textContent = "Selected";
  }
  setTimeout(() => { button.textContent = label; }, 2000);
}
copy.addEventListener("click", () =>
  copyText(copy, document.querySelector(".editor pre:not([hidden]) code"), "Copy snippet"));
const install = document.querySelector("#install-copy");
install.addEventListener("click", () =>
  copyText(install, document.querySelector(".install code"), "Copy command"));
