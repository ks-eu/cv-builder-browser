import React, { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  pointerWithin,
  closestCenter,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Card } from './Blocks'
import { names, title } from './blocks'
import Preview from './Preview'

function Handle({ drag, label }) {
  return (
    <button className="handle" {...drag.attributes} {...drag.listeners} aria-label={label}>
      ⠿
    </button>
  )
}

function Source({ action, label, children, dispatch, used }) {
  const drag = useDraggable({
    id: 'source-' + (action.id ?? action.type),
    data: { ...action, label },
    disabled: used,
  })
  return (
    <div ref={drag.setNodeRef} className="source row">
      {!used && <Handle drag={drag} label={'Drag ' + label} />}
      {children}
      {used ? (
        <small>Added</small>
      ) : (
        <button aria-label={'Add ' + label} onClick={() => dispatch(action)}>
          +
        </button>
      )}
    </div>
  )
}

function Sidebar({ state, dispatch }) {
  return (
    <aside>
      <h2>Sections</h2>
      <p>Drag or select + to add a section.</p>
      {Object.entries(names).map(
        ([type, label]) =>
          !state.sections.some((s) => s.type === type) && (
            <Source key={type} label={label} action={{ kind: 'add', type }} dispatch={dispatch}>
              {label}
            </Source>
          ),
      )}
      <h2>My blocks</h2>
      {!state.blocks.length && <p>Create a block in the Blocks tab.</p>}
      {Object.entries(names).map(([type, label]) => {
        const group = state.blocks.filter((b) => b.type === type)
        const section = state.sections.find((s) => s.type === type)
        return (
          group.length > 0 && (
            <section key={type}>
              <h3>{label}</h3>
              {group.map((block) => (
                <Source
                  key={block.id}
                  label={title(block)}
                  used={section?.blockIds.includes(block.id)}
                  action={{ kind: 'place', type, id: block.id }}
                  dispatch={(a) => {
                    if (!section) dispatch({ kind: 'add', type })
                    dispatch(a)
                  }}
                >
                  <Card block={block} />
                </Source>
              ))}
            </section>
          )
        )
      })}
    </aside>
  )
}

function SortItem({ type, id, index, count, label, children, dispatch, body }) {
  const action = { kind: 'move', type, id, index, label }
  const drag = useSortable({ id: id ?? type, data: action })
  return (
    <div
      className={id ? 'placed' : 'section'}
      ref={drag.setNodeRef}
      style={{
        transform: CSS.Transform.toString(drag.transform),
        transition: drag.transition,
        opacity: drag.isDragging ? 0.35 : 1,
      }}
    >
      <div className="row">
        <Handle drag={drag} label={'Move ' + label} />
        {children}
        <div className="controls">
          <button
            aria-label={'Move ' + label + ' up'}
            disabled={!index}
            onClick={() => dispatch({ ...action, index: index - 1 })}
          >
            ↑
          </button>
          <button
            aria-label={'Move ' + label + ' down'}
            disabled={index === count - 1}
            onClick={() => dispatch({ ...action, index: index + 1 })}
          >
            ↓
          </button>
          <button aria-label={'Remove ' + label} onClick={() => dispatch({ ...action, kind: 'remove' })}>
            ×
          </button>
        </div>
      </div>
      {body}
    </div>
  )
}

function Zone({ type, items, children, active }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'zone-' + (type ?? 'cv'),
    data: { zone: true, type },
  })
  const accepts = active && (active.id ? active.type === type : !type)
  return (
    <div
      aria-label={type ? 'Drop ' + names[type] + ' blocks' : 'CV sections'}
      role="group"
      ref={setNodeRef}
      className={'zone ' + (accepts ? 'accept ' : '') + (isOver ? 'over' : '')}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
      {!items.length && <p>{type ? 'Drop ' + names[type] + ' blocks here' : 'Drop sections here'}</p>}
    </div>
  )
}

function collisions(args) {
  const source = args.active.data.current
  const filtered = args.droppableContainers.filter((c) => {
    const target = c.data.current
    if (target.zone) return source.id ? target.type === source.type : !target.type
    return source.id ? target.id && target.type === source.type : !target.id
  })
  const options = { ...args, droppableContainers: filtered }
  return args.pointerCoordinates ? pointerWithin(options) : closestCenter(options)
}

export default function Builder({ state, dispatch }) {
  const [active, setActive] = useState(null)
  const { header, sections, blocks } = state
  function drop({ active, over }) {
    setActive(null)
    if (!over) return
    const source = active.data.current
    const target = over.data.current
    if (source.kind === 'move' && target.zone) return
    dispatch({ ...source, index: target.index })
  }
  return (
    <main className="builder">
      <DndContext
        collisionDetection={collisions}
        onDragStart={(e) => setActive(e.active.data.current)}
        onDragEnd={drop}
        onDragCancel={() => setActive(null)}
      >
        <Sidebar state={state} dispatch={dispatch} />
        <section className="composition">
          <h1>Build your CV</h1>
          <div className="panel details">
            <h2>Personal details</h2>
            {Object.entries({
              name: 'Full name',
              email: 'Email',
              linkedin: 'LinkedIn',
              github: 'GitHub',
            }).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  value={header[key] || ''}
                  required={key === 'name'}
                  placeholder={
                    key === 'name' ? 'Your name' : key === 'email' ? 'you@example.com' : 'https://'
                  }
                  onChange={(e) =>
                    dispatch({ kind: 'header', header: { ...header, [key]: e.target.value } })
                  }
                />
              </label>
            ))}
          </div>
          <Zone items={sections.map((s) => s.type)} active={active}>
            {sections.map(({ type, blockIds }, index) => (
              <SortItem
                key={type}
                type={type}
                index={index}
                count={sections.length}
                label={names[type]}
                dispatch={dispatch}
                body={
                  <Zone type={type} items={blockIds} active={active}>
                    {blockIds.map((id, i) => {
                      const block = blocks.find((b) => b.id === id)
                      return (
                        <SortItem
                          key={id}
                          id={id}
                          type={type}
                          index={i}
                          count={blockIds.length}
                          label={title(block)}
                          dispatch={dispatch}
                        >
                          <Card block={block} />
                        </SortItem>
                      )
                    })}
                  </Zone>
                }
              >
                <h3>{names[type]}</h3>
              </SortItem>
            ))}
          </Zone>
        </section>
        <DragOverlay dropAnimation={null}>
          {active && <div className="ghost">{active.label}</div>}
        </DragOverlay>
      </DndContext>
      <Preview state={state} dispatch={dispatch} />
    </main>
  )
}
