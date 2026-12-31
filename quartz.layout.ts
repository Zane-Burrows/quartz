import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

const isDesigned = (slug?: string) => slug === "index" || slug === "garden"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [
    Component.SiteNav({
      links: ["garden", "Garden-Tools/index", "chase-a-feeling", "build-out-routine"],
    }),
  ],
  afterBody: [
    Component.ConditionalRender({
      component: Component.LinkedFrom(),
      condition: (page) => !isDesigned(page.fileData.slug),
    }),
  ],
  footer: Component.GardenFooter(),
}

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    // The home page and the garden draw their own titles
    Component.ConditionalRender({
      component: Component.NoteTitle(),
      condition: (page) => !isDesigned(page.fileData.slug),
    }),
  ],
  left: [Component.AboutNote()],
  right: [],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.NoteTitle()],
  left: [],
  right: [],
}
