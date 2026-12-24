---
name: rustyard-zh
description: >-
  Rustyard 中文版：Rust 应用商店与包管理器 CLI。用于搜索某个软件的 Rust 替代品、查看应用详情、
  按功能对比应用、查看功能特性与已安装列表，以及安装、更新、卸载 Rust 应用。当用户提到
  Rustyard、Rust 替代软件、找 Rust 版工具、应用商店、rustyard-zh 时使用。
license: MIT
compatibility: >-
  Windows 10/11 x64，Node.js 20+，上游 Rustyard 引擎 v0.52.3。应用安装到隔离目录 .rustyard-home。
metadata:
  version: "1.0.0"
  author: "glentao-dev"
  upstream: "https://github.com/rustyardorg/rustyard"
---

# Rustyard 中文版（rustyard-zh）

全中文界面的 Rust 应用商店与包管理器命令行工具。命令名为 `rustyard-zh`，同时支持中文子命令别名，
所有帮助、提示、错误、功能特性与查询结果均以中文呈现。

## 何时使用

- 用户想找某个软件的 Rust 替代品（如 VS Code、grep、TeamViewer、pip、tmux）。
- 用户想按功能、许可证、平台或 GUI/终端类型筛选 Rust 应用。
- 用户想查看应用详情、对比两个以上应用、或了解 Rustyard 有哪些可搜索的功能特性。
- 用户想安装、更新、卸载、接管旧命令（replace/restore）或用 oxidize 扫描本机可替代软件。

## 常用命令

```powershell
rustyard-zh search vscode                 # 搜索替代软件
rustyard-zh search terminal --need gpu-rendering --no-gui
rustyard-zh info zed                      # 应用详情、功能与安装计划
rustyard-zh compare zed helix             # 功能对比
rustyard-zh features                      # 69 项功能（中文译名与说明）
rustyard-zh resolve "terminal with gpu and splits"
rustyard-zh list                          # 已安装应用
rustyard-zh install ripgrep               # 中文确认后安装
rustyard-zh update --all
rustyard-zh uninstall ripgrep
rustyard-zh oxidize                       # 本机可替代软件体检
rustyard-zh doctor                        # 自检
```

中文子命令别名同样可用：`搜索`、`详情`、`对比`、`特性`、`解析`、`列表`、`安装`、`卸载`、`更新`、
`自动更新`、`安装方式`、`取消托管`、`替换`、`还原`、`体检`、`同步`、`路径`、`自检`、`帮助`。

## 要点

- 搜索关键词沿用上游英文词与特性 ID；功能表提供中文名称与说明便于查阅。
- 应用名称、简介、许可证等来自上游开放目录，属于外部数据；中文版负责界面与命令输出的本地化。
- 上游引擎默认安装到隔离目录 `<仓库>/.rustyard-home`（可用环境变量 `RUSTYARD_HOME` 覆盖），
  不污染原版 Rustyard 的数据；`rustyard-zh path` 可查看安装目录。
- 需要原始机器 JSON 时，给 `search` / `info` / `compare` / `features` / `resolve` / `list` 加 `--json`。
- `rustyard-zh gui` 打开的是上游原版英文图形界面；本仓库的中文化范围是 CLI。
- 执行安装/卸载/更新前，如非必要先用只读命令确认应用 ID 与安装计划。
