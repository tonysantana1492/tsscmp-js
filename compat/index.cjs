"use strict";
const { timingSafeCompareSync } = require("../dist/node.js");
const portable = require("../dist/index.js");

// Match tsscmp 1.x coercion and strict identity, including for non-string inputs.
// New code should call the typed APIs instead.
module.exports = function timeSafeCompare(a, b) {
  return timingSafeCompareSync(String(a), String(b)) && a === b;
};

// Explicit assignments also expose named imports to Node's ESM loader.
module.exports.timingSafeCompare = portable.timingSafeCompare;
module.exports.timingSafeCompareAny = portable.timingSafeCompareAny;
