// src/input.ts
var typedArrayName = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(Uint8Array.prototype),
  Symbol.toStringTag
).get;
function isBytes(value) {
  return ArrayBuffer.isView(value) && typedArrayName.call(value) === "Uint8Array";
}
function snapshot(value, reference) {
  if (typeof value === "string" && typeof reference === "string") {
    const units = new Uint16Array(value.length);
    for (let i = 0; i < value.length; i++) units[i] = value.charCodeAt(i);
    return new Uint8Array(units.buffer);
  }
  if (isBytes(value) && isBytes(reference)) {
    return new Uint8Array(value);
  }
  throw new TypeError("Expected two strings or two Uint8Arrays");
}

// src/index.ts
async function compare(input, candidates) {
  if (!Array.isArray(candidates)) throw new TypeError("Expected an array of secrets");
  const count = candidates.length;
  if (count > 16) throw new RangeError("At most 16 secrets are supported");
  const data = snapshot(input, input);
  const values = [];
  for (let i = 0; i < count; i++) {
    if (!Object.hasOwn(candidates, i)) throw new TypeError("Missing secret");
    values.push(snapshot(candidates[i], input));
  }
  if (!values.length) return false;
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("Web Crypto is required");
  const key = await subtle.generateKey(
    { name: "HMAC", hash: "SHA-256", length: 256 },
    false,
    ["sign", "verify"]
  );
  const tag = await subtle.sign("HMAC", key, data);
  const results = await Promise.all(
    values.map((value) => subtle.verify("HMAC", key, tag, value))
  );
  return results.reduce((count2, match) => count2 + Number(match), 0) > 0;
}
function timingSafeCompare(a, b) {
  return compare(a, [b]);
}
function timingSafeCompareAny(input, candidates) {
  return compare(input, candidates);
}
export {
  timingSafeCompare,
  timingSafeCompareAny
};
