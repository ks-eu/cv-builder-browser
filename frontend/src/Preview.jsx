import Fonts, { defaultFont } from './Fonts'
import { renderPdf } from './render'
import React, { useState, useEffect, useRef, useLayoutEffect, useMemo } from 'react'
import { payload } from './cv'
import { validLink } from './blocks'

function validate({ name, email, github, linkedin }) {
  if (!name.trim()) return 'Enter your full name.'
  if (email && !/^[^@\s?#%&]+@[^@\s?#%&]+$/.test(email)) return 'Enter a valid email address.'
  if ([github, linkedin].some((link) => link && !validLink(link))) return 'Use full HTTP or HTTPS links.'
}

export default function Preview({ state, dispatch }) {
  const body = JSON.stringify(payload(state))
  const [fonts, setFonts] = useState(() => new Map([[defaultFont, []]]))
  const family = typeof state.font === 'string' ? state.font : defaultFont
  const faces = fonts.get(family)
  const request = useMemo(() => ({ body, family, faces }), [body, family, faces])
  const latest = useRef(request)
  useLayoutEffect(() => {
    latest.current = request
    return () => {
      latest.current = null
    }
  }, [request])
  const [pdf, setPdf] = useState(null)
  const [pending, setPending] = useState(false)
  const [changed, setChanged] = useState(false)
  const [error, setError] = useState('')
  useEffect(
    () => () => {
      if (pdf) URL.revokeObjectURL(pdf.url)
    },
    [pdf],
  )
  useEffect(() => {
    setError('')
  }, [request])
  async function run(download) {
    const message = validate(state.header)
    if (message) return setError(message)
    setError('')
    setChanged(false)
    setPending(true)
    try {
      const url = pdf?.request === request ? pdf.url : URL.createObjectURL(await renderPdf(request))
      if (latest.current !== request) {
        if (url !== pdf?.url) URL.revokeObjectURL(url)
        setChanged(true)
        return
      }
      if (url !== pdf?.url) setPdf({ request, url })
      if (download) {
        const a = document.createElement('a')
        a.href = url
        a.download = 'cv.pdf'
        a.click()
      }
    } catch (err) {
      if (latest.current === request) setError(err.message)
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="preview">
      <div className="row">
        <h2>PDF preview</h2>
        <div className="actions">
          <button disabled={pending} onClick={() => run(false)}>
            Preview
          </button>
          <button disabled={pending} className="primary" onClick={() => run(true)}>
            Export PDF
          </button>
        </div>
      </div>
      <Fonts family={family} fonts={fonts} setFonts={setFonts} dispatch={dispatch} />
      {error && <p role="alert">{error}</p>}
      {pending && <p role="status">Rendering PDF…</p>}
      {changed && <p role="status">CV changed during rendering. Please try again.</p>}
      {!changed && pdf && pdf.request !== request && (
        <p role="status">Preview out of date. Click Preview to refresh.</p>
      )}
      {pdf ? (
        <iframe title="CV preview" src={pdf.url} />
      ) : (
        <div className="sheet empty">
          <h3>No preview yet</h3>
          <p>Click Preview to render your CV.</p>
        </div>
      )}
    </section>
  )
}
