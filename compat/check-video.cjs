// Logic test for compat/Video.js, run in plain Node with a stand-in for expo-video (no phone needed).
// It proves the replacement turns the old expo-av props into the right expo-video calls; it cannot
// show how the video looks or plays on a phone.
// usage (from the frontend folder): node compat/check-video.cjs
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

// Stand-in for expo-video: records what the component asks the player to do.
const players = [];
const expoVideo = {
  useVideoPlayer(source, setup) {
    const ref = React.useRef(null);
    if (!ref.current || ref.current.source !== source) {
      const p = { source, loop: false, calls: [], play() { this.calls.push('play'); }, pause() { this.calls.push('pause'); } };
      if (setup) setup(p);
      players.push(p);
      ref.current = p;
    }
    return ref.current;
  },
  VideoView: 'VideoView',
};

const file = path.join(root, 'compat', 'Video.js');
const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020, allowJs: true, esModuleInterop: true },
  fileName: file,
}).outputText;
const m = new Module(file);
m.filename = file;
m.paths = Module._nodeModulePaths(path.dirname(file));
const realRequire = m.require.bind(m);
m.require = (id) => (id === 'expo-video' ? expoVideo : id === 'react' ? React : realRequire(id));
m._compile(js, file);
const { Video } = m.exports;

const el = (props, ref) => React.createElement(Video, { ...props, ref });
const base = { source: { uri: 'https://example.com/a.mp4' }, style: { width: 100 }, useNativeControls: true, resizeMode: 'cover', isLooping: true };

let renderer;
const handle = React.createRef();
act(() => { renderer = TestRenderer.create(el({ ...base, shouldPlay: false }, handle)); });
const view = () => renderer.toJSON();
const player = players[players.length - 1];
check('one player, for the given address', [players.length, player.source], [1, 'https://example.com/a.mp4']);
check('isLooping -> player.loop', player.loop, true);
check('shouldPlay false -> paused', player.calls, ['pause']);
check('view props: controls, fit, style', [view().type, view().props.nativeControls, view().props.contentFit, view().props.style], ['VideoView', true, 'cover', { width: 100 }]);

act(() => { renderer.update(el({ ...base, shouldPlay: true }, handle)); });
check('shouldPlay becomes true -> play', player.calls, ['pause', 'play']);
act(() => { handle.current.pauseAsync(); });
check('ref.pauseAsync() -> pause (used when a video scrolls out of view)', player.calls, ['pause', 'play', 'pause']);
act(() => { renderer.update(el({ ...base, shouldPlay: true, isLooping: false, resizeMode: 'contain', useNativeControls: undefined }, handle)); });
check('isLooping off', player.loop, false);
check('contain fit, no controls', [view().props.contentFit, view().props.nativeControls], ['contain', false]);
check('same address -> same player (no reload)', players.length, 1);
act(() => { renderer.update(el({ ...base, source: { uri: 'https://example.com/b.mp4' }, shouldPlay: false }, handle)); });
check('new address -> new player', [players.length, players[players.length - 1].source], [2, 'https://example.com/b.mp4']);
act(() => { renderer.update(el({ ...base, resizeMode: 'stretch', shouldPlay: false }, handle)); });
check('stretch -> fill', view().props.contentFit, 'fill');
act(() => { renderer.update(el({ ...base, resizeMode: undefined, source: undefined, shouldPlay: false }, handle)); });
check('no resizeMode -> contain; no source -> no address', [view().props.contentFit, players[players.length - 1].source], ['contain', null]);
act(() => { renderer.unmount(); });

console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
process.exit(failures === 0 ? 0 : 1);
