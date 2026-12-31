import test, { describe } from "node:test"
import assert from "node:assert"
import { TreeNode, branchOf, drawTree, findParent, parseTree } from "./familyTree"

const node = (label: string, ...kids: TreeNode[]): TreeNode => ({
  key: label,
  kind: "person",
  label,
  kids,
})
const measure = (n: TreeNode) => ({ w: 38 + n.label.length * 8, h: 44, lines: [n.label] })

describe("family tree", () => {
  test("names never overlap, at any width", () => {
    const names = ["Bo", "A much longer name here", "Middling name"]
    const grow = (depth: number): TreeNode[] =>
      depth === 0
        ? []
        : names.map((n, i) => node(n, ...grow(Math.max(0, i === 1 ? depth - 1 : depth - 2))))
    for (const depth of [1, 2, 3, 4]) {
      for (const room of [270, 310, 888]) {
        const { placed, width, height } = drawTree(node("You", ...grow(depth)), room, measure)
        for (const [i, a] of placed.entries()) {
          assert.ok(a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= width, "outside the drawing")
          assert.ok(a.y - a.h / 2 >= 0 && a.y + a.h / 2 <= height, "outside the drawing")
          for (const b of placed.slice(i + 1)) {
            const apart =
              Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2
            assert.ok(apart, `${a.node.label} overlaps ${b.node.label}`)
          }
        }
      }
    }
  })

  test("a kept tree is read back, and anything else is ignored", () => {
    const kept = { people: [{ name: "One", from: [{ name: "Two" }, { name: " " }, 5] }], own: 3 }
    const tree = parseTree(JSON.stringify(kept))!
    assert.strictEqual(tree.people[0].from.length, 1)
    assert.strictEqual(tree.own, "")
    const two = tree.people[0].from[0]
    assert.strictEqual(findParent(tree, two.id)?.below?.name, "One")
    assert.strictEqual(branchOf(tree, two.id)?.name, "One")
    for (const bad of [null, "", "{", "7", "null"]) assert.strictEqual(parseTree(bad), undefined)
  })
})
