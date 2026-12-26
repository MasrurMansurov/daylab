"use client"

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  verticalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVerticalIcon } from "lucide-react"
import { useId, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import type { Habit } from "@/lib/data"
import { useI18n } from "@/i18n/client"
import { cn } from "@/lib/utils"

type Props = {
  habits: Habit[]
  onReorder: (ids: string[]) => void
  renderHabit: (habit: Habit, dragHandle: ReactNode) => ReactNode
}

/** Habit list (one column) with drag-and-drop reordering (mouse, touch and keyboard: ↑/↓). */
export function SortableHabits({ habits, onReorder, renderHabit }: Props) {
  const { t } = useI18n()
  // stable id avoids SSR/client mismatch of dnd-kit's aria attributes
  const id = useId()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // screen reader announcements with habit names instead of ids
  const nameOf = (id: string | number) => habits.find((h) => h.id === id)?.name ?? "habit"
  const positionOf = (id: string | number) => habits.findIndex((h) => h.id === id) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => t.dnd.pickedUp(nameOf(active.id)),
    onDragOver: ({ active, over }) =>
      over ? t.dnd.movedTo(nameOf(active.id), positionOf(over.id), habits.length) : undefined,
    onDragEnd: ({ active, over }) =>
      over ? t.dnd.dropped(nameOf(active.id), positionOf(over.id), habits.length) : t.dnd.droppedNowhere(nameOf(active.id)),
    onDragCancel: ({ active }) => t.dnd.cancelled(nameOf(active.id)),
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const ids = habits.map((h) => h.id)
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: t.dnd.instructions,
        },
      }}
    >
      <SortableContext items={habits.map((h) => h.id)} strategy={verticalListSortingStrategy}>
        <section className="grid grid-cols-1 divide-y overflow-hidden rounded-xl border bg-card">
          {habits.map((h, i) => (
            <SortableItem key={h.id} habit={h} index={i} renderHabit={renderHabit} />
          ))}
        </section>
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ habit, index, renderHabit }: { habit: Habit; index: number; renderHabit: Props["renderHabit"] }) {
  const { t } = useI18n()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: habit.id })

  const handle = (
    <Button
      ref={setActivatorNodeRef}
      variant="ghost"
      size="icon-sm"
      aria-label={t.habit.reorder(habit.name)}
      className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <GripVerticalIcon />
    </Button>
  )

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10 opacity-80 shadow-lg")}
    >
      {/* entrance animation lives on an inner element: the outer one is moved by dnd-kit's transform */}
      <div className="motion-safe:animate-rise" style={{ animationDelay: `${150 + index * 60}ms` }}>
        {renderHabit(habit, handle)}
      </div>
    </div>
  )
}
