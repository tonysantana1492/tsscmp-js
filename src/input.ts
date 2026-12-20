export type Secret = string | Uint8Array;

// Read the intrinsic typed-array brand across realms, without coercing objects.
const typedArrayName = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag
)!.get!;

function isBytes(value: unknown): value is Uint8Array {
  return ArrayBuffer.isView(value) && typedArrayName.call(value) === "Uint8Array";
}

// Preserve every JS code unit, including unpaired surrogates. Both operands
// are encoded locally, so native byte order is sufficient.
export function snapshot(value: Secret, reference: Secret): Uint8Array<ArrayBuffer> {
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
