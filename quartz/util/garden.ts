import { Element, ElementContent, Root, RootContent } from "hast"
import { QuartzPluginData } from "../plugins/vfile"
import { FullSlug, simplifySlug } from "./path"

/**
 * Everything the garden pages show is read from the notes themselves:
 *  - pillars:  the folders, plus the "Live for ..." note inside each one
 *  - feelings: the lists in "chase a feeling"
 *  - time of day: the "Morning: [[Live for Myself]]" lines in "build out routine"
 *  - growth:   `stages` in the frontmatter of garden.md (or `stage` in a note)
 *  - starting points: `start` in the frontmatter of index.md
 */

export const GARDEN = "garden" as FullSlug
const FEELINGS = "chase-a-feeling"
const ROUTINE = "build-out-routine"

export const STAGES = ["sunrise", "high noon", "sunset"] as const
export type Stage = (typeof STAGES)[number]

type File = QuartzPluginData
type AnyNode = Root | RootContent | ElementContent

export interface Pillar {
  key: string
  name: string
  slug: FullSlug
}

const isElement = (n: AnyNode, tag?: string): n is Element =>
  n.type === "element" && (tag === undefined || n.tagName === tag)

export function text(node: AnyNode): string {
  if (node.type === "text") return node.value
  if (isElement(node) && (node.properties?.role === "anchor" || node.tagName === "svg")) return ""
  return "children" in node ? (node.children as AnyNode[]).map(text).join("") : ""
}

export function findAll(node: AnyNode, tag: string): Element[] {
  if (!("children" in node)) return []
  return (node.children as AnyNode[]).flatMap((c) => [
    ...(isElement(c, tag) ? [c] : []),
    ...findAll(c, tag),
  ])
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const normalize = (s: string) => s.trim().toLowerCase()

export const noteTitle = (f: File) => capitalize(f.frontmatter?.title ?? f.slug ?? "")
export const bySlug = (files: File[], slug: string) => files.find((f) => f.slug === slug)
export const byTitle = (files: File[], title: string) =>
  files.find((f) => normalize(f.frontmatter?.title ?? "") === normalize(title))

const isFolderIndex = (f: File) => f.slug!.endsWith("/index")
const isPillarPage = (f: File) => /^[^/]+\/Live-for-[^/]+$/.test(f.slug!)

export function getPillars(files: File[]): Pillar[] {
  const order = (bySlug(files, "index")?.links ?? []) as string[]
  const rank = (f: File) => {
    const i = order.indexOf(simplifySlug(f.slug!))
    return i < 0 ? order.length : i
  }
  return files
    .filter(isPillarPage)
    .sort((a, b) => rank(a) - rank(b))
    .map((f) => ({ key: f.slug!.split("/")[0], name: noteTitle(f), slug: f.slug! }))
}

export const pillarOf = (f: File, pillars: Pillar[]) =>
  pillars.find((p) => f.slug!.startsWith(p.key + "/"))

/** A growing note, as opposed to the home page, the garden index and the pillar pages. */
export const isNote = (f: File) =>
  f.slug !== "index" && f.slug !== GARDEN && !isFolderIndex(f) && !isPillarPage(f)

export function getStage(f: File, files: File[]): Stage | undefined {
  const own = normalize(String(f.frontmatter?.stage ?? ""))
  if (STAGES.includes(own as Stage)) return own as Stage
  const listed = (bySlug(files, GARDEN)?.frontmatter?.stages ?? {}) as Record<string, unknown>
  return STAGES.find((stage) => {
    const titles = listed[stage]
    return (
      Array.isArray(titles) &&
      titles.some((t) => normalize(String(t)) === normalize(f.frontmatter?.title ?? ""))
    )
  })
}

/** Pairs each paragraph with the list that directly follows it. */
function labelledLists(f?: File): { label: Element; items: string[] }[] {
  const nodes = (f?.htmlAst?.children ?? []).filter((n): n is Element => isElement(n))
  return nodes.flatMap((label, i) => {
    const list = nodes[i + 1]
    if (label.tagName !== "p" || !list || list.tagName !== "ul") return []
    return [{ label, items: findAll(list, "li").map((li) => text(li).trim()) }]
  })
}

const linkedSlugs = (node: Element) =>
  findAll(node, "a").flatMap((a) =>
    typeof a.properties["data-slug"] === "string" ? [a.properties["data-slug"]] : [],
  )

export interface Feeling {
  name: string
  notes: string[]
}

export function getFeelings(files: File[]): Feeling[] {
  return labelledLists(bySlug(files, FEELINGS)).flatMap(({ label, items }) => {
    const notes = linkedSlugs(label)
    if (notes.length === 0) return []
    return items.map((item) => ({ name: item.split(" - ")[0].trim(), notes }))
  })
}

export const feelingsOf = (f: File, files: File[]) =>
  getFeelings(files)
    .filter((feeling) => feeling.notes.includes(f.slug!))
    .map((feeling) => feeling.name)

/** Pillars in the order of the day, each with its time. Pillars without a time come last. */
export function getDay(files: File[]): { pillar: Pillar; time?: string }[] {
  const pillars = getPillars(files)
  const timed = labelledLists(bySlug(files, ROUTINE)).flatMap(({ label }) => {
    const pillar = pillars.find((p) => linkedSlugs(label).includes(p.slug))
    return pillar ? [{ pillar, time: text(label).split(":")[0].trim() }] : []
  })
  const rest = pillars.filter((p) => !timed.some((t) => t.pillar === p))
  return [...timed, ...rest.map((pillar) => ({ pillar }))]
}

/** The first line of a note, without the "term - " that opens a definition. */
export function getExcerpt(f: File): string {
  if (f.frontmatter?.description) return f.frontmatter.description
  const nodes = (f.htmlAst?.children ?? []).filter((n): n is Element => isElement(n))
  const first = nodes.find((n) => /^(p|blockquote|h[1-6])$/.test(n.tagName) && text(n).trim())
  if (!first) return ""
  let line = text(first).trim()
  // A note may open with a bare link to its parent, followed by a new sentence.
  const [lead, next] = first.children
  if (lead && next && isElement(lead, "a") && /^\s+[A-Z]/.test(text(next))) {
    line = line.slice(text(lead).length).trim()
  }
  line = line.replace(/^[^-.,;:]{1,40} - /, "")
  if (line.length > 150) line = line.slice(0, 150).replace(/\s+\S*$/, "") + "…"
  line = capitalize(line)
  return /[.!?…]$/.test(line) ? line : line + "."
}
