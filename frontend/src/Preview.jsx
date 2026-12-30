import React, { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { payload } from './cv'
import { validLink } from './blocks'

function validate({ name, email, github, linkedin }) {
  if (!name.trim()) return 'Enter your full name.'
  if (email && !/^[^@\s?#%&]+@[^@\s?#%&]+$/.test(email)) return 'Enter a valid email address.'
  if ([github, linkedin].some((link) => link && !validLink(link))) return 'Use full HTTP or HTTPS links.'
}

async function render(body) {
  if (new Blob([body]).size > 2 * 1024 * 1024) throw Error('CV exceeds the 2 MiB limit.')
  const response = await fetch('/cv/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw Error(
      error.error === 'renderer_busy'
        ? 'Renderer busy. Try again shortly.'
        : error.message || 'Could not render PDF.',
    )
  }
  if (!response.headers.get('Content-Type')?.startsWith('application/pdf'))
    throw Error('Expected a PDF from the server.')
  return URL.createObjectURL(await response.blob())
}

export default function Preview({ state }) {
  const body = JSON.stringify(payload(state))
  const latest = useRef(body)
  useLayoutEffect(() => {
    latest.current = body
    return () => {
      latest.current = null
    }
  }, [body])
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
  }, [body])
  async function run(download) {
    const message = validate(state.header)
    if (message) return setError(message)
    setError('')
    setChanged(false)
    setPending(true)
    try {
      const url = pdf?.body === body ? pdf.url : await render(body)
      if (latest.current !== body) {
        if (url !== pdf?.url) URL.revokeObjectURL(url)
        setChanged(true)
        return
      }
      if (url !== pdf?.url) setPdf({ body, url })
      if (download) {
        const a = document.createElement('a')
        a.href = url
        a.download = 'cv.pdf'
        a.click()
      }
    } catch (err) {
      if (latest.current === body)
        setError(err instanceof TypeError ? 'Unable to reach the PDF server. Try again.' : err.message)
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
      {error && <p role="alert">{error}</p>}
      {pending && <p role="status">Rendering PDF…</p>}
      {changed && <p role="status">CV changed during rendering. Please try again.</p>}
      {!changed && pdf && pdf.body !== body && (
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
