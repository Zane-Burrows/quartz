import { Root } from "hast"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../types"
import { FullSlug, simplifySlug } from "../../util/path"

/** Shows links to notes that don't exist yet as faded text. Must run after CrawlLinks. */
export const UnplantedLinks: QuartzTransformerPlugin = () => ({
  name: "UnplantedLinks",
  htmlPlugins(ctx) {
    return [
      () => (tree: Root) => {
        const planted = new Set(ctx.allSlugs.map((s) => simplifySlug(s)))
        visit(tree, "element", (node) => {
          const slug = node.properties?.["data-slug"]
          if (node.tagName !== "a" || typeof slug !== "string") return
          if (planted.has(simplifySlug(slug as FullSlug)) || slug.startsWith("tags/")) return
          node.tagName = "span"
          node.properties = { className: ["unplanted"], title: "This note isn't written yet" }
        })
      },
    ]
  },
})
