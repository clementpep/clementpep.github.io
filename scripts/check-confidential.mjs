/**
 * Publication gate.
 *
 * The source material for this site is an internal knowledge base that also
 * contains tenant identifiers, resource names, vendor quotes, colleague names
 * and open security findings. None of that belongs on a public page, and
 * "I was careful" is not a control. This script is the control: it reads the
 * built output and fails the build on any match.
 *
 * Adding a pattern is cheap. Removing one requires a reason.
 */

import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, relative, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(root, process.argv[2] ?? 'dist');

const SCANNED = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.txt', '.xml', '.webmanifest']);

/** Each rule is [label, pattern]. Patterns are matched case-insensitively. */
const RULES = [
  ['Azure tenant or any GUID', /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/],
  ['Private network range', /\b10\.\d{1,3}\.\d{1,3}\.\d{1,3}\s*\/\s*\d{1,2}\b/],
  ['Azure resource name', /\b(?:cae-apps|psql-apps|sql-pim|sql-snetor|func-travel-reports|ca-twenty-server|ai-hub-dev|rg-twenty|cae-[a-z]+-dev)\b/],
  ['Internal hostname or mailbox', /\b(?:litellm|ai-hub|pim)\.snetor\.com\b|\btravel-report@snetor\.com\b/],
  ['Non-public client or entity', /\b(?:alstom|casalla|ozyance|egyplast|applium|snfr|snov)\b/],
  ['Evaluated vendor under NDA', /\b(?:akeneo|inriver|pimcore|neoledge|specialchem|datasolution|ionicpim|varonis|gentour|italonic)\b/],
  ['Colleague name', /\b(?:leygue|aubourg|illouz|guillermain|lagache|peponnet\s+angela|abdelkader|erdem)\b/],
  ['Security finding reference', /\bCVE-\d{4}-\d{4,7}\b/],
  ['Credential-shaped string', /\b(?:gh[posu]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|FOOTBALLDATA_TOKEN)\b/],
  ['Internal file path', /\b[A-Z]:\\\\?(?:Users|LATAM)\b|\bOneDrive - SNETOR\b/],
];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (SCANNED.has(extname(entry.name))) yield full;
  }
}

// The four general client marks are public in the Wavestone header only.
// Keep the original NDA scan everywhere else, including all case studies.
function scanText(path, text) {
  if (!/^(?:(?:es|fr)\/)?index\.html$/.test(path)) return text;
  return text.replace(
    /<section [^>]*id="track-record"[^>]*>[^]*?<\/header>/,
    (header) => header.replace(
      /(<div class="client-marks" role="group" aria-label="[^"]+">\s*)<img src="\/logos\/alstom\.svg" alt="Alstom" width="141" height="28">/,
      '$1',
    ),
  );
}

const findings = [];

for await (const file of walk(target)) {
  const text = await readFile(file, 'utf8');
  const lines = scanText(relative(target, file).split('\\').join('/'), text).split(/\r?\n/);

  for (const [label, pattern] of RULES) {
    const rx = new RegExp(pattern.source, 'gi');
    lines.forEach((line, index) => {
      for (const match of line.matchAll(rx)) {
        findings.push({
          file: relative(root, file),
          line: index + 1,
          label,
          excerpt: match[0].slice(0, 80),
        });
      }
    });
  }
}

if (findings.length) {
  console.error(`\nConfidentiality gate FAILED — ${findings.length} match(es):\n`);
  for (const f of findings) {
    console.error(`  ${f.file}:${f.line}  ${f.label}  →  ${f.excerpt}`);
  }
  console.error('\nRemove the content or justify and amend scripts/check-confidential.mjs.\n');
  process.exit(1);
}

console.log(`confidentiality gate: clean (${RULES.length} rules over ${relative(root, target)})`);
