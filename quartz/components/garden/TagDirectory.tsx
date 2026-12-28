import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import TagContentConstructor from "../pages/TagContent"
import { Date as DateText, getDate } from "../Date"
import { resolveRelative } from "../../util/path"
import { STAGES, feelingsOf, getStage, isNote, noteTitle } from "../../util/garden"
import { GrowthStage } from "./shared"
// @ts-ignore
import script from "../scripts/directory.inline"

type File = QuartzComponentProps["allFiles"][number]

const columns = ["Note", "Growth", "Chasing", "Last tended"]

/** A tag page: a sortable table of every note with the tag, like an Obsidian base. */
const TagDirectory: QuartzComponent = ({ fileData, allFiles, cfg }: QuartzComponentProps) => {
  const tag = fileData.slug!.slice("tags/".length)
  const time = (f: File) => getDate(cfg, f)?.getTime() ?? 0
  const notes = allFiles
    .filter((f) => isNote(f) && f.frontmatter?.tags?.includes(tag))
    .sort((a, b) => time(b) - time(a) || noteTitle(a).localeCompare(noteTitle(b)))
  return (
    <section class="directory popover-hint">
      <p class="count">
        {notes.length} {notes.length === 1 ? "note" : "notes"}
      </p>
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" aria-sort={column === "Last tended" ? "descending" : undefined}>
                <button type="button">{column}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => {
            const stage = getStage(note, allFiles)
            const feelings = feelingsOf(note, allFiles).join(", ")
            const tended = getDate(cfg, note)
            return (
              <tr>
                <th scope="row" data-sort={noteTitle(note)}>
                  <a class="internal" href={resolveRelative(fileData.slug!, note.slug!)}>
                    {noteTitle(note)}
                  </a>
                </th>
                <td data-label="Growth" data-sort={stage ? STAGES.indexOf(stage) + 1 : 0}>
                  {stage && <GrowthStage stage={stage} />}
                </td>
                <td data-label="Chasing" data-sort={feelings}>
                  {feelings}
                </td>
                <td data-label="Last tended" data-sort={time(note)}>
                  {tended && <DateText date={tended} locale={cfg.locale} />}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

export default (() => {
  const TagIndex = TagContentConstructor()
  const Page: QuartzComponent = (props: QuartzComponentProps) =>
    props.fileData.slug === "tags/index" ? <TagIndex {...props} /> : <TagDirectory {...props} />
  Page.css = TagIndex.css
  Page.afterDOMLoaded = script
  return Page
}) satisfies QuartzComponentConstructor
