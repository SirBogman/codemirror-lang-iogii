import {defineLanguageFacet, languageDataProp} from "@codemirror/language"
import {Input, NodeSet, NodeType, Parser, PartialParse, Tree, TreeFragment} from "@lezer/common"
import {styleTags, tags} from "@lezer/highlight"
import {isOperator} from "./operators"

type TokenName = "Identifier" | "Number" | "Character" | "String" | "LineComment" | "Commas" | "Operator"
type Token = {name: TokenName, from: number, to: number}
type Range = {from: number, to: number}

const names: TokenName[] = ["Identifier", "Number", "Character", "String", "LineComment", "Commas", "Operator"]
const symbols = "@!?`~#%^&*-_=+[]|;<>.,()'\"{}$/\\:"
const keywords = new Set(["set", "let", ">", "=", "del"])

function isDigit(c: string): boolean {
  return c >= "0" && c <= "9"
}

function isSpace(c: string): boolean {
  return c === " " || c === "\t" || c === "\r" || c === "\n"
}

function charLength(source: string, pos: number): number {
  const code = source.codePointAt(pos)
  return code !== undefined && code > 0xffff ? 2 : 1
}

function lex(source: string): Token[] {
  const tokens: Token[] = []
  let pos = 0
  const add = (name: TokenName, from: number) => tokens.push({name, from, to: pos})

  while (pos < source.length) {
    const from = pos, ch = source[pos]
    if (isSpace(ch)) {
      pos++
    } else if (ch === "#" && (source[pos + 1] === " " || source[pos + 1] === "\n")) {
      pos += 2
      if (source[pos - 1] !== "\n") {
        while (pos < source.length && source[pos] !== "\n") pos++
      }
      add("LineComment", from)
    } else if (isDigit(ch)) {
      pos++
      if (ch !== "0") while (pos < source.length && isDigit(source[pos])) pos++
      add("Number", from)
    } else if (ch === "'") {
      pos++
      if (pos < source.length) {
        if (source[pos] === "\\" && (source[pos + 1] === "n" || source[pos + 1] === "0")) {
          pos += 2
        } else if (source[pos] === "\\" && source[pos + 1] === "x" &&
                   /^[0-9a-fA-F]{2}$/.test(source.slice(pos + 2, pos + 4))) {
          pos += 4
        } else {
          pos += charLength(source, pos)
        }
      }
      add("Character", from)
    } else if (ch === "\"") {
      pos++
      while (pos < source.length && source[pos] !== "\"") {
        if (source[pos] === "\\" && pos + 1 < source.length && source[pos + 1] !== "\n") {
          pos += 2
        } else {
          pos += charLength(source, pos)
        }
      }
      if (source[pos] === "\"") {
        pos++
        if (source[pos] === "b") pos++
      }
      add("String", from)
    } else if (ch === ",") {
      while (source[pos] === ",") pos++
      add("Commas", from)
    } else if (symbols.includes(ch)) {
      pos++
      while (source[pos] === ",") pos++
      add("Operator", from)
    } else {
      pos += charLength(source, pos)
      while (pos < source.length && !isSpace(source[pos]) && !symbols.includes(source[pos])) {
        pos += charLength(source, pos)
      }
      while (source[pos] === ",") pos++
      add("Identifier", from)
    }
  }
  return tokens
}

