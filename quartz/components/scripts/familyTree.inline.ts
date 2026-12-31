import {
  Drawing,
  FamilyTree,
  MOST,
  Person,
  Placed,
  Size,
  TreeNode,
  YOU,
  branchOf,
  branchPath,
  branchWidth,
  drawTree,
  emptyTree,
  everyone,
  findParent,
  parseTree,
} from "../../util/familyTree"

const KEPT = "garden-tools:family-tree"

const EXAMPLE = JSON.stringify({
  example: true,
  own: "I will carry their passion for learning into my work",
  people: [
    { name: "Dr. Rosinbum", love: "Introduction to academia, and an impressive public speaker" },
    {
      name: "Andy Matuschak",
      love: "Digital garden creator, and in-depth thinking about learning",
    },
    {
      name: "Dr. Cohen",
      love: "In-depth cognitive behavioral therapy knowledge, and innovation forward",
      from: [{ name: "Dr. Craske" }, { name: "Dr. DeRubeis" }],
    },
  ],
})

const FONT = '"EB Garamond", Garamond, Georgia, serif'
const TEXT = 19
const LINE = 25
const NARROW = 560
const pen = document.createElement("canvas").getContext("2d")!

/** Breaks words into lines no wider than the space they have. */
function wrap(text: string, most: number, font: string) {
  pen.font = font
  const width = (s: string) => pen.measureText(s).width
  const lines: string[] = []
  let line = ""
  for (const word of text.trim().split(/\s+/)) {
    if (line && width(`${line} ${word}`) > most) {
      lines.push(line)
      line = ""
    }
    line = line ? `${line} ${word}` : word
    while (width(line) > most) {
      let cut = line.length - 1
      while (cut > 1 && width(line.slice(0, cut)) > most) cut--
      lines.push(line.slice(0, cut))
      line = line.slice(cut)
    }
  }
  lines.push(line)
  return { lines, width: Math.max(...lines.map(width)) }
}

/** Sizes the shape around a name. */
function measure(node: TreeNode, unit: number, longest = 190): Size {
  if (node.kind === "you") return { w: 140 * unit, h: 2, lines: [] }
  const { lines, width } = wrap(node.label, longest * unit, `${TEXT * unit}px ${FONT}`)
  return { w: Math.ceil(width) + 38 * unit, h: (lines.length * LINE + 19) * unit, lines }
}

const personNode = (p: Person, chosen?: number): TreeNode => ({
  key: String(p.id),
  kind: "person",
  label: p.name,
  person: p,
  kids: [
    ...p.from.map((f) => personNode(f, chosen)),
    ...(p.id === chosen && p.from.length < MOST ? [addNode("+ Add someone")] : []),
  ],
})
const addNode = (label: string): TreeNode => ({ key: "add", kind: "add", label, kids: [] })

/** The whole tree, or only one creator's branch. Without a chosen person there is nowhere to add. */
function treeNode(tree: FamilyTree, chosen?: number, only?: Person): TreeNode {
  const own = tree.own.trim()
  const people = only ? [only] : tree.people
  return {
    key: "you",
    kind: "you",
    label: "You",
    kids: [
      ...people.map((p) => personNode(p, chosen)),
      ...(chosen === YOU && tree.people.length < MOST ? [addNode("+ Add someone")] : []),
      ...(own ? [{ key: "own", kind: "own" as const, label: own, kids: [] }] : []),
    ],
  }
}

interface Words {
  text: string
  font: string
  color: string
  x: number
  y: number
}

