import {ExternalTokenizer} from "@lezer/lr"
import {LineComment} from "./parser.terms.js"

const lineFeed = 10
const space = 32
const eof = -1

export const lineComment = new ExternalTokenizer(input => {
  if (input.next !== 35) return

  const following = input.peek(1)
  if (following !== space && following !== lineFeed) return

  input.advance()
  if (input.next === lineFeed) {
    input.advance()
    input.acceptToken(LineComment)
    return
  }

  while (input.next !== lineFeed && input.next !== eof) input.advance()
  input.acceptToken(LineComment)
})
