// Finds values the app's code assigns to names it never declared, e.g. `export default Back = () => ...`
// or `x = 5` without `let`/`const`/`var`. Older tooling let these slide (they silently became globals);
// since SDK 58 every file runs in strict mode, where each one is a crash ("Property 'Back' doesn't
// exist"). Also lists names that are READ without being declared anywhere, which crash wherever that
// line runs (in the live app too). Added 2026-11-28, see docs/SDK_UPGRADE_LOG.md, step 2.5.
// usage (from the frontend folder): node compat/check-undeclared.cjs
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const parser = require(require.resolve('@babel/parser', { paths: [root] }));
const traverse = require(require.resolve('@babel/traverse', { paths: [root] })).default;

const folders = ['app', 'SCREENS', 'components', 'Global', 'hooks', 'styles', 'constants', 'compat', 'assets'];
const files = [];
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '__tests__') walk(full); }
    else if (/\.(js|jsx|ts|tsx)$/.test(e.name) && !/\.d\.ts$/.test(e.name) && !/\.cjs$/.test(e.name)) files.push(full);
  }
})(root);
const roots = files.filter((f) => folders.some((d) => path.relative(root, f).split(path.sep)[0] === d) || ['index.js', 'config.js'].includes(path.relative(root, f)));

// Names that legitimately exist as globals in React Native / Hermes / the app's runtime.
const knownGlobals = new Set(Object.getOwnPropertyNames(globalThis).concat([
  '__DEV__', 'global', 'globalThis', 'window', 'process', 'require', 'module', 'exports', 'console', 'alert', 'fetch', 'FormData',
  'Headers', 'Request', 'Response', 'XMLHttpRequest', 'WebSocket', 'Blob', 'FileReader', 'URL', 'URLSearchParams', 'AbortController',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'requestAnimationFrame',
  'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'queueMicrotask', 'navigator', 'performance', 'HermesInternal',
  'ErrorUtils', 'React', 'JSX', 'jest', 'expect', 'it', 'describe', 'test', 'beforeEach', 'afterEach', 'undefined', 'NaN', 'Infinity',
  'arguments', 'NodeJS',
]));

const writes = [];
const reads = new Map();
let parseErrors = 0;
for (const file of roots) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  let ast;
  try {
    ast = parser.parse(fs.readFileSync(file, 'utf8'), { sourceType: 'module', plugins: ['jsx', 'typescript'], errorRecovery: true });
  } catch (e) { parseErrors++; console.log(`could not read ${rel}: ${e.message}`); continue; }
  traverse(ast, {
    AssignmentExpression(p) {
      const left = p.node.left;
      if (left.type === 'Identifier' && !p.scope.hasBinding(left.name, true) && !knownGlobals.has(left.name)) {
        writes.push(`${rel}:${left.loc.start.line}  ${left.name} = ...`);
      }
    },
    UpdateExpression(p) {
      const a = p.node.argument;
      if (a.type === 'Identifier' && !p.scope.hasBinding(a.name, true) && !knownGlobals.has(a.name)) {
        writes.push(`${rel}:${a.loc.start.line}  ${a.name}++/--`);
      }
    },
    ReferencedIdentifier(p) {
      const n = p.node.name;
      if (p.parentPath.isJSXAttribute() || p.isJSXIdentifier() && /^[a-z]/.test(n)) return; // <view>, attribute names
      if (p.scope.hasBinding(n, true) || knownGlobals.has(n)) return;
      if (p.parentPath.isAssignmentExpression({ left: p.node })) return; // counted as a write
      if (p.parentPath.isUnaryExpression({ operator: 'typeof' })) return; // typeof x is safe
      if (p.parentPath.isTSTypeReference && (p.parentPath.isTSTypeReference() || p.parentPath.isTSQualifiedName())) return;
      if (!reads.has(n)) reads.set(n, []);
      reads.get(n).push(`${rel}:${p.node.loc.start.line}`);
    },
  });
}

console.log(`files checked: ${roots.length}${parseErrors ? `, unreadable: ${parseErrors}` : ''}`);
console.log(`\n=== assignments to undeclared names (crash on SDK 58 when that line runs): ${writes.length} ===`);
for (const w of writes) console.log('  ' + w);
console.log(`\n=== names read but never declared (crash when that line runs, also in the live app): ${reads.size} ===`);
for (const [n, where] of [...reads].sort()) console.log(`  ${n}: ${where.slice(0, 4).join(', ')}${where.length > 4 ? ` (+${where.length - 4} more)` : ''}`);
process.exit(writes.length ? 1 : 0);