/** The reader's own words, set below the tree: each question, then what they wrote. */
function writtenWords(tree: FamilyTree, width: number) {
  const words: Words[] = []
  const COLUMN = 260
  const GAP = 40
  let y = 0
  const write = (
    text: string,
    x: number,
    at: number,
    font: string,
    color: string,
    room: number,
  ) => {
    const { lines } = wrap(text, room, font)
    lines.forEach((line, i) => words.push({ text: line, font, color, x, y: at + i * LINE }))
    return at + lines.length * LINE
  }
  const heading = (text: string) => {
    y = write(text, width / 2, y, `26px ${FONT}`, "--dark", width) + 21
  }

  const loved = everyone(tree.people).filter((p) => p.love.trim())
  if (loved.length > 0) heading("What I love about their work")
  for (let i = 0; i < loved.length; i += 3) {
    const row = loved.slice(i, i + 3)
    const left = (width - (row.length - 1) * (COLUMN + GAP)) / 2
    const ends = row.map((p, n) => {
      const x = left + n * (COLUMN + GAP)
      const below = write(p.name, x, y, `${TEXT}px ${FONT}`, "--maroon", COLUMN)
      return write(p.love, x, below + 3, `italic ${TEXT}px ${FONT}`, "--dark", COLUMN)
    })
    y = Math.max(...ends) + 28
  }
  if (tree.own.trim()) {
    if (loved.length > 0) y += 16
    heading("What I will carry into my own work")
    y = write(tree.own, width / 2, y, `italic ${TEXT}px ${FONT}`, "--dark", 560) + 28
  }
  return { words, height: y }
}

function savePicture(tree: FamilyTree, colors: (name: string) => string) {
  const scale = 2
  const margin = 72
  const drawing = drawTree(treeNode(tree), 860, (n) => measure(n, 1))
  const top = 150
  const { words, height } = writtenWords(tree, drawing.width)
  // Below the ground: "Me", then a thin line, then the words.
  const rule = drawing.height + 84
  const foot = words.length > 0 ? rule + 50 + height + 24 : drawing.height + 96
  const canvas = document.createElement("canvas")
  canvas.width = (drawing.width + margin * 2) * scale
  canvas.height = (top + foot + 54) * scale
  const c = canvas.getContext("2d")!
  c.scale(scale, scale)
  c.fillStyle = colors("--light")
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.textAlign = "center"
  c.textBaseline = "middle"
  const middle = margin + drawing.width / 2
  c.fillStyle = colors("--dark")
  c.font = `38px ${FONT}`
  c.fillText("My creative family tree", middle, 80)

  c.translate(margin, top)
  c.lineCap = "round"
  for (const p of drawing.placed) {
    if (!p.below) continue
    c.strokeStyle = colors(p.node.kind === "own" ? "--maroon" : "--gold")
    c.lineWidth = branchWidth(p.depth)
    c.stroke(new Path2D(branchPath(p.below, p)))
  }
  for (const p of drawing.placed) {
    if (p.node.kind === "you") {
      c.strokeStyle = colors("--gold")
      c.lineWidth = 2
      c.stroke(new Path2D(`M${p.x - 70} ${p.y} H${p.x + 70}`))
      c.fillStyle = colors("--dark")
      c.font = `26px ${FONT}`
      c.fillText("Me", p.x, p.y + 26)
      continue
    }
    const own = p.node.kind === "own"
    c.beginPath()
    c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 22)
    c.fillStyle = colors(own ? "--maroon" : "--surface")
    c.fill()
    c.lineWidth = 1
    c.strokeStyle = colors(own ? "--maroon" : "--lightgray")
    c.stroke()
    c.fillStyle = colors(own ? "--light" : "--dark")
    c.font = `${TEXT}px ${FONT}`
    p.lines.forEach((line, i) =>
      c.fillText(line, p.x, p.y + (i - (p.lines.length - 1) / 2) * LINE + 1),
    )
  }
  if (words.length > 0) {
    c.strokeStyle = colors("--lightgray")
    c.lineWidth = 1
    c.stroke(new Path2D(`M0 ${rule} H${drawing.width}`))
  }
  for (const { text, font, color, x, y } of words) {
    c.fillStyle = colors(color)
    c.font = font
    c.fillText(text, x, rule + 50 + y)
  }
  c.fillStyle = colors("--gray")
  c.font = `italic ${TEXT}px ${FONT}`
  c.fillText(location.hostname, middle - margin, foot)

  const link = document.createElement("a")
  link.href = canvas.toDataURL("image/png")
  link.download = "my-creative-family-tree.png"
  link.click()
}

