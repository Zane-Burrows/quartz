import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { FullSlug, pathToRoot, resolveRelative } from "../../util/path"
import SearchConstructor from "../Search"
import { GARDEN, bySlug, noteTitle } from "../../util/garden"

interface Options {
  /** Slugs of the pages to link to, in order. */
  links: string[]
}

export default ((opts: Options) => {
  const Search = SearchConstructor()

  const SiteNav: QuartzComponent = (props: QuartzComponentProps) => {
    const { fileData, allFiles, cfg } = props
    const slug = fileData.slug!
    const pages = opts.links.flatMap<(typeof allFiles)[number]>(
      (link) => bySlug(allFiles, link) ?? [],
    )
    return (
      <div class="site-nav">
        <a class="site-title" href={pathToRoot(slug)}>
          {cfg.pageTitle}
        </a>
        <nav aria-label="Main">
          {pages.map((page) => (
            <a
              href={resolveRelative(slug, page.slug as FullSlug)}
              aria-current={page.slug === slug ? "page" : undefined}
            >
              {page.slug === GARDEN ? "The garden" : noteTitle(page)}
            </a>
          ))}
          <Search {...props} />
        </nav>
      </div>
    )
  }

  SiteNav.css = Search.css
  SiteNav.afterDOMLoaded = Search.afterDOMLoaded
  return SiteNav
}) satisfies QuartzComponentConstructor<Options>
