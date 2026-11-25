import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = p => fs.readFileSync(path.join(root, p));
export const json = p => JSON.parse(read(p));
export const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
export const baseline = json('docs/history/baseline-inventory.json');
export const migration = json('docs/history/migration-map.json');
// Immutable commits remain available in a main-only clone; local branch/tag names do not.
export const sourceBaseline = 'f2e7aa8720b8b852389871f82fe99c71f6b87509';
export const structureBaseline = '50932101d900b0bb5c3aabb1b54523edda79fb86';
export function original(p) {
  return execFileSync('git', ['-c', `safe.directory=${root.replaceAll('\\', '/')}`,
    'show', `${sourceBaseline}:${p}`], { cwd: root, maxBuffer: 5 * 1024 * 1024 });
}
export function loadData() {
  const context = vm.createContext({ window: {}, console });
  for (const p of ['content.js', 'saints.js', 'saints_additional.js', 'saints_bulk.js',
    'saints_rubrics.js', 'events.js', 'recordings.js']) {
    vm.runInContext(read(migration.mapping[p]).toString('utf8'), context, { filename: p });
  }
  return context.window;
}
export function loadCalendarPresentation(context) {
  vm.runInContext(read('assets/js/data/calendar/saints-editorial.js').toString('utf8'), context);
  return context.window.SAINTS_CALENDAR_EDITORIAL;
}
export function files(dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (['.git', '.local-test', 'node_modules'].includes(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : [path.relative(root, p).replaceAll('\\', '/')];
  });
}
