/**
 * The shape of a creator family tree, and where each name sits when it is drawn.
 * The reader stands at the ground, and every branch climbs to someone who inspired the one below.
 */

export const MOST = 3

export interface Person {
  id: number
  name: string
  love: string
  from: Person[]
}

export interface FamilyTree {
  people: Person[]
  /** What the reader will carry into their own work. */
  own: string
  example: boolean
}

export const emptyTree = (): FamilyTree => ({ people: [], own: "", example: false })

export const YOU = 0

export function everyone(people: Person[]): Person[] {
  return people.flatMap((p) => [p, ...everyone(p.from)])
}

/** The list a person's name sits in, and who it leads down to. */
export function findParent(
  tree: FamilyTree,
  id: number,
): { list: Person[]; below: Person | undefined } | undefined {
  if (tree.people.some((p) => p.id === id)) return { list: tree.people, below: undefined }
  const below = everyone(tree.people).find((p) => p.from.some((f) => f.id === id))
  return below && { list: below.from, below }
}

/** The favorite creator whose branch a person belongs to. */
export const branchOf = (tree: FamilyTree, id: number) =>
  tree.people.find((p) => everyone([p]).some((q) => q.id === id))

/** Reads a kept tree, dropping anything that isn't one. */
export function parseTree(json: string | null): FamilyTree | undefined {
  let id = YOU
  const read = (value: unknown): Person[] =>
    (Array.isArray(value) ? value : [])
      .filter((p) => typeof p?.name === "string" && p.name.trim())
      .slice(0, MOST)
      .map((p) => ({
        id: ++id,
        name: p.name,
        love: typeof p.love === "string" ? p.love : "",
        from: read(p.from),
      }))
  try {
    const value = JSON.parse(json ?? "null")
    if (!value || typeof value !== "object") return undefined
    return {
      people: read(value.people),
      own: typeof value.own === "string" ? value.own : "",
      example: value.example === true,
    }
  } catch {
    return undefined
  }
}

export interface TreeNode {
  key: string
  kind: "you" | "person" | "own" | "add"
  label: string
  person?: Person
  kids: TreeNode[]
}

export interface Size {
  w: number
  h: number
  lines: string[]
}

export interface Placed extends Size {
  node: TreeNode
  depth: number
  /** The middle of the name. */
  x: number
  y: number
  below?: Placed
}

export interface Drawing {
  placed: Placed[]
  width: number
  height: number
}

interface Spacing {
  level: number
  gap: number
  /** How far a name is raised above the row, so that long names can overlap sideways. */
  raise: (index: number, row: TreeNode[]) => number
  /** Whether a branch grows to the right of the name below it, instead of around it. */
  lean: boolean
}

/** The space a name takes up, and the upright part of the branch that leads to it. */
const shapes = (p: Placed) => {
  const middle = (p.y + (p.below?.y ?? 0)) / 2
  return [
    { left: p.x - p.w / 2, right: p.x + p.w / 2, top: p.y - p.h / 2, bottom: p.y + p.h / 2 },
    { left: p.x - 3, right: p.x + 3, top: p.y, bottom: Math.max(p.y, middle) },
  ]
}

function arrange(
  node: TreeNode,
  depth: number,
  measure: (node: TreeNode) => Size,
  space: Spacing,
): Placed[] {
  const self: Placed = { ...measure(node), node, depth, x: 0, y: 0 }
  const set: Placed[] = []
  const roots: Placed[] = []

  node.kids.forEach((kid, i) => {
    const branch = arrange(kid, depth + 1, measure, space)
    const root = branch[0]
    const rise = space.level + space.raise(i, node.kids)
    for (const p of branch) p.y -= rise

    let x = -Infinity
    for (const p of branch.flatMap(shapes)) {
      for (const q of set.flatMap(shapes)) {
        const clear = p.bottom + space.gap <= q.top || q.bottom + space.gap <= p.top
        if (!clear) x = Math.max(x, q.right + space.gap - p.left)
      }
    }
    if (x === -Infinity) x = 0
    for (const p of branch) p.x += x

    root.below = self
    roots.push(root)
    set.push(...branch)
  })

  if (roots.length > 0) {
    const last = space.lean && depth > 0 ? roots[0] : roots[roots.length - 1]
    const middle = (roots[0].x + last.x) / 2
    for (const p of set) p.x -= middle
  }
  return [self, ...set]
}

/** Places every name, raising neighbors only when the tree is wider than the room it has. */
export function drawTree(
  root: TreeNode,
  room: number,
  measure: (node: TreeNode) => Size,
  unit = 1,
): Drawing {
  const EDGE = 4 * unit
  const attempt = (level: number, raise: Spacing["raise"], lean = false) => {
    const placed = arrange(root, 0, measure, { level: level * unit, gap: 14 * unit, raise, lean })
    const left = Math.min(...placed.map((p) => p.x - p.w / 2)) - EDGE
    const right = Math.max(...placed.map((p) => p.x + p.w / 2)) + EDGE
    return { placed, left, right }
  }
  let result = attempt(128, () => 0)
  if (result.right - result.left > room) {
    // Raised far enough to clear the name beside it.
    const names = result.placed.filter((p) => p.node.kind === "person" || p.node.kind === "add")
    const step = Math.max(...names.map((p) => p.h), 0) + 16 * unit
    // The first name climbs highest, so that no branch passes behind a name on its way up.
    const stairs: Spacing["raise"] = (i, row) =>
      row.some((n) => n.kind === "own") ? 0 : (row.length - 1 - i) * step
    // High enough for those branches to pass over the reader's own.
    const own = result.placed.find((p) => p.node.kind === "own")
    const over = Math.max(112, own ? own.h / unit + 30 : 0)
    const others = [
      attempt(112, (i) => (i % 2) * step),
      attempt(over, stairs),
      attempt(over, stairs, true),
    ]
    const wide = ({ left, right }: typeof result) => Math.max(right - left, room)
    result = others.reduce((best, next) => (wide(next) < wide(best) ? next : best))
  }

  const { placed, left, right } = result
  const top = Math.min(...placed.map((p) => p.y - p.h / 2)) - EDGE
  const width = Math.max(room, right - left)
  // Stand the reader in the middle when there is room for it.
  const shift = Math.min(Math.max(width / 2, -left), width - right)
  for (const p of placed) {
    p.x += shift
    p.y -= top
  }
  return { placed, width, height: placed[0].y + placed[0].h / 2 }
}

export const branchPath = (from: Placed, to: Placed) => {
  const middle = (from.y + to.y) / 2
  return `M${from.x} ${from.y} C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`
}

export const branchWidth = (depth: number) => [0, 7, 4, 2.75][depth] ?? 2
