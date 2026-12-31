import { ComponentChildren } from "preact"
import { Element, Root } from "hast"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import ContentConstructor from "../pages/Content"
import { getDate } from "../Date"
import { htmlToJsx } from "../../util/jsx"
import { resolveRelative } from "../../util/path"
import {
  GARDEN,
  STAGES,
  Stage,
  byTitle,
  bySlug,
  getPillars,
  getPrompt,
  isNote,
  isTool,
  noteTitle,
  text,
} from "../../util/garden"
import { NoteCard, stageName } from "./shared"
import { ToolPage } from "./ToolPage"
import { tools } from "../tools"
import { concatenateResources } from "../../util/resources"
// @ts-ignore
import script from "../scripts/garden.inline"

type File = QuartzComponentProps["allFiles"][number]

const stageMeaning: Record<Stage, string> = {
  sunrise: "Mostly bullet points",
  "high noon": "Converted to prose",
  sunset: "Connected",
}

const SunPath = () => (
  <figure class="sun-path">
    <svg viewBox="0 0 540 200" aria-hidden="true">
      <path d="M0 190 H540" />
      <path d="M90 190 A180 160 0 0 1 450 190" />
      <circle cx="90" cy="190" r="22" />
      <circle cx="270" cy="30" r="22" />
      <circle cx="450" cy="190" r="22" />
    </svg>
    <ol aria-label="How a note grows">
      {STAGES.map((stage) => (
        <li>
          <strong>{stageName(stage)}</strong>
          {stageMeaning[stage]}
        </li>
      ))}
    </ol>
  </figure>
)

/** One note's journal prompt a day. The page holds them all, and the script picks by the date. */
const DailyPrompt = ({ from, notes }: { from: File["slug"]; notes: File[] }) => {
  const prompts = notes
    .map((note) => ({ note, prompt: getPrompt(note) }))
    .filter(({ prompt }) => prompt)
    .sort((a, b) => (a.note.slug! < b.note.slug! ? -1 : 1))
  if (prompts.length === 0) return null
  return (
    <section class="daily-prompt">
      <h2>Today’s question</h2>
      {prompts.map(({ note, prompt }, i) => (
        <div class="prompt" hidden={i > 0}>
          <p>{prompt}</p>
          <p class="source">
            From <a href={resolveRelative(from!, note.slug!)}>{noteTitle(note)}</a>
          </p>
        </div>
      ))}
    </section>
  )
}

const Home = ({ fileData, tree, allFiles }: QuartzComponentProps) => {
  const from = fileData.slug!
  const nodes = (tree as Root).children.filter((n): n is Element => n.type === "element")
  const jsx = (children: Root["children"]) =>
    htmlToJsx(fileData.filePath!, { type: "root", children } as Root) as ComponentChildren

  const heading = nodes.find((n) => n.tagName === "h1")
  const definition = nodes.find((n) => n.tagName === "blockquote")
  const paragraphs = nodes.filter((n) => n.tagName === "p")
  const closing = paragraphs[paragraphs.length - 1]

  const notes = allFiles.filter(isNote)
  // Anything else written in index.md still appears, below the parts with a set place.
  const placed = [heading, definition, closing]
  const rest = nodes.filter((n) => !placed.includes(n) && n.tagName !== "hr")

  const picks = ((fileData.frontmatter?.start ?? []) as string[]).flatMap<File>(
    (title) => byTitle(allFiles, String(title)) ?? [],
  )

  return (
    <article class="home popover-hint">
      <header class="hero">
        <div>
          <h1>{heading ? text(heading) : fileData.frontmatter?.title}</h1>
          {definition && jsx([definition])}
        </div>
        <SunPath />
      </header>

      <DailyPrompt from={from} notes={notes} />

      {picks.length > 0 && (
        <section class="start">
          <h2>Where to start</h2>
          <ul class="cards">
            {picks.map((note) => (
              <NoteCard from={from} note={note} allFiles={allFiles} />
            ))}
          </ul>
          <a class="enter" href={resolveRelative(from, GARDEN)}>
            See all {notes.length} notes
          </a>
        </section>
      )}

      {rest.length > 0 && <section class="more">{jsx(rest)}</section>}
      {closing && <section class="closing">{jsx([closing])}</section>}
    </article>
  )
}

const Filter = (props: { name: string; label: string; options: [string, string][] }) => (
  <div class="filter" role="group" aria-label={props.label} data-filter={props.name}>
    <span>{props.label}</span>
    {props.options.map(([value, label]) => (
      <button type="button" value={value} aria-pressed="false">
        {label}
      </button>
    ))}
  </div>
)

const Garden = ({ fileData, tree, allFiles, cfg }: QuartzComponentProps) => {
  const time = (f: (typeof allFiles)[number]) => getDate(cfg, f)?.getTime() ?? 0
  const notes = allFiles.filter(isNote).sort((a, b) => time(b) - time(a))
  return (
    <article class="garden popover-hint">
      <header class="hero">
        <h1>{fileData.frontmatter?.title}</h1>
        {htmlToJsx(fileData.filePath!, tree) as ComponentChildren}
      </header>
      <div class="filters">
        <Filter
          name="pillar"
          label="Pillar"
          options={getPillars(allFiles).map((p) => [p.key, p.name])}
        />
        <Filter name="stage" label="Growth" options={STAGES.map((s) => [s, stageName(s)])} />
        <p class="count" role="status">
          {notes.length} notes
        </p>
      </div>
      <ul class="cards">
        {notes.map((note) => (
          <NoteCard from={fileData.slug!} note={note} allFiles={allFiles} />
        ))}
      </ul>
      <p class="no-match" hidden>
        No notes match all of these yet. <button type="button">Clear the filters</button>
      </p>
    </article>
  )
}

const LESSON = "what i learned"

// A note's closing lesson leaves the article for the side panel. On narrow screens it follows the note.
const Note = (props: QuartzComponentProps & { Content: QuartzComponent }) => {
  const { Content, ...rest } = props
  const { children } = props.tree as Root
  const start = children.findIndex(
    (n) =>
      n.type === "element" && /^h[2-6]$/.test(n.tagName) && text(n).trim().toLowerCase() === LESSON,
  )
  if (start < 0) return <Content {...rest} />

  const heading = children[start] as Element
  const part = (nodes: Root["children"]) => ({ type: "root", children: nodes }) as Root
  return (
    <>
      <a class="to-lesson" href={`#${heading.properties.id}`}>
        Skip to what I learned
      </a>
      <Content {...rest} tree={part(children.slice(0, start))} />
      <aside class="lesson popover-hint" aria-labelledby={String(heading.properties.id)}>
        <div>
          {htmlToJsx(props.fileData.filePath!, part(children.slice(start))) as ComponentChildren}
        </div>
      </aside>
    </>
  )
}

export default (() => {
  const Content = ContentConstructor()
  const GardenContent: QuartzComponent = (props: QuartzComponentProps) => {
    if (props.fileData.slug === "index") return <Home {...props} />
    if (props.fileData.slug === GARDEN && bySlug(props.allFiles, GARDEN))
      return <Garden {...props} />
    if (isTool(props.fileData)) return <ToolPage {...props} />
    return <Note {...props} Content={Content} />
  }
  GardenContent.css = concatenateResources(...Object.values(tools).map((tool) => tool.css))
  GardenContent.afterDOMLoaded = concatenateResources(
    script,
    ...Object.values(tools).map((tool) => tool.afterDOMLoaded),
  )
  return GardenContent
}) satisfies QuartzComponentConstructor
