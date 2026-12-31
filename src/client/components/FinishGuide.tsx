import { Fragment } from 'react'
import { finishEffects } from '../../domain/controls.ts'
import { FinishIcon } from './ProductCards'
export function FinishGuide({ id }: { id: string }) {
  return (
    <details id={id} className="finishHelp">
      <summary>Finish guide</summary>
      <dl>
        {Object.entries(finishEffects).map(([name, effect]) => (
          <Fragment key={name}>
            <dt>
              <FinishIcon finish={name} />
              {name}
            </dt>
            <dd>{effect}</dd>
          </Fragment>
        ))}
      </dl>
    </details>
  )
}
