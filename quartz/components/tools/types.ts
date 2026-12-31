import { JSX } from "preact"
import { StringResource } from "../../util/resources"

/** The markup of one garden tool, with its own styles and the script that runs it. */
export interface GardenTool {
  (): JSX.Element
  css?: StringResource
  afterDOMLoaded?: StringResource
}
