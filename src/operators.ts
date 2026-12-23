// Operator names and vectorization eligibility from Iogii 1.2.1.
const vectorizable = new Set((
  "A Append B Backwards C ChunkWhen Concat Cons Cons0 ConsDefault Count CutAny D Drop E Equal Expand " +
  "F Filter Foldr Foldr0 G Get H Head I IfElse Indices Init Iterate Iterate0 J Join JoinM Just K Keep " +
  "L Last Len Length LessThan M Max Meld Min N Nil Not O OccurrenceCount P Pad PadDefault Pivot Q R " +
  "RemoveAll Repeat Replicate Reshape Reverse RightJustify S ScanAny SetDiff Size SortBy SortedSet Split " +
  "Strip Superpad T Tail Take TakeWhile Transpose U Unite V Vet W While Words X Y YesNo Z ZeroPad " +
  "a abs add append b backwards bits c charClass charSubtraction chr chunkWhen concat cons cons0 " +
  "consDefault count countTo cut cutAny d digits digitsBase div drop dropUntilAfterAnySubstring " +
  "dropUntilAfterSubstring e equal exBase expand f filter foldr foldr0 fromBase g get getAnySubstring " +
  "getSubstring h head i ifElse indices init isCharClass iterate iterate0 j join joinM just k keep " +
  "keepUntilAnySubstring keepUntilSubstring l last len lenFrom0 length lessThan lines lowercase m max " +
  "meld min mod mult n negate nil not o occurrenceCount ord p pad padDefault pivot pow powOf10 powOf2 " +
  "pred prod q r range rangeBegin rangeFrom rangeTo read readAll removeAll repeat replicate reshape " +
  "reverse rightJustify s scanAny setDiff size sortBy sortedSet split splitKeepEmpties sqrt str strip " +
  "sub succ sum superpad t tail take takeWhile toBase transpose u undigits unite unsquare uppercase " +
  "v version vet w while wholes words x y yesNo z zeroPad"
).split(" "))

const nonvectorizable = new Set(
  "del dup implicit input let mdup mpeek peek set show type".split(" ")
)

export function isOperator(name: string): boolean {
  const base = name.replace(/,+$/, "")
  return vectorizable.has(base) || (base === name && nonvectorizable.has(base))
}
