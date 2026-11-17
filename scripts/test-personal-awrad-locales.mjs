import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const keys = JSON.parse(fs.readFileSync('src/i18n/personalAwradTextKeys.json', 'utf8'));
const arabic = JSON.parse(fs.readFileSync('src/i18n/locales/ar.json', 'utf8'));
const required = Object.keys(arabic).filter(key => key.startsWith('pa_'));
const variables = text => [...text.matchAll(/\{\{(\w+)\}\}/g)].map(match => match[1]).sort();
for (const locale of ['ar','en','fr','ur','id','tr','bn','ms','de','es','ru','hi']) {
  const translations = JSON.parse(fs.readFileSync(`src/i18n/locales/${locale}.json`, 'utf8'));
  for (const key of required) {
    assert.equal(typeof translations[key], 'string', `${locale}: ${key}`);
    assert(translations[key].trim(), `${locale}: empty ${key}`);
    assert.deepEqual(variables(translations[key]), variables(arabic[key]), `${locale}: variables ${key}`);
    assert(!translations[key].includes('\ufffd'), `${locale}: invalid Unicode ${key}`);
  }
}
for (const filename of ['src/components/PersonalAwrad.tsx','src/services/personalAwradSafety.ts']) {
  const tree = ts.createSourceFile(filename, fs.readFileSync(filename,'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function scan(node) {
    if (ts.isCallExpression(node) && node.expression.getText(tree)==='pa' && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      assert(keys[node.arguments[0].text], `Unregistered UI text: ${node.arguments[0].text}`);
    }
    ts.forEachChild(node, scan);
  }
  scan(tree);
}
console.log(`PASS personal awrad locales: ${required.length} UI keys across all 12 languages, matching placeholders and registered UI literals`);
