# 并肩 AI · Bingjian

**与你一起工作的伙伴。** 并肩面向企业团队，让员工在 Web、Windows 和 macOS 工作台中查询业务数据、处理文档，并把分析结果转成可以跟进的任务。

> **当前可运行的是前端交互原型。** Web 和 Electron 共用 134 个画板状态。对话、保存、删除、任务分派等操作展示预设结果，草稿只保存在窗口内存中。仓库尚未接入真实模型、业务 API、数据库或跨端同步。

[当前代码与运行方式](#当前代码与运行方式) · [目标架构](#目标架构) · [任务与数据归属](#任务与数据归属) · [开发协作](#开发协作) · [待确认决策](#待确认决策)

## 给开发者和 AI 编程助手

本文是并肩的架构基线。文中的「编程助手」指参与仓库开发的 AI，「Agent」指并肩产品中执行用户任务的智能体。

1. **先看现状。** 根据下表定位代码，核对模块说明、依赖清单和测试。如果存在适用于当前目录的 `AGENTS.md`，一并阅读。
2. **按职责改动。** 企业权限、业务写入和持久任务归 Go。Agent 规划、工具调用和本地执行归 TypeScript。文档与模型计算归 Python。跨服务变更先对齐接口契约。
3. **区分计划和实现。** 本文标记为「目标」的目录和技术可能尚未落地。只实现当前任务涉及的部分，不因目录出现在规划里就创建空项目或安装全部依赖。
4. **保留决策边界。** 原型中的按钮、示例金额、人物和审批结果只能说明交互意图。涉及数据归属、授权或真实副作用时，核对文末的待确认决策。

## 当前代码与运行方式

| 要做的事 | 从这里开始 |
| --- | --- |
| 修改 Web 入口或开发服务器 | [frontend/web](frontend/web/) |
| 修改 Windows、macOS 窗口及安全配置 | [Electron 主进程](frontend/desktop/main.cjs) · [打包配置](frontend/desktop/electron-builder.yml) |
| 修改两端共用的页面和交互 | [渲染逻辑](frontend/shared/app.js) · [样式](frontend/shared/style.css) · [画板数据](frontend/shared/design.json) |
| 检查交互、桌面沙箱或打包结果 | [端到端检查](frontend/desktop/test.mjs) · [GitHub Actions](.github/workflows/frontend.yml) |
| 查阅各平台打包命令和签名限制 | [前端开发说明](frontend/README.md) |

当前使用原生 JavaScript、Vite、Electron 和 npm。推荐 Node.js 24 LTS。以下两组命令都从仓库根目录开始，各端分别使用自己的锁文件。

**Web 开发**

```sh
cd frontend/web
npm ci
npm run dev
```

**桌面开发**

```sh
cd frontend/desktop
npm ci
npm start
```

桌面应用从本地构建目录加载页面，无需先启动 Web 服务。修改共享页面时，两端都需要验证。Web 在 `frontend/web` 执行 `npm run build`，桌面在 `frontend/desktop` 执行 `npm test`。浏览器自动化测试还需要安装桌面目录的测试依赖，具体步骤见[验证和持续集成](frontend/README.md#验证和持续集成)。

## 目标架构

**一个仓库，三个服务边界。** 先将企业业务保留在一个模块化的 Go 后端中。TypeScript Agent 和 Python 计算服务按各自负载独立运行。Web 与桌面使用同一套企业 API。

```mermaid
flowchart TD
    W["Web 工作台"] -->|HTTPS / SSE| G["Go 企业业务后端"]
    D["Electron 客户端"] <-->|HTTPS / SSE / WebSocket| G
    D <-->|受控 IPC| L["本地执行器"]
    G -->|分派任务| A["TypeScript Agent 服务"]
    A -->|查询数据和提交操作请求| G
    A -->|授权范围内的计算请求| P["Python AI 计算服务"]
    G -->|文档处理任务| P
    A -->|策略允许的调用| M["模型与工具"]
```

### 按需求确定责任模块

| 用户需求 | 主责模块 | 协作边界 |
| --- | --- | --- |
| 客户、项目、开票、回款、付款、团队任务 | Go 业务模块 | Web 和桌面展示相同业务结果。Agent 通过同一业务接口读写 |
| 每周自动生成经营报告 | Go 调度模块 | Go 决定何时运行、谁能运行以及是否重试。Agent 决定如何完成本次报告 |
| 选择模型、拆解需求、调用工具 | TypeScript Agent | Go 管理可用模型、密钥访问、额度和外发策略。Agent 只调用获准的模型 |
| 解析合同、识别发票、分析 Excel | Python AI 服务 | 只处理本次授权的数据，输出结构化结果。业务落库由 Go 校验并执行 |
| 企业知识问答和长期记忆 | TypeScript Agent | Go 限定可检索范围，Python 计算向量和排序，Agent 组织上下文及来源 |
| 读取本机文件、操作 Office 或浏览器 | Electron 本地执行器 | 设备独立校验能力和用户授权。Web 无权直接调用桌面系统接口 |
| 实时展示执行进度、同步设备状态 | Go 通信模块 | SSE 推送生成内容与进度，WebSocket 承担需要双向通信的设备会话 |

### 技术选型

以下是目标选型。React、TypeScript 和工作区工具将在对应模块迁移时启用，当前运行命令以上文为准。

| 领域 | 基线选型 |
| --- | --- |
| Web 与桌面 | TypeScript Strict、React、Vite、Electron，使用 Radix UI、Tailwind CSS 和共享组件 |
| 客户端状态 | Zustand 管理界面状态，TanStack Query 管理服务端数据，React Hook Form 与 Zod 负责表单，SQLite 用于本地缓存 |
| Go 核心服务 | Gin、pgx、sqlc、Goose、slog，使用 robfig/cron 解析定时规则。认证采用 OIDC，授权使用 OAuth 2.0、RBAC 和 ABAC，结合 Casbin 与 PostgreSQL RLS |
| Agent 服务 | Node.js、Fastify、LangGraph.js、自研 Agent 管理层、AI SDK 和厂商适配器、MCP TypeScript SDK |
| Python 计算 | FastAPI、Pydantic、uv。按任务使用 PaddleOCR、Docling、python-docx、OpenPyXL、python-pptx、Polars、Pandas |
| 检索与推理 | PostgreSQL + pgvector，按需采用 BGE、Sentence Transformers、PyTorch、vLLM 或第三方模型 |
| 数据与文件 | PostgreSQL 持久化，Redis 或 Valkey 缓存与限流，S3 兼容存储保存文件 |
| 服务通信 | 对外 REST、SSE、WebSocket，内部先用 HTTP。OpenAPI 描述接口，JSON Schema 描述任务事件与工具参数 |
| 工程工具 | TypeScript 使用 pnpm + Turborepo，Go 使用 Go Modules，Python 使用 uv。Taskfile 统一跨语言命令，GitHub Actions 执行检查 |
| 部署与观测 | Docker Compose、Nginx、结构化日志和 OpenTelemetry。按运维需要接入 Prometheus、Grafana、Loki |

**按需扩展。** 初期将任务持久化到 PostgreSQL。跨服务任务分发需要独立消息系统时引入 NATS JetStream。只有在接口性能、持久工作流或集群运维出现明确需求时，再评估 gRPC、Temporal、Kubernetes 和独立向量库。第三方模型可以承担初期推理，GPU Worker 单独部署。

## 任务与数据归属

### 示例：每周生成回款报告

用户希望每周一汇总逾期回款，生成 Excel 并发给部门负责人。以下流程说明各服务如何协作，具体审批规则仍待确认。

1. **Go 创建执行记录。** 保存定时规则与发起身份。到期后复核当前企业成员资格、数据范围和额度，为本次执行分配唯一标识。
2. **Agent 组织步骤。** 通过 Go 查询获准访问的回款记录，决定需要哪些统计和工具。记录工作流检查点，以便中断后继续。
3. **Python 完成计算。** 处理限定范围内的数据，生成报表，返回受控文件引用和结构化摘要。
4. **Agent 提交报告草稿。** 列明数据来源、文件和拟发送的收件人。需要审批时交还 Go 等待确认。
5. **Go 执行并记录结果。** 发送前复核授权和审批内容，使用幂等键避免重复发送，记录审计事件并通知客户端。外部服务返回结果不明时，先核对发送记录再决定是否重试。

Go 保存整次任务的权威状态，Agent 保存步骤进度，Python 报告计算结果。恢复任务时，先查询已完成的副作用，避免三层分别重试同一次发送。

### 数据与安全边界

| 数据 | 权威来源与写入规则 |
| --- | --- |
| 用户、企业、权限、客户、项目、财务、任务、对话、计费、审计 | Go 管理业务事务。租户身份来自已验证的会话与成员关系，不能只信任客户端或模型传入的企业 ID |
| Agent 配置与运行状态 | Go 管理 Agent 身份、策略及执行记录。TypeScript 仅写入自己的运行检查点和中间状态 |
| 文档、知识库和向量 | Go 管理文档版本和可见范围。Python 通过受限接口写入解析结果和索引。检索、缓存及引用都要遵守原文档权限 |
| 本地文件和凭据 | 本地执行器只访问获准的路径和能力。读取、上传、交给外部模型处理分别授权。密钥不进入渲染进程、提示词或普通日志 |

- **数据库隔离。** 在同一 PostgreSQL 实例中按数据归属划分 Schema 和服务账号。业务查询校验租户与资源权限，RLS 提供额外保护。金额使用精确数值和明确币种。
- **工具调用。** 模型输出、文档内容和 MCP 返回值均按外部输入处理。校验参数、调用身份、作用范围和审批状态。财务变更、删除及对外发送需有明确授权，策略不明时保留草稿。
- **可靠执行。** 引入消息队列后，使用事务发件箱（Outbox）将业务更新和待发布事件一起提交。消费者按事件 ID 去重，业务写入另设幂等键，限制重试次数并支持取消。
- **客户端隔离。** 保留 Electron 沙箱、上下文隔离和禁用 Node 集成的设置。当前桌面端使用本地文件和严格内容安全策略。接入 API 时明确允许的服务地址，本地能力通过受限 IPC 暴露。设备离线时不得擅自把本地任务转交云端。

## 开发协作

### 目标目录

目前已有 `frontend/` 和前端 CI。下列服务、契约及工程目录随对应实现逐步建立。

```text
bingjian/
├── frontend/           Web、Electron、共享 UI，后续增加 local-runtime/
├── backend/            Go 服务入口 cmd/ 和业务模块 internal/
├── agent/              TypeScript 编排、模型、工作流、记忆、Skills、MCP
├── ai-service/         Python 文档处理、分析、向量计算与推理
├── packages/           TypeScript 共享组件、客户端 SDK、类型与配置
├── contracts/          openapi/、events/、tools/ 跨语言契约
├── database/           migrations/、queries/、policies/、seeds/
├── infrastructure/     容器、网关、监控与部署
├── docs/               业务规则、权限说明、架构决策记录 decisions/
├── tests/              跨服务集成、契约、安全与端到端测试
└── .github/workflows/   持续集成与打包
```

### 一次变更如何交付

1. **查找现有实现。** 先读模块入口、测试和相关决策。多个编程助手并行开发时，先约定接口、各自修改的目录和集成负责人。
2. **先改契约，再改调用方。** 接口、事件、工具参数使用同一份版本化定义，生成相关语言的类型或客户端。运行时仍需校验输入。不要手工维护多份互相冲突的字段定义。
3. **对数据变更提供迁移和验证。** 检查旧数据兼容性、租户隔离、失败恢复和重复执行。避免在应用启动时自动执行破坏性迁移。
4. **按影响范围验证。** 当前前端使用 Playwright。后续 TypeScript 增加 Vitest，Go 使用 Go Testing 和 Testcontainers，Python 使用 Pytest、Ruff、Pyright。跨服务测试覆盖越权、审批、重复投递、取消和中断恢复。
5. **同步文档。** 功能落地后更新本页现状和模块命令。重大架构变化在 `docs/decisions/` 记录选择、原因及影响。交付时列出实际测试结果和未验证项。

迁移共享前端时，保留现有页面入口、按钮可访问名称和关键流程的回归检查。画板能正常跳转只能证明界面可用，真实业务还需验证持久化和权限。当前[前端工作流](.github/workflows/frontend.yml)覆盖 Web、Windows 和 macOS 构建，后端测试随服务引入。

## 待确认决策

以下是产品问题，尚未形成默认权限或发布承诺。确认后，将结论写入对应的业务规则和测试。

| 编号 | 需要确认 | 影响范围 |
| --- | --- | --- |
| D01 | 首版服务个人、企业还是两者？一个账号能否加入多家企业？ | 登录、租户隔离、工作区切换、离职后的数据归属 |
| D02 | Agent 属于个人、团队还是企业？谁能查看对话、长期记忆和工具执行记录？ | 身份、共享、检索范围、审计 |
| D03 | 哪些操作可自动执行，哪些需本人确认或主管审批？无人值守时如何处理？ | 工具权限、审批、定时任务恢复 |
| D04 | 首版优先 SaaS 还是企业私有化？模型由谁提供，哪些数据允许出域？ | 部署、凭据、费用、数据外发 |
| D05 | 首版需要哪些本地能力？设备离线时任务等待多久？ | 桌面权限、文件处理、设备路由 |
| D06 | 首个端到端业务流程是什么？业务数据以并肩还是外部系统为准？ | 首批接口、数据模型、连接器及验收标准 |

## 许可证

[Apache License 2.0](LICENSE)
