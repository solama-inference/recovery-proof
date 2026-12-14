export const root = "33f781a2dcbdcb80cae310e81d986c8afdd407597581702e66ec80dedb7cba84";
export const expected = "05a282677a26860d10218069c9a21a1c5b6db6b72a030c164858a7b037b98377";
const publisher = "8YbGGpfJXfnJhRLmWBcSyqwQECr6yvyGFfWFX2UhD3pY";
const program = "noopb9bkMVfRPU8AsbpTUg8AQkHtKwMYZiFUjNRtMmV";
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export const digest = async (b) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", b)));
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function base58(b) {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = BigInt("0x" + hex(b)),
    s = "";
  while (n) {
    s = alphabet[Number(n % 58n)] + s;
    n /= 58n;
  }
  for (const x of b) {
    if (x) break;
    s = "1" + s;
  }
  return s;
}
// Exactly one missing packet is represented by null. Keep parity immutable.
export function recoverOne(group, parity) {
  check(group.filter((x) => x === null).length === 1, "Expected exactly one missing packet");
  check(parity instanceof Uint8Array && parity.length > 0, "Missing parity");
  const output = Uint8Array.from(parity);
  for (const packet of group) {
    if (packet === null) continue;
    check(
      packet instanceof Uint8Array && packet.length === output.length,
      "Wrong packet width",
    );
    for (let j = 0; j < output.length; j++) output[j] ^= packet[j];
  }
  return output;
}
export async function verify(rows, manifest, onStep = () => {}) {
  check((await digest(manifest)) === root, "Manifest hash mismatch");
  const part = JSON.parse(new TextDecoder().decode(manifest)).parts[0];
  check(part.id === 1 && part.data === 4335 && rows.length === 65, "Wrong group");
  const signer = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(atob(rows[0].wire), (x) => x.charCodeAt(0)).slice(69, 101),
    "Ed25519",
    false,
    ["verify"],
  );
  const packets = [];
  for (const [i, row] of rows.entries()) {
    // Strict parser for this single-instruction legacy transaction format only.
    const b = Uint8Array.from(atob(row.wire), (x) => x.charCodeAt(0));
    check(
      b.length === 1232 &&
        b[0] === 1 &&
        hex(b.slice(65, 69)) === "01000102" &&
        hex(b.slice(165, 170)) === "010100a608",
      "Wrong wire format",
    );
    check(
      base58(b.slice(69, 101)) === publisher && base58(b.slice(101, 133)) === program,
      "Unexpected signer or program",
    );
    check(
      base58(b.slice(1, 65)) === row.sig &&
        (await crypto.subtle.verify("Ed25519", signer, b.slice(1, 65), b.slice(65))),
      "Signature failed",
    );
    check(
      hex(b.slice(170, 177)) === "534f4c414d4133" &&
        hex(b.slice(177, 209)) === root &&
        b[209] === 1 &&
        b[210] + 256 * b[211] === (i === 64 ? part.data : i),
      "Wrong archive or packet index",
    );
    packets.push(b.slice(212));
    onStep(i + 1);
  }
  const group = new Uint8Array(65 * 1020);
  packets.forEach((p, i) => group.set(p, i * 1020));
  check((await digest(group)) === expected, "Group hash mismatch");
  for (let lost = 0; lost < 64; lost++) {
    const inputs = packets.slice(0, 64);
    inputs[lost] = null;
    const rebuilt = recoverOne(inputs, packets[64]);
    check(
      rebuilt.every((x, j) => x === packets[lost][j]),
      "Recovery mismatch",
    );
  }
  return expected;
}

if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  (await import("node:url")).pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const { readFile } = await import("node:fs/promises");
  const fixture = (name) => readFile(new URL("./fixtures/" + name, import.meta.url));
  const [manifest, raw] = await Promise.all([
    fixture("manifest.json"),
    fixture("receipts.json"),
  ]);
  const hash = await verify(JSON.parse(raw), manifest);
  console.log("V3 group 1  |  65 signatures  |  64 of 64 erasures repaired");
  console.log("Group SHA-256  " + hash);
  console.log("Checked signed bytes. Chain finality was not queried.");
}

