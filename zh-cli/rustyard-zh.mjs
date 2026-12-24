#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FEATURE_ZH, featureName, featureDesc } from './zh-features.mjs';

const SELF_VERSION = '1.0.0';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const IS_WIN = process.platform === 'win32';

const CATEGORY_ZH = {
  data: '数据',
  development: '开发',
  games: '游戏',
  productivity: '效率',
  server: '服务器',
  social: '社交',
  system: '系统',
  terminal: '终端',
};

const KIND_ZH = { application: '应用', library: '库', framework: '框架' };
const RELATION_ZH = { direct: '直接替代', partial: '部分替代', similar: '相似替代' };
const PLATFORM_ZH = { windows: 'Windows', macos: 'macOS', linux: 'Linux', freebsd: 'FreeBSD' };
const STATE_ZH = {
  yes: '支持',
  partial: '部分支持',
  plugin: '需插件',
  planned: '计划中',
  no: '不支持',
};
const STATE_MARK = { yes: '✓', partial: '◐', plugin: '插件', planned: '计划', no: '—' };

const MAIN_HELP = `Rustyard 中文版 ${SELF_VERSION} —— Rust 应用商店与包管理器（全中文 CLI）

用法：
  rustyard-zh <命令> [选项]          不带命令时显示本帮助
  rustyard-zh <命令> --help          查看某个命令的详细用法

发现与查询：
  search <关键词...>     搜索应用，或查找某个软件的 Rust 替代品（如 vscode、grep）  [别名: s、搜索]
  info <应用>            查看应用的详细资料、功能与安装计划                        [别名: 详情、show]
  compare <应用...>      按功能对比 2 到 8 个应用                                   [别名: 对比、比较]
  features               列出可搜索、可对比的功能特性                               [别名: 特性、功能]
  resolve <短语...>      查看搜索如何把自然语言短语解析为功能条件                   [别名: 解析]
  list                   列出已安装的应用                                           [别名: ls、列表、已安装]

安装与管理：
  install <应用>         安装应用（确认提示为中文，下载与校验由上游引擎执行）       [别名: 安装]
  uninstall <应用>       卸载由 Rustyard 安装的应用                                 [别名: 卸载]
  update [应用]          检查更新；--all 更新全部，应用名为 rustyard 时自更新       [别名: 更新]
  auto-update [应用]     开启或关闭某个应用的自动更新（--off 关闭）；不带应用时列出   [别名: 自动更新]
  install-with [方式]    查看或设置安装方式：direct（直接下载）或本机包管理器        [别名: 安装方式]
  unmanage <应用>        不再管理由包管理器安装的应用（应用仍保留）                 [别名: 取消托管]
  replace <应用>         让新应用接管旧命令名（如让 ls 打开 eza）                   [别名: 替换]
  restore <应用>         撤销 replace，恢复原程序的命令名                           [别名: 还原]
  oxidize                扫描本机可被 Rust 应用替代的软件                            [别名: 体检、发现]

维护与其他：
  sync                   同步最新应用目录                                           [别名: 同步]
  path [--add]           查看应用安装目录及 PATH 状态；--add 加入 PATH               [别名: 路径]
  mcp                    以 MCP 协议服务 AI 智能体（stdin/stdout，透传上游）        [别名: 智能体]
  self install|uninstall 安装或移除 Rustyard 自身                                   [别名: 自身]
  gui                    打开上游原版图形界面（英文）                               [别名: 界面]
  doctor                 本机自检：上游引擎、应用目录与中文数据是否可用             [别名: 自检]
  help [命令]            显示帮助                                                   [别名: 帮助]

全局选项：
  -h, --help             显示帮助
  -V, --version          显示版本

示例：
  rustyard-zh search vscode
  rustyard-zh search --need gpu --no-gui
  rustyard-zh info zed
  rustyard-zh compare zed helix --feature themes --feature lsp
  rustyard-zh install ripgrep
  rustyard-zh 搜索 terminal --need gpu-rendering
`;

