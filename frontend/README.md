# 并肩 · 企业 AI 工作台

Web 和桌面端可以独立安装依赖、构建和发布。两端共享 134 个画板状态和交互逻辑。推荐 Node.js 24 LTS 和 npm。请保留整个 `frontend` 目录，两个构建入口都会引用同级的 `shared/`。

| 目录 | 用途 | 构建产物 |
| --- | --- | --- |
| [web](web/) | Vite 浏览器应用 | `web/dist/` 静态文件 |
| [desktop](desktop/) | Electron 客户端和系统菜单 | `desktop/release/` 下的 Windows x64 安装程序和 macOS 磁盘映像 |
| [shared](shared/) | 页面、样式、矢量标志和原型数据 | 构建时打入各自的应用 |
| [scripts](scripts/) | 从矢量标志生成打包图标 | `desktop/build/icon.png` |

## Web

从仓库根目录运行以下命令，在终端显示的地址打开页面。

```sh
cd frontend/web
npm ci
npm run dev
```

运行 `npm run build` 后可以用 `npm run preview` 检查生产构建。部署时将 `web/dist/` 中的内容放到静态服务器，支持子目录。使用 HTTP 或 HTTPS 访问。地址末尾加上 `#3` 进入工作台、`#13` 进入经营总览、`#15` 打开团队看板、`#21` 打开客户档案。

## Windows 和 macOS 桌面客户端

从仓库根目录运行以下命令。首次启动会下载 Electron。安装后的应用直接加载本地资源，无需启动 Web 服务。

```sh
cd frontend/desktop
npm ci
npm start
```

在同一目录下选择对应平台打包。

| 构建环境 | 命令 | 输出 |
| --- | --- | --- |
| Windows x64 | `npm run dist:win` | NSIS 安装包 `Bingjian-版本-win-x64.exe` |
| macOS | `npm run dist:mac` | Apple 芯片 `*-arm64.dmg` 和 Intel `*-x64.dmg` |
| 当前平台 | `npm run pack` | 解包后的应用，供本机测试 |

Windows 使用 Ctrl+N 新建窗口、Alt+← 和 Alt+→ 切换历史页面，按 Alt 显示菜单。macOS 使用 ⌘N、⌘[ 和 ⌘]。每个窗口分别保留内存草稿。

当前构建用于内部测试。Windows 未配置发布证书，macOS 使用临时签名，未做 Apple 公证。操作系统可能提示来源未知或阻止运行。对外发布前需配置发行证书，替换 macOS 的临时签名并完成公证。

## 验证和持续集成

[GitHub Actions](https://github.com/zhiming1/bingjian/actions/workflows/frontend.yml) 在 master 的前端代码更新或手动触发时分别构建 Web、Windows 和 macOS。成功的任务在运行页的 Artifacts 区域提供下载，不会自动部署或发布 Release。

在 `frontend/desktop` 中运行 `npm test` 可验证桌面源码构建。打包后可运行 `node test.mjs desktop packaged` 验证当前系统架构的应用。Web 测试要求两个目录均已执行 `npm ci` 且 Web 构建完成。在 `frontend/desktop` 中执行 `npx playwright-core install chromium` 和 `node test.mjs web`，也可通过 `CHROMIUM_PATH` 指定现有 Chromium 可执行文件。

测试遍历画板，操作模型切换、发送和新增客户流程，检查桌面页面无法直接使用 Node.js。Windows 和 macOS 还检查渲染进程的系统沙箱。

## 当前功能范围

两端沿用 1440 × 900 桌面画板并等比缩放，窄屏可滚动。共享的 `app.js` 按 `design.json` 中各页面的图层顺序创建 DOM。文字和图标分别渲染为文本与 SVG，交互区域使用按钮。

当前业务流程为前端交互原型。发送对话、筛选、保存、删除和任务分派展示设计稿预设结果。输入的草稿在刷新或关闭窗口后清空，未接入 AI 模型、业务接口、数据库或跨端同步。
