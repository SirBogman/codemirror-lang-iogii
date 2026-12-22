# codemirror-lang-iogii

CodeMirror 6 language support for [iogii](https://golfscript.com/iogii/), the
postfix, lazy language for code golf and circular programming.

## Install

```sh
npm install codemirror-lang-iogii
```

## Usage

```js
import {iogii} from "codemirror-lang-iogii"
import {EditorView, basicSetup} from "codemirror"

const view = new EditorView({
  doc: '1 iterate dup 0 cons + 10 keep # Fibonacci numbers\n',
  extensions: [basicSetup, iogii()],
  parent: document.querySelector("#editor")
})
```

The package exports:

- `iogii()` — a CodeMirror `LanguageSupport` extension.
- `iogiiLanguage` — the underlying `LRLanguage`.

The parser recognizes Iogii words and symbol operators, integer, character, and
string literals, comma runs, and `# ` line comments. Iogii resolves words and
implicit loop endings using program context, so this package provides syntax
structure and highlighting rather than semantic validation.

## References

- [Iogii documentation](https://golfscript.com/iogii/docs.html)
- [CodeMirror language package guide](https://codemirror.net/examples/lang-package/)

## Development

```sh
npm install
npm test
```