const COMMAND_HELP = {
  search: `用法：rustyard-zh search <关键词...> [选项]

搜索应用，或查找某个软件的 Rust 替代品。

选项：
  --json                 以 JSON 输出原始结果（供脚本与 AI 智能体使用）
  --gui                  仅显示带窗口的桌面应用
  --no-gui               仅显示无窗口应用：终端工具、服务与库
  --os-only              仅显示可安装在本机的应用
  --kind <类型>          application（应用）、library（库）或 framework（框架）
  --license <许可>       permissive（宽松：MIT、Apache、BSD…）或 copyleft（著佐权：GPL、AGPL、MPL…）
  --need <特性>          只显示已知具备该功能的应用；可重复或用逗号分隔
  --without <特性>       排除已知具备该功能的应用
  --include-unknown      配合 --need：也列出未说明是否具备该功能的应用
  --limit <数量>         最多显示多少条（默认 20；仅影响中文排版输出）
  -h, --help             显示本帮助

示例：
  rustyard-zh search vscode
  rustyard-zh search "terminal with gpu and splits"
  rustyard-zh search editor --no-gui --license permissive`,
  info: `用法：rustyard-zh info <应用> [--json]

显示应用的详细资料：简介、仓库、版本、许可证、平台、替代关系、功能支持与本机安装计划。

示例：
  rustyard-zh info zed
  rustyard-zh 详情 ripgrep`,
  compare: `用法：rustyard-zh compare <应用1> <应用2> [...最多 8 个] [选项]

按功能逐项对比应用。

选项：
  --feature <特性>       只对比指定功能；可重复或用逗号分隔（--features 同义）
  --json                 以 JSON 输出原始结果
  -h, --help             显示本帮助

示例：
  rustyard-zh compare zed helix
  rustyard-zh 对比 zed helix --feature themes --feature lsp`,
  features: `用法：rustyard-zh features [--category <分类>] [--json]

列出应用可被搜索和对比的功能特性（69 项，带中文名称与说明）。

分类：data（数据）、development（开发）、games（游戏）、productivity（效率）、
      server（服务器）、social（社交）、system（系统）、terminal（终端）

示例：
  rustyard-zh features
  rustyard-zh features --category terminal`,
  resolve: `用法：rustyard-zh resolve <短语...> [--json]

查看搜索如何把自然语言短语解析成功能条件。

示例：
  rustyard-zh resolve terminal with gpu and splits`,
  list: `用法：rustyard-zh list [--json]

列出由 Rustyard 管理的已安装应用，并标出可用更新。

示例：
  rustyard-zh list`,
  install: `用法：rustyard-zh install <应用> [选项]

安装应用。默认先以中文询问确认；确认后由上游引擎执行下载、校验与安装。

选项：
  -y, --yes              跳过确认
  --adopt                配合 --yes：当包管理器已安装该应用时，交由 Rustyard 管理该副本
  -h, --help             显示本帮助`,
  uninstall: `用法：rustyard-zh uninstall <应用> [-y|--yes]

卸载由 Rustyard 安装的应用。默认先以中文询问确认。`,
  update: `用法：rustyard-zh update [应用] [选项]

不带参数时检查可用更新；带应用名更新该应用；--all 更新全部；应用名为 rustyard 时更新 Rustyard 自身。

选项：
  --all                  更新所有已安装应用
  -y, --yes              跳过确认
  --auto                 仅供计划任务：只更新已开启自动更新且可无人值守完成的应用
  -h, --help             显示本帮助`,
  'auto-update': `用法：rustyard-zh auto-update [应用] [--off]

不带应用时列出已开启自动更新的应用；带应用时开启；加 --off 关闭。`,
  'install-with': `用法：rustyard-zh install-with [方式]

不带方式时查看当前安装方式；可选 direct（直接下载）或本机包管理器的键名（如 winget、scoop）。`,
  unmanage: `用法：rustyard-zh unmanage <应用>

停止管理由包管理器安装的应用。应用保持已安装状态；需要卸载请用 uninstall。`,
  replace: `用法：rustyard-zh replace <应用> [--retire] [-y|--yes]

安装应用并让它在终端中接管旧程序的命令名（例如让 ls 打开 eza）。默认以中文询问确认。

选项：
  --retire               让旧命令名失效，而不是打开新应用
  -y, --yes              跳过确认`,
  restore: `用法：rustyard-zh restore <应用>

撤销 replace：旧命令名恢复打开原程序。`,
  oxidize: `用法：rustyard-zh oxidize

扫描本机已安装、且有 Rust 替代品的软件，并列出对应关系与是否已安装。`,
  sync: `用法：rustyard-zh sync

从上游下载最新的应用目录。`,
  path: `用法：rustyard-zh path [--add]

查看程序安装目录以及是否位于 PATH；--add 将其加入 PATH。`,
  mcp: `用法：rustyard-zh mcp

在 stdin/stdout 上运行上游 Model Context Protocol 服务器，供 AI 智能体搜索与安装应用。`,
  gui: `用法：rustyard-zh gui

打开上游原版 Rustyard 图形界面（英文界面，由上游二进制提供）。`,
  self: `用法：rustyard-zh self install|uninstall [--apps]

安装或移除 Rustyard 自身。uninstall 默认保留已安装的应用；--apps 同时卸载由 Rustyard 安装的应用。`,
  doctor: `用法：rustyard-zh doctor

检查上游引擎、应用目录和中文特性词库是否就绪。`,
};

const ALIASES = {
  s: 'search',
  搜索: 'search',
  info: 'info',
  详情: 'info',
  show: 'info',
  信息: 'info',
  compare: 'compare',
  对比: 'compare',
  比较: 'compare',
  features: 'features',
  特性: 'features',
  功能: 'features',
  resolve: 'resolve',
  解析: 'resolve',
  list: 'list',
  ls: 'list',
  列表: 'list',
  已安装: 'list',
  install: 'install',
  安装: 'install',
  uninstall: 'uninstall',
  卸载: 'uninstall',
  update: 'update',
  更新: 'update',
  'auto-update': 'auto-update',
  自动更新: 'auto-update',
  'install-with': 'install-with',
  安装方式: 'install-with',
  unmanage: 'unmanage',
  取消托管: 'unmanage',
  replace: 'replace',
  替换: 'replace',
  restore: 'restore',
  还原: 'restore',
  oxidize: 'oxidize',
  体检: 'oxidize',
  发现: 'oxidize',
  sync: 'sync',
  同步: 'sync',
  path: 'path',
  路径: 'path',
  mcp: 'mcp',
  智能体: 'mcp',
  gui: 'gui',
  界面: 'gui',
  self: 'self',
  自身: 'self',
  doctor: 'doctor',
  自检: 'doctor',
  help: 'help',
  帮助: 'help',
};

class CliError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

function backendCandidates() {
  const list = [];
  if (process.env.RUSTYARD_BIN) list.push(process.env.RUSTYARD_BIN);
  const exe = IS_WIN ? 'rustyard.exe' : 'rustyard';
  list.push(path.join(HERE, 'backend', exe));
  list.push(path.join(os.homedir(), '.dsh', 'lib', 'rustyard-zh', exe));
  list.push(path.join(os.homedir(), '.local', 'bin', exe));
  list.push(path.join(os.homedir(), '.cargo', 'bin', exe));
  return list;
}

let cachedBackend;
function findBackend() {
  if (cachedBackend) return cachedBackend;
  for (const candidate of backendCandidates()) {
    if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      cachedBackend = candidate;
      return cachedBackend;
    }
  }
  const probe = spawnSync(IS_WIN ? 'where' : 'which', ['rustyard'], { encoding: 'utf8', windowsHide: true });
  if (probe.status === 0) {
    const first = probe.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
    if (first && fs.existsSync(first)) {
      cachedBackend = first;
      return cachedBackend;
    }
  }
  throw new CliError(
    '未找到上游 Rustyard 引擎。请把 rustyard 加入 PATH，或设置环境变量 RUSTYARD_BIN，或在仓库内运行 zh-cli/setup.ps1 自动下载引擎。',
  );
}

export function backendHome() {
  return process.env.RUSTYARD_HOME || path.resolve(HERE, '..', '.rustyard-home');
}

function backendEnv() {
  const home = backendHome();
  try {
    fs.mkdirSync(home, { recursive: true });
  } catch {
    // 目录稍后由上游引擎按需创建；无法创建时由引擎返回具体错误。
  }
  return { ...process.env, NO_COLOR: '1', RUSTYARD_HOME: home };
}

function runBackend(args, options = {}) {
  const backend = findBackend();
  const result = spawnSync(backend, args, {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 128 * 1024 * 1024,
    stdio: options.inheritStdin ? ['inherit', 'pipe', 'pipe'] : ['ignore', 'pipe', 'pipe'],
    env: backendEnv(),
  });
  if (result.error) {
    throw new CliError(`调用上游引擎失败：${result.error.message}`);
  }
  if (result.status !== 0) {
    const raw = `${result.stderr ?? ''}\n${result.stdout ?? ''}`.trim();
    throw new CliError(translateLines(raw.split(/\r?\n/).filter(Boolean).join('\n')) || `上游引擎退出码 ${result.status}`);
  }
  return result.stdout ?? '';
}

