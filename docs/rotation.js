import { timingSafeCompareAny } from "./tsscmp-js.mjs";

const buttons = document.querySelectorAll(".stages button");
const results = document.querySelectorAll(".results strong");
const message = document.querySelector("#stage-note");
const code = document.querySelector(".demo code");
const copyButton = document.querySelector(".demo button");

const clients = ["demo-old", "demo-new", "demo-unknown"];
const stages = [
  {
    keys: ["demo-old"],
    note: "Only the old key works. Enable the new key before switching clients.",
  },
  {
    keys: ["demo-old", "demo-new"],
    note: "Both keys work. Clients can switch independently during the transition.",
  },
  {
    keys: ["demo-new"],
    note: "The old key has been removed. Only upgraded clients retain access.",
  },
];

let generation = 0;

async function selectStage(index) {
  const current = ++generation;
  const { keys, note } = stages[index];
  buttons.forEach((button, position) => {
    button.setAttribute("aria-pressed", String(index === position));
  });
  message.textContent = note;
  copyButton.textContent = "Copy code";
  highlight(
    code,
    `import { timingSafeCompareAny }
  from "tsscmp-js";

const keys = [
${keys.map((key) => "  " + JSON.stringify(key) + ",").join("\n")}
];

const clients = [
  "demo-old",
  "demo-new",
  "demo-unknown",
];

for (const token of clients) {
  const accepted = await timingSafeCompareAny(
    token,
    keys,
  );

  console.log(accepted);
}`,
  );
  for (const result of results) {
    result.textContent = "Checking…";
    delete result.dataset.allowed;
  }
  try {
    const matches = await Promise.all(
      clients.map((token) => timingSafeCompareAny(token, keys)),
    );
    if (current !== generation) return;
    results.forEach((result, position) => {
      result.dataset.allowed = String(matches[position]);
      result.textContent = matches[position] ? "Accepted" : "Rejected";
    });
  } catch {
    if (current !== generation) return;
    message.textContent =
      "The comparison could not run. Check that Web Crypto is available.";
    for (const result of results) result.textContent = "Unavailable";
  }
}

buttons.forEach((button, index) => {
  button.addEventListener("click", () => selectStage(index));
});
copyButton.addEventListener("click", () => copyText(copyButton, code, "Copy code"));
selectStage(1);
