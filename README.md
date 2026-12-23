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
- `iogiiLanguage` — the underlying CodeMirror `Language` and Lezer-compatible parser.

`iogiiLanguage` is a `Language`, not an `LRLanguage`; its parser does not
provide LR-specific `configure` options.

The parser recognizes Iogii words and symbol operators, integer, character, and
string literals, comma runs, and `# ` line comments. It resolves identifiers
against the built-in operators and names assigned anywhere in the program, as
Iogii does, including when a compact expression splits into register references.
The built-in operator list follows Iogii 1.2.1. The parser does not validate
program semantics or resolve loop endings.
Because names may be defined after their use, the whole document is rescanned
after edits.

## References

- [Iogii documentation](https://golfscript.com/iogii/docs.html)
- [Official Iogii implementation and releases](https://golfscript.com/iogii/source.html)
- [CodeMirror language package guide](https://codemirror.net/examples/lang-package/)

## Development

```sh
npm install
npm test
```
