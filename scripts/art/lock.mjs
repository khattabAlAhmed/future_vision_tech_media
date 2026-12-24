// One at a time, across every terminal on this machine. Whoever comes second
// waits, and a lock whose owner is gone is taken over.

import { closeSync, openSync, readFileSync, rmSync, writeSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};

const take = (lock) => {
  try {
    const file = openSync(lock, "wx");
    writeSync(file, String(process.pid));
    closeSync(file);
    return true;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return false;
  }
};

const owner = (lock) => {
  try {
    return Number(readFileSync(lock, "utf8"));
  } catch {
    return 0;
  }
};

/** Holds the lock called `name` until this program ends. */
export async function holdLock(name) {
  const lock = join(tmpdir(), `future-vision-art-${name}.lock`);
  for (let waited = 0; !take(lock); waited++) {
    if (waited === 0) console.log(`waiting for another ${name} to finish`);
    const pid = owner(lock);
    if (pid && !alive(pid)) rmSync(lock, { force: true });
    await wait(1000);
  }
  process.on("exit", () => rmSync(lock, { force: true }));
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => process.exit(1));
}
