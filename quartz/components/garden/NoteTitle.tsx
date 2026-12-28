import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative } from "../../util/path"
import { getPillars, noteTitle, pillarOf } from "../../util/garden"

const NoteTitle: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const pillar = pillarOf(fileData, getPillars(allFiles))
  const showPillar = pillar && pillar.slug !== fileData.slug
  return (
    <div class="note-title" data-pillar={pillar?.key}>
      {showPillar && (
        <p class="pillar-label">
          <a href={resolveRelative(fileData.slug!, pillar.slug)}>{pillar.name}</a>
        </p>
      )}
      <h1>{noteTitle(fileData)}</h1>
    </div>
  )
}

export default (() => NoteTitle) satisfies QuartzComponentConstructor
