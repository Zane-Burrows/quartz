import { ComponentChildren } from "preact"
import { Element, Root } from "hast"
import { QuartzComponentProps } from "../types"
import { htmlToJsx } from "../../util/jsx"
import { resolveRelative } from "../../util/path"
import { byTitle, isTool, noteTitle } from "../../util/garden"
import { tools } from "../tools"

/** A page in Garden Tools: its opening paragraph, the tool, then the rest of the page. */
export const ToolPage = ({ fileData, tree, allFiles }: QuartzComponentProps) => {
  const Tool = tools[fileData.frontmatter!.tool as string]
  if (!Tool) throw new Error(`No garden tool is called "${fileData.frontmatter!.tool}"`)
  const nodes = (tree as Root).children.filter((n): n is Element => n.type === "element")
  const jsx = (children: Root["children"]) =>
    htmlToJsx(fileData.filePath!, { type: "root", children } as Root) as ComponentChildren
  const from = byTitle(allFiles, String(fileData.frontmatter!.from ?? ""))
  return (
    <article class="tool-page popover-hint">
      {jsx(nodes.slice(0, 1))}
      {from && (
        <p class="tool-from">
          From{" "}
          <a class="internal" href={resolveRelative(fileData.slug!, from.slug!)}>
            {noteTitle(from)}
          </a>
        </p>
      )}
      <Tool />
      {jsx(nodes.slice(1))}
    </article>
  )
}

/** The Garden Tools section: its introduction and a card for each tool. */
export const ToolList = ({ fileData, tree, allFiles }: QuartzComponentProps) => {
  const pages = allFiles.filter(isTool).sort((a, b) => noteTitle(a).localeCompare(noteTitle(b)))
  return (
    <article class="tool-list popover-hint">
      {htmlToJsx(fileData.filePath!, tree) as ComponentChildren}
      <ul class="cards">
        {pages.map((page) => {
          const from = byTitle(allFiles, String(page.frontmatter?.from ?? ""))
          return (
            <li class="note-card" data-accent="all">
              {from && <p class="pillar-label">From {noteTitle(from)}</p>}
              <h3>
                <a href={resolveRelative(fileData.slug!, page.slug!)}>{noteTitle(page)}</a>
              </h3>
              <p class="excerpt">{page.frontmatter?.description}</p>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
