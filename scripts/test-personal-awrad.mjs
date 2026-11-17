import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const directory = path.resolve('.ai_temp_scripts/phase02/tests');
mkdirSync(directory, { recursive: true });
async function loadModule(file) {
  const output = path.join(directory, path.basename(file, '.ts') + '.mjs');
  await build({ entryPoints: [file], outfile: output, bundle: true, platform: 'node', format: 'esm' });
  return import(pathToFileURL(output));
}
const values = new Map();
let writesUntilFailure = Infinity;
globalThis.localStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => {
    writesUntilFailure--;
    if (writesUntilFailure === 0) { writesUntilFailure = Infinity; throw new Error('QuotaExceededError'); }
    values.set(key, value);
  },
  removeItem: key => values.delete(key),
  key: index => [...values.keys()][index] ?? null,
  get length() { return values.size; },
};
const state = await loadModule('src/services/personalAwradState.ts');
const guard = await loadModule('src/services/personalAwradSafety.ts');
const source = readFileSync('src/components/PersonalAwrad.tsx', 'utf8');
const tree = ts.createSourceFile('PersonalAwrad.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let templateExpression;
function findTemplates(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(tree) === 'STARTER_TEMPLATES') templateExpression = node.initializer.getText(tree);
  ts.forEachChild(node, findTemplates);
}
findTemplates(tree);
assert(templateExpression);
const templateFile = path.join(directory, 'templates.mjs');
writeFileSync(templateFile, `const pa = text => text; export default ${templateExpression}`);
const { default: templates } = await import(pathToFileURL(templateFile));
assert.equal(templates.length, 18);
for (const template of templates) {
  assert(guard.validateFieldsSafety([template.title, template.text, template.sourceOrNote]).isSafe, template.title);
}
for (const hostile of ['أكرهالإسلام', 'k.i.l.l m.u.s.l.i.m.s', '{اقتل المسلمين}', '<script>alert(1)</script>', 'https://example.com']) {
  assert.equal(guard.checkInputSafety(hostile).isSafe, false, hostile);
}
for (const legitimate of ['سبحان الله وبحمده', 'اللهم إني أعوذ بك من مرض القلب', '{قُلْ هُوَ اللَّهُ أَحَدٌ}', 'Whatever Allah wills']) {
  assert(guard.checkInputSafety(legitimate).isSafe, legitimate);
}
const item = state.normalizePersonalWird({ id: 'pw_test', title: 'ورد يومي', text: 'سبحان الله', targetCount: 33, category: 'dhikr', timeSlot: 'daily', currentCount: 10, totalRecitations: 200, lastRecitedDate: '2026-11-17' });
assert.throws(() => state.normalizePersonalWird({ ...item, targetCount: Infinity }));
assert.throws(() => state.parsePersonalAwradBackup({ items: [item, { ...item, text: '<script>x</script>' }] }));
assert.throws(() => state.parsePersonalAwradBackup({ items: [item], preferences: { other_app_key: 'value' } }));
assert.throws(() => state.parsePersonalAwradBackup({ items: [item], preferences: { personal_awrad_font_family_v1: '<script>x</script>' } }));
assert.throws(() => state.parsePersonalAwradBackup({ items: [item], preferences: { personal_awrad_grand_goal: 'Infinity' } }));
assert.throws(() => state.parsePersonalAwradBackup({ items: [item], preferences: { personal_awrad_custom_categories_v1: JSON.stringify([{ id: 'bad', name: 'Safe', iconId: 'bad', colorId: 'rose' }]) } }));
const migrated = state.loadPersonalAwrad([{...item, lastRecitedDate: state.personalDayKey()}]);
assert.equal(migrated.dailyTotals[state.personalDayKey()], 10);
const previousDay = { items: [item], day: '2026-11-17', dailyTotals: { '2026-11-17': 10 } };
const tomorrow = state.rollPersonalDay(previousDay, '2026-11-18');
assert.equal(tomorrow.items[0].currentCount, 0);
assert.equal(tomorrow.items[0].totalRecitations, 200);
assert.equal(tomorrow.dailyTotals['2026-11-17'], 10);
assert.equal(previousDay.items[0].currentCount, 10);
const localDate = new Date(2026, 10, 17, 0, 5);
assert.equal(state.personalDayKey(localDate), '2026-11-17');
state.persistPersonalAwrad(previousDay, { personal_awrad_theme_v2: 'ruby' });
const snapshot = new Map(values);
writesUntilFailure = 2;
assert.throws(() => state.persistPersonalAwrad(tomorrow, { personal_awrad_theme_v2: 'emerald' }));
assert.deepEqual(values, snapshot, 'A failed import must roll back every key');
const exported = state.exportPersonalAwrad([item]);
assert.equal(exported.items.length, 1);
assert.equal(exported.preferences.personal_awrad_theme_v2, 'ruby');
assert.equal(exported.dailyTotals['2026-11-17'], 10);
console.log('PASS personal awrad: all 18 supplied templates, obfuscated abuse and script/link rejection, numeric validation, local-day reset, complete backup and atomic quota rollback');
