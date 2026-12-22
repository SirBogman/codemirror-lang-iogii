import assert from "node:assert/strict"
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

  it("distinguishes comments from the cut operator", () => {
    assert.deepEqual(tokens("#split\n# comment\n#\n#\tno"), [
      ["Operator", "#"],
      ["Identifier", "split"],
      ["LineComment", "# comment"],
      ["LineComment", "#\n"],
      ["Operator", "#"],
      ["Identifier", "no"]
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

  it("exposes a CodeMirror language support extension", () => {
    assert.equal(iogii().language, iogiiLanguage)
  })
})
