import {LRLanguage, LanguageSupport} from "@codemirror/language"
import {styleTags, tags as t} from "@lezer/highlight"
import {parser} from "./syntax.grammar"

export const iogiiLanguage = LRLanguage.define({
  parser: parser.configure({
    props: [
      styleTags({
        Character: t.character,
        Commas: t.separator,
        Identifier: t.name,
        LineComment: t.lineComment,
        Number: t.number,
        Operator: t.operator,
        String: t.string
      })
    ]
  }),
  languageData: {
    commentTokens: {line: "# "}
  }
})

export function iogii() {
  return new LanguageSupport(iogiiLanguage)
}
