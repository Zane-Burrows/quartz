import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"
import * as Component from "./quartz/components"

const lightAcademia = {
  light: "#faf4e6", // cream, page ground
  lightgray: "#d3bf94", // rules
  gray: "#665145", // faded ink
  darkgray: "#2e1a16", // ink, body text
  dark: "#2e1a16", // ink, headings
  secondary: "#6b1a26", // maroon, links
  tertiary: "#80590c", // gold, links on hover
  highlight: "rgba(0, 0, 0, 0)",
  textHighlight: "#c79a3a55",
}

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Burrows Notes",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: true,
    analytics: {
      provider: "google",
      tagId: "G-SMPEQ898N0",
    },
    locale: "en-US",
    baseUrl: "burrowsnotes.com",
    ignorePatterns: ["private", "templates", ".obsidian"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        header: { name: "EB Garamond", weights: [400, 500] },
        body: { name: "EB Garamond", weights: [400, 500, 600], includeItalic: true },
        code: "EB Garamond",
      },
      colors: {
        // The garden has one look, so both modes share one palette.
        lightMode: lightAcademia,
        darkMode: lightAcademia,
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.UnplantedLinks(),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: "katex" }),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage({ pageBody: Component.GardenContent() }),
      Plugin.FolderPage({ pageBody: Component.GardenFolder() }),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // Comment out CustomOgImages to speed up build time
      Plugin.CustomOgImages(),
    ],
  },
}

export default config
