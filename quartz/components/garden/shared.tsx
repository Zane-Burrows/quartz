import { QuartzPluginData } from "../../plugins/vfile"
import { FullSlug, resolveRelative } from "../../util/path"
import {
  Stage,
  feelingsOf,
  getExcerpt,
  getPillars,
  getStage,
  noteTitle,
  pillarOf,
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
  const pillar = pillarOf(note, getPillars(allFiles))
  const stage = getStage(note, allFiles)
  return (
    <li
      class="note-card"
      data-pillar={pillar?.key ?? "all"}
      data-stage={stage}
      data-feelings={feelingsOf(note, allFiles).join("|")}
    >
      <p class="pillar-label">{pillar?.name ?? "All three pillars"}</p>
      <h3>
        <a href={resolveRelative(from, note.slug!)}>{noteTitle(note)}</a>
      </h3>
      <p class="excerpt">{getExcerpt(note)}</p>
      {stage && <GrowthStage stage={stage} />}
    </li>
  )
}
