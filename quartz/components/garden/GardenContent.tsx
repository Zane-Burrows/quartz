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
  getDay,
  getFeelings,
  getPillars,
  isNote,
  noteTitle,
  pillarOf,
  text,
} from "../../util/garden"
import { NoteCard, stageName } from "./shared"
// @ts-ignore
import script from "../scripts/garden.inline"

type File = QuartzComponentProps["allFiles"][number]

const stageMeaning: Record<Stage, string> = {
  sunrise: "Mostly bullet points",
  "high noon": "Converted to prose",
  sunset: "Connected, and revisited at least three times",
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

const Home = ({ fileData, tree, allFiles }: QuartzComponentProps) => {
  const from = fileData.slug!
  const nodes = (tree as Root).children.filter((n): n is Element => n.type === "element")
  const jsx = (children: Root["children"]) =>
    htmlToJsx(fileData.filePath!, { type: "root", children } as Root) as ComponentChildren

  const [heading, pillarHeading] = nodes.filter((n) => n.tagName === "h1")
  const definition = nodes.find((n) => n.tagName === "blockquote")
  const paragraphs = nodes.filter((n) => n.tagName === "p")
  const closing = paragraphs[paragraphs.length - 1]

  const pillars = getPillars(allFiles)
  const notes = allFiles.filter(isNote)
  const isPillarLink = (n: Element) =>
    /^h[2-6]$/.test(n.tagName) && pillars.some((p) => p.name === text(n).trim())
  // Anything else written in index.md still appears, below the parts with a set place.
  const placed = [heading, pillarHeading, definition, closing]
  const rest = nodes.filter((n) => !placed.includes(n) && !isPillarLink(n) && n.tagName !== "hr")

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

      <section class="pillars">
        <h2>{pillarHeading ? text(pillarHeading) : "Pillars"}</h2>
        <ul>
          {getDay(allFiles).map(({ pillar, time }) => (
            <li data-pillar={pillar.key}>
              {time && <p class="pillar-label">{time}</p>}
              <h3>
                <a href={resolveRelative(from, pillar.slug)}>{pillar.name}</a>
              </h3>
              <ul>
                {notes
                  .filter((note) => pillarOf(note, pillars)?.key === pillar.key)
                  .map((note) => (
                    <li>
                      <a href={resolveRelative(from, note.slug!)}>{noteTitle(note)}</a>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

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
        <Filter
          name="feelings"
          label="Chasing"
          options={getFeelings(allFiles).map((f) => [f.name, f.name])}
        />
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

export default (() => {
  const Content = ContentConstructor()
  const GardenContent: QuartzComponent = (props: QuartzComponentProps) => {
    if (props.fileData.slug === "index") return <Home {...props} />
    if (props.fileData.slug === GARDEN && bySlug(props.allFiles, GARDEN))
      return <Garden {...props} />
    return <Content {...props} />
  }
  GardenContent.afterDOMLoaded = script
  return GardenContent
}) satisfies QuartzComponentConstructor