function setUp(tool: HTMLElement) {
  const get = <T extends Element = HTMLElement>(selector: string) =>
    tool.querySelector<T>(selector)!
  const branches = get(".branches")
  const scroller = get(".tree")
  const canvas = get(".drawing")
  const about = get(".about")
  const love = get<HTMLTextAreaElement>(".about textarea")
  const remove = get<HTMLButtonElement>(".remove")
  const form = get<HTMLFormElement>("form")
  const name = get<HTMLInputElement>("form input")
  const own = get<HTMLTextAreaElement>(".own textarea")
  const keep = get<HTMLButtonElement>(".keep")
  const status = get(".status [role=status]")
  const undo = get<HTMLButtonElement>(".undo")

  const read = () => {
    try {
      return parseTree(localStorage.getItem(KEPT))
    } catch {
      return undefined
    }
  }
  const kept = read()
  let tree = kept ?? emptyTree()
  let isKept = kept !== undefined
  let chosen = YOU
  let branch: number | undefined
  let before: { tree: FamilyTree; chosen: number; isKept: boolean } | undefined
  let known = new Set<string>()

  const say = (message: string, canUndo = false) => {
    status.textContent = message
    undo.hidden = !canUndo
    if (!canUndo) before = undefined
  }

  // Undo would lose what is typed after it was offered.
  const typed = () => {
    if (before) say("")
  }

  const store = () => {
    try {
      localStorage.setItem(KEPT, JSON.stringify(tree))
      return true
    } catch {
      return false
    }
  }
  const forget = () => {
    try {
      localStorage.removeItem(KEPT)
    } catch {}
  }
  /** Once a tree is kept, later changes to it are kept too. */
  const changed = () => {
    if (isKept) store()
    render()
  }
  const remember = () => (before = { tree: structuredClone(tree), chosen, isKept })

  const choose = (id: number) => {
    chosen = id
    if (id !== YOU) branch = branchOf(tree, id)?.id
    render()
  }

  const drawNode = (p: Placed) => {
    const { node } = p
    if (node.kind === "you") {
      const you = document.createElement("button")
      you.className = "you"
      you.textContent = "You"
      you.style.left = `${p.x}px`
      you.style.top = `${p.y}px`
      you.setAttribute("aria-pressed", String(chosen === YOU))
      you.addEventListener("click", () => choose(YOU))
      return you
    }
    const button = document.createElement("button")
    button.className = `name ${node.kind}`
    button.append(
      ...p.lines.map((line) => {
        const span = document.createElement("span")
        span.textContent = line
        return span
      }),
    )
    Object.assign(button.style, {
      left: `${p.x - p.w / 2}px`,
      top: `${p.y - p.h / 2}px`,
      width: `${p.w}px`,
      height: `${p.h}px`,
    })
    if (node.person) {
      const { id } = node.person
      const below = p.below?.node.person
      button.setAttribute("aria-pressed", String(chosen === id))
      button.setAttribute(
        "aria-label",
        below ? `${node.label}, inspired ${below.name}` : `${node.label}, whose work you love`,
      )
      button.addEventListener("click", () => choose(id))
    } else {
      button.setAttribute(
        "aria-label",
        node.kind === "own" ? `Your branch: ${node.label}` : node.label,
      )
      button.addEventListener("click", () => (node.kind === "own" ? own : name).focus())
    }
    return button
  }

  const drawBranches = (drawing: Drawing) => {
    const NS = "http://www.w3.org/2000/svg"
    const svg = document.createElementNS(NS, "svg")
    svg.setAttribute("aria-hidden", "true")
    svg.setAttribute("width", String(drawing.width))
    svg.setAttribute("height", String(drawing.height))
    const line = (d: string, width: number, kind: string, isNew = false) => {
      const path = document.createElementNS(NS, "path")
      path.setAttribute("d", d)
      path.setAttribute("stroke-width", String(width))
      path.setAttribute("class", isNew ? `${kind} new` : kind)
      if (isNew) path.setAttribute("pathLength", "1")
      svg.append(path)
    }
    for (const p of drawing.placed) {
      if (!p.below) continue
      const { key, kind } = p.node
      const isNew = kind !== "add" && !known.has(key)
      line(branchPath(p.below, p), kind === "add" ? 2 : branchWidth(p.depth), kind, isNew)
    }
    const you = drawing.placed[0]
    line(`M${you.x - 70} ${you.y} H${you.x + 70}`, 2, "ground")
    return svg
  }

  /** Lets each box grow with the words in it. */
  const fit = () => {
    for (const box of [love, own]) {
      box.style.height = "auto"
      box.style.height = `${box.scrollHeight + 2}px`
    }
  }

  function render() {
    const style = getComputedStyle(scroller)
    const room =
      scroller.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    if (room <= 0) return
    const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16
    const narrow = room < NARROW * unit
    const only = narrow ? (tree.people.find((p) => p.id === branch) ?? tree.people[0]) : undefined

    // On a narrow screen, one branch shows at a time.
    branches.hidden = !narrow || tree.people.length < 2
    branches.replaceChildren(
      ...tree.people.map((p) => {
        const button = document.createElement("button")
        button.type = "button"
        button.className = "pill"
        button.textContent = p.name
        button.setAttribute("aria-pressed", String(p === only))
        button.addEventListener("click", () => {
          choose(p.id)
          branches.querySelectorAll("button")[tree.people.indexOf(p)]?.focus()
        })
        return button
      }),
    )

    const draw = (longest: number) =>
      drawTree(treeNode(tree, chosen, only), room, (n) => measure(n, unit, longest), unit)
    let drawing = draw(190)
    if (drawing.width > room) drawing = draw(112)
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.key
    canvas.style.width = `${drawing.width}px`
    canvas.style.height = `${drawing.height + 44 * unit}px`
    const names = drawing.placed.map((p) => {
      const button = drawNode(p)
      button.type = "button"
      button.dataset.key = p.node.key
      return button
    })
    canvas.replaceChildren(drawBranches(drawing), ...names)
    known = new Set([
      ...everyone(tree.people).map((p) => String(p.id)),
      ...(tree.own.trim() ? ["own"] : []),
    ])
    if (focused) names.find((n) => n.dataset.key === focused)?.focus({ preventScroll: true })
    if (drawing.width > room + 1) {
      const at = drawing.placed.find((p) => p.node.person?.id === chosen) ?? drawing.placed[0]
      scroller.scrollLeft = at.x - room / 2
    }

    const person = everyone(tree.people).find((p) => p.id === chosen)
    const list = person ? person.from : tree.people
    about.hidden = !person
    if (person) {
      about.querySelector("h2")!.textContent = person.name
      if (love.value !== person.love) love.value = person.love
      fit()
      remove.textContent = `Remove ${person.name}`
    }
    form.querySelector("h2")!.textContent = person
      ? "Who inspired them?"
      : "Whose work do you love?"
    form.querySelector("label span")!.textContent = person
      ? "Up to three people"
      : "Up to three people whose work stays with you"
    const full = list.length >= MOST
    form.classList.toggle("is-full", full)
    form.querySelector(".full")!.textContent = full
      ? "This branch has its three. Choose one of them to keep climbing."
      : ""

    if (own.value !== tree.own) own.value = tree.own
    fit()
    const empty = tree.people.length === 0 && !tree.own
    get(".example").hidden = !empty
    get(".over").hidden = empty
    get(".over").textContent = tree.example ? "Plant my own tree" : "Start over"
    keep.disabled = empty
    get<HTMLButtonElement>(".picture").disabled = empty
    get(".tool-note").textContent = tree.example
      ? "This tree is an example. Your own tree stays on this device."
      : "Your tree stays on this device."
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault()
    const person = everyone(tree.people).find((p) => p.id === chosen)
    const list = person ? person.from : tree.people
    const added = name.value.trim().replace(/\s+/g, " ")
    if (!added || list.length >= MOST) return name.focus()
    if (list.some((p) => p.name.toLowerCase() === added.toLowerCase())) {
      say(`${added} is already on this branch.`)
      return name.focus()
    }
    const id = Math.max(YOU, ...everyone(tree.people).map((p) => p.id)) + 1
    list.push({ id, name: added, love: "", from: [] })
    if (!person) branch = id
    name.value = ""
    say(person ? `${added} inspired ${person.name}.` : `${added} is planted.`)
    changed()
    if (list.length < MOST) name.focus()
    else canvas.querySelector<HTMLElement>(`[data-key="${id}"]`)?.focus()
  })

  love.addEventListener("input", () => {
    const person = everyone(tree.people).find((p) => p.id === chosen)
    if (!person) return
    typed()
    person.love = love.value
    fit()
    if (isKept) store()
  })

  own.addEventListener("keydown", (e) => {
    if (e.key === "Enter") e.preventDefault()
  })
  own.addEventListener("input", () => {
    typed()
    tree.own = own.value.replace(/\s*\n\s*/g, " ")
    changed()
  })

  remove.addEventListener("click", () => {
    const found = findParent(tree, chosen)
    if (!found) return
    remember()
    const at = found.list.findIndex((p) => p.id === chosen)
    const [gone] = found.list.splice(at, 1)
    const above = everyone(gone.from).length
    chosen = found.below?.id ?? YOU
    say(`Removed ${gone.name}${above ? ` and ${above} above them` : ""}.`, true)
    changed()
    undo.focus()
  })

  undo.addEventListener("click", () => {
    if (!before) return
    ;({ tree, chosen, isKept } = before)
    say("Your tree is back.")
    changed()
    canvas.querySelector<HTMLElement>("[aria-pressed=true]")?.focus()
  })

  keep.addEventListener("click", () => {
    isKept = store()
    say(
      isKept
        ? "Kept on this device. Changes you make from here are kept too."
        : "Your browser isn’t letting this page keep your tree. You can save it as a picture instead.",
    )
  })

  get(".picture").addEventListener("click", () => {
    const root = getComputedStyle(document.documentElement)
    savePicture(tree, (v) => root.getPropertyValue(v).trim())
    say("Your picture is saved.")
  })

  get(".example").addEventListener("click", () => {
    tree = parseTree(EXAMPLE)!
    choose(everyone(tree.people).find((p) => p.name === "Dr. Cohen")!.id)
    say("")
    canvas.querySelector<HTMLElement>("[aria-pressed=true]")?.focus({ preventScroll: true })
  })

  get(".over").addEventListener("click", () => {
    const wasExample = tree.example
    if (!wasExample) remember()
    tree = emptyTree()
    chosen = YOU
    branch = undefined
    isKept = false
    forget()
    say(wasExample ? "" : "Your tree is cleared.", !wasExample)
    render()
    name.focus()
  })

  let room = 0
  const resize = new ResizeObserver(() => {
    if (scroller.clientWidth === room) return
    room = scroller.clientWidth
    render()
  })
  resize.observe(scroller)
  // Names are measured in the garden's own font, so measure again once it arrives.
  document.fonts?.load(`${TEXT}px "EB Garamond"`).then(() => tool.isConnected && render())
  window.addCleanup(() => resize.disconnect())
}

document.addEventListener("nav", () => {
  document.querySelectorAll<HTMLElement>(".center .family-tree").forEach(setUp)
})
