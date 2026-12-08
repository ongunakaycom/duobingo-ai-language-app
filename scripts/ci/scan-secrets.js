#!/usr/bin/env node
// Secret scanner for CI. Zero dependencies: reads tracked files, matches known
// secret shapes, and fails the build when something that looks like a real
// credential is committed. Placeholders (replace_with_*, your_*, etc.) and
// documentation examples are allow-listed.
'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// File patterns that are never scanned: lockfiles are machine generated,
// examples hold placeholder values by design.
const SKIP_FILE_PATTERNS = [
  /(^|\/)package-lock\.json$/,
  /(^|\/)yarn\.lock$/,
  /(^|\/)pnpm-lock\.yaml$/,
  /(^|\/)\.env\.example$/,
  /(^|\/)\.env\.template$/,
  /(^|\/)scan-secrets\.js$/,
];

// Allow-listed substrings: placeholder values used in examples and docs.
const ALLOWLIST = [
  /replace[_-]?with/i,
  /your[_-]?/i,
  /changeme/i,
  /<[^>]+>/,
  /example/i,
  /placeholder/i,
  /xxxxxxxx/,
  /test[_-]?key/i,
  /dummy/i,
];

// Each pattern: { name, re, group } — group 1 is expected to hold the
// credential itself so the allowlist can be checked against the value.
const SECRET_PATTERNS = [
  { name: 'Groq API key', re: /\bgsk_[A-Za-z0-9]{20,}/g },
  { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}/g },
  { name: 'GitHub token', re: /\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{36,}\b/g },
  { name: 'GitHub fine-grained PAT', re: /\bgithub_pat_[A-Za-z0-9_]{20,}/g },
  { name: 'OpenAI-style key', re: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { name: 'AWS access key', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Slack token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/g },
  { name: 'Private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  {
    name: 'MongoDB URI with embedded password',
    re: /\bmongodb(?:\+srv)?:\/\/[^:\s"'']+:[^@\s"'']+@[^\s"'']+/g,
  },
  {
    name: 'Assigned secret literal',
    re:
      /\b(api[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|password)["']?\s*[:=]\s*["']([A-Za-z0-9+/=_.-]{24,})["']/gi,
    valueGroup: 2,
  },
];

function listTrackedFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '-z'], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    return out.split('\0').filter(Boolean);
  } catch {
    // Fallback (e.g. no git available): walk everything except junk dirs.
    const files = [];
    const skipDirs = new Set(['.git', 'node_modules', 'dist', '.vercel']);
    (function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (!skipDirs.has(entry.name)) walk(path.join(dir, entry.name));
        } else {
          files.push(path.relative('.', path.join(dir, entry.name)));
        }
      }
    })('.');
    return files;
  }
}

function isAllowlisted(value) {
  return ALLOWLIST.some((re) => re.test(value));
}

function mask(value) {
  return value.length <= 8 ? '***' : `${value.slice(0, 6)}…***`;
}

function scan() {
  const findings = [];
  const files = listTrackedFiles();

  // Hard rule: real env files must never be tracked, even if their contents
  // happen to be placeholder-free.
  for (const file of files) {
    if (/(^|\/)\.env(\.|$)/.test(file) && !/\.env\.(example|template)$/.test(file)) {
      findings.push(`${file}:0: tracked .env file (rename or gitignore it)`);
    }
  }

  for (const file of files) {
    if (SKIP_FILE_PATTERNS.some((re) => re.test(file.replace(/\\/g, '/')))) continue;
    let content;
    try {
      content = fs.readFileSync(file, 'utf8');
    } catch {
      continue; // binary or unreadable
    }
    const lines = content.split('\n');
    for (const pattern of SECRET_PATTERNS) {
      const re = new RegExp(pattern.re.source, pattern.re.flags);
      for (let i = 0; i < lines.length; i += 1) {
        re.lastIndex = 0;
        let match;
        while ((match = re.exec(lines[i])) !== null) {
          const value = pattern.valueGroup ? match[pattern.valueGroup] : match[0];
          if (!isAllowlisted(value)) {
            findings.push(`${file}:${i + 1}: ${pattern.name} → ${mask(value)}`);
          }
        }
      }
    }
  }

  if (findings.length) {
    console.error(`Secret scan FAILED — ${findings.length} finding(s):`);
    for (const finding of findings) console.error(`  ${finding}`);
    process.exit(1);
  }
  console.log(`Secret scan passed for ${files.length} tracked files.`);
}

scan();
