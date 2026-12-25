// Code checks for the website: `npm run lint`.
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

// A component that is used but never imported crashes the page when it opens, and ESLint's own no-undef does not look at JSX.
const jsxKnown = {
  create: (context) => ({
    JSXOpeningElement(node) {
      let n = node.name
      while (n.object) n = n.object
      if (n === node.name && !/^[A-Z]/.test(n.name)) return
      for (let s = context.sourceCode.getScope(node); s; s = s.upper) if (s.set.has(n.name)) return
      context.report({ node, message: `${n.name} is neither imported nor declared.` })
    },
  }),
}

export default [
  { ignores: ['dist'] },
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh, startsy: { rules: { 'jsx-known': jsxKnown } } },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'startsy/jsx-known': 'error',
      // Capitalised names (React components) and `motion` are used in JSX, which this rule cannot see.
      'no-unused-vars': ['error', { varsIgnorePattern: '^([A-Z_]|motion$)', argsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // Build scripts, tests and the Vite config run in Node, not the browser.
    files: ['vite.config.js', 'scripts/**', 'tests/**'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // Small helpers kept next to components on purpose; this rule only affects hot-reload while developing.
    files: ['src/lib/**', 'src/world/**', 'src/components/ui.jsx', 'src/components/PostCard.jsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
]
