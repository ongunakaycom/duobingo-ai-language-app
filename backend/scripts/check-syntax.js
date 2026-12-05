#!/usr/bin/env node
/**
 * Lightweight syntax gate for the CommonJS backend.
 *
 * Vercel bundles each API handler independently, so a syntax error in a
 * single file only surfaces at deploy time. This script walks the backend
 * tree (excluding dependencies and tests) and runs `node --check` on every
 * JavaScript file before CI continues.
 */
const { execFileSync } = require('node:child_process');
const { readdirSync, statSync } = require('node:fs');
const { join, relative } = require('node:path');

const ROOT = join(__dirname, '..');
const IGNORED = new Set(['node_modules', '.vercel', 'coverage', '.git']);

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (IGNORED.has(entry)) continue;
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...walk(fullPath));
    } else if (entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

const files = walk(ROOT);
let failed = false;

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    failed = true;
    console.error(`Syntax error: ${relative(ROOT, file)}`);
    console.error(error.stderr?.toString() || error.message);
  }
}

if (failed) {
  process.exit(1);
}

console.log(`Syntax check passed for ${files.length} files.`);