function runJson(args) {
  const raw = runBackend(args).trim();
  try {
    return JSON.parse(raw);
  } catch {
    throw new CliError(`上游引擎返回了非 JSON 内容：${raw.slice(0, 200)}`);
  }
}

function parseOptions(args, spec) {
  const out = { _: [] };
  const longSpec = spec.long ?? {};
  const shortSpec = spec.short ?? {};
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '--') {
      out._.push(...args.slice(i + 1));
      break;
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      const rawName = eq >= 0 ? token.slice(2, eq) : token.slice(2);
      let inline = eq >= 0 ? token.slice(eq + 1) : undefined;
      const conf = longSpec[rawName];
      if (!conf) throw new CliError(`未知选项：--${rawName}（使用 --help 查看用法）`, 2);
      const type = typeof conf === 'string' ? conf : conf.type;
      const key = typeof conf === 'object' && conf.key ? conf.key : rawName.replace(/-/g, '_');
      if (type === 'bool') {
        if (inline !== undefined) throw new CliError(`选项 --${rawName} 不接受值`, 2);
        out[key] = true;
      } else {
        let value = inline;
        if (value === undefined) {
          i += 1;
          if (i >= args.length) throw new CliError(`选项 --${rawName} 缺少值`, 2);
          value = args[i];
        }
        if (type === 'multi') {
          out[key] ??= [];
          out[key].push(...value.split(',').map((s) => s.trim()).filter(Boolean));
        } else {
          out[key] = value;
        }
      }
      continue;
    }
    if (token.startsWith('-') && token.length > 1) {
      const flags = token.slice(1);
      if (flags.length > 1) throw new CliError(`不支持的短选项组合：${token}`, 2);
      const conf = shortSpec[flags];
      if (!conf) throw new CliError(`未知选项：${token}（使用 --help 查看用法）`, 2);
      const type = typeof conf === 'string' ? conf : conf.type;
      const key = typeof conf === 'object' && conf.key ? conf.key : conf;
      out[key] = true;
      continue;
    }
    out._.push(token);
  }
  return out;
}

function dw(text) {
  let width = 0;
  for (const ch of String(text)) {
    const cp = ch.codePointAt(0);
    if (
      (cp >= 0x1100 && cp <= 0x115f) ||
      (cp >= 0x2e80 && cp <= 0xa4cf) ||
      (cp >= 0xac00 && cp <= 0xd7a3) ||
      (cp >= 0xf900 && cp <= 0xfaff) ||
      (cp >= 0xfe30 && cp <= 0xfe6f) ||
      (cp >= 0xff00 && cp <= 0xff60) ||
      (cp >= 0xffe0 && cp <= 0xffe6) ||
      (cp >= 0x1f300 && cp <= 0x1faff)
    ) {
      width += 2;
    } else {
      width += 1;
    }
  }
  return width;
}

function padEnd(text, width) {
  const s = String(text);
  return s + ' '.repeat(Math.max(0, width - dw(s)));
}

function padStart(text, width) {
  const s = String(text);
  return ' '.repeat(Math.max(0, width - dw(s))) + s;
}

function truncate(text, max) {
  const chars = [...String(text)];
  if (chars.length <= max) return String(text);
  return `${chars.slice(0, Math.max(0, max - 1)).join('')}…`;
}

function numberFmt(n) {
  return Number(n ?? 0).toLocaleString('zh-CN');
}

function dateOnly(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toISOString().slice(0, 10);
}

function categoryZh(id) {
  return id ? CATEGORY_ZH[id] ?? id : '未分类';
}

function kindZh(id) {
  return KIND_ZH[id] ?? id ?? '应用';
}

function relationZh(id) {
  return RELATION_ZH[id] ?? id ?? '替代';
}

function platformList(list) {
  if (!Array.isArray(list) || list.length === 0) return '未说明';
  return list.map((p) => PLATFORM_ZH[p] ?? p).join(' / ');
}

function stateZh(state) {
  return state ? STATE_ZH[state] ?? state : '未说明';
}

function methodZh(method) {
  if (!method) return '';
  const managed = String(method).match(/^Managed by Rustyard(?: \((.+)\))?$/i);
  if (managed) return `由 Rustyard 管理${managed[1] ? `（${methodZh(managed[1])}）` : ''}`;
  const viaManager = String(method).match(/^(?:Installed |Managed )?(?:with|by) (.+)$/i);
  if (viaManager) return `由 ${viaManager[1]} 管理`;
  const map = [
    [/^ZIP archive$/i, 'ZIP 压缩包'],
    [/^Windows setup program$/i, 'Windows 安装程序'],
    [/^Portable executable$/i, '便携式可执行文件'],
    [/^MSI package$/i, 'MSI 安装包'],
    [/^DMG disk image$/i, 'DMG 磁盘映像'],
    [/^App bundle$/i, 'App 应用包'],
    [/^Tarball$/i, 'tar 压缩包'],
    [/^Debian package$/i, 'Debian 软件包'],
    [/^RPM package$/i, 'RPM 软件包'],
  ];
  for (const [re, zh] of map) if (re.test(method)) return zh;
  return method;
}

function verificationZh(text) {
  if (!text) return '';
  let s = String(text);
  s = s.replace(/^Verified:\s*publisher['’]?s?\s+checksum$/i, '已验证：发布者校验和');
  s = s.replace(/^Verified:\s*GitHub upload digest$/i, '已验证：GitHub 上传摘要');
  s = s.replace(/^Verified:\s*publisher checksum$/i, '已验证：发布者校验和');
  s = s.replace(/^Verified:\s*/i, '已验证：');
  s = s.replace(/^Package manager$/i, '由包管理器校验');
  s = s.replace(/^Not verified$/i, '未校验');
  return s;
}

function translatePlanSummary(summary) {
  if (!summary) return '';
  let m = summary.match(/^Download (.+?) \(([^)]+)\) from ([^ ]+) and open it in the system installer\.$/i);
  if (m) return `从 ${m[3]} 下载 ${m[1]}（${m[2]}），并打开系统安装程序安装。`;
  m = summary.match(/^Download (.+?) \(([^)]+)\) from ([^ ]+) and install it for your user account\.$/i);
  if (m) return `从 ${m[3]} 下载 ${m[1]}（${m[2]}），并安装到当前用户账户。`;
  m = summary.match(/^Download (.+?) \(([^)]+)\) from ([^ ]+) and (?:unpack|extract) it.*$/i);
  if (m) return `从 ${m[3]} 下载 ${m[1]}（${m[2]}），并解压到当前用户目录。`;
  m = summary.match(/^Install (.+?) with (.+?)\.$/i);
  if (m) return `使用 ${methodZh(m[2])} 安装 ${m[1]}。`;
  m = summary.match(/^Use (.+?) to install (.+?)\.$/i);
  if (m) return `使用 ${m[1]} 安装 ${m[2]}。`;
  m = summary.match(/^Run (.+?)(?:\.exe)? with (.+)\.$/i);
  if (m) return `运行 ${m[1]}（${m[2]}）。`;
  return summary;
}

