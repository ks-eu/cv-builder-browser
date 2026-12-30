import React, { useRef, useState } from 'react'
import { fields, names, dates, months, lists, entryError, title } from './blocks'

const labels = {
  text: 'Summary text',
  github: 'GitHub URL',
  url: 'Publication URL',
  title: 'Job title',
  name: 'Name',
}
const years = Array.from({ length: 121 }, (_, i) => new Date().getFullYear() + 10 - i)
const pad = (n) => String(n).padStart(2, '0')

function DateField({ name, value }) {
  const [present, setPresent] = useState(value === null)
  const label = name[0].toUpperCase() + name.slice(1)
  return (
    <div>
      <div className="row">
        {label}
        {name === 'end' && (
          <label className="inline">
            <input
              type="checkbox"
              name="present"
              checked={present}
              onChange={(e) => setPresent(e.target.checked)}
            />
            Present
          </label>
        )}
      </div>
      <div className="pair">
        <select
          aria-label={label + ' month'}
          name={name + 'Month'}
          defaultValue={value?.slice(5) || ''}
          disabled={present}
          required
        >
          <option value="">Month</option>
          {months.map((m, i) => (
            <option key={m} value={pad(i + 1)}>
              {m}
            </option>
          ))}
        </select>
        <select
          aria-label={label + ' year'}
          name={name + 'Year'}
          defaultValue={value?.slice(0, 4) || ''}
          disabled={present}
          required
        >
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
    </div>
  )
}

