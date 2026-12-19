import assert from "node:assert/strict";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { preview } from "vite";
import { chromium, _electron as electron } from "playwright-core";

const { pages } = JSON.parse(
  await readFile(new URL("../shared/design.json", import.meta.url), "utf8"),
);

async function exercise(page, allScreens) {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(10000);
  const ready = (id) =>
    page.waitForFunction(
      (title) =>
        document.title === title && !!document.querySelector("main button"),
      pages[id].name + " | 并肩",
    );
  const click = async (name, id) => {
    await page.getByRole("button", { name, exact: true }).click();
    await ready(id);
  };
  await ready(3);
  await click("Hy4 flash", 4);
  await click("快速 0.15x", 80);
  await page.getByLabel("对话内容").fill("测试提案");
  await click("发送", 11);
  await click("客户档案", 21);
  await click("新建客户", 22);
  await page.getByLabel("请输入客户名称").fill("测试客户");
  await click("新建客户", 106);

  if (allScreens) {
    for (const id of Object.keys(pages)) {
      await page.evaluate((id) => {
        location.hash = id;
      }, id);
      await ready(id);
    }
    console.log("Rendered %d screens", Object.keys(pages).length);
  }
  assert.deepEqual(errors, []);
}

async function testWeb() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    chromiumSandbox: true,
  });
  let server;
  try {
    server = await preview({
      root: resolve(import.meta.dirname, "../web"),
      preview: { host: "127.0.0.1", port: 0 },
    });
    const page = await browser.newPage();
    await page.goto(server.resolvedUrls.local[0]);
    await exercise(page, true);
  } finally {
    await browser.close();
    await server?.close();
  }
}

async function testDesktop() {
  const packaged = process.argv[3] === "packaged";
  const macDir = process.arch === "arm64" ? "mac-arm64" : "mac";
  const binary = {
    darwin: macDir + "/并肩.app/Contents/MacOS/并肩",
    win32: "win-unpacked/并肩.exe",
    linux: "linux-unpacked/bingjian-desktop",
  };
  const client = await electron.launch({
    executablePath: packaged
      ? resolve(import.meta.dirname, "release", binary[process.platform])
      : (await import("electron")).default,
    cwd: import.meta.dirname,
    args: packaged ? [] : ["."],
    chromiumSandbox: true,
  });
  try {
    const page = await client.firstWindow();
    await exercise(page, true);
    assert.equal(new URL(page.url()).protocol, "file:");
    assert.equal(
      await page.evaluate(() => window.open("about:blank") === null),
      true,
    );
    assert.equal(
      await page.evaluate(() => "require" in window || "process" in window),
      false,
    );
    // Electron exposes OS-level process sandbox metrics only on Windows and macOS.
    if (["win32", "darwin"].includes(process.platform)) {
      const sandboxed = await client.evaluate(({ app, BrowserWindow }) => {
        const pid =
          BrowserWindow.getAllWindows()[0].webContents.getOSProcessId();
        return app.getAppMetrics().find((proc) => proc.pid === pid)?.sandboxed;
      });
      assert.equal(sandboxed, true, "Renderer must use the OS sandbox");
    }
  } finally {
    await client.close();
  }
}

const target = process.argv[2];
if (target === "web") await testWeb();
else if (target === "desktop") await testDesktop();
else throw new Error("Expected web or desktop");
console.log(target, "checks passed");
