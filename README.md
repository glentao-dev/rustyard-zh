# Rustyard 中文版（rustyard-zh）

> **Rust 应用商店与包管理器，全中文命令行体验。**
> 输入你在用的软件名，找到对应的 Rust 替代品，查看它能否真正替代、支持哪些功能，再一键安装、更新或卸载。

[![上游 Rustyard](https://img.shields.io/badge/upstream-rustyardorg%2Frustyard-FD5501)](https://github.com/rustyardorg/rustyard)
[![上游版本](https://img.shields.io/badge/upstream-v0.52.3-blue)](https://github.com/rustyardorg/rustyard/releases/tag/v0.52.3)
[![许可证](https://img.shields.io/badge/license-MIT-green)](LICENSE)

本项目是 [rustyardorg/rustyard](https://github.com/rustyardorg/rustyard) 的中文发行版。上游是一个用 Rust 编写的开源应用商店与包管理器，收录了 640 多款 Rust 应用，并提供开放的应用目录、REST API 与 MCP 服务；本仓库在上游引擎之上实现了**全中文 CLI**，并把功能特性（69 项）、命令帮助、提示、错误、进度与主要输出全部汉化。

> 原版英文说明保留在 [README.en.md](README.en.md)；上游开发文档仍可在 [docs](docs) 中查阅。

## 特性

- **全中文命令行**：`--help`、子命令说明、参数校验、确认提示、错误信息、下载/校验/安装进度均为中文；同时支持中文子命令别名（`搜索`、`详情`、`对比`、`安装`……）。
- **69 项功能特性全量汉化**：每项特性都有中文名称和中文说明，`features` 表直接中文呈现；`info`、`compare` 中的特性名也使用中文。
- **中文阅读排版**：搜索结果的替代关系、平台、版本、星标，详情页的功能分组、安装计划、校验状态，对比表图例，已安装列表均为中文。
- **复用上游 Rust 引擎**：搜索排名、应用目录、下载、校验、安装、更新、卸载、`replace`/`restore`、`oxidize` 等能力由上游官方二进制执行，安全校验逻辑与原版一致；中文版不重写安装器。
- **数据隔离**：默认把应用安装到仓库下的 `.rustyard-home`（可用环境变量 `RUSTYARD_HOME` 覆盖），不污染原版 Rustyard 的数据与已安装列表。
- **机器可读输出**：`search`、`info`、`compare`、`features`、`resolve`、`list` 均保留 `--json`，输出上游原始 JSON，方便脚本与 AI 智能体使用。
- **DSH 即装即用**：提供 Windows 安装脚本，自动写入 `~/.dsh/bin` 包装器、登记到 DSH CLI 连接器，并安装 `rustyard-zh` 技能。

## 安装

### 环境要求

- Windows 10/11 x64
- Node.js 20 或更高版本
- 能访问 GitHub Releases（下载上游引擎与应用）

### 一键安装

在仓库根目录运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\zh-cli\install.ps1
```

脚本会：

1. 调用 `zh-cli/setup.ps1`：从上游 Release 下载固定版本 `rustyard-v0.52.3-x86_64-pc-windows-msvc.zip`，核对 SHA-256 后解出 `zh-cli/backend/rustyard.exe`；
2. 写入 `%USERPROFILE%\.dsh\bin\rustyard-zh.cmd`；
3. 在 `%USERPROFILE%\.dsh\cli-connector.json` 登记命令（标题「Rustyard 中文版」，自检命令 `doctor`）；
4. 安装技能到 `%USERPROFILE%\.dsh\skills\rustyard-zh\SKILL.md`；
5. 运行 `rustyard-zh doctor` 完成自检。

安装完成后，新开终端即可使用 `rustyard-zh`；DSH 会话会把它列在「研发与工具 → Rustyard 中文版」，并在技能目录中加载 `rustyard-zh`。

### 不经过 DSH 的独立使用

```powershell
node .\zh-cli\rustyard-zh.mjs --help
node .\zh-cli\rustyard-zh.mjs search vscode
```

或把 `zh-cli` 加入 PATH / 建立自己的 `rustyard-zh.cmd` 包装器。

### 升级上游引擎

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\zh-cli\setup.ps1 -Force
```

`zh-cli/setup.ps1` 固定校验上游 `v0.52.3` 的 SHA-256：
`0ccf52ed5b2b79e5cfe76375efbe42021c9abc7a25749a7afd19dd69cdbedb43`。

## 使用

```powershell
rustyard-zh search vscode                 # 搜索 VS Code 的 Rust 替代品
rustyard-zh search terminal --need gpu-rendering --no-gui
rustyard-zh info zed                      # 应用详情、功能状态与安装计划
rustyard-zh compare zed helix             # 按功能对比
rustyard-zh features                      # 69 项功能（中文名 + 中文说明）
rustyard-zh features --category 终端
rustyard-zh resolve "terminal with gpu and splits"
rustyard-zh list                          # 已安装应用
rustyard-zh install ripgrep               # 中文确认后安装（-y 跳过确认）
rustyard-zh update                        # 检查更新
rustyard-zh update --all
rustyard-zh uninstall ripgrep
rustyard-zh oxidize                       # 扫描本机可被 Rust 应用替代的软件
rustyard-zh auto-update                   # 查看自动更新列表
rustyard-zh install-with                  # 查看安装方式
rustyard-zh path                          # 安装目录与 PATH 状态
rustyard-zh doctor                        # 自检
```

### 命令一览

| 命令 | 中文别名 | 说明 |
|---|---|---|
| `search <关键词...>` | `s`、`搜索` | 搜索应用 / 替代品；支持 `--gui`、`--no-gui`、`--os-only`、`--kind`、`--license`、`--need`、`--without`、`--include-unknown`、`--limit`、`--json` |
| `info <应用>` | `详情`、`show`、`信息` | 应用资料、替代关系、功能支持、本机安装计划 |
| `compare <应用...>` | `对比`、`比较` | 2–8 个应用逐项功能对比；`--feature` 过滤 |
| `features [--category]` | `特性`、`功能` | 列出 69 项功能特性（中文名、应用数、中文说明） |
| `resolve <短语...>` | `解析` | 解析搜索短语中的功能条件 |
| `list` | `ls`、`列表`、`已安装` | 列出已安装应用与可用更新 |
| `install <应用>` | `安装` | 中文确认后调用上游引擎安装；`-y/--yes`、`--adopt` |
| `uninstall <应用>` | `卸载` | 中文确认后卸载；`-y/--yes` |
| `update [应用]` | `更新` | 检查或执行更新；`--all`、`--yes`、`--auto`；`rustyard` 表示更新自身 |
| `auto-update [应用]` | `自动更新` | 查看 / 开启 / 关闭自动更新（`--off`） |
| `install-with [方式]` | `安装方式` | 查看或设置 `direct` / 包管理器 |
| `unmanage <应用>` | `取消托管` | 不再管理由包管理器安装的应用 |
| `replace <应用>` | `替换` | 让新应用接管旧命令名；`--retire`、`--yes` |
| `restore <应用>` | `还原` | 撤销 `replace` |
| `oxidize` | `体检`、`发现` | 扫描本机可替代的软件 |
| `sync` | `同步` | 同步最新应用目录 |
| `path [--add]` | `路径` | 查看安装目录；`--add` 加入 PATH |
| `mcp` | `智能体` | 原样透传上游 MCP 服务器（stdin/stdout） |
| `self install\|uninstall` | `自身` | 安装 / 移除 Rustyard 自身 |
| `gui` | `界面` | 打开上游原版图形界面（英文） |
| `doctor` | `自检` | 检查上游引擎、功能词库、应用检索 |
| `help [命令]` | `帮助` | 显示总帮助或某个命令的用法 |

每个命令都支持 `rustyard-zh <命令> --help` 查看完整中文说明。

## 汉化范围与已知边界

| 范围 | 状态 |
|---|---|
| 中文版 CLI 的全部命令、帮助、参数错误、确认提示、进度、常见错误与结果排版 | 已汉化 |
| 上游 69 项功能特性的名称与说明 | 全部汉化（`zh-cli/zh-features.mjs`） |
| 应用类型、分类、替代关系、平台、功能状态、安装方式、校验状态、安装计划摘要 | 已映射为中文 |
| 应用目录中的外部数据（应用名、简介、备注、替代说明） | 保留上游原文。这是开放目录的实时数据，不是本软件界面字符串；如需中文请在上游目录中补充中文翻译 |
| `rustyard-zh gui` 打开的图形界面 | 仍为上游原版英文界面；本仓库的中文化对象是 CLI |
| 安装/更新/卸载等写操作 | 由上游引擎执行；中文版提供中文确认与逐行翻译，极少数上游日志可能保留英文原文 |

## 仓库结构

```text
zh-cli/
  rustyard-zh.mjs      中文 CLI 主程序（零第三方依赖，Node.js ESM）
  zh-features.mjs      69 项功能特性的中文名称与说明
  dsh-connector.mjs    向 ~/.dsh/cli-connector.json 登记 DSH 命令
  setup.ps1            下载并校验上游固定版本引擎
  install.ps1          一键安装包装器、连接器登记与技能
  SKILL.md             DSH 技能说明（也是本仓库的技能源文件）
  package.json         Node 包元数据（bin: rustyard-zh）
  backend/             本地运行目录，已被 .gitignore 忽略；由 setup.ps1 生成
```

其余 `crates/`、`registry/`、`site/`、`worker/`、`docs/` 等均为上游 Rustyard 原始源码与资料，保留以便参考、对照与后续把中文化继续推进到 GUI。

## 设计

1. **查询类命令**调用上游 `--json` 输出，在中文 CLI 内解析并重新排版：因此文案、表头、图例、状态词完全可控，同时排名与数据仍与上游一致。
2. **写操作**由中文 CLI 先以中文确认，再向引擎传入 `--yes` 执行；输出通过按行翻译器转成中文。
3. **功能词库**独立成 `zh-features.mjs`，便于持续校对；后续可把中文别名反哺上游 `features.toml`。
4. **零依赖前端**：只使用 Node.js 标准库，克隆后即可运行（仅需通过脚本获取上游引擎二进制）。

## 上游与许可

- 上游项目：[rustyardorg/rustyard](https://github.com/rustyardorg/rustyard)（MIT）
- 上游版本：`v0.52.3`
- 本仓库在 MIT 许可下分发，原版权声明保留在 [LICENSE](LICENSE)。
- Rust 徽标与 Rust 商标归 Rust Foundation 所有；本项目独立于 Rust Foundation，也未获得其背书。
- 中文版 CLI 与上游项目无隶属关系；问题请先在本仓库的 Issue 中反馈，若确认是上游引擎问题再转上游。

## 参与改进

欢迎提交 PR 校对中文术语、补充应用简介的中文数据，或继续翻译上游 GUI 字符串。上游源码保留完整，可直接参考 `crates/rustyard/src/gui/` 与 `crates/core/src/`。
