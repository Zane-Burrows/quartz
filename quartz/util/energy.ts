/**
 * Sketches a day of energy from when someone wakes, sleeps and feels most alert.
 *
 * It follows the three process model of alertness (Ingre et al. 2014, PMC4203690): energy drains
 * while awake, follows the body clock, and is held down just after waking. Two parts are our own:
 * the 12-hour rhythm is stronger, so the afternoon dip shows, and the body clock is set by the
 * reader's answer. The result is a shape, not a score.
 */

export const RHYTHMS = ["morning", "between", "night"] as const
export type Rhythm = (typeof RHYTHMS)[number]

export interface Day {
  /** Hours after midnight, in half hours. */
  wake: number
  bed: number
  rhythm: Rhythm
}

export interface Part {
  name: string
  activity: string
  /** Hours after waking. */
  start: number
  end: number
  /** The hours to protect for the hardest thinking. */
  best: boolean
}

export interface Energy {
  /** Hours awake. */
  length: number
  /** Energy at a number of hours after waking. */
  at: (hours: number) => number
  parts: Part[]
  firstPeak: number
  dip: number
  secondWind: number
}

export const MIN_AWAKE = 12
export const MAX_AWAKE = 20

const PARTS = ["Waking up", "First peak", "The dip", "Second wind", "Winding down"]

const ACTIVITIES: Record<Rhythm, string[]> = {
  morning: [
    "Plan what matters most",
    "Writing and analysis",
    "Brainstorm and outline",
    "Admin and meetings",
    "Loved ones, then rest",
  ],
  between: [
    "Brainstorm and outline",
    "Writing and analysis",
    "A short walk, then ideas",
    "Admin and light tasks",
    "Loved ones, then rest",
  ],
  night: [
    "Light, easy tasks",
    "Admin and planning",
    "Brainstorm and outline",
    "Writing and analysis",
    "Loose ideas, then rest",
  ],
}

/** Hours after waking when the body clock is at its highest. */
const CLOCK_PEAK: Record<Rhythm, number> = { morning: 7.6, between: 9.2, night: 10.6 }

const mod24 = (h: number) => ((h % 24) + 24) % 24

export const hoursAwake = ({ wake, bed }: Pick<Day, "wake" | "bed">) => mod24(bed - wake)

export function energyOf(day: Day): Energy {
  const length = hoursAwake(day)
  const asleep = 24 - length

  // Repeat the same day until the energy at waking settles.
  let atBed = 8
  let atWake = 14
  for (let i = 0; i < 40; i++) {
    atWake = 14.3 - (14.3 - atBed) * Math.exp(-0.3813 * asleep)
    atBed = 2.4 + (atWake - 2.4) * Math.exp(-0.0353 * length)
  }

  const at = (h: number) =>
    2.4 +
    (atWake - 2.4) * Math.exp(-0.0353 * h) +
    2.5 * Math.cos((Math.PI / 12) * (h - CLOCK_PEAK[day.rhythm])) -
    1.5 * Math.cos((Math.PI / 6) * (h - 7)) -
    5.72 * Math.exp(-1.51 * h)

  const STEP = 0.25
  const best = (from: number, to: number, better: (a: number, b: number) => boolean) => {
    let found = from
    for (let h = from; h <= to; h += STEP) if (better(at(h), at(found))) found = h
    return found
  }
  const firstPeak = best(1, 4.5, (a, b) => a > b)
  const dip = best(firstPeak, 10, (a, b) => a < b)
  const secondWind = best(dip, length, (a, b) => a > b)

  // A peak ends halfway down to the dip. Winding down begins once energy falls below the dip.
  let peakEnds = firstPeak
  while (at(peakEnds) > (at(firstPeak) + at(dip)) / 2) peakEnds += STEP
  let windBegins = dip
  while (at(windBegins) < (at(secondWind) + at(dip)) / 2) windBegins += STEP
  let windEnds = secondWind
  while (windEnds < length && at(windEnds) > at(dip)) windEnds += STEP

  const half = (h: number) => Math.round(h * 2) / 2
  const edges = [
    0,
    1.5,
    half(peakEnds),
    half(windBegins),
    // Always leave time to wind down.
    Math.min(half(windEnds), length - 1),
    length,
  ]
  const hardest = day.rhythm === "night" ? 3 : 1

  return {
    length,
    at,
    firstPeak,
    dip,
    secondWind,
    parts: PARTS.map((name, i) => ({
      name,
      activity: ACTIVITIES[day.rhythm][i],
      start: edges[i],
      end: edges[i + 1],
      best: i === hardest,
    })),
  }
}

const half = (h: number) => (mod24(h) < 12 ? "am" : "pm")
const digits = (h: number) => {
  const time = mod24(h)
  const minutes = Math.round((time % 1) * 60)
  return `${Math.floor(time) % 12 || 12}:${String(minutes).padStart(2, "0")}`
}

/** 13.5 becomes "1:30 pm". */
export const clock = (h: number) => `${digits(h)} ${half(h)}`

/** 7.5 to 11 becomes "7:30 to 11:00 am". */
export const span = (from: number, to: number) =>
  `${digits(from)}${half(from) === half(to) ? "" : ` ${half(from)}`} to ${clock(to)}`
