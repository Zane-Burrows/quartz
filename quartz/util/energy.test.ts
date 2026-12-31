import test, { describe } from "node:test"
import assert from "node:assert"
import { MAX_AWAKE, MIN_AWAKE, RHYTHMS, clock, energyOf, span } from "./energy"

describe("energy", () => {
  test("the approved sample day", () => {
    const { parts } = energyOf({ wake: 6, bed: 21, rhythm: "morning" })
    assert.deepStrictEqual(
      parts.map((p) => span(6 + p.start, 6 + p.end)),
      [
        "6:00 to 7:30 am",
        "7:30 to 11:00 am",
        "11:00 am to 3:30 pm",
        "3:30 to 6:00 pm",
        "6:00 to 9:00 pm",
      ],
    )
    assert.strictEqual(parts.find((p) => p.best)?.name, "First peak")
  })

  test("the hours to protect are always for focus work", () => {
    for (const rhythm of RHYTHMS) {
      const best = energyOf({ wake: 7, bed: 23, rhythm }).parts.filter((p) => p.best)
      assert.deepStrictEqual(
        best.map((p) => p.activity),
        ["Focus work"],
      )
    }
  })

  test("every allowed day has five parts in order, and fills the day", () => {
    for (const rhythm of RHYTHMS) {
      for (let wake = 0; wake < 24; wake += 0.5) {
        for (let awake = MIN_AWAKE; awake <= MAX_AWAKE; awake += 0.5) {
          const day = energyOf({ wake, bed: (wake + awake) % 24, rhythm })
          const label = `${rhythm} ${wake} ${awake}`
          assert.strictEqual(day.length, awake, label)
          assert.strictEqual(day.parts[0].start, 0, label)
          assert.strictEqual(day.parts[4].end, awake, label)
          for (const [i, part] of day.parts.entries()) {
            assert.ok(part.end - part.start >= 0.5, `${label}: ${part.name} is too short`)
            if (i > 0) assert.strictEqual(part.start, day.parts[i - 1].end, label)
          }
        }
      }
    }
  })

  test("night people do their focus work in the second wind", () => {
    const night = energyOf({ wake: 9, bed: 1, rhythm: "night" })
    assert.strictEqual(night.parts.find((p) => p.best)?.name, "Second wind")
    assert.ok(night.at(night.secondWind) > night.at(night.firstPeak))
  })

  test("clock times", () => {
    assert.strictEqual(clock(0), "12:00 am")
    assert.strictEqual(clock(12), "12:00 pm")
    assert.strictEqual(clock(25.5), "1:30 am")
    assert.strictEqual(span(22.5, 25), "10:30 pm to 1:00 am")
  })
})
