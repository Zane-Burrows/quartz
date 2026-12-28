import { QuartzPluginData } from "../../plugins/vfile"
import { FullSlug, resolveRelative } from "../../util/path"
import {
  Stage,
  feelingsOf,
  getExcerpt,
  getPillars,
  getStage,
  noteTitle,
  pillarLabel,
  pillarsOf,
} from "../../util/garden"

// Where the sun stands above the horizon at each stage.
const sun: Record<Stage, [number, number]> = {
  sunrise: [5.5, 12],
  "high noon": [18, 5],
  sunset: [30.5, 12],
}

export const stageName = (stage: Stage) => stage.charAt(0).toUpperCase() + stage.slice(1)

export const GrowthStage = ({ stage }: { stage: Stage }) => (
  <span class="growth">
    <svg viewBox="0 0 36 18" width="36" height="18" aria-hidden="true">
      <path d="M5.5 16 V12 A12.5 7 0 0 1 30.5 12 V16" />
      <path d="M0 16.5 H36" />
      <circle cx={sun[stage][0]} cy={sun[stage][1]} r="4" />
    </svg>
    {stageName(stage)}
  </span>
)

interface NoteCardProps {
  from: FullSlug
  note: QuartzPluginData
  allFiles: QuartzPluginData[]
}

export const NoteCard = ({ from, note, allFiles }: NoteCardProps) => {
  const pillars = getPillars(allFiles)
  const { label, accent } = pillarLabel(note, pillars)
  const stage = getStage(note, allFiles)
  return (
    <li
      class="note-card"
      data-accent={accent}
      data-pillar={pillarsOf(note, pillars)
        .map((p) => p.key)
        .join("|")}
      data-stage={stage}
      data-feelings={feelingsOf(note, allFiles).join("|")}
    >
      <p class="pillar-label">{label}</p>
      <h3>
        <a href={resolveRelative(from, note.slug!)}>{noteTitle(note)}</a>
      </h3>
      <p class="excerpt">{getExcerpt(note)}</p>
      {stage && <GrowthStage stage={stage} />}
    </li>
  )
}
