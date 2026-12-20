import { timingSafeCompare, timingSafeCompareAny } from "../src/index";
import { timingSafeCompareSync } from "../src/node";

const result: Promise<boolean> = timingSafeCompare("a", "b");
const sync: boolean = timingSafeCompareSync(Buffer.of(1), new Uint8Array([1]));
timingSafeCompareAny("a", ["a", "b"] as const);
// @ts-expect-error mixed inputs
timingSafeCompare("a", new Uint8Array());
// @ts-expect-error mixed candidates
timingSafeCompareAny("a", ["a", new Uint8Array()]);
// @ts-expect-error missing await
const wrong: boolean = timingSafeCompare("a", "b");
