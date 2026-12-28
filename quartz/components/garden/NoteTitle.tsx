import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative } from "../../util/path"
import { getPillars, noteTitle, pillarsOf } from "../../util/garden"

const NoteTitle: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const pillars = pillarsOf(fileData, getPillars(allFiles))
  return (
    <div class="note-title">
      {pillars.length > 0 && (
        <p class="pillar-label">
          {pillars.map((pillar) => (
            <a href={resolveRelative(fileData.slug!, pillar.slug)} data-accent={pillar.key}>
              {pillar.name}
            </a>
          ))}
        </p>
      )}
      <h1>{noteTitle(fileData)}</h1>
    </div>
  )
}

export default (() => NoteTitle) satisfies QuartzComponentConstructor
