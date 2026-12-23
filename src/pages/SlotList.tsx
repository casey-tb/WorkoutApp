import { type PointerEvent, useState } from 'react'
import { describeRange } from '../logic/format.ts'
import { moveSlot } from '../storage/store.ts'
import type { Day } from '../storage/types.ts'
import { useAppData } from '../ui/app-data.tsx'
import { Icon } from '../ui/icons.tsx'
import { links } from '../ui/route.ts'
import { attempt } from '../ui/toast.tsx'
import styles from './SlotList.module.css'

/** Has to match the row height in the CSS. */
const ROW = 60

interface Drag {
  slotId: string
  from: number
  startY: number
  offset: number
}

/** The exercises in a day. Drag the handle to reorder, or use the arrow keys on it. */
export function SlotList({ day, onRemove }: { day: Day; onRemove: (slotId: string, name: string) => void }) {
  const { exercises } = useAppData()
  const [drag, setDrag] = useState<Drag | null>(null)
  const last = day.slots.length - 1
  const clamp = (index: number) => Math.min(last, Math.max(0, index))
  const target = drag && clamp(drag.from + Math.round(drag.offset / ROW))

  const move = (slotId: string, to: number) => attempt(() => moveSlot(day.id, slotId, clamp(to)))

  const start = (event: PointerEvent<HTMLButtonElement>, slotId: string, from: number) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ slotId, from, startY: event.clientY + scrollY, offset: 0 })
  }
  const drop = async () => {
    if (drag && target !== null && target !== drag.from) await move(drag.slotId, target)
    setDrag(null)
  }

  /** How far a row shifts to show where the dragged one would land. */
  const shift = (index: number): number => {
    if (!drag || target === null) return 0
    if (index === drag.from) return drag.offset
    if (index > drag.from && index <= target) return -ROW
    if (index < drag.from && index >= target) return ROW
    return 0
  }

  return (
    <ul className={styles.list}>
      {day.slots.map((slot, index) => {
        const name = exercises.get(slot.exerciseId)?.name ?? 'Unknown exercise'
        return (
          <li
            key={slot.id}
            className={drag?.slotId === slot.id ? styles.dragging : undefined}
            style={{ transform: `translateY(${shift(index)}px)` }}
          >
            <button
              className={styles.handle}
              aria-label={`Move ${name}. Use the up and down arrow keys.`}
              onPointerDown={(event) => start(event, slot.id, index)}
              onPointerMove={(event) => {
                const y = event.clientY + scrollY
                setDrag((d) => d && { ...d, offset: y - d.startY })
              }}
              onPointerUp={() => void drop()}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                event.preventDefault()
                void move(slot.id, index + (event.key === 'ArrowUp' ? -1 : 1))
              }}
            >
              <Icon name="drag" size={20} />
            </button>
            <a href={links.slot(day.id, slot.id)}>
              <b>{name}</b>
              <small>
                {slot.sets} {slot.sets === 1 ? 'set' : 'sets'} of {describeRange(slot)}
              </small>
            </a>
            <button className={styles.remove} aria-label={`Remove ${name}`} onClick={() => onRemove(slot.id, name)}>
              <Icon name="close" size={18} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
