#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const entry = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, 'rustyard-zh.mjs'));
const dshDir = path.join(os.homedir(), '.dsh');
const cfgPath = path.join(dshDir, 'cli-connector.json');

let config = {};
if (fs.existsSync(cfgPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) config = parsed;
  } catch {
    config = {};
  }
}
if (!config.commands || typeof config.commands !== 'object' || Array.isArray(config.commands)) {
  config.commands = {};
}
config.commands['rustyard-zh'] = {
  title: 'Rustyard 中文版',
  description: 'Rust 应用商店与包管理器：搜索 Rust 替代软件、查看详情与功能对比、安装、更新、卸载应用（全中文界面）。',
  category: 'dev',
  entry,
  usage: 'rustyard-zh --help',
  verify: ['doctor'],
  order: 15,
};
fs.mkdirSync(dshDir, { recursive: true });
fs.writeFileSync(cfgPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
process.stdout.write(`DSH CLI connector entry written: ${cfgPath}\n`);
