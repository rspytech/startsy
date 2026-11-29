// Logic test for compat/interactionManager.js, run in plain Node with a stand-in for react-native.
// usage (from the frontend folder): node compat/check-interaction-manager.cjs
const fs = require('fs');
const path = require('path');
const Module = require('module');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const ts = require(path.join(root, 'node_modules', 'typescript'));

let failures = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `   got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`}`);
}

function load(reactNative) {
  const file = path.join(root, 'compat', 'interactionManager.js');
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, allowJs: true, esModuleInterop: true },
    fileName: file,
  }).outputText;
  const m = new Module(file);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  const realRequire = m.require.bind(m);
  m.require = (id) => (id === 'react-native' ? reactNative : realRequire(id));
  m._compile(js, file);
}

(async () => {
  // Development build of React Native 0.88: reading InteractionManager throws.
  const devRN = {};
  Object.defineProperty(devRN, 'InteractionManager', { configurable: true, get() { throw new Error('InteractionManager has been removed from react-native core.'); } });
  load(devRN);
  let im;
  try { im = devRN.InteractionManager; } catch (e) { im = null; }
  check('development build: reading it no longer throws', typeof im?.runAfterInteractions, 'function');

  // Release build of React Native 0.88: the property is simply missing.
  const prodRN = {};
  load(prodRN);
  check('release build: added', typeof prodRN.InteractionManager?.runAfterInteractions, 'function');

  // An older React Native that still has it: left alone.
  const original = { runAfterInteractions: () => 'original' };
  const oldRN = { InteractionManager: original };
  load(oldRN);
  check('existing one is left alone', oldRN.InteractionManager === original, true);

  const IM = prodRN.InteractionManager;
  const order = [];
  IM.runAfterInteractions(() => order.push('task'));
  order.push('after call');
  await new Promise((r) => setTimeout(r, 5));
  check('task runs later, not during the call (like before)', order, ['after call', 'task']);

  const result = await IM.runAfterInteractions(() => 42);
  check('then() gets the result', result, 42);
  check('{ run } task form', await IM.runAfterInteractions({ run: () => 'ran' }), 'ran');
  check('{ gen } task form (returns a promise)', await IM.runAfterInteractions({ gen: () => Promise.resolve('gen') }), 'gen');
  check('no task', await IM.runAfterInteractions(), undefined);

  let ran = false;
  const handle = IM.runAfterInteractions(() => { ran = true; });
  handle.cancel();
  await new Promise((r) => setTimeout(r, 5));
  check('cancel() stops the task', ran, false);

  let caught = null;
  await IM.runAfterInteractions(() => { throw new Error('boom'); }).then(() => {}, (e) => { caught = e.message; });
  check('an error in the task rejects instead of crashing', caught, 'boom');
  check('handle functions exist', [typeof IM.createInteractionHandle, typeof IM.clearInteractionHandle, typeof IM.addListener().remove], ['function', 'function', 'function']);

  console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
  process.exit(failures === 0 ? 0 : 1);
})();
