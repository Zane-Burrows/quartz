import { GardenTool } from "./types"
// @ts-ignore
import script from "../scripts/familyTree.inline"
import style from "../styles/familyTree.scss"

/** The creator family tree. The page holds its parts, and familyTree.inline.ts grows the tree. */
const FamilyTree: GardenTool = () => (
  <section class="tool family-tree" aria-label="Creator family tree">
    <p>
      Plant up to three people whose work you love, such as a creator or a teacher. Then choose one,
      and climb to the people who inspired them.
    </p>
    <noscript>
      <p>This tool needs JavaScript to grow your tree.</p>
    </noscript>

    <div class="branches" role="group" aria-label="Branch to climb" hidden></div>
    <div class="tree" role="group" aria-label="Your creative family tree">
      <div class="drawing"></div>
    </div>

    <div class="chosen">
      <div class="about">
        <h2></h2>
        <label>
          <span>What I love about their work</span>
          <textarea rows={2} maxLength={200}></textarea>
        </label>
        <button type="button" class="quiet remove"></button>
      </div>
      <form>
        <h2></h2>
        <label>
          <span></span>
          <input type="text" maxLength={40} placeholder="Add a name" autocomplete="off" />
        </label>
        <button type="submit" class="tool-button">
          Add
        </button>
        <p class="full"></p>
      </form>
    </div>

    <div class="own">
      <h2>Start your own branch</h2>
      <label>
        <span>What will you carry from them into your own work?</span>
        <input type="text" maxLength={80} placeholder="I will..." autocomplete="off" />
      </label>
    </div>

    <div class="actions">
      <button type="button" class="tool-button keep">
        Keep this tree
      </button>
      <button type="button" class="pill picture">
        Save as a picture
      </button>
      <button type="button" class="quiet example">
        See an example
      </button>
      <button type="button" class="quiet over">
        Start over
      </button>
    </div>
    <p class="status">
      <span role="status"></span>{" "}
      <button type="button" class="quiet undo" hidden>
        Undo
      </button>
    </p>
    <p class="tool-note"></p>
  </section>
)

FamilyTree.css = style
FamilyTree.afterDOMLoaded = script

export default FamilyTree
