const tabs = document.querySelectorAll(".tabs button");
const snippets = document.querySelectorAll(".editor pre");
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
document.querySelectorAll(".install, .setup").forEach(box => {
  const button = box.querySelector("button");
  button.addEventListener("click", () => copyText(button, box.querySelector("code"), "Copy command"));
});

const modal = document.querySelector("dialog");
const listing = modal.querySelector("pre code");
const copyCode = modal.querySelector(".foot button");
const packages = { hono: " hono", express: " express@5", worker: "" };

function highlight(source) {
  const tokens = /"[^"\n]*"|\b(?:import|from|const|export|async|await|return|function|new|default|if|throw|typeof)\b|\b(?:\d+|null|undefined)\b/g;
  let start = 0;
  listing.replaceChildren();
  for (const match of source.matchAll(tokens)) {
    const token = document.createElement("span");
    token.className = match[0][0] === '"' ? "string" :
      /^(\d|null|undefined)/.test(match[0]) ? "literal" : "keyword";
    token.textContent = match[0];
    listing.append(source.slice(start, match.index), token);
    start = match.index + match[0].length;
  }
  listing.append(source.slice(start));
}

document.querySelectorAll("[data-example]").forEach(link => {
  link.addEventListener("click", event => {
    const name = link.dataset.example;
    if (!modal.showModal || typeof examples === "undefined" || !examples[name] ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    modal.querySelector("#file").textContent = name + ".mjs";
    modal.querySelector(".setup code").textContent = "npm install tsscmp-js" + packages[name];
    modal.querySelector(".setup button").textContent = "Copy command";
    modal.querySelector("a").href = link.href;
    copyCode.textContent = "Copy code";
    highlight(examples[name]);
    modal.showModal();
    modal.querySelector("pre").scrollTo(0, 0);
  });
});
copyCode.addEventListener("click", () => copyText(copyCode, listing, "Copy code"));
modal.querySelector(".close").addEventListener("click", () => modal.close());
modal.addEventListener("click", event => {
  if (event.target === modal) modal.close();
});
