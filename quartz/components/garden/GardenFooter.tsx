import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { bySlug, findAll, text } from "../../util/garden"

const GardenFooter: QuartzComponent = ({ allFiles }: QuartzComponentProps) => {
  const home = bySlug(allFiles, "index")?.htmlAst
  const tagline = home && findAll(home, "h1")[0]
  return (
    <footer class="garden-footer">
      <p>{tagline && text(tagline)}</p>
    </footer>
  )
}

export default (() => GardenFooter) satisfies QuartzComponentConstructor