function translateLine(line) {
  if (line === '') return '';
  let s = line;
  const plain = [
    [/^Everything is up to date\.$/, '全部应用均为最新版本。'],
    [/^Nothing to update\.$/, '没有可更新的应用。'],
    [/^Registry is up to date\.$/, '应用目录已是最新。'],
    [/^It is on your PATH\.$/, '该目录已在 PATH 中。'],
    [/^It is not on your PATH\. Run `rustyard path --add` to add it\.$/, '该目录不在 PATH 中。运行 rustyard-zh path --add 可将其加入 PATH。'],
    [/^New apps are downloaded directly\.$/, '新应用将直接从官方来源下载。'],
    [/^Apps you already have stay as they are\.$/, '已安装的应用保持不变。'],
    [/^Nothing installed yet\. Try `rustyard search grep`\.$/, '尚未安装任何应用。试试 rustyard-zh search grep。'],
    [/^Auto-update is off for every application\. Turn it on with `rustyard auto-update <app>`\.$/, '所有应用的自动更新均已关闭。可用 rustyard-zh auto-update <应用> 开启。'],
    [/^Rustyard ([\d.]+) is the newest version\.$/, 'Rustyard $1 已是最新版本。'],
    [/^Rustyard ([\d.]+) is the newest version Homebrew has\.$/, 'Rustyard $1 已是 Homebrew 提供的最新版本。'],
    [/^cannot find where Rustyard is installed$/, '找不到 Rustyard 的安装位置。'],
    [/^No software with a listed Rust alternative was found\.$/, '本机未发现已有 Rust 替代品的软件。'],
  ];
  for (const [re, zh] of plain) if (re.test(s)) return zh.replace(/\$(\d)/g, (_, n) => zhPlaceholder(re, s, Number(n)));

  s = s.replace(/^error:\s*/i, '错误：').replace(/^warning:\s*/i, '警告：');
  s = s.replace(/^(\s*)downloading\s+/i, '$1正在下载 ');
  s = s.replace(/^(\s*)verifying checksum\s*$/i, '$1正在校验校验和');
  s = s.replace(/^(\s*)extracting\s*$/i, '$1正在解压');
  s = s.replace(/^(\s*)installing\s*$/i, '$1正在安装');
  s = s.replace(/^(\s*)running:\s*/i, '$1正在执行：');
  s = s.replace(/^(\s*)Asking (.+?) whether (.+?) is installed already…$/i, (whole, indent, askers, app) => `${indent}正在询问 ${String(askers).replace(/ and /g, ' 和 ')} 是否已安装 ${app}…`);
  s = s.replace(/^(\s*)Download (.+)$/i, (whole, indent, rest) => `${indent}${translatePlanSummary(`Download ${rest}`)}`);
  s = s.replace(/^(\s*)Verified:\s*(.+)$/i, (whole, indent, rest) => `${indent}✓ ${verificationZh(`Verified: ${rest}`)}`);
  s = s.replace(/^(\s*)Run it with:\s*(.+)$/i, '$1运行命令：$2');
  s = s.replace(/^(\s*)(.+?) is not on your PATH yet; run `rustyard path --add`\.$/i, '$1$2 尚未加入 PATH；请运行 rustyard-zh path --add。');

  let m = s.match(/^(.+?) is already installed\. Use `rustyard update (.+?)`\.$/);
  if (m) return `${m[1]} 已安装。请使用 rustyard-zh update ${m[2]} 更新。`;
  m = s.match(/^(.+?) installed\.$/);
  if (m) return `${m[1]} 已安装。`;
  m = s.match(/^(.+?) uninstalled \((\d+) items? removed\)\.$/);
  if (m) return `${m[1]} 已卸载（移除 ${m[2]} 项）。`;
  m = s.match(/^Registry updated \((\d+) applications\)\.$/);
  if (m) return `应用目录已更新（共 ${m[1]} 个应用）。`;
  m = s.match(/^Programs are installed to (.+)$/);
  if (m) return `应用安装目录：${m[1]}`;
  m = s.match(/^Apps are installed with: (.+)$/);
  if (m) return `应用安装方式：${m[1] === 'direct download' ? '直接下载' : m[1]}`;
  m = s.match(/^You can choose: (.+)$/);
  if (m) return `可选方式：${m[1].replace(/^direct/, 'direct（直接下载）')}`;
  m = s.match(/^Auto-update is (on|off) for (.+?)\.(.*)$/);
  if (m) return `已${m[1] === 'on' ? '开启' : '关闭'} ${m[2]} 的自动更新。${m[3] ? '已验证的便携版会自动安装，其他更新仍会询问。' : ''}`;
  m = s.match(/^(.+?) updated to (.+?)\.$/);
  if (m) return `${m[1]} 已更新到 ${m[2]}。`;
  m = s.match(/^(\d+) app\(s\) could not be updated; see above\.$/);
  if (m) return `有 ${m[1]} 个应用更新失败，详见上方信息。`;
  m = s.match(/^(\d+) app\(s\) could not be installed; see above\.$/);
  if (m) return `有 ${m[1]} 个应用安装失败，详见上方信息。`;
  m = s.match(/^Command: (.+)$/);
  if (m) return `命令：${m[1]}`;
  m = s.match(/^(.+?) is the newest version\.$/);
  if (m) return `${m[1]} 已是最新版本。`;
  m = s.match(/^(?:错误：|警告：)?no application called `(.+)`$/);
  if (m) return `没有名为 “${m[1]}” 的应用。`;
  m = s.match(/^(?:错误：|警告：)?unknown application:?\s*(.+)$/i);
  if (m) return `未知应用：${m[1]}`;
  return s;
}

function zhPlaceholder(re, input, index) {
  const m = input.match(re);
  return m?.[index] ?? '';
}

