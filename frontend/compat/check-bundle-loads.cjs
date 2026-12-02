// Load check: runs the app's development bundle in Node with stand-ins for everything phone-side, and
// reports JavaScript errors that happen while files load (the red "Uncaught Error" screen on a phone).
// Added 2026-11-28 after such an error reached the phone (see docs/SDK_UPGRADE_LOG.md, step 2.4).
// How to use (inside frontend/, with the Expo server running on port 8081):
//   curl -s -H "expo-platform: android" http://127.0.0.1:8081/ > dist/manifest.json
//   then download the manifest's launchAsset.url (with the host replaced by 127.0.0.1) to dist/bundle.js
//   node compat/check-bundle-loads.cjs dist/bundle.js
// "start-up ran: yes, no error" and no listed modules = pass. It checks loading only, not screens or taps.
const fs = require('fs');
const vm = require('vm');

const code = fs.readFileSync(process.argv[2], 'utf8');

// A stand-in that can be called, constructed, read and iterated, at any depth.
function makeStub(name) {
  const fn = function () {};
  const cache = new Map();
  return new Proxy(fn, {
    get(t, prop) {
      if (prop === Symbol.toPrimitive) return (hint) => (hint === 'number' ? 1 : '{}');
      if (prop === 'then') return undefined; // not a promise
      if (prop === Symbol.iterator) return function* () {};
      if (prop === 'toString' || prop === 'valueOf') return () => (prop === 'valueOf' ? 1 : '{}');
      if (prop === '__esModule') return false;
      if (typeof prop === 'symbol') return undefined;
      if (!cache.has(prop)) cache.set(prop, makeStub(`${name}.${String(prop)}`));
      return cache.get(prop);
    },
    apply() { return makeStub(`${name}()`); },
    construct() { return makeStub(`new ${name}`); },
    has() { return true; },
  });
}

const sandbox = {
  console: { log() {}, info() {}, warn() {}, error() {}, debug() {}, trace() {}, group() {}, groupEnd() {}, groupCollapsed() {}, time() {}, timeEnd() {}, assert() {}, table() {} },
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, setImmediate: () => 0, clearImmediate() {},
  requestAnimationFrame: () => 0, cancelAnimationFrame() {}, requestIdleCallback: () => 0, cancelIdleCallback() {}, queueMicrotask() {},
  performance: { now: () => 0, mark() {}, measure() {} },
  Promise, Symbol, Object, Array, Map, Set, WeakMap, WeakSet, WeakRef, FinalizationRegistry, Proxy, Reflect, JSON, Math, Date, RegExp, Error, TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError, AggregateError,
  Number, String, Boolean, BigInt, ArrayBuffer, SharedArrayBuffer, DataView, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, Uint8ClampedArray, BigInt64Array, BigUint64Array,
  TextEncoder, TextDecoder, URL, URLSearchParams, AbortController, AbortSignal, Event, EventTarget, structuredClone, atob, btoa, escape, unescape, encodeURIComponent, decodeURIComponent, encodeURI, decodeURI, parseInt, parseFloat, isNaN, isFinite, Intl, Atomics, globalThis: undefined,
  __DEV__: true, __METRO_GLOBAL_PREFIX__: '', __BUNDLE_START_TIME__: 0, process: { env: { NODE_ENV: 'development', EXPO_OS: 'android' } },
  nativeModuleProxy: makeStub('nativeModuleProxy'),
  __turboModuleProxy: (name) => makeStub(`TurboModule:${name}`),
  nativeFabricUIManager: makeStub('nativeFabricUIManager'), __reanimatedModuleProxy: makeStub('__reanimatedModuleProxy'), __workletsModuleProxy: makeStub('__workletsModuleProxy'),
  RN$Bridgeless: true, RN$registerCallableModule() {}, RN$isRuntimeReady: () => true,
  HermesInternal: makeStub('HermesInternal'),
  expo: makeStub('expo'), ExpoModules: makeStub('ExpoModules'),
  __fbBatchedBridgeConfig: undefined,
  _WORKLET: false, __reanimatedLoggerConfig: undefined,
  navigator: { product: 'ReactNative', userAgent: 'node' },
  location: undefined, document: undefined, window: undefined,
  fetch: () => new Promise(() => {}), Headers: class {}, Request: class {}, Response: class {}, FormData: class { append() {} }, Blob: class {}, FileReader: class {}, XMLHttpRequest: class { open() {} send() {} setRequestHeader() {} }, WebSocket: class {},
  alert() {},
};
sandbox.global = sandbox;
sandbox.globalThis = sandbox;
sandbox.window = sandbox;
// Phone-side global functions React Native expects (component registry, timers, tracing...): any
// global the sandbox does not define answers with a stand-in instead of "is not defined".
const NOT_GLOBAL = ['jest', 'expect', 'describe', 'document', 'location', '__REMOTEDEV__', '__REACT_DEVTOOLS_GLOBAL_HOOK__', 'nativeCallSyncHook'];
// Phone-side globals React Native expects (component registry, timers, tracing...) answer with a
// stand-in. Only names that look phone-side do (leading underscore, RN$..., native...); any other
// unknown name is a real "doesn't exist" error, exactly as on the phone (e.g. an undeclared `Back`).
const looksPhoneSide = (p) => /^_|$|^native|^Native|^RN|^Expo|^expo|^Hermes|^React|^__/.test(p) && !NOT_GLOBAL.includes(p) && !/^_(REANIMATED|WORKLETS)/.test(p);
const unknownGlobalsSeen = new Set();
Object.setPrototypeOf(sandbox, new Proxy({}, {
  has: (t, p) => { if (typeof p !== 'string') return false; if (looksPhoneSide(p)) return true; unknownGlobalsSeen.add(p); return false; },
  get: (t, p) => (typeof p === 'string' && looksPhoneSide(p) ? makeStub(`global.${p}`) : undefined),
}));
const problems = [];
let currentPhase = 'start-up (the path the phone runs first)';
// Metro's loader does not throw load errors in development: it hands them to ErrorUtils (the red
// screen on the phone). Catch them there.
let errorUtils;
Object.defineProperty(sandbox, 'ErrorUtils', {
  configurable: true,
  get() { return errorUtils; },
  set(v) {
    errorUtils = v;
    if (v && !v.__wrapped) {
      const record = (e) => problems.push({ where: currentPhase, error: e });
      v.reportFatalError = record;
      v.reportError = record;
      const origSet = v.setGlobalHandler && v.setGlobalHandler.bind(v);
      v.setGlobalHandler = () => {}; // keep our recorder
      v.getGlobalHandler = () => record;
      v.__wrapped = true;
    }
  },
});
const initialGlobals = new Set(Object.getOwnPropertyNames(sandbox));
const context = vm.createContext(sandbox);

