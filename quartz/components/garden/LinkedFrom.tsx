import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { simplifySlug } from "../../util/path"
import { NoteCard } from "./shared"

const LinkedFrom: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  // Tag pages already list their notes.
  if (fileData.slug!.startsWith("tags/")) return null
  const slug = simplifySlug(fileData.slug!)
  const notes = allFiles.filter(
    (f) => f.slug !== "index" && f.slug !== fileData.slug && f.links?.includes(slug),
  )
  if (notes.length === 0) return null
  return (
    <section class="linked-from">
      <h2>Notes that lead here</h2>
      <ul class="cards">
        {notes.map((note) => (
          <NoteCard from={fileData.slug!} note={note} allFiles={allFiles} />
        ))}
      </ul>
    </section>
  )
}

export default (() => LinkedFrom) satisfies QuartzComponentConstructor
