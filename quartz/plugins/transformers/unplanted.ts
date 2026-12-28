import { Root } from "hast"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../types"
import { isPillarTag, tagName } from "../../util/garden"
import { FullSlug, simplifySlug } from "../../util/path"

/** Names tags in words, and shows links to notes that don't exist yet as faded text. Must run after CrawlLinks. */
export const UnplantedLinks: QuartzTransformerPlugin = () => ({
  name: "UnplantedLinks",
  htmlPlugins(ctx) {
    return [
      () => (tree: Root) => {
        const planted = new Set(ctx.allSlugs.map((s) => simplifySlug(s)))
        visit(tree, "element", (node) => {
          const slug = node.properties?.["data-slug"]
          if (node.tagName !== "a" || typeof slug !== "string") return
          if (slug.startsWith("tags/")) {
            const tag = slug.slice("tags/".length)
            node.children = [{ type: "text", value: tagName(tag) }]
            // Pillars are labels, not places to go.
            if (isPillarTag(tag)) {
              node.tagName = "span"
              node.properties = { "data-slug": slug }
            }
            return
          }
          if (planted.has(simplifySlug(slug as FullSlug))) return
          node.tagName = "span"
          node.properties = { className: ["unplanted"], title: "This note isn't written yet" }
        })
      },
    ]
  },
})
