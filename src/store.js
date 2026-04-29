// src/store.js
// Simple JSON file-based persistence layer (no dependencies needed!)

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, '../data/links.json');

function load() {
  if (!existsSync(DB_PATH)) return {};
  try {
    return JSON.parse(readFileSync(DB_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function save(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getAll() {
  return load();
}

export function getByCode(code) {
  return load()[code] ?? null;
}

export function create(code, url) {
  const db = load();
  if (db[code]) throw new Error(`Code "${code}" already exists`);
  db[code] = {
    url,
    code,
    createdAt: new Date().toISOString(),
    clicks: 0,
    lastClickAt: null,
  };
  save(db);
  return db[code];
}

export function registerClick(code) {
  const db = load();
  if (!db[code]) return null;
  db[code].clicks++;
  db[code].lastClickAt = new Date().toISOString();
  save(db);
  return db[code];
}

export function remove(code) {
  const db = load();
  if (!db[code]) return false;
  delete db[code];
  save(db);
  return true;
}
