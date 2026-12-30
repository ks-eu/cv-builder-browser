import Builder from './Builder'
import React, { useState, useReducer, useEffect } from 'react'
import './App.css'
import Blocks from './Blocks'
import { load, save, reduce } from './cv'

export default function App() {
  const [building, setBuilding] = useState(false)
  const [state, dispatch] = useReducer(reduce, null, load)
  const [saved, setSaved] = useState(true)
  useEffect(() => {
    setSaved(save(state))
  }, [state])
  return (
    <>
      <header>
        <strong className="brand">
          <svg
            viewBox="0 0 24 24"
            width="36"
            height="36"
            fill="none"
            stroke="white"
            strokeWidth="1.6"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h4" />
          </svg>
          CV Builder
        </strong>
        <nav aria-label="Workspace">
          <button aria-pressed={!building} onClick={() => setBuilding(false)}>
            Blocks
          </button>
          <button aria-pressed={building} onClick={() => setBuilding(true)}>
            CV Builder
          </button>
        </nav>
        {saved ? (
          <small className="status">Saved in this browser</small>
        ) : (
          <small role="alert">Unable to save locally. Changes may be lost.</small>
        )}
      </header>
      <div hidden={building}>
        <Blocks state={state} dispatch={dispatch} />
      </div>
      <div hidden={!building}>
        <Builder state={state} dispatch={dispatch} />
      </div>
    </>
  )
}