function translateLines(text) {
  return text.split(/\r?\n/).map((line) => translateLine(line)).join('\n');
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function renderSearch(data, query, limit) {
  const items = Array.isArray(data.items) ? data.items : [];
  if (items.length === 0) {
    process.stdout.write(`没有找到与 “${query}” 匹配的应用。\n提示：rustyard-zh features 可查看全部可用的功能特性词。\n`);
    return;
  }
  const shown = items.slice(0, limit);
  process.stdout.write(`搜索 “${query}” —— 共 ${items.length} 个结果${shown.length < items.length ? `，显示前 ${shown.length} 个` : ''}\n\n`);
  shown.forEach((item, index) => {
    const stars = Number.isFinite(item.stars) ? `★ ${numberFmt(item.stars)}` : '';
    process.stdout.write(` ${padStart(index + 1, 2)}. ${item.name ?? item.id}  (${item.id})   ${stars}\n`);
    if (item.description) process.stdout.write(`     ${truncate(item.description, 110)}\n`);
    const tags = [];
    if (item.alternative_to?.name) tags.push(`${relationZh(item.alternative_to.relation)} ${item.alternative_to.name}`);
    else if (Array.isArray(item.replaces) && item.replaces.length > 0) {
      tags.push(...item.replaces.map((r) => `${relationZh(r.relation)} ${r.name}`));
    }
    if (item.category) tags.push(categoryZh(item.category));
    tags.push(kindZh(item.kind));
    if (item.gui === false) tags.push('命令行工具');
    const platforms = platformList(item.platforms);
    if (item.kind === 'application' && !(item.platforms ?? []).includes('windows') && IS_WIN) tags.push(`Windows 暂不可用`);
    if (item.archived) tags.push('已归档');
    if (item.unofficial) tags.push('非官方');
    if (item.partly_rust) tags.push('部分使用 Rust');
    if (item.new_project) tags.push('新项目');
    if ((item.advisories ?? []).length > 0) tags.push(`安全公告 ${item.advisories.length} 条`);
    if (item.latest_version) tags.push(`版本 ${item.latest_version}`);
    process.stdout.write(`     ${tags.join(' · ')}\n`);
    process.stdout.write(`     平台：${platforms}    安装：rustyard-zh install ${item.id}\n\n`);
  });
}

function renderInfo(app) {
  const title = `${app.name ?? app.id}（${app.id}）`;
  const meta = [kindZh(app.kind), categoryZh(app.category), app.gui === false ? '命令行工具' : '桌面应用'];
  if (app.archived) meta.push('已归档');
  if (app.unofficial) meta.push('非官方');
  if (app.partly_rust) meta.push('部分使用 Rust');
  if (app.new_project) meta.push('新项目');
  process.stdout.write(`\n${title} —— ${meta.join(' · ')}\n`);
  process.stdout.write(`${'─'.repeat(60)}\n`);
  if (app.description) process.stdout.write(`  简介：${app.description}\n`);
  process.stdout.write(`  仓库：${app.repository ?? '—'}\n`);
  if (app.homepage) process.stdout.write(`  主页：${app.homepage}\n`);
  if (app.latest_version) {
    process.stdout.write(`  最新版本：${app.latest_version}${app.released_at ? `（${dateOnly(app.released_at)} 发布）` : ''}\n`);
  }
  if (app.license) process.stdout.write(`  许可证：${app.license}\n`);
  process.stdout.write(`  GitHub 星标：${numberFmt(app.stars)}    Rust 代码占比：${app.rust_percent ?? '—'}%\n`);
  process.stdout.write(`  支持平台：${platformList(app.platforms)}\n`);
  if (app.verified_build) process.stdout.write(`  ✓ 官方发布构建已验证\n`);
  else process.stdout.write(`  构建验证：未验证或由第三方提供\n`);
  if ((app.advisories ?? []).length > 0) process.stdout.write(`  ⚠ 安全公告：${app.advisories.length} 条\n`);
  const replaces = Array.isArray(app.replaces) ? app.replaces : [];
  if (replaces.length > 0) {
    process.stdout.write('  可替代：\n');
    for (const r of replaces) {
      process.stdout.write(`    · ${r.name}${r.id ? `（${r.id}）` : ''} —— ${relationZh(r.relation)}${r.notes ? `：${r.notes}` : ''}\n`);
    }
  }
  if (app.page) process.stdout.write(`  上游页面：${app.page}\n`);

  const computer = app.this_computer ?? {};
  if (computer.installed) process.stdout.write(`\n  本机状态：已安装 ${computer.installed}\n`);
  if (computer.plan) {
    const p = computer.plan;
    const flags = [];
    flags.push(methodZh(p.method ?? ''));
    if (p.verified) flags.push(`✓ ${verificationZh(p.verification)}`);
    else if (p.verification) flags.push(verificationZh(p.verification));
    flags.push(p.needs_admin ? '需要管理员权限' : '无需管理员权限');
    if (p.automatic) flags.push('可自动更新');
    process.stdout.write(`\n  安装计划：${p.version ? `${p.version} · ` : ''}${flags.filter(Boolean).join(' · ')}\n`);
    if (p.summary) process.stdout.write(`    执行摘要：${translatePlanSummary(p.summary)}\n`);
    for (const note of p.notes ?? []) process.stdout.write(`    备注：${translateLine(note)}\n`);
  }
  if (computer.unavailable) process.stdout.write(`\n  本机暂不可安装：${translateLine(String(computer.unavailable))}\n`);

  const features = Array.isArray(app.features) ? app.features : [];
  if (features.length > 0) {
    const groups = new Map();
    for (const f of features) {
      const key = f.state ?? 'unknown';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(featureName(f.id, f.name));
    }
    process.stdout.write(`\n  功能支持（共 ${features.length} 项）：\n`);
    for (const key of ['yes', 'partial', 'plugin', 'planned', 'no']) {
      const list = groups.get(key);
      if (list && list.length > 0) process.stdout.write(`    ${stateZh(key)}（${list.length}）：${list.join('、')}\n`);
    }
    const other = groups.get('unknown');
    if (other?.length) process.stdout.write(`    未说明（${other.length}）：${other.join('、')}\n`);
  }
  if (Array.isArray(app.binaries) && app.binaries.length > 0) {
    process.stdout.write(`\n  可执行文件：${app.binaries.join('、')}\n`);
  }
  if (app.packages && Object.keys(app.packages).length > 0) {
    process.stdout.write(`  包管理器收录：${Object.entries(app.packages).map(([k, v]) => `${k}=${v}`).join('、')}\n`);
  }
  process.stdout.write('\n');
}

function renderFeatures(data, heading) {
  const items = Array.isArray(data.items) ? data.items : [];
  process.stdout.write(`${heading ?? `共 ${items.length} 项功能特性`}\n\n`);
  const idWidth = Math.max(22, ...items.map((i) => dw(i.id)));
  const nameWidth = Math.max(18, ...items.map((i) => dw(featureName(i.id, i.name))));
  process.stdout.write(`${padEnd('ID', idWidth)}  ${padEnd('中文名称', nameWidth)}  ${padStart('应用数', 6)}  说明\n`);
  process.stdout.write(`${'─'.repeat(idWidth)}  ${'─'.repeat(nameWidth)}  ${'─'.repeat(6)}  ${'─'.repeat(30)}\n`);
  for (const item of items) {
    const cn = featureName(item.id, item.name);
    process.stdout.write(`${padEnd(item.id, idWidth)}  ${padEnd(cn, nameWidth)}  ${padStart(item.apps ?? 0, 6)}  ${featureDesc(item.id, item.description ?? '')}\n`);
  }
  process.stdout.write(`\n提示：用 rustyard-zh search <关键词> --need <特性 ID> 按功能过滤，例如 --need gpu-rendering。\n`);
}

function renderResolve(r, phrase) {
  process.stdout.write(`解析短语：“${phrase}”\n\n`);
  const feats = r.features ?? [];
  if (feats.length === 0) process.stdout.write('  未识别出功能条件。\n');
  else {
    process.stdout.write('  识别为功能条件：\n');
    for (const f of feats) process.stdout.write(`    ✓ ${featureName(f.id, f.name)}（${f.id}） ← 关键词 “${f.words ?? ''}”\n`);
  }
  const without = r.without ?? [];
  if (without.length > 0) {
    process.stdout.write('  排除功能：\n');
    for (const f of without) process.stdout.write(`    ✗ ${featureName(f.id, f.name)}（${f.id}）\n`);
  }
  const other = r.other_words ?? [];
  if (other.length > 0) process.stdout.write(`  其它关键词（用于文本匹配）：${other.join(' ')}\n`);
}

function renderCompare(c) {
  const apps = c.apps ?? [];
  const features = c.features ?? [];
  if (apps.length === 0 || features.length === 0) {
    process.stdout.write('没有可对比的内容。\n');
    return;
  }
  process.stdout.write(`应用对比（共 ${features.length} 项功能）\n\n`);
  const names = features.map((f) => featureName(f.id, f.name));
  const firstWidth = Math.max(18, ...names.map((n) => dw(n)));
  const colWidths = apps.map((a) => Math.max(10, dw(a.name ?? a.id)));
  process.stdout.write(`${padEnd('功能', firstWidth)}  ${apps.map((a, i) => padEnd(a.name ?? a.id, colWidths[i])).join('  ')}\n`);
  process.stdout.write(`${'─'.repeat(firstWidth)}  ${colWidths.map((w) => '─'.repeat(w)).join('  ')}\n`);
  for (const f of features) {
    const label = featureName(f.id, f.name);
    const marks = apps.map((a, i) => {
      const cell = (f.cells ?? [])[i] ?? (f.cells ?? []).find((x) => x.app === a.id);
      const state = cell?.state ?? null;
      return padEnd(STATE_MARK[state] ?? (state ? stateZh(state) : '?'), colWidths[i]);
    });
    process.stdout.write(`${padEnd(label, firstWidth)}  ${marks.join('  ')}\n`);
  }
  process.stdout.write('\n图例：✓ 支持    ◐ 部分支持    插件 需插件    计划 计划中    — 不支持    ? 未说明\n');
}

function renderList(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  if (items.length === 0) {
    process.stdout.write('尚未安装任何由 Rustyard 管理的应用。\n提示：试试 rustyard-zh search grep 查找可安装的应用。\n');
    return;
  }
  process.stdout.write(`已安装 ${items.length} 个应用：\n\n`);
  for (const item of items) {
    const mark = item.verified ? '✓' : '·';
    const update = item.update ? `  ↑ 可更新至 ${item.update}` : '';
    const pulled = item.pulled ? `  ⚠ 已被上游撤回：${item.pulled}` : '';
    process.stdout.write(`  ${padEnd(item.id, 16)} ${padEnd(item.name ?? '', 18)} ${padEnd(item.version ?? '', 12)} ${methodZh(item.method)}  ${mark} ${verificationZh(item.verification ?? '')}${update}${pulled}\n`);
  }
}

function renderOxidizeResult(_stdout) {}

async function confirmZh(question) {
  process.stdout.write(`${question} [y/N] `);
  const rl = await import('node:readline');
  const reader = rl.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const answer = await new Promise((resolve) => {
    let settled = false;
    reader.once('line', (line) => {
      settled = true;
      resolve(line);
    });
    reader.once('close', () => {
      if (!settled) resolve('');
    });
  });
  reader.close();
  return /^(y|yes|是|好|确认)$/i.test(answer.trim());
}

function spawnStream(args, { inherit = false } = {}) {
  const backend = findBackend();
  if (inherit) {
    const child = spawn(backend, args, { stdio: 'inherit', windowsHide: false, env: backendEnv() });
    return new Promise((resolve) => {
      child.on('close', (code) => resolve(code ?? 1));
      child.on('error', (err) => {
        process.stderr.write(`错误：${err.message}\n`);
        resolve(1);
      });
    });
  }
  const child = spawn(backend, args, { stdio: ['inherit', 'pipe', 'pipe'], windowsHide: false, env: backendEnv() });
  let pending = 0;
  const finish = () => {
    pending -= 1;
    if (pending === 0) {
      process.stdout.write('\n');
    }
  };
  const pipeLines = (stream, dest) => {
    pending += 1;
    let buffer = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buffer += chunk;
      const parts = buffer.split(/\r\n|\n|\r/);
      buffer = parts.pop() ?? '';
      for (const line of parts) {
        if (line.includes('\r') || /^\s*$/.test(line)) continue;
        dest.write(`${translateLine(line)}\n`);
      }
    });
    stream.on('end', () => {
      if (buffer.trim() !== '') dest.write(`${translateLine(buffer)}\n`);
      finish();
    });
  };
  pipeLines(child.stdout, process.stdout);
  pipeLines(child.stderr, process.stderr);
  return new Promise((resolve) => {
    child.on('close', (code) => resolve(code ?? 1));
    child.on('error', (err) => {
      process.stderr.write(`错误：${err.message}\n`);
      resolve(1);
    });
  });
}

