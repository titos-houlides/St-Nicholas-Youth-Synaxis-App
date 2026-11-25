import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { root, structureBaseline } from './helpers.mjs';
import { baseline, migration, read, sha256, original, loadData } from './helpers.mjs';

test('all original files survive; Phase 1 snapshots and untouched files preserve baseline bytes', () => {
  assert.equal(baseline.files.length, 49);
  assert.equal(Object.keys(migration.mapping).length, baseline.files.length);
  for (const file of baseline.files) {
    const destination = migration.mapping[file.path];
    const source = original(file.path);
    assert.equal(sha256(source), file.sha256, `baseline Git bytes: ${file.path}`);
    assert.equal(source.length, file.bytes);
    const edits = migration.referenceEdits[destination] || [];
    let expected = source;
    if (edits.length) {
      let text = source.toString('utf8');
      for (const [from, to] of edits) {
        assert.ok(text.includes(from), `replacement exists: ${destination}`);
        text = text.replaceAll(from, to);
      }
      expected = Buffer.from(text, 'utf8');
    }
    // The Saints feature intentionally changes these two presentation files.
    // Validate their Phase 1 snapshot here; compact-saints.test.mjs separately
    // enforces the permitted feature boundaries against that snapshot.
    // The only admin integration change supplies its existing public client to the counter.
    if(destination==='assets/js/admin/admin.js'){
      assert.deepEqual(Buffer.from(read(destination).toString().replace(' window.SynaxisRecordingViews?.configure({client:sb,url:API,key:KEY});\n','')),expected);
      continue;
    }
    const actual = ['assets/js/app.js', 'assets/css/style.css', 'index.html', 'sw.js'].includes(destination)
      ? execFileSync('git', ['-c', `safe.directory=${root.replaceAll('\\', '/')}`, 'show',
        `${structureBaseline}:${destination}`], { cwd: root, maxBuffer: 5 * 1024 * 1024 })
      : read(destination);
    assert.deepEqual(actual, expected, `preserved Phase 1 file: ${destination}`);
  }
});

test('every loaded prayer, calendar, event, recording and metadata value matches baseline', () => {
  const data = loadData();
  assert.deepEqual(Object.keys(data).sort(), Object.keys(baseline.loadedData).sort());
  for (const [key, expected] of Object.entries(baseline.loadedData)) {
    assert.equal(sha256(JSON.stringify(data[key])), expected, key);
  }
  assert.equal(Object.keys(data.SAINTS_CALENDAR).length, 366);
  assert.equal(data.PRAYER_DATA.small.length, 19);
  assert.equal(data.PRAYER_DATA.prayers.length, 15);
  assert.equal(data.PRAYER_DATA.akathist.length, 30);
});
