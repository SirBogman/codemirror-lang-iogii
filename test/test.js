import assert from "node:assert/strict"
import {ensureSyntaxTree} from "@codemirror/language"
import {EditorState} from "@codemirror/state"
import {highlightTree, tags} from "@lezer/highlight"
import {describe, it} from "mocha"
import {iogii, iogiiLanguage} from "../dist/index.js"

function tokens(source) {
  const tree = iogiiLanguage.parser.parse(source)
  const result = []
  const cursor = tree.cursor()
  const visit = () => {
    if (cursor.firstChild()) {
      do visit()
      while (cursor.nextSibling())
      cursor.parent()
    } else {
      result.push([cursor.name, source.slice(cursor.from, cursor.to)])
    }
  }
  visit()
  return result
}

describe("iogii language", () => {
  it("recognizes data, postfix operators, and comma separators", () => {
    assert.deepEqual(tokens('1,2,,3 "hi" \'a + iterate,, >,'), [
      ["Number", "1"],
      ["Commas", ","],
      ["Number", "2"],
      ["Commas", ",,"],
      ["Number", "3"],
      ["String", '"hi"'],
      ["Character", "'a"],
      ["Operator", "+"],
      ["Identifier", "iterate,,"],
      ["Operator", ">,"]
    ])
  })

  it("keeps leading zeroes as separate integer tokens", () => {
    assert.deepEqual(tokens("0050"), [
      ["Number", "0"],
      ["Number", "0"],
      ["Number", "50"]
    ])
  })

  it("recognizes numbers between compact operations", () => {
    assert.deepEqual(tokens("9R35P+10K"), [
      ["Number", "9"],
      ["Identifier", "R"],
      ["Number", "35"],
      ["Identifier", "P"],
      ["Operator", "+"],
      ["Number", "10"],
      ["Identifier", "K"]
    ])
    assert.deepEqual(tokens("1i0050k powOf10 iterate0, foo42"), [
      ["Number", "1"],
      ["Identifier", "i"],
      ["Number", "0"],
      ["Number", "0"],
      ["Number", "50"],
      ["Identifier", "k"],
      ["Identifier", "powOf10"],
      ["Identifier", "iterate0,"],
      ["Identifier", "f"],
      ["Identifier", "o"],
      ["Identifier", "o"],
      ["Number", "42"]
    ])
  })

  it("highlights each compact number as a number", () => {
    const source = "9R35P+10K"
    const numbers = []
    highlightTree(iogiiLanguage.parser.parse(source), {
      style: styles => styles.includes(tags.number) ? "number" : null
    }, (from, to) => numbers.push(source.slice(from, to)))
    assert.deepEqual(numbers, ["9", "35", "10"])
  })

  it("distinguishes comments from the cut operator", () => {
    assert.deepEqual(tokens("#split\n# comment\n#\n#\tno"), [
      ["Operator", "#"],
      ["Identifier", "split"],
      ["LineComment", "# comment"],
      ["LineComment", "#\n"],
      ["Operator", "#"],
      ["Identifier", "n"],
      ["Identifier", "o"]
    ])
  })

  it("recognizes character escapes, unfinished strings, and identifiers", () => {
    assert.deepEqual(tokens("'\\x0a \"unfinished"), [
      ["Character", "'\\x0a"],
      ["String", '"unfinished']
    ])
    assert.deepEqual(tokens("set let setter"), [
      ["Identifier", "set"],
      ["Identifier", "let"],
      ["Identifier", "setter"]
    ])
  })

  it("resolves names defined before or after their uses", () => {
    assert.deepEqual(tokens("foo42 1 set foo42 foo42"), [
      ["Identifier", "foo42"], ["Number", "1"], ["Identifier", "set"],
      ["Identifier", "foo42"], ["Identifier", "foo42"]
    ])
    assert.deepEqual(tokens("1 let π π"), [
      ["Number", "1"], ["Identifier", "let"], ["Identifier", "π"], ["Identifier", "π"]
    ])
    assert.deepEqual(tokens("1 set 42 42"), [
      ["Number", "1"], ["Identifier", "set"], ["Identifier", "42"], ["Identifier", "42"]
    ])
    assert.deepEqual(tokens("1 set + +"), [
      ["Number", "1"], ["Identifier", "set"], ["Identifier", "+"], ["Identifier", "+"]
    ])
  })

  it("only keeps a built-in name intact when the whole word matches", () => {
    assert.deepEqual(tokens("powOf10P cons0x"), [
      ...[..."powOf"].map(ch => ["Identifier", ch]),
      ["Number", "10"], ["Identifier", "P"],
      ...[..."cons"].map(ch => ["Identifier", ch]),
      ["Number", "0"], ["Identifier", "x"]
    ])
    assert.deepEqual(tokens("powOf10 cons0,"), [
      ["Identifier", "powOf10"], ["Identifier", "cons0,"]
    ])
  })

  it("resolves register references that look like literals or separators in compact expressions", () => {
    assert.deepEqual(tokens("7 let 42 2 let A A42+ A43+").slice(-6), [
      ["Identifier", "A"], ["Identifier", "42"], ["Operator", "+"],
      ["Identifier", "A"], ["Number", "43"], ["Operator", "+"]
    ])
    assert.deepEqual(tokens("7 let , 8 let 42 2 let A A42,++").slice(-5), [
      ["Identifier", "A"], ["Identifier", "42"], ["Identifier", ","],
      ["Operator", "+"], ["Operator", "+"]
    ])
  })

  it("handles unknown character escapes and incomplete strings like Iogii", () => {
    assert.deepEqual(tokens("'\\a"), [["Character", "'\\"], ["Identifier", "a"]])
    assert.deepEqual(tokens("'\\x4z"), [
      ["Character", "'\\"], ["Identifier", "x"], ["Number", "4"], ["Identifier", "z"]
    ])
    assert.deepEqual(tokens('"abc\\'), [["String", '"abc\\']])
  })

  it("re-resolves earlier text when an assignment is edited", () => {
    const source = "foo42 1 set foo42"
    const state = EditorState.create({doc: source, extensions: [iogii()]})
    const before = ensureSyntaxTree(state, source.length, 1000)
    assert.ok(before)
    assert.equal(before.topNode.firstChild.name, "Identifier")
    assert.equal(before.topNode.firstChild.to, 5)

    const changed = state.update({changes: {from: 12, to: 17, insert: "bar"}}).state
    const after = ensureSyntaxTree(changed, changed.doc.length, 1000)
    assert.ok(after)
    assert.equal(after.topNode.firstChild.to, 1)
    assert.equal(after.topNode.getChild("Number").from, 3)
    assert.deepEqual(changed.languageDataAt("commentTokens", 0), [{line: "# "}])
    assert.ok(iogiiLanguage.isActiveAt(changed, 0))
  })

  it("supports partial parsing and nonzero input ranges", () => {
    const source = "xx 9R35P+10K yy"
    const tree = iogiiLanguage.parser.parse(source, [], [{from: 3, to: 12}])
    assert.equal(tree.length, 9)
    assert.equal(tree.topNode.firstChild.name, "Number")
    assert.equal(tree.topNode.firstChild.from, 0)
    const parse = iogiiLanguage.parser.startParse("foo42 1 set foo42")
    parse.stopAt(5)
    const partial = parse.advance()
    assert.ok(partial)
    assert.equal(partial.length, 5)
    assert.equal(partial.topNode.firstChild.to, 5)
  })

  it("uses only the selected source ranges in a ranged parse", () => {
    const source = "foo42 1 set foo42"
    const tree = iogiiLanguage.parser.parse(source, [], [{from: 0, to: 5}, {from: 6, to: 7}])
    assert.equal(tree.length, 7)
    assert.equal(tree.topNode.firstChild.to, 1)
    assert.equal(tree.topNode.getChild("Number").from, 3)
  })

  it("exposes a CodeMirror language support extension", () => {
    assert.equal(iogii().language, iogiiLanguage)
  })
})
