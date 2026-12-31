import { useState } from 'react'
import { shortcutSetup } from '../api/library'

export function ShortcutSetup() {
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname)
  const [code, setCode] = useState('')
  const [issued, setIssued] = useState('')
  const [authorization, setAuthorization] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function setup(action: 'code' | 'pair' | 'revoke') {
    if (action === 'revoke' && !confirm('Disable Shortcut uploads and cancel any pending pairing code?'))
      return
    setBusy(true)
    setMessage('')
    try {
      const result = await shortcutSetup(action, code)
      setAuthorization(result.authorization ?? '')
      setIssued(result.code ?? '')
      setCode('')
      if (action === 'revoke') setMessage('Shortcut uploads disabled.')
    } catch {
      setMessage(
        action === 'pair'
          ? 'Check the code or generate a new one on the computer.'
          : 'Check your connection and restart Auréa if it needs an update.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="shortcutSetup">
      <summary>iPhone Shortcut</summary>
      {local && (
        <>
          <p>
            Open Backups → iPhone Shortcut on your iPhone over home HTTPS. Enter the code there within five
            minutes.
          </p>
          <div className="row">
            <button type="button" disabled={busy} onClick={() => void setup('code')}>
              Generate code
            </button>
            <button type="button" disabled={busy} onClick={() => void setup('revoke')}>
              Revoke access
            </button>
          </div>
          {issued && <output>{issued}</output>}
        </>
      )}
      {!local && location.protocol !== 'https:' ? (
        <p>Open Auréa at your trusted home HTTPS address to pair.</p>
      ) : authorization ? (
        <>
          <p>
            Paired. Copy the entire Authorization value into your private Shortcut before closing this window.
          </p>
          <label>
            Authorization
            <input readOnly type="password" value={authorization} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <div className="row">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(authorization)
                  setMessage('Authorization copied, including Bearer.')
                } catch {
                  setMessage('Select and copy the Authorization field manually.')
                }
              }}
            >
              Copy Authorization
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="row">
            <label>
              Pairing code
              <input
                inputMode="numeric"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.trim())}
              />
            </label>
            <button type="button" disabled={busy || !/^\d{8}$/.test(code)} onClick={() => void setup('pair')}>
              Pair Shortcut
            </button>
          </div>
          <small>
            Pairing replaces the previous token. Keep your Shortcut private. Revoke access on the computer.
          </small>
        </>
      )}
      {!local && location.protocol === 'https:' && (
        <label>
          Capture URL
          <input
            readOnly
            value={location.origin + '/api/capture'}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
      )}
      <small role="status">{message}</small>
    </details>
  )
}
