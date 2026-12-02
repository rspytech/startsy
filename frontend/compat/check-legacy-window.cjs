// Logic test for frontend/compat/legacyWindow.js, run in plain Node with stand-ins for the phone.
// It cannot show how Android really behaves; it only proves the file does what it says:
// the right strip heights, colours and window height for the numbers Android would report.
// usage (from the frontend folder): node compat/check-legacy-window.cjs
const fs = require('fs');
const path = require('path');
const Module = require('module');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const nm = (p) => path.join(root, 'node_modules', p);
const ts = require(nm('typescript'));
const React = require(nm('react'));
const TestRenderer = require(nm('react-test-renderer'));
const { act } = React;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let failures = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `   got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`}`);
}

// Load a fresh copy of the compat file against a pretend phone.
function loadCompat({ os = 'android', screenHeight, windowHeight, initialBottom, liveInsets }) {
  const keyboardListeners = { keyboardDidShow: new Set(), keyboardDidHide: new Set() };
  const nativeColorCalls = [];
  class StatusBar extends React.Component {
    static setBackgroundColor(color) { nativeColorCalls.push(color); }
    static setBarStyle() {}
    render() { return null; }
  }
  const dims = {
    window: { width: 360, height: windowHeight, scale: 3, fontScale: 1 },
    screen: { width: 360, height: screenHeight, scale: 3, fontScale: 1 },
  };
  class Dimensions { static get(dim) { return dims[dim]; } }
  const namedColors = new Set(['red', 'black', 'white', 'transparent']);
  const reactNative = {
    Platform: { OS: os },
    StatusBar,
    Dimensions,
    Keyboard: {
      addListener(name, fn) { keyboardListeners[name].add(fn); return { remove: () => keyboardListeners[name].delete(fn) }; },
    },
    StyleSheet: { create: (s) => s },
    View: 'View',
    processColor: (c) => (typeof c === 'number' ? c : typeof c === 'string' && (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c) || namedColors.has(c)) ? 1 : null),
  };
  const safeArea = {
    initialWindowMetrics: initialBottom === undefined ? null : { insets: { top: 0, bottom: initialBottom, left: 0, right: 0 }, frame: {} },
    useSafeAreaInsets: () => liveInsets,
    SafeAreaProvider: 'SafeAreaProvider',
  };
  const file = path.join(root, 'compat', 'legacyWindow.js');
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020, allowJs: true, esModuleInterop: true },
    fileName: file,
  }).outputText;
  const m = new Module(file);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  const realRequire = m.require.bind(m);
  m.require = (id) => (id === 'react-native' ? reactNative : id === 'react-native-safe-area-context' ? safeArea : id === 'react' ? React : realRequire(id));
  m._compile(js, file);
  const fire = (name, payload) => [...keyboardListeners[name]].forEach((fn) => fn(payload));
  return { compat: m.exports, reactNative, fire, nativeColorCalls, keyboardListeners };
}

function describeTree(renderer) {
  const json = renderer.toJSON();
  if (!json || json.type !== 'View') return { raw: json };
  const [top, middle, bottom] = json.children;
  return {
    top: { height: top.props.style.height, color: top.props.style.backgroundColor },
    screens: { type: middle.type, flex: middle.props.style.flex, insideInsets: middle.props.initialMetrics.insets, insideFrame: middle.props.initialMetrics.frame },
    child: Array.isArray(middle.children) ? middle.children.map((c) => (typeof c === 'string' ? c : c.type)) : middle.children,
    bottom: { height: bottom.props.style.height, color: bottom.props.style.backgroundColor },
  };
}

// --- Scenario A: Android 15+ phone, 3-button navigation. Screen 800 tall, status bar 24, nav bar 48.
// Android reports window = full screen (800). The old value was 800 - 48 = 752.
{
  console.log('\nScenario A: Android 15+, edge-to-edge, window reported as the full screen');
  const { compat, reactNative, fire, nativeColorCalls } = loadCompat({ screenHeight: 800, windowHeight: 800, initialBottom: 48, liveInsets: { top: 24, bottom: 48, left: 0, right: 0 } });
  check('window height before any render (uses what Android already told us)', reactNative.Dimensions.get('window').height, 752);
  check('window width / scale untouched', [reactNative.Dimensions.get('window').width, reactNative.Dimensions.get('window').scale], [360, 3]);
  check('screen size untouched', reactNative.Dimensions.get('screen').height, 800);

  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement('App'))); });
  check('frame at rest', describeTree(renderer), { top: { height: 24, color: '#16181a' }, screens: { type: 'SafeAreaProvider', flex: 1, insideInsets: { top: 0, right: 0, bottom: 0, left: 0 }, insideFrame: { x: 0, y: 24, width: 360, height: 728 } }, child: ['App'], bottom: { height: 48, color: '#000000' } });

  act(() => { reactNative.StatusBar.setBackgroundColor('#1e1e1e'); });
  check('status strip follows StatusBar.setBackgroundColor', describeTree(renderer).top, { height: 24, color: '#1e1e1e' });
  act(() => { reactNative.StatusBar.setBackgroundColor(''); });
  check('an unreadable colour changes nothing (as before)', describeTree(renderer).top.color, '#1e1e1e');
  act(() => { reactNative.StatusBar.setBackgroundColor('#16181A'); });
  check('back to the usual colour', describeTree(renderer).top.color, '#16181A');
  check('the real (now ignored) Android call is not made', nativeColorCalls.length, 0);

  act(() => { fire('keyboardDidShow', { endCoordinates: { height: 280, screenY: 472 } }); });
  check('keyboard open: bottom space = nav bar + keyboard', describeTree(renderer).bottom.height, 328);
  act(() => { fire('keyboardDidHide', {}); });
  check('keyboard closed: back to the nav bar only', describeTree(renderer).bottom.height, 48);
  check('window height unchanged by the keyboard', reactNative.Dimensions.get('window').height, 752);
  act(() => { renderer.unmount(); });
}

// --- Scenario A2: Android 15+ where the bottom inset itself grows by the keyboard (seen on a Pixel 8a
// emulator, 2026-11-29: bottom 24 -> 336 with a 312 keyboard). The keyboard must be counted once.
{
  console.log('\nScenario A2: the bottom inset includes the keyboard');
  const liveInsets = { top: 24, bottom: 48, left: 0, right: 0 };
  const { compat, reactNative, fire } = loadCompat({ screenHeight: 800, windowHeight: 800, initialBottom: 48, liveInsets });
  let renderer;
  const App = () => React.createElement('App');
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement(App))); });
  act(() => { liveInsets.bottom = 328; fire('keyboardDidShow', { endCoordinates: { height: 280, screenY: 472 } }); });
  check('keyboard open, inset grown: bottom space = nav bar + keyboard, not twice', describeTree(renderer).bottom.height, 328);
  check('window height still ignores the keyboard', reactNative.Dimensions.get('window').height, 752);
  act(() => { fire('keyboardDidHide', {}); });
  check('in between (inset not shrunk yet): follows the inset', describeTree(renderer).bottom.height, 328);
  act(() => { liveInsets.bottom = 48; renderer.update(React.createElement(compat.LegacyWindowFrame, null, React.createElement(App))); });
  check('keyboard closed: nav bar only', describeTree(renderer).bottom.height, 48);
  act(() => { renderer.unmount(); });
}

// --- Scenario B: Android 14 or older, gesture navigation. Android still reports window = screen - nav bar.
{
  console.log('\nScenario B: Android 14 or older, window already reported without the nav bar');
  const { compat, reactNative } = loadCompat({ screenHeight: 800, windowHeight: 776, initialBottom: 24, liveInsets: { top: 30, bottom: 24, left: 0, right: 0 } });
  check('window height stays 776', reactNative.Dimensions.get('window').height, 776);
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement('App'))); });
  check('frame', describeTree(renderer), { top: { height: 30, color: '#16181a' }, screens: { type: 'SafeAreaProvider', flex: 1, insideInsets: { top: 0, right: 0, bottom: 0, left: 0 }, insideFrame: { x: 0, y: 30, width: 360, height: 746 } }, child: ['App'], bottom: { height: 24, color: '#000000' } });
  act(() => { renderer.unmount(); });
}

// --- Scenario C: cold start where Android has not reported the bars yet when the app file loads.
{
  console.log('\nScenario C: bar sizes unknown at start-up, known at first render');
  const { compat, reactNative } = loadCompat({ screenHeight: 800, windowHeight: 800, initialBottom: undefined, liveInsets: { top: 24, bottom: 48, left: 0, right: 0 } });
  check('before the first render: no guess possible, real value passed through', reactNative.Dimensions.get('window').height, 800);
  let heightSeenByScreens;
  const Screen = () => { heightSeenByScreens = reactNative.Dimensions.get('window').height; return null; };
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement(Screen))); });
  check('screens rendered inside the frame already see the old value', heightSeenByScreens, 752);
  act(() => { renderer.unmount(); });
}

// --- Scenario D: Android itself shrinks the app for the keyboard (should not happen on SDK 54+).
{
  console.log('\nScenario D: Android already shrank the app for the keyboard');
  const { compat, fire } = loadCompat({ screenHeight: 800, windowHeight: 752, initialBottom: 48, liveInsets: { top: 24, bottom: 48, left: 0, right: 0 } });
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement('App'))); });
  const frame = renderer.toJSON();
  act(() => { frame.props.onLayout({ nativeEvent: { layout: { height: 800 } } }); });
  act(() => { fire('keyboardDidShow', { endCoordinates: { height: 280 } }); });
  check('normal case: frame still full height, so the frame makes room', describeTree(renderer).bottom.height, 328);
  act(() => { renderer.toJSON().props.onLayout({ nativeEvent: { layout: { height: 472 } } }); });
  check('frame got shorter by itself: no second shrink', describeTree(renderer).bottom.height, 48);
  act(() => { renderer.unmount(); });
}

// --- Scenario F: keyboard position for the screens' keyboard helpers (KeyboardAvoidingView and
// react-native-keyboard-aware-scroll-view). Found on a Pixel 8a emulator, 2026-12-02: they count from
// the top of the screens' area, Android counts the keyboard from the top of the screen.
{
  console.log('\nScenario F: keyboard position counted from below the status bar strip');
  const { compat, reactNative, fire } = loadCompat({ screenHeight: 800, windowHeight: 800, initialBottom: 48, liveInsets: { top: 24, bottom: 48, left: 0, right: 0 } });
  const seen = [];
  reactNative.Keyboard.addListener('keyboardDidShow', (e) => seen.push(e.endCoordinates));
  const hidden = [];
  reactNative.Keyboard.addListener('keyboardDidHide', (e) => hidden.push(e));
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement('App'))); });
  act(() => { fire('keyboardDidShow', { endCoordinates: { height: 280, screenY: 472, screenX: 0, width: 360 } }); });
  check('screens get the keyboard top 24 higher (below the strip), same height and width', seen[0], { height: 280, screenY: 448, screenX: 0, width: 360 });
  check('the frame still makes room for the full keyboard', describeTree(renderer).bottom.height, 328);
  act(() => { fire('keyboardDidHide', null); });
  check('events without coordinates pass through untouched', hidden, [null]);
  const ctx = { name: 'ctx' };
  let thisSeen;
  reactNative.Keyboard.addListener('keyboardDidShow', function () { thisSeen = this; }, ctx);
  act(() => { fire('keyboardDidShow', { endCoordinates: { height: 280, screenY: 472 } }); });
  check('listener context kept', thisSeen === ctx, true);
  act(() => { renderer.unmount(); });
}

// --- Scenario E: iOS is left alone.
{
  console.log('\nScenario E: iOS');
  const { compat, reactNative, nativeColorCalls, fire } = loadCompat({ os: 'ios', screenHeight: 800, windowHeight: 800, initialBottom: 34, liveInsets: { top: 47, bottom: 34, left: 0, right: 0 } });
  check('window height untouched', reactNative.Dimensions.get('window').height, 800);
  reactNative.StatusBar.setBackgroundColor('#fff');
  check('StatusBar.setBackgroundColor untouched', nativeColorCalls, ['#fff']);
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(compat.LegacyWindowFrame, null, React.createElement('App'))); });
  check('no frame added', renderer.toJSON().type, 'App');
  const iosSeen = [];
  reactNative.Keyboard.addListener('keyboardDidShow', (e) => iosSeen.push(e.endCoordinates.screenY));
  act(() => { fire('keyboardDidShow', { endCoordinates: { height: 300, screenY: 500 } }); });
  check('keyboard position untouched', iosSeen, [500]);
  act(() => { renderer.unmount(); });
}

console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
process.exit(failures === 0 ? 0 : 1);
