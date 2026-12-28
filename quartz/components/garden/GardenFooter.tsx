import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative } from "../../util/path"
import { bySlug, findAll, getPillars, text } from "../../util/garden"

const GardenFooter: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const home = bySlug(allFiles, "index")?.htmlAst
  const tagline = home && findAll(home, "h1")[0]
  return (
    <footer class="garden-footer">
      <p>{tagline && text(tagline)}</p>
      <nav aria-label="Pillars">
        {getPillars(allFiles).map((p) => (
          <a href={resolveRelative(fileData.slug!, p.slug)}>{p.name}</a>
        ))}
      </nav>
    </footer>
  )
}

export default (() => GardenFooter) satisfies QuartzComponentConstructor
