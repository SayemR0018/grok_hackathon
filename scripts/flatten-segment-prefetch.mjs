// Next 16 static export writes segment-prefetch payloads as nested folders
// (play/__next.play/__PAGE__.txt) while the client requests the flattened name
// (play/__next.play.__PAGE__.txt). Copy each payload to the flattened path so
// prefetches resolve on any static host instead of 404ing.
import { copyFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(process.cwd(), "out");
let copied = 0;

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? filesUnder(full) : [full];
  });
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (!statSync(full).isDirectory()) continue;
    if (name.startsWith("__next.")) {
      for (const file of filesUnder(full)) {
        const flat = `${name}.${relative(full, file).split(sep).join(".")}`;
        copyFileSync(file, join(dir, flat));
        copied++;
      }
    } else {
      walk(full);
    }
  }
}

walk(root);
console.log(`flatten-segment-prefetch: wrote ${copied} payloads`);
