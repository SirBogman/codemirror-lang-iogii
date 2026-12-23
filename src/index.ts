import {defineLanguageFacet, Language, LanguageSupport} from "@codemirror/language"
import {IogiiParser} from "./parser"

const data = defineLanguageFacet({commentTokens: {line: "# "}})

export const iogiiLanguage = new Language(data, new IogiiParser(data), [], "iogii")

export function iogii() {
  return new LanguageSupport(iogiiLanguage)
}
