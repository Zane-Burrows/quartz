import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import FolderContentConstructor from "../pages/FolderContent"
import { TOOLS } from "../../util/garden"
import { ToolList } from "./ToolPage"

export default (() => {
  const FolderContent = FolderContentConstructor()
  const GardenFolder: QuartzComponent = (props: QuartzComponentProps) =>
    props.fileData.slug === TOOLS ? <ToolList {...props} /> : <FolderContent {...props} />
  GardenFolder.css = FolderContent.css
  return GardenFolder
}) satisfies QuartzComponentConstructor
