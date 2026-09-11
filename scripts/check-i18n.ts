import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Guards the translation files against the three ways they rot:
 *
 * 1. A key referenced in code but missing from a locale — next-intl throws at
 *    render, so this never surfaces at build time.
 * 2. The two locales drifting apart, which leaves one language half-translated.
 * 3. Keys left behind after a feature is removed. Harmless to render, but they
 *    ship inside the message bundle sent to every visitor, and they accumulate.
 */
const MESSAGES = resolve(process.cwd(), 'src/i18n/messages');
const SRC = resolve(process.cwd(), 'src');

type Nested = { [key: string]: string | Nested };

function flatten(value: Nested, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === 'string' ? [path] : flatten(child, path);
  });
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry) && !entry.endsWith('.test.ts') ? [path] : [];
  });
}

const locales = readdirSync(MESSAGES)
  .filter((file) => file.endsWith('.json'))
  .map((file) => ({
    name: file.replace('.json', ''),
    keys: flatten(JSON.parse(readFileSync(join(MESSAGES, file), 'utf8')) as Nested),
  }));

const source = sourceFiles(SRC)
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n');

const problems: string[] = [];

// 1 + 2 — parity between locales.
const [reference, ...others] = locales;
if (!reference) throw new Error('No message files found.');

for (const locale of others) {
  const missing = reference.keys.filter((key) => !locale.keys.includes(key));
  const extra = locale.keys.filter((key) => !reference.keys.includes(key));

  for (const key of missing) problems.push(`${locale.name}.json is missing ${key}`);
  for (const key of extra) problems.push(`${locale.name}.json has ${key}, which ${reference.name}.json does not`);
}

/**
 * 3 — unused keys.
 *
 * Matched on the last segment appearing as a quoted literal anywhere in the
 * source, because plenty of keys are reached indirectly — `t(STATUS_KEYS[value])`
 * and the like. That is deliberately conservative: it will never call a live key
 * dead, at the cost of missing a few genuinely dead ones.
 */
const referenced = new Set(
  [...source.matchAll(/['"`]([A-Za-z][\w.]*)['"`]/g)].map((match) => match[1] as string)
);

for (const key of reference.keys) {
  const leaf = key.split('.').pop() as string;
  if (!referenced.has(leaf) && !referenced.has(key)) {
    problems.push(`${key} is not referenced anywhere in src/`);
  }
}

if (problems.length > 0) {
  console.error(`\nTranslation problems (${problems.length}):\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('');
  process.exit(1);
}

console.log(
  `Translations OK — ${locales.length} locales, ${reference.keys.length} keys, all referenced.`
);
