import { GardenTool } from "./types"
import EnergyCalculator from "./EnergyCalculator"
import FamilyTree from "./FamilyTree"

/**
 * Every garden tool, by the name its page uses in `tool:`.
 *
 * To add one:
 *  1. Make its component in this folder, and its script in ../scripts/<name>.inline.ts.
 *  2. List it here.
 *  3. Write its page in content/Garden Tools, with `tool`, `from` (the note it grew out of)
 *     and `description` (for its card) in the frontmatter. The first paragraph goes above
 *     the tool, and everything after it goes below.
 */
export const tools: Record<string, GardenTool> = {
  energy: EnergyCalculator,
  "family-tree": FamilyTree,
}