function resolve(source: string, tokens: Token[]): Token[] {
  const significant = tokens.filter(token => token.name !== "LineComment")
  const text = (token: Token) => source.slice(token.from, token.to)
  if (significant.length && text(significant[0]) === ",") significant.shift()
  else if (significant.length && text(significant[significant.length - 1]) === "'") significant.pop()

  const registers = new Set<string>()
  for (let i = 0; i + 1 < significant.length; i++) {
    if ((text(significant[i]) === "set" || text(significant[i]) === "let") &&
        !keywords.has(text(significant[i + 1]))) {
      registers.add(text(significant[i + 1]))
    }
  }

  const autoCount = significant.filter(token => text(token) === "=").length
  if (autoCount) {
    const used = Array<boolean>(26).fill(false)
    for (const token of significant) {
      if (token.name !== "Identifier") continue
      for (const ch of text(token)) {
        if (ch >= "A" && ch <= "Z") used[ch.charCodeAt(0) - 65] = true
      }
    }
    const starts = [0]
    for (let i = 1; i < 26; i++) if (used[i] && !used[i - 1]) starts.push(i)
    let largest = starts[0], size = 0
    for (let i = 0; i < starts.length; i++) {
      const gap = (starts[i + 1] ?? 26) - starts[i]
      if (gap > size) { size = gap; largest = starts[i] }
    }
    let consecutive = 0
    while (largest + consecutive < 26 && used[largest + consecutive]) consecutive++
    const start = largest + Math.max(consecutive - autoCount, 0)
    for (let i = 0; i < autoCount && start + i < 26; i++) {
      registers.add(String.fromCharCode(65 + start + i))
    }
  }

  const result: Token[] = []
  for (const token of tokens) {
    const value = text(token)
    if (token.name === "LineComment") {
      result.push(token)
    } else if (registers.has(value)) {
      result.push({...token, name: "Identifier"})
    } else if (token.name !== "Identifier" || isOperator(value)) {
      result.push(token)
    } else {
      const suffix = value.match(/,+$/)?.[0] ?? ""
      const base = value.slice(0, value.length - suffix.length)
      const parts = base.match(/[^1-9]|[0-9]+/gu) || []
      let pos = token.from
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]
        const name = isDigit(part[0]) && !registers.has(part) ? "Number" : "Identifier"
        let to = pos + part.length
        if (i === parts.length - 1 && /^[A-Za-z]$/.test(part)) to += suffix.length
        result.push({name, from: pos, to})
        pos = to
      }
      if (pos < token.to) {
        result.push({name: registers.has(suffix) ? "Identifier" : "Commas", from: pos, to: token.to})
      }
    }
  }
  return result
}

export class IogiiParser extends Parser {
  private readonly nodeSet: NodeSet

  constructor(data: ReturnType<typeof defineLanguageFacet>) {
    super()
    this.nodeSet = new NodeSet([
      NodeType.define({id: 0, name: "Program", top: true, props: [[languageDataProp, data]]}),
      ...names.map((name, i) => NodeType.define({id: i + 1, name}))
    ]).extend(styleTags({
      Character: tags.character,
      Commas: tags.separator,
      Identifier: tags.name,
      LineComment: tags.lineComment,
      Number: tags.number,
      Operator: tags.operator,
      String: tags.string
    }))
  }

  createParse(input: Input, _fragments: readonly TreeFragment[], ranges: readonly Range[]): PartialParse {
    // A definition anywhere in the program can change how earlier tokens split.
    const start = ranges[0].from
    const end = ranges[ranges.length - 1].to
    const segments = ranges.map(range => ({...range, offset: 0}))
    let source = ""
    for (const segment of segments) {
      segment.offset = source.length
      source += input.read(segment.from, segment.to)
    }
    let stoppedAt: number | null = null
    let parsedPos = start
    const nodeSet = this.nodeSet
    return {
      get parsedPos() { return parsedPos },
      get stoppedAt() { return stoppedAt },
      stopAt(pos: number) {
        if (stoppedAt !== null && pos > stoppedAt) throw new RangeError("Cannot move stop position forward")
        stoppedAt = pos
      },
      advance() {
        const limit = Math.max(start, Math.min(end, stoppedAt ?? end))
        const buffer: number[] = []
        for (const token of resolve(source, lex(source))) {
          for (const segment of segments) {
            const from = Math.max(token.from, segment.offset)
            const to = Math.min(token.to, segment.offset + segment.to - segment.from)
            const absoluteFrom = segment.from + from - segment.offset
            const absoluteTo = Math.min(limit, segment.from + to - segment.offset)
            if (from < to && absoluteFrom < absoluteTo) {
              buffer.push(names.indexOf(token.name) + 1, absoluteFrom, absoluteTo, 4)
            }
          }
        }
        parsedPos = limit
        return Tree.build({buffer, nodeSet, topID: 0, start, length: limit - start})
      }
    }
  }
}
