# Security model

Version 2.0.0 received an internal source and packaging review. No independent audit has been performed.

Each comparison creates a fresh random HMAC-SHA-256 key. The portable API signs
the input and asks Web Crypto to verify the tag against each candidate.
The Node synchronous API compares fixed-size HMAC tags using timingSafeEqual.
Equality depends on tag equality, with a negligible probability of collision.

The goal is to avoid comparing raw secret prefixes in JavaScript. No constant
wall-clock time is promised. Encoding, allocation, input length, candidate count,
runtime scheduling and provider behavior can affect duration. Bound request
sizes before comparison and rate-limit authentication attempts. Avoid inputs
backed by concurrently modified shared memory.

Use dedicated password verification for stored passwords and the protocol's own
signature verification for signed messages. Never embed server secrets in client
code. Treat exceptions as authentication failures.

Please report security concerns privately to the repository owner. Avoid posting
credentials or sensitive deployment data in public issues.

## 2.0.0 review

- Candidate processing now reads the bounded list by index. Custom iterators
  cannot substitute other entries, and sparse lists fail validation.
- Byte inputs are checked using the typed array brand, including across realms.
  Prototype lookalikes, other typed arrays and DataView are rejected.
- Regression tests cover missing cryptography, provider errors, full candidate
  verification, input mutation, malformed lists and Unicode edge cases.
- Use ordinary trusted arrays of configured keys. Do not pass untrusted objects
  with getters or proxies. JavaScript code running in the same context is trusted.
- Tests check correctness and failure handling. They do not establish timing
  guarantees or cover compromised runtimes and hosted deployment settings.

References include the [Web Crypto specification](https://www.w3.org/TR/WebCryptoAPI/)
and [Node crypto documentation](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b).

## Node compatibility entry

The Node default export and callable CommonJS export retain the original
tsscmp convention of converting both inputs to strings and requiring strict
identity after the tag comparison. Use only trusted primitives. Conversion
may run user-defined code. Missing values can match each other, including
two undefined values. Reject missing or empty credentials before comparing.
Use the named functions to reject unsupported types and compare byte contents.

The synchronous implementation sends strings to Node HMAC using UTF-16LE
to preserve every JavaScript code unit. Each call still obtains 32 fresh
random bytes, computes both SHA-256 HMACs and compares the fixed-size tags
with timingSafeEqual. Failures propagate. No keys or tags are cached.