function ListField({ name, value }) {
  const [items, setItems] = useState(value?.length ? value : [''])
  const label = lists[name]
  return (
    <div className="list">
      {items.map((item, i) => (
        <div className="row" key={i}>
          <label>
            {label} {i + 1}
            <input name={name} value={item} onChange={(e) => setItems(items.with(i, e.target.value))} />
          </label>
          {items.length > 1 && (
            <button
              type="button"
              aria-label={'Remove ' + label + ' ' + (i + 1)}
              onClick={() => setItems(items.filter((_, j) => i !== j))}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <button type="button" className="link plus" onClick={() => setItems([...items, ''])}>
        Add {label.toLowerCase()}
      </button>
    </div>
  )
}

function BlockForm({ block, onSave, cancel, dirty }) {
  const [type, setType] = useState(block?.type || 'summary')
  const [error, setError] = useState('')
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const entry = {}
    for (const key of fields[type]) {
      if (dates.includes(key))
        entry[key] =
          key === 'end' && data.has('present')
            ? null
            : data.get(key + 'Year') + '-' + data.get(key + 'Month')
      else if (lists[key])
        entry[key] = data
          .getAll(key)
          .map((v) => v.trim())
          .filter(Boolean)
      else entry[key] = data.get(key).trim()
    }
    const message = entryError(entry)
    if (message) return setError(message)
    onSave({ type, entry, id: block?.id ?? crypto.randomUUID() })
  }
  return (
    <form
      onChange={(e) => {
        if (e.target.name) dirty.current = true
      }}
      className="panel editor"
      aria-label="Block editor"
      onSubmit={submit}
    >
      <h2>{block ? 'Edit block' : 'Create a block'}</h2>
      <label>
        Block type
        <select
          value={type}
          disabled={!!block}
          onChange={(e) => {
            setType(e.target.value)
            setError('')
          }}
        >
          {Object.entries(names).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="fields" key={type}>
        {fields[type].map((key) => {
          const value = block?.entry[key]
          if (dates.includes(key)) return <DateField key={key} name={key} value={value} />
          if (lists[key]) return <ListField key={key} name={key} value={value} />
          const label =
            type === 'volunteering' && key === 'employer'
              ? 'Organisation'
              : key === 'title' && type !== 'work_experience'
                ? 'Title'
                : labels[key] || key[0].toUpperCase() + key.slice(1)
          return (
            <label key={key}>
              {label}
              {['text', 'summary'].includes(key) ? (
                <textarea
                  required
                  name={key}
                  defaultValue={value}
                  rows={key === 'text' ? 6 : 3}
                  placeholder={key === 'text' ? 'Describe your experience, strengths and goals…' : ''}
                />
              ) : (
                <input
                  required
                  name={key}
                  defaultValue={value}
                  type={['url', 'github'].includes(key) ? 'url' : 'text'}
                />
              )}
            </label>
          )
        })}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button className="primary plus">Save block</button>
        {block && (
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

const formatDate = (value) =>
  value ? months[Number(value.slice(5)) - 1] + ' ' + value.slice(0, 4) : 'Present'
export function Card({ block }) {
  const e = block.entry
  const detail =
    e.employer ||
    e.qualification ||
    e.institution ||
    e.journal ||
    e.stack?.join(', ') ||
    e.skills?.join(', ')
  return (
    <div className="cardText">
      <strong>{title(block)}</strong>
      {detail && <span>{detail}</span>}
      {e.start && (
        <small>
          {formatDate(e.start)} – {formatDate(e.end)}
        </small>
      )}
      {e.date && <small>{formatDate(e.date)}</small>}
    </div>
  )
}

export default function Blocks({ state, dispatch }) {
  const [editing, setEditing] = useState(null)
  const [revision, setRevision] = useState(0)
  const dirty = useRef(false)
  function reset() {
    dirty.current = false
    setEditing(null)
    setRevision(revision + 1)
  }
  function edit(block) {
    if (editing?.id !== block.id) {
      if (dirty.current && !confirm('Discard your unsaved block changes?')) return
      dirty.current = false
      setEditing(block)
    }
    document.querySelector('.editor').scrollIntoView?.({ block: 'start' })
  }
  function remove(id) {
    if (
      state.sections.some((s) => s.blockIds.includes(id)) &&
      !confirm('Delete this block from your library and CV?')
    )
      return
    dispatch({ kind: 'delete', id })
    if (editing?.id === id) reset()
  }
  return (
    <main className="blocks">
      <div className="intro">
        <h1>Blocks</h1>
        <p>Create reusable pieces of your CV, then arrange them in CV Builder.</p>
      </div>
      <BlockForm
        dirty={dirty}
        key={editing?.id ?? revision}
        block={editing}
        cancel={reset}
        onSave={(block) => {
          dispatch({ kind: 'save', block })
          reset()
        }}
      />
      <section className="panel library">
        <h2>
          My blocks <span className="count">{state.blocks.length}</span>
        </h2>
        {!state.blocks.length && (
          <div className="empty">
            <svg width="112" height="88" viewBox="0 0 112 88" fill="none" aria-hidden="true">
              <circle cx="56" cy="44" r="43" fill="#eff6ff" />
              <g stroke="#76a8fc" strokeWidth="2">
                <rect
                  x="19"
                  y="24"
                  width="67"
                  height="45"
                  rx="6"
                  fill="#dcecff"
                  transform="rotate(-11 19 24)"
                />
                <rect x="29" y="26" width="68" height="45" rx="6" fill="white" />
                <path d="M40 49h44m-44 9h29" />
                <path stroke="#2563eb" strokeWidth="4" d="M40 39h23M91 10v12m-6-6h12" />
              </g>
            </svg>
            <h3>Your library is empty</h3>
            <p>Save your first block to see it here.</p>
          </div>
        )}
        {Object.entries(names).map(([type, label]) => {
          const group = state.blocks.filter((b) => b.type === type)
          return (
            group.length > 0 && (
              <section key={type}>
                <h3>{label}</h3>
                {group.map((block) => (
                  <article key={block.id} className="row card">
                    <Card block={block} />
                    <div className="actions">
                      <button onClick={() => edit(block)}>Edit</button>
                      <button className="danger" onClick={() => remove(block.id)}>
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )
          )
        })}
      </section>
    </main>
  )
}
