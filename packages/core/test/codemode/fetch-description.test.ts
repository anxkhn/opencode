import { describe, expect, test } from "bun:test"
import { CodeModeTool } from "@opencode/core/codemode/tool"
import type { Permission } from "@opencode/core/permission"
import { Effect } from "effect"

const describeExecute = (full: boolean, allowFetch?: boolean) =>
  CodeModeTool.create({
    inventory: { tools: new Map() },
    mode: { full, agents: false },
    executeTool: () => Effect.die("no tools"),
    permission: {} as Permission.Interface,
    ...(allowFetch === undefined ? {} : { allowFetch }),
  }).description

describe("execute description and webfetch permission", () => {
  for (const full of [false, true]) {
    test(`advertises fetch by default and when allowed (full: ${full})`, () => {
      expect(describeExecute(full, true)).toBe(describeExecute(full))
      expect(describeExecute(full)).toContain("tool calls and HTTP requests")
      expect(describeExecute(full)).toContain("`fetch` does HTTP")
    })

    test(`does not advertise fetch when webfetch is denied (full: ${full})`, () => {
      const text = describeExecute(full, false)
      expect(text).not.toContain("HTTP requests")
      expect(text).not.toContain("`fetch` does HTTP")
      expect(text).toContain("HTTP `fetch` is denied by permission policy")
    })
  }
})
