import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { getPillars, noteTitle, pillarsOf } from "../../util/garden"

const NoteTitle: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const pillars = pillarsOf(fileData, getPillars(allFiles))
  return (
    <div class="note-title">
      {pillars.length > 0 && (
        <p class="pillar-label">
          {pillars.map((pillar) => (
            <span data-accent={pillar.key}>{pillar.name}</span>
          ))}
        </p>
      )}
      <h1>{noteTitle(fileData)}</h1>
    </div>
  )
}

export default (() => NoteTitle) satisfies QuartzComponentConstructor
