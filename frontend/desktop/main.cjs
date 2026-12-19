const path = require("node:path");
const { app, BrowserWindow, Menu, session } = require("electron");

const mac = process.platform === "darwin";
app.setName("并肩");

function createWindow() {
  const win = new BrowserWindow({
    title: app.name,
    width: 1440,
    height: 900,
    useContentSize: true,
    minWidth: 980,
    minHeight: 660,
    backgroundColor: "#f5f7fb",
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  // Only in-document hash navigation is needed by the bundled workspace.
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.once("ready-to-show", () => win.show());
  win.loadFile(path.join(__dirname, "dist", "index.html")).catch((error) => {
    console.error("无法载入并肩工作台", error);
    app.exit(1);
  });
}

function navigate(direction) {
  const history =
    BrowserWindow.getFocusedWindow()?.webContents.navigationHistory;
  if (direction === "back" && history?.canGoBack()) history.goBack();
  if (direction === "forward" && history?.canGoForward()) history.goForward();
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (_wc, _permission, reply) => reply(false),
  );
  session.defaultSession.setPermissionCheckHandler(() => false);

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(mac ? [{ role: "appMenu" }] : []),
      {
        label: "工作台",
        submenu: [
          {
            label: "新建窗口",
            accelerator: "CmdOrCtrl+N",
            click: createWindow,
          },
          {
            label: "后退",
            accelerator: mac ? "Cmd+[" : "Alt+Left",
            click: () => navigate("back"),
          },
          {
            label: "前进",
            accelerator: mac ? "Cmd+]" : "Alt+Right",
            click: () => navigate("forward"),
          },
          { type: "separator" },
          { role: "close", label: "关闭窗口" },
          ...(mac ? [] : [{ role: "quit", label: "退出" }]),
        ],
      },
      { role: "editMenu", label: "编辑" },
      { role: "windowMenu", label: "窗口" },
    ]),
  );

  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (!mac) app.quit();
});
