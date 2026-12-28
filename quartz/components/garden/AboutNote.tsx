import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { Date, getDate } from "../Date"
import { feelingsOf, getStage, isNote } from "../../util/garden"
import { GrowthStage } from "./shared"

const AboutNote: QuartzComponent = ({ fileData, allFiles, cfg }: QuartzComponentProps) => {
  if (!isNote(fileData)) return null
  const stage = getStage(fileData, allFiles)
  const feelings = feelingsOf(fileData, allFiles)
  const tended = getDate(cfg, fileData)
  return (
    <dl class="about-note">
      {stage && (
        <div>
          <dt>Growth</dt>
          <dd>
            <GrowthStage stage={stage} />
          </dd>
        </div>
      )}
      {feelings.length > 0 && (
        <div>
          <dt>Chasing</dt>
          <dd>{feelings.join(", ")}</dd>
        </div>
      )}
      {tended && (
        <div>
          <dt>Last tended</dt>
          <dd>
            <Date date={tended} locale={cfg.locale} />
          </dd>
        </div>
      )}
    </dl>
  )
}

export default (() => AboutNote) satisfies QuartzComponentConstructor
