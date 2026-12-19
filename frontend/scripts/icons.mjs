import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const requireDesktop = createRequire(
  new URL("../desktop/package.json", import.meta.url),
);
const { Resvg } = requireDesktop("@resvg/resvg-js");

const source = new URL("../shared/icon.svg", import.meta.url);
const output = new URL("../desktop/build/", import.meta.url);
const icon = new Resvg(await readFile(source)).render();
await mkdir(output, { recursive: true });
await writeFile(new URL("icon.png", output), icon.asPng());