function needPositional(pos, count, usage) {
  if (pos.length < count) throw new CliError(`缺少参数。用法：${usage}`, 2);
}

async function cmdSearch(args) {
  const spec = {
    long: {
      json: 'bool',
      gui: 'bool',
      'no-gui': { type: 'bool', key: 'no_gui' },
      'os-only': { type: 'bool', key: 'os_only' },
      kind: 'string',
      license: 'string',
      need: 'multi',
      without: 'multi',
      'include-unknown': { type: 'bool', key: 'include_unknown' },
      limit: 'string',
      help: 'bool',
    },
    short: { h: 'help' },
  };
  const o = parseOptions(args, spec);
  if (o.help) return void process.stdout.write(COMMAND_HELP.search);
  if (o._.length === 0) throw new CliError('请提供搜索关键词。用法：rustyard-zh search <关键词...>', 2);
  if (o.limit !== undefined && (!/^\d+$/.test(o.limit) || Number(o.limit) < 1)) throw new CliError('--limit 必须是正整数', 2);
  const kindMap = { 应用: 'application', 库: 'library', 框架: 'framework' };
  const licenseMap = { 宽松: 'permissive', 著佐权: 'copyleft',  Copyleft: 'copyleft', Permissive: 'permissive' };
  if (o.kind) o.kind = kindMap[o.kind] ?? o.kind;
  if (o.license) o.license = licenseMap[o.license] ?? o.license;
  const backendArgs = ['search', ...o._];
  if (o.gui) backendArgs.push('--gui');
  if (o.no_gui) backendArgs.push('--no-gui');
  if (o.os_only) backendArgs.push('--os-only');
  if (o.kind) backendArgs.push('--kind', o.kind);
  if (o.license) backendArgs.push('--license', o.license);
  for (const v of o.need ?? []) backendArgs.push('--need', v);
  for (const v of o.without ?? []) backendArgs.push('--without', v);
  if (o.include_unknown) backendArgs.push('--include-unknown');
  if (o.json) {
    const raw = runBackend([...backendArgs, '--json']);
    process.stdout.write(raw.endsWith('\n') ? raw : `${raw}\n`);
    return;
  }
  // 先把中文特性词转换为上游可识别的英文别名/ID，再交给引擎检索。
  const data = runJson([...backendArgs, '--json']);
  renderSearch(data, o._.join(' '), o.limit ? Number(o.limit) : 20);
}

