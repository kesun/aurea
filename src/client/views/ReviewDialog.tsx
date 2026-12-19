import { finishes } from '../features/controls'
import { FinishGuide } from '../components/FinishGuide'
import { Dialog } from '../components/Dialog'
export function ReviewDialog() {
  return (
    <Dialog id={'review'} aria-label={'Review pans'}>
      <div id={'reviewActions'}>
        <div className={'row'}>
          <h2>{'Review pans'}</h2>
          <button type={'button'} className={'right'} id={'cancelScan'}>
            {'Cancel'}
          </button>
        </div>
        <div className={'row'}>
          <button type={'button'} id={'retryScan'}>
            {'Auto-detect'}
          </button>
          <button type={'button'} id={'retryGrid'}>
            {'Set grid'}
          </button>
          <button type={'button'} className={'primary right'} id={'acceptPans'}>
            {'Add shades'}
          </button>
        </div>
      </div>
      <div id={'reviewBody'}>
        <div id={'scanGrid'} hidden>
          <div className={'row'}>
            <label>
              {'Rows'}
              <input type={'number'} min={'1'} max={'20'} id={'gridRows'} defaultValue={'3'} />
            </label>
            <label>
              {'Columns'}
              <input type={'number'} min={'1'} max={'20'} id={'gridCols'} defaultValue={'4'} />
            </label>
          </div>
        </div>
        <p id={'scanHint'} role={'status'} />
        <canvas id={'reviewPhoto'} />
        <div id={'panSizes'} hidden>
          <div className={'row'}>
            <label>
              {'Sample radius'}
              <input type={'range'} min={'1'} id={'panSize'} />
            </label>
            <button type={'button'} id={'dropPan'}>
              {'Remove'}
            </button>
          </div>
        </div>
        <label id={'scanFinishLabel'}>
          {'Finish for new shades'}
          <select id="scanFinish">
            {['Unknown', ...finishes.filter((f) => f !== 'Unknown')].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <FinishGuide id={'scanHelp'} />
        <div id={'scanChips'} />
        <small>
          {
            'Check marks indicate saved positions in this photo. Review the numbered pans before adding. Save the product to keep them.'
          }
        </small>
      </div>
    </Dialog>
  )
}
