import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { access, readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));

// Otherwise a browser can combine a new page with scripts from before an update.
test("the page only loads files from folders named after their contents", async () => {
  execFileSync("node", ["scripts/build.mjs"], { cwd: root });
  const page = await readFile(`${root}/dist/index.html`, "utf8");
  const local = [...page.matchAll(/(?:src|href)="([^"]+)"|: "(\.\/[^"]+)"/g)].map((match) => match[1] ?? match[2])
    .filter((path) => !/^(https?|data):/.test(path) && path !== "LICENSE.txt");
  assert.equal(local.length, 4);
  for (const path of local) {
    assert.match(path, /^(\.\/)?(app|vendor)-[0-9a-f]{10}\//);
    await access(`${root}/dist/${path}`);
  }
  const app = (await readdir(`${root}/dist`)).find((name) => name.startsWith("app-"));
  for (const file of (await readdir(`${root}/dist/${app}`)).filter((name) => name.endsWith(".js"))) {
    const code = await readFile(`${root}/dist/${app}/${file}`, "utf8");
    for (const [, path] of code.matchAll(/from "(\.[^"]+)"/g)) await access(`${root}/dist/${app}/${path}`);
  }
});