try {
  // Run the bundle's module definitions and start-up (everything up to and including __r(entry)).
  vm.runInContext(code, context, { filename: 'bundle.js', timeout: 60000 });
} catch (e) {
  problems.push({ where: 'start-up (the path the phone runs first)', error: e });
}

// Then load every module once, so lazily loaded screens are covered too.
const modules = sandbox.__r && sandbox.__r.getModules ? sandbox.__r.getModules() : null;
let loaded = 0, failed = 0;
if (modules) {
  for (const [id, mod] of modules) {
    if (mod.isInitialized) continue;
    currentPhase = `module ${id} ${mod.verboseName || ''}`;
    const before = problems.length;
    try { sandbox.__r(id); } catch (e) { problems.push({ where: currentPhase, error: e }); }
    if (problems.length > before) failed++; else loaded++;
  }
}

// Keep only problems inside our code or third-party JavaScript (the stand-ins cannot reproduce native ones).
const isStubNoise = (p) => /\[stub |Global function is not registered|\[Reanimated\]|\[Worklets\]|defineProperty called on non-object|reactDevToolsHook|TurboModuleRegistry|could not be found|Invariant Violation: .*(native|TurboModule|requireNativeComponent)/i.test(String(p.error && p.error.message));
const interesting = problems.filter((p) => !isStubNoise(p));
const startupAll = problems.filter((p) => p.where.startsWith('start-up'));
console.log(`start-up errors (all, incl. stand-in noise): ${startupAll.length}`);
for (const p of startupAll.slice(0, 3)) console.log(`   ${String(p.error && p.error.message).slice(0, 200)}`);
console.log(`start-up ran: ${interesting.every((p) => !p.where.startsWith('start-up')) ? 'yes, no error' : 'NO (see below)'}  (errors caught in total: ${problems.length}, of which only caused by the stand-ins: ${problems.length - interesting.length})`);
console.log(`modules loaded afterwards: ${loaded}, failed: ${failed}${modules ? '' : ' (module list unavailable)'}`);
if (process.env.NOISE) { const c = {}; for (const p of problems) { const m = String(p.error && p.error.message).replace(/d+/g, "N").slice(0, 120); c[m] = (c[m] || 0) + 1; } Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([m, n]) => console.log(n + "  " + m)); }
console.log(`unknown names asked for (fine when only checked with typeof): ${[...unknownGlobalsSeen].sort().join(', ') || 'none'}`);
// Node runs strict-mode code inside a sandbox more leniently than the phone: assigning to an undeclared
// name quietly creates a global instead of failing. So list the globals that appeared and flag the ones
// that are not set up by React Native, Expo or the libraries on purpose.
const createdByRuntime = /^(__|_|\$|RN\$|original|nativ|Native|Hermes|React|REACT_|Expo|expo|ErrorUtils|regeneratorRuntime|Symbol|fetch|Headers|Request|Response|FormData|URL|AbortController|AbortSignal|Event|EventTarget|CustomEvent|DOMException|DOMRect|HTML|Node|Document|CharacterData|Text$|Element$|Mutation|Performance|TaskAttributionTiming|Blob|File|FileReader|WebSocket|XMLHttpRequest|structuredClone|TextEncoder|TextDecoder|Readable|Writable|Transform|ByteLengthQueuingStrategy|CountQueuingStrategy|performance|window|self|navigator|process|setTimeout|clearTimeout|setInterval|clearInterval|setImmediate|clearImmediate|requestAnimationFrame|cancelAnimationFrame|requestIdleCallback|cancelIdleCallback|queueMicrotask|console|alert|Promise|Map$|Set$|WeakMap|WeakSet|Proxy|Reflect|Intl|crypto|atob|btoa|module|exports|global|globalThis|IntersectionObserver|ResizeObserver|MessageChannel|MessagePort)/;
const newGlobals = Object.getOwnPropertyNames(sandbox).filter((n) => !initialGlobals.has(n) && !createdByRuntime.test(n));
console.log(`globals created by code that are not runtime set-up (likely undeclared assignments, which crash on the phone): ${newGlobals.join(", ") || "none"}`);
if (newGlobals.length) process.exitCode = 1;
const seen = new Set();
for (const p of interesting) {
  const msg = `${p.error && p.error.name}: ${p.error && p.error.message}`.slice(0, 300);
  const key = msg + p.where.replace(/module \d+ /, '');
  if (seen.has(key)) continue;
  seen.add(key);
  const frame = String(p.error && p.error.stack || '').split('\n').slice(1, 3).map((s) => s.trim()).join(' | ');
  console.log(`\n- ${p.where}\n  ${msg}\n  at ${frame.slice(0, 300)}`);
}
