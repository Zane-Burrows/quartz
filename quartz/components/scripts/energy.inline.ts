import {
  Day,
  MAX_AWAKE,
  MIN_AWAKE,
  RHYTHMS,
  clock,
  energyOf,
  hoursAwake,
  span,
} from "../../util/energy"

const KEPT = "garden-energy-day"

const isDay = (d: any): d is Day =>
  !!d &&
  [d.wake, d.bed].every((h) => typeof h === "number" && h >= 0 && h < 24 && h % 0.5 === 0) &&
  RHYTHMS.includes(d.rhythm) &&
  hoursAwake(d) >= MIN_AWAKE &&
  hoursAwake(d) <= MAX_AWAKE

// Storage can be missing or blocked, and the tool works without it.
const readKept = (): Day | undefined => {
  try {
    const day = JSON.parse(localStorage.getItem(KEPT) ?? "null")
    return isDay(day) ? day : undefined
  } catch {
    return undefined
  }
}
const keep = (day: Day) => {
  try {
    localStorage.setItem(KEPT, JSON.stringify(day))
    return true
  } catch {
    return false
  }
}

const svg = (tag: string, attrs: Record<string, string | number>, text?: string) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag)
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value))
  if (text) node.textContent = text
  return node
}

document.addEventListener("nav", () => {
  const tool = document.querySelector<HTMLElement>(".tool.energy")
  if (!tool) return

  const find = <T extends Element>(selector: string) => tool.querySelector<T>(selector)!
  const curve = find<SVGSVGElement>(".curve")
  const list = find<HTMLOListElement>(".parts")
  const protect = find<HTMLElement>(".protect")
  const limit = find<HTMLElement>(".limit")
  const keepButton = find<HTMLButtonElement>(".keep")
  const times = [...tool.querySelectorAll<HTMLElement>("[data-time]")]
  const radios = [...tool.querySelectorAll<HTMLInputElement>("input[name=rhythm]")]

  const day: Day = readKept() ?? {
    wake: Number(times[0].dataset.value),
    bed: Number(times[1].dataset.value),
    rhythm: "morning",
  }

  const highlight = (index: number) => {
    for (const parent of [curve, list]) {
      parent.querySelectorAll("[data-part]").forEach((el) => {
        el.classList.toggle("on", Number(el.getAttribute("data-part")) === index)
      })
    }
  }

  const drawCurve = () => {
    const width = curve.clientWidth
    if (width === 0) return
    const energy = energyOf(day)
    const { length, at, parts } = energy
    const height = width < 420 ? 210 : 250
    const top = 44
    const base = height - 34
    const x = (h: number) => (h / length) * width
    const y = (h: number) => base - ((at(h) - 5) / (15 - 5)) * (base - top)
    const line = (from: number, to: number) => {
      const points: string[] = []
      for (let h = from; h < to; h += 0.125) points.push(`${x(h).toFixed(1)} ${y(h).toFixed(1)}`)
      points.push(`${x(to).toFixed(1)} ${y(to).toFixed(1)}`)
      return points.join(" L ")
    }

    curve.setAttribute("viewBox", `0 0 ${width} ${height}`)
    curve.setAttribute("height", String(height))
    curve.setAttribute(
      "aria-label",
      `Energy from ${clock(day.wake)} to ${clock(day.bed)}: a first peak around ${clock(day.wake + energy.firstPeak)}, a dip around ${clock(day.wake + energy.dip)} and a second wind around ${clock(day.wake + energy.secondWind)}.`,
    )
    curve.replaceChildren()

    parts.forEach((part, i) => {
      const area = svg("path", {
        d: `M ${line(part.start, part.end)} L ${x(part.end)} ${base} L ${x(part.start)} ${base} Z`,
        class: i === 1 || i === 3 ? "area high" : "area",
        "data-part": i,
      })
      area.addEventListener("pointerenter", () => highlight(i))
      curve.append(area)
    })
    curve.append(svg("path", { d: `M 0 ${base} H ${width}`, class: "axis" }))
    curve.append(svg("path", { d: `M ${line(0, length)}`, class: "line" }))

    // Text stays inside the chart, whatever hour it belongs to.
    const put = (text: string, h: number, atY: number, name: string) => {
      const label = svg("text", { y: atY, class: name }, text) as SVGTextElement
      curve.append(label)
      const w = label.getBBox().width
      label.setAttribute("x", String(Math.max(0, Math.min(width - w, x(h) - w / 2))))
      return label
    }
    put("First peak", energy.firstPeak, y(energy.firstPeak) - 14, "name")
    put("The dip", energy.dip, y(energy.dip) + 26, "name")
    put("Second wind", energy.secondWind, y(energy.secondWind) - 14, "name")

    const ticks = width < 420 ? 3 : 5
    for (let i = 0; i <= ticks; i++) {
      const h = Math.round((length * i) / ticks)
      const time = clock(day.wake + (i === ticks ? length : h)).replace(":00", "")
      put(time, i === ticks ? length : h, height - 8, "hour")
    }

    const now = new Date()
    const since = (now.getHours() + now.getMinutes() / 60 - day.wake + 24) % 24
    if (since <= length) {
      curve.append(svg("circle", { cx: x(since), cy: y(since), r: 7, class: "now" }))
      const dipLabel = Math.abs(x(since) - x(energy.dip)) < 60
      put("Now", since, y(since) + (dipLabel ? 48 : 26), "now")
    }
  }

  const draw = () => {
    for (const time of times) {
      const value = time.dataset.time === "wake" ? day.wake : day.bed
      time.querySelector("output")!.textContent = clock(value)
    }
    radios.forEach((radio) => (radio.checked = radio.value === day.rhythm))

    const { parts } = energyOf(day)
    list.replaceChildren(
      ...parts.map((part, i) => {
        const row = document.createElement("li")
        row.dataset.part = String(i)
        for (const [name, text] of [
          ["part", part.name],
          ["hours", span(day.wake + part.start, day.wake + part.end)],
          ["activity", part.activity],
        ]) {
          const cell = document.createElement("span")
          cell.className = name
          cell.textContent = text
          row.append(cell)
        }
        row.addEventListener("pointerenter", () => highlight(i))
        return row
      }),
    )

    const best = parts.find((part) => part.best)!
    protect.textContent = `Tomorrow, protect ${span(day.wake + best.start, day.wake + best.end)} for one thing that needs your full attention.`

    const kept = readKept()
    const same = !!kept && JSON.stringify(kept) === JSON.stringify(day)
    keepButton.textContent = same ? "Kept" : "Keep this day"
    drawCurve()
  }

  const onTime = (e: Event) => {
    const button = (e.target as Element).closest("button")
    const time = button?.closest<HTMLElement>("[data-time]")
    if (!button || !time) return
    const name = time.dataset.time as "wake" | "bed"
    const next = { ...day, [name]: (day[name] + Number(button.value) + 24) % 24 }
    const awake = hoursAwake(next)
    if (awake < MIN_AWAKE || awake > MAX_AWAKE) {
      limit.textContent = `The sketch works for days of ${MIN_AWAKE} to ${MAX_AWAKE} hours awake.`
      return
    }
    limit.textContent = ""
    Object.assign(day, next)
    draw()
  }
  const onRhythm = (e: Event) => {
    day.rhythm = (e.target as HTMLInputElement).value as Day["rhythm"]
    draw()
  }
  const onKeep = () => {
    if (keep({ wake: day.wake, bed: day.bed, rhythm: day.rhythm })) draw()
    else keepButton.textContent = "This browser can’t keep it"
  }
  const onLeave = () => highlight(-1)

  times.forEach((time) => time.addEventListener("click", onTime))
  radios.forEach((radio) => radio.addEventListener("change", onRhythm))
  keepButton.addEventListener("click", onKeep)
  tool.addEventListener("pointerleave", onLeave)
  let drawn = 0
  const resize = new ResizeObserver(() => {
    if (curve.clientWidth === drawn) return
    drawn = curve.clientWidth
    drawCurve()
  })
  resize.observe(curve)
  const minute = window.setInterval(drawCurve, 60_000)
  // The labels are measured, so draw again once the font is in.
  document.fonts?.ready.then(drawCurve)
  draw()

  window.addCleanup(() => {
    times.forEach((time) => time.removeEventListener("click", onTime))
    radios.forEach((radio) => radio.removeEventListener("change", onRhythm))
    keepButton.removeEventListener("click", onKeep)
    tool.removeEventListener("pointerleave", onLeave)
    resize.disconnect()
    window.clearInterval(minute)
  })
})