function cmdInfo(args) {
  const o = parseOptions(args, { long: { json: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.info}\n`);
  needPositional(o._, 1, 'rustyard-zh info <应用>');
  const raw = runJson(['info', o._[0], '--json']);
  if (o.json) return void printJson(raw);
  renderInfo(raw);
}

function cmdCompare(args) {
  const spec = {
    long: { feature: 'multi', features: { type: 'multi', key: 'feature' }, json: 'bool', help: 'bool' },
    short: { h: 'help' },
  };
  const o = parseOptions(args, spec);
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.compare}\n`);
  needPositional(o._, 2, 'rustyard-zh compare <应用1> <应用2> [...]');
  if (o._.length > 8) throw new CliError('一次最多对比 8 个应用。', 2);
  const backendArgs = ['compare', ...o._];
  for (const f of o.feature ?? []) backendArgs.push('--feature', f);
  const data = runJson([...backendArgs, '--json']);
  if (o.json) return void printJson(data);
  renderCompare(data);
}

function cmdFeatures(args) {
  const o = parseOptions(args, { long: { category: 'string', json: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.features}\n`);
  const catMap = Object.fromEntries(Object.entries(CATEGORY_ZH).map(([en, zh]) => [zh, en]));
  const backendArgs = ['features'];
  if (o.category) backendArgs.push('--category', catMap[o.category] ?? o.category);
  const data = runJson([...backendArgs, '--json']);
  if (o.json) return void printJson(data);
  let heading = `共 ${data.items?.length ?? 0} 项功能特性`;
  if (o.category) heading = `分类「${CATEGORY_ZH[catMap[o.category] ?? o.category] ?? o.category}」—— 共 ${data.items?.length ?? 0} 项功能特性`;
  renderFeatures(data, heading);
}

function cmdResolve(args) {
  const o = parseOptions(args, { long: { json: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.resolve}\n`);
  needPositional(o._, 1, 'rustyard-zh resolve <短语...>');
  const data = runJson(['resolve', ...o._, '--json']);
  if (o.json) return void printJson(data);
  renderResolve(data, o._.join(' '));
}

function cmdList(args) {
  const o = parseOptions(args, { long: { json: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.list}\n`);
  const data = runJson(['list', '--json']);
  if (o.json) return void printJson(data);
  renderList(data);
}

async function cmdInstall(args) {
  const o = parseOptions(args, { long: { yes: 'bool', adopt: 'bool', help: 'bool' }, short: { y: 'yes', h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.install}\n`);
  needPositional(o._, 1, 'rustyard-zh install <应用>');
  let yes = Boolean(o.yes);
  if (!yes) {
    yes = await confirmZh(`确认安装 ${o._[0]}？`);
    if (!yes) {
      process.stdout.write('已取消安装。\n');
      return 0;
    }
  }
  const backendArgs = ['install', o._[0]];
  if (yes) backendArgs.push('--yes');
  if (o.adopt) {
    if (!backendArgs.includes('--yes')) backendArgs.push('--yes');
    backendArgs.push('--adopt');
  }
  return spawnStream(backendArgs);
}

async function cmdUninstall(args) {
  const o = parseOptions(args, { long: { yes: 'bool', help: 'bool' }, short: { y: 'yes', h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.uninstall}\n`);
  needPositional(o._, 1, 'rustyard-zh uninstall <应用>');
  let yes = Boolean(o.yes);
  if (!yes) {
    yes = await confirmZh(`确认卸载 ${o._[0]}？`);
    if (!yes) {
      process.stdout.write('已取消卸载。\n');
      return 0;
    }
  }
  return spawnStream(['uninstall', o._[0], ...(yes ? ['--yes'] : [])]);
}

async function cmdUpdate(args) {
  const o = parseOptions(args, {
    long: { all: 'bool', yes: 'bool', auto: 'bool', help: 'bool' },
    short: { y: 'yes', h: 'help' },
  });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.update}\n`);
  const backendArgs = ['update'];
  if (o._[0]) backendArgs.push(o._[0]);
  if (o.all) backendArgs.push('--all');
  if (o.auto) backendArgs.push('--auto');
  if (o._[0] || o.all) {
    let yes = Boolean(o.yes || o.auto);
    if (!yes) {
      yes = await confirmZh(o.all ? '确认更新全部已安装应用？' : `确认更新 ${o._[0]}？`);
      if (!yes) {
        process.stdout.write('已取消更新。\n');
        return 0;
      }
    }
    if (yes) backendArgs.push('--yes');
  }
  return spawnStream(backendArgs);
}

function cmdPassThrough(command, args, usage) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP[command] ?? usage}\n`);
  return spawnStream([command, ...o._]);
}

function cmdAutoUpdate(args) {
  const o = parseOptions(args, { long: { off: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP['auto-update']}\n`);
  if (o._.length > 1) throw new CliError('用法：rustyard-zh auto-update [应用] [--off]', 2);
  return spawnStream(['auto-update', ...(o._[0] ? [o._[0]] : []), ...(o.off ? ['--off'] : [])]);
}

function cmdInstallWith(args) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP['install-with']}\n`);
  if (o._.length > 1) throw new CliError('用法：rustyard-zh install-with [方式]', 2);
  return spawnStream(['install-with', ...(o._[0] ? [o._[0]] : [])]);
}

function cmdUnmanage(args) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.unmanage}\n`);
  needPositional(o._, 1, 'rustyard-zh unmanage <应用>');
  return spawnStream(['unmanage', o._[0]]);
}

