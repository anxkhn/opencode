import { expect, test } from "bun:test"
import { Result } from "effect"
import { Patch } from "../src/patch.js"

const source = [
  "import a",
  "",
  "function one() {",
  "  return 1",
  "}",
  "",
  "function two() {",
  "  return 2",
  "}",
  "",
].join("\n")

const apply = (patch: string) => {
  const hunks = Result.getOrThrow(Patch.parse(patch))
  const hunk = hunks[0]!
  if (hunk.type !== "update") throw new Error("expected an update hunk")
  return Patch.derive(hunk.path, hunk.chunks, source).content
}

const failure = (patch: string) => {
  try {
    apply(patch)
  } catch (error) {
    return (error as Error).message
  }
  throw new Error("expected the patch to fail")
}

test("applies a matching update", () => {
  expect(
    apply("*** Begin Patch\n*** Update File: a.ts\n@@\n function two() {\n-  return 2\n+  return 3\n }\n*** End Patch"),
  ).toBe(source.replace("return 2", "return 3"))
})

test("a stale hunk reports the closest numbered lines", () => {
  const message = failure(
    "*** Begin Patch\n*** Update File: a.ts\n@@\n function two() {\n-  return 22\n+  return 3\n }\n*** End Patch",
  )
  expect(message.startsWith("Failed to find expected lines in a.ts:\nfunction two() {\n  return 22\n}")).toBe(true)
  expect(message).toContain("Closest lines in a.ts:\n7: function two() {\n8:   return 2\n9: }")
  expect(message).not.toContain("Hint:")
})

test("an indented '+' prefix reports the column 0 hint", () => {
  const message = failure("*** Begin Patch\n*** Update File: a.ts\n@@\n function two() {\n +dummy\n }\n*** End Patch")
  expect(message.startsWith("Failed to find expected lines in a.ts:\nfunction two() {\n+dummy\n}")).toBe(true)
  expect(message).toContain("'+' and '-' must start at column 0")
  expect(message).toContain("Closest lines in a.ts:\n7: function two() {")
})

test("a hunk with no similar lines keeps the plain message", () => {
  expect(failure("*** Begin Patch\n*** Update File: a.ts\n@@\n-missing\n+changed\n*** End Patch")).toBe(
    "Failed to find expected lines in a.ts:\nmissing",
  )
})
