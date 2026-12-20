const tabs = document.querySelectorAll(".tabs button");
const snippets = document.querySelectorAll(".hero .editor pre");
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
  setTimeout(() => {
    button.textContent = label;
  }, 2000);
}
copy.addEventListener("click", () =>
  copyText(
    copy,
    document.querySelector(".hero .editor pre:not([hidden]) code"),
    "Copy snippet",
  ),
);
document.querySelectorAll(".install, .setup").forEach((box) => {
  const button = box.querySelector("button");
  button.addEventListener("click", () =>
    copyText(button, box.querySelector("code"), "Copy command"),
  );
});

const sample = document.querySelector("#sample");
const copyCode = sample.querySelector(".foot button");
const packages = {
  hono: " hono",
  express: " express@5 && npm install -D @types/express@5",
  worker: " && npm install -D wrangler && npx wrangler types",
};

function highlight(listing, source) {
  const tokens =
    /"[^"\n]*"|\b[a-zA-Z_$][\w$]*(?=\()|\b(?:import|from|type|satisfies|string|unknown|is|const|export|async|await|return|function|new|default|if|throw|typeof|for|of)\b|\b(?:\d+|null|undefined)\b/g;
  let start = 0;
  listing.replaceChildren();
  for (const match of source.matchAll(tokens)) {
    const token = document.createElement("span");
    token.className =
      match[0][0] === '"'
        ? "string"
        : /^(\d|null|undefined)/.test(match[0])
          ? "literal"
          : source[match.index + match[0].length] === "("
            ? "call"
            : "keyword";
    token.textContent = match[0];
    listing.append(source.slice(start, match.index), token);
    start = match.index + match[0].length;
  }
  listing.append(source.slice(start));
}

const guidance = document.querySelectorAll(".guidance p");
const controls = document.querySelectorAll("[data-example]");
const listings = Array.from(controls, (button) => {
  const pre = document.createElement("pre");
  const code = document.createElement("code");
  const source = examples[button.dataset.example];
  for (const line of source.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const row = document.createElement("span");
    row.className = "line";
    highlight(row, line.replace(/\n$/, ""));
    code.append(row);
    if (line.endsWith("\n")) code.append("\n");
  }
  pre.append(code);
  sample.querySelector(".listings").append(pre);
  return pre;
});

function showExample(index) {
  const name = controls[index].dataset.example;
  controls.forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === index));
    guidance[i].setAttribute("aria-hidden", String(i !== index));
    listings[i].setAttribute("aria-hidden", String(i !== index));
  });
  sample.querySelector("#file").textContent = name + ".ts";
  sample.querySelector(".setup code").textContent =
    "npm install tsscmp-js" + packages[name];
  sample.querySelector(".setup button").textContent = "Copy command";
  sample.querySelector("a").href =
    "https://github.com/tonysantana1492/tsscmp-js/blob/main/examples/" + name + ".ts";
  copyCode.textContent = "Copy code";
}
controls.forEach((button, index) =>
  button.addEventListener("click", () => showExample(index)),
);
showExample(0);
copyCode.addEventListener("click", () =>
  copyText(
    copyCode,
    sample.querySelector('pre[aria-hidden="false"] code'),
    "Copy code",
  ),
);
