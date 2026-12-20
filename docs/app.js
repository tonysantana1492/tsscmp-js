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
copy.addEventListener("click", async () => {
  const snippet = document.querySelector("pre:not([hidden]) code");
  try {
    await navigator.clipboard.writeText(snippet.textContent);
    copy.textContent = "Copied ✓";
  } catch {
    window.getSelection().selectAllChildren(snippet);
    copy.textContent = "Selected · copy manually";
  }
});
