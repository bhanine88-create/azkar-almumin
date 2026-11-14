import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.ai_temp_scripts', 'random-dhikr-jvm');
mkdirSync(out, { recursive: true });
const javaTool = name => process.env.JAVA_HOME
  ? path.join(process.env.JAVA_HOME, 'bin', `${name}${process.platform === 'win32' ? '.exe' : ''}`)
  : name;
execFileSync(javaTool('javac'), ['-d', out,
  path.join(root, 'android/app/src/main/java/com/azkaralmumin/app/RandomDhikrRecurrence.java'),
  path.join(root, 'scripts/tests/RandomDhikrRecurrenceTest.java'),
], { stdio: 'inherit' });
const fixtures = Array.from({ length: 100 }, (_, i) => {
  const at = Date.UTC(2026, 10, 14) + i * 1234567;
  const text = ['a', 'b', 'c'][(Math.imul(Math.floor(at / 60000), 0x9E3779B1) >>> 0) % 3];
  return `${at}:${text}`;
});
execFileSync(javaTool('java'), ['-cp', out, 'com.azkaralmumin.app.RandomDhikrRecurrenceTest', ...fixtures], { stdio: 'inherit' });