async function cmdReplace(args) {
  const o = parseOptions(args, { long: { retire: 'bool', yes: 'bool', help: 'bool' }, short: { y: 'yes', h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.replace}\n`);
  needPositional(o._, 1, 'rustyard-zh replace <应用>');
  let yes = Boolean(o.yes);
  if (!yes) {
    yes = await confirmZh(`确认让 ${o._[0]} 接管旧程序的命令名？`);
    if (!yes) {
      process.stdout.write('已取消。\n');
      return 0;
    }
  }
  return spawnStream(['replace', o._[0], ...(o.retire ? ['--retire'] : []), ...(yes ? ['--yes'] : [])]);
}

function cmdRestore(args) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.restore}\n`);
  needPositional(o._, 1, 'rustyard-zh restore <应用>');
  return spawnStream(['restore', o._[0]]);
}

function cmdOxidize(args) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.oxidize}\n`);
  return spawnStream(['oxidize']);
}

function cmdSync(args) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.sync}\n`);
  return spawnStream(['sync']);
}

function cmdPath(args) {
  const o = parseOptions(args, { long: { add: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.path}\n`);
  return spawnStream(['path', ...(o.add ? ['--add'] : [])]);
}

function cmdSelf(args) {
  const o = parseOptions(args, { long: { apps: 'bool', help: 'bool' }, short: { h: 'help' } });
  if (o.help || o._.length === 0) return void process.stdout.write(`${COMMAND_HELP.self}\n`);
  return spawnStream(['self', o._[0], ...(o.apps ? ['--apps'] : [])]);
}

async function cmdDoctor(args) {
  const o = parseOptions(args, { long: { help: 'bool' }, short: { h: 'help' } });
  if (o.help) return void process.stdout.write(`${COMMAND_HELP.doctor}\n`);
  let ok = true;
  const line = (pass, text) => {
    process.stdout.write(`${pass ? '  [通过]' : '  [失败]'} ${text}\n`);
    if (!pass) ok = false;
  };
  process.stdout.write('Rustyard 中文版 · 本机自检\n\n');
  process.stdout.write(`  中文 CLI：${SELF_VERSION}    运行环境：Node.js ${process.version}    平台：${process.platform}-${process.arch}\n`);
  let backend = null;
  try {
    backend = findBackend();
    line(true, `上游引擎：${backend}`);
    const version = runBackend(['--version']).trim();
    line(true, `引擎版本：${version}`);
  } catch (err) {
    line(false, `上游引擎：${err.message}`);
    process.stdout.write('\n自检未通过。\n');
    return 1;
  }
  try {
    const feats = runJson(['features', '--json']);
    line(true, `功能词库：上游 ${feats.items?.length ?? 0} 项，中文译名 ${Object.keys(FEATURE_ZH).length} 项`);
  } catch (err) {
    line(false, `功能词库：${err.message}`);
  }
  try {
    const result = runJson(['search', 'zed', '--json']);
    line(true, `应用检索：可用（示例关键词 zed 命中 ${result.items?.length ?? 0} 个）`);
  } catch (err) {
    line(false, `应用检索：${err.message}`);
  }
  process.stdout.write(ok ? '\n自检通过，中文版 CLI 已就绪。\n' : '\n自检未通过，请先修复上述失败项。\n');
  return ok ? 0 : 1;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    process.stdout.write(MAIN_HELP);
    return 0;
  }
  const first = argv[0];
  if (first === '--help' || first === '-h' || first === 'help' || first === '帮助') {
    if ((first === 'help' || first === '帮助') && argv[1]) {
      const target = ALIASES[argv[1]] ?? argv[1];
      process.stdout.write(`${COMMAND_HELP[target] ?? MAIN_HELP}\n`);
      return 0;
    }
    process.stdout.write(MAIN_HELP);
    return 0;
  }
  if (first === '--version' || first === '-V' || first === 'version' || first === '版本') {
    let engine = '未找到上游引擎';
    try {
      engine = runBackend(['--version']).trim().replace(/^rustyard\s+/i, '');
    } catch {
      // 版本信息在缺少引擎时仍可显示中文版自身版本。
    }
    process.stdout.write(`Rustyard 中文版（rustyard-zh）${SELF_VERSION} · 上游引擎 ${engine}\n`);
    return 0;
  }
  const command = ALIASES[first] ?? first;
  const rest = argv.slice(1);
  const handlers = {
    search: cmdSearch,
    info: cmdInfo,
    compare: cmdCompare,
    features: cmdFeatures,
    resolve: cmdResolve,
    list: cmdList,
    install: cmdInstall,
    uninstall: cmdUninstall,
    update: cmdUpdate,
    'auto-update': cmdAutoUpdate,
    'install-with': cmdInstallWith,
    unmanage: cmdUnmanage,
    replace: cmdReplace,
    restore: cmdRestore,
    oxidize: cmdOxidize,
    sync: cmdSync,
    path: cmdPath,
    mcp: async () => {
      const code = await spawnStream(['mcp'], { inherit: true });
      return code;
    },
    gui: async () => spawnStream(['gui'], { inherit: true }),
    self: cmdSelf,
    doctor: cmdDoctor,
  };
  if (!handlers[command]) {
    throw new CliError(`未知命令：${first}\n使用 rustyard-zh --help 查看全部命令。`, 2);
  }
  const code = await handlers[command](rest);
  return typeof code === 'number' ? code : 0;
}

main()
  .then((code) => {
    process.exitCode = code ?? 0;
  })
  .catch((err) => {
    if (err instanceof CliError) {
      process.stderr.write(`${err.message.startsWith('错误：') ? err.message : `错误：${err.message}`}\n`);
      process.exitCode = err.code;
    } else {
      process.stderr.write(`错误：${err?.stack ?? err}\n`);
      process.exitCode = 1;
    }
  });
