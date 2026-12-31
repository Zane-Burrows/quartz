import { Day, RHYTHMS, Rhythm, clock } from "../../util/energy"
import { GardenTool } from "./types"
// @ts-ignore
import script from "../scripts/energy.inline"

const start: Day = { wake: 6, bed: 21, rhythm: "morning" }

const rhythmName: Record<Rhythm, string> = {
  morning: "Morning",
  between: "In between",
  night: "Night",
}

const Time = ({ name, label, value }: { name: string; label: string; value: number }) => (
  <div class="time" role="group" aria-label={label} data-time={name} data-value={value}>
    <span>{label}</span>
    <div>
      <button type="button" value="-0.5" aria-label="30 minutes earlier">
        −
      </button>
      <output>{clock(value)}</output>
      <button type="button" value="0.5" aria-label="30 minutes later">
        +
      </button>
    </div>
  </div>
)

const EnergyCalculator: GardenTool = () => (
  <section class="tool energy" aria-label="Energy calculator">
    <h2>When does your day begin and end?</h2>
    <div class="times">
      <Time name="wake" label="I wake up" value={start.wake} />
      <Time name="bed" label="I go to bed" value={start.bed} />
    </div>
    <p class="limit" role="status"></p>

    <fieldset>
      <legend>When do you feel most alert?</legend>
      <div class="choices">
        {RHYTHMS.map((rhythm) => (
          <label class="choice">
            <input type="radio" name="rhythm" value={rhythm} checked={rhythm === start.rhythm} />
            <span>{rhythmName[rhythm]}</span>
          </label>
        ))}
      </div>
    </fieldset>

    <hr />

    <h2>Your energy today</h2>
    <svg class="curve" role="img"></svg>
    <ol class="parts"></ol>

    <hr />

    <p class="protect" aria-live="polite"></p>
    <button type="button" class="tool-button keep">
      Keep this day
    </button>
    <p class="tool-note">Your answers stay on this device.</p>
    <noscript>This tool needs JavaScript to draw your day.</noscript>
  </section>
)

EnergyCalculator.afterDOMLoaded = script

export default EnergyCalculator
