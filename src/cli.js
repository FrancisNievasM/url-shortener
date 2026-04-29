#!/usr/bin/env node
// src/cli.js — interactive command-line interface

import { createInterface } from 'readline';
import { getAll, getByCode, create, remove } from './store.js';
import { generateCode, isValidUrl, formatStats } from './utils.js';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// ─── Terminal colors (no deps!) ──────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

const ok = msg => console.log(`${c.green}✔${c.reset}  ${msg}`);
const err = msg => console.log(`${c.red}✖${c.reset}  ${msg}`);
const info = msg => console.log(`${c.cyan}ℹ${c.reset}  ${msg}`);

// ─── Commands ────────────────────────────────────────────────────────────────

function cmdCreate([url, customCode]) {
  if (!url) return err('Usage: create <url> [custom-code]');
  if (!isValidUrl(url)) return err('Invalid URL. Must start with http:// or https://');

  const code = customCode?.trim() || generateCode(url);
  try {
    const link = create(code, url);
    ok(`Short link created!`);
    console.log(`   ${c.bold}Short URL:${c.reset} ${c.cyan}${BASE_URL}/${link.code}${c.reset}`);
    console.log(`   ${c.bold}Original: ${c.reset} ${c.dim}${link.url}${c.reset}`);
  } catch (e) {
    err(e.message);
  }
}

function cmdList() {
  const db = getAll();
  const links = Object.values(db);
  if (links.length === 0) return info('No links yet. Create one with: create <url>');

  console.log(`\n${c.bold}  ${'CODE'.padEnd(12)} ${'CLICKS'.padEnd(8)} ${'URL'.padEnd(40)} CREATED${c.reset}`);
  console.log('  ' + '─'.repeat(72));
  for (const link of links) {
    const s = formatStats(link);
    const urlTrimmed = s.url.length > 38 ? s.url.slice(0, 35) + '...' : s.url;
    console.log(
      `  ${c.cyan}${s.code.padEnd(12)}${c.reset}` +
      `${String(s.clicks).padEnd(8)}` +
      `${urlTrimmed.padEnd(40)} ` +
      `${c.dim}${s.createdAt}${c.reset}`
    );
  }
  console.log();
}

function cmdStats([code]) {
  if (!code) return err('Usage: stats <code>');
  const link = getByCode(code);
  if (!link) return err(`Code "${code}" not found`);
  const s = formatStats(link);
  console.log(`\n  ${c.bold}Code:${c.reset}      ${c.cyan}${s.code}${c.reset}`);
  console.log(`  ${c.bold}Short URL:${c.reset} ${BASE_URL}/${s.code}`);
  console.log(`  ${c.bold}Target:${c.reset}    ${s.url}`);
  console.log(`  ${c.bold}Clicks:${c.reset}    ${c.green}${s.clicks}${c.reset}`);
  console.log(`  ${c.bold}Created:${c.reset}   ${s.createdAt}`);
  console.log(`  ${c.bold}Last click:${c.reset}${s.lastClickAt}\n`);
}

function cmdDelete([code]) {
  if (!code) return err('Usage: delete <code>');
  const deleted = remove(code);
  deleted ? ok(`"${code}" deleted.`) : err(`Code "${code}" not found`);
}

function cmdHelp() {
  console.log(`
${c.bold}  URL Shortener CLI${c.reset}
  ${c.dim}──────────────────────────────────${c.reset}

  ${c.cyan}create${c.reset} <url> [code]   Shorten a URL (optional custom code)
  ${c.cyan}list${c.reset}                  List all short links
  ${c.cyan}stats${c.reset} <code>          Show click stats for a code
  ${c.cyan}delete${c.reset} <code>         Remove a short link
  ${c.cyan}help${c.reset}                  Show this help
  ${c.cyan}exit${c.reset} / ${c.cyan}quit${c.reset}           Exit the CLI
  `);
}

// ─── REPL loop ───────────────────────────────────────────────────────────────

const rl = createInterface({ input: process.stdin, output: process.stdout });

console.log(`\n${c.bold}${c.cyan}  🔗 URL Shortener CLI${c.reset}`);
console.log(`  Type ${c.cyan}help${c.reset} to see available commands.\n`);

function prompt() {
  rl.question(`${c.bold}>${c.reset} `, line => {
    const [cmd, ...args] = line.trim().split(/\s+/);
    switch (cmd?.toLowerCase()) {
      case 'create': cmdCreate(args); break;
      case 'list':   cmdList(); break;
      case 'stats':  cmdStats(args); break;
      case 'delete': cmdDelete(args); break;
      case 'help':   cmdHelp(); break;
      case 'exit':
      case 'quit':
        console.log(`\n${c.dim}Bye! 👋${c.reset}\n`);
        rl.close();
        return;
      case '':       break;
      default:       err(`Unknown command "${cmd}". Type help for commands.`);
    }
    prompt();
  });
}

prompt();
