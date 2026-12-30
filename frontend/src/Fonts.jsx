import React, { useRef, useState } from 'react'

export const defaultFont = 'Liberation Sans'

export default function Fonts({ family, fonts, setFonts, dispatch }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  function choose(font) {
    setError('')
    dispatch({ kind: 'font', font })
  }
  async function discover() {
    try {
      const faces = await window.queryLocalFonts()
      const next = new Map([[defaultFont, []]])
      for (const [name, files] of fonts) {
        if (files[0] instanceof File) next.set(name, files)
      }
      for (const face of faces) {
        if (face.family === defaultFont) continue
        if (!next.has(face.family)) next.set(face.family, [])
        next.get(face.family).push(face)
      }
      setFonts(next)
      setError(faces.length ? '' : 'No system fonts found.')
    } catch {
      setError('System fonts unavailable. Open font files or use Liberation Sans.')
    }
  }
  function open(event) {
    const files = Array.from(event.target.files)
    if (!files.length) return
    event.target.value = ''
    const label = 'File · ' + files[0].name
    setFonts(new Map(fonts).set(label, files))
    choose(label)
  }
  return (
    <>
      <label>
        PDF font
        <select value={family} onChange={(event) => choose(event.target.value)}>
          {!fonts.has(family) && <option disabled>{family}</option>}
          {[...fonts.keys()].sort().map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <div className="actions">
        {window.queryLocalFonts && <button onClick={discover}>Use system fonts</button>}
        <button onClick={() => input.current.click()}>Open font files</button>
        <input style={{ display: 'none' }} ref={input} type="file" accept=".ttf,.otf" multiple onChange={open} />
      </div>
      {!fonts.has(family) && <p role="status">Saved font unavailable. Reconnect it or choose Liberation Sans.</p>}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
