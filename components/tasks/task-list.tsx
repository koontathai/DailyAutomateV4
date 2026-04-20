'use client'

import { useState, useMemo } from 'react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { SortableTaskCard } from './task-card'
import type { Task } from '@/lib/db/schema'

interface TaskListProps {
  jobId: string
  tasks: Task[]
  onTasksChange: () => void
}

export function TaskList({ jobId, tasks, onTasksChange }: TaskListProps) {
  const [localTasks, setLocalTasks] = useState<Task[]>(tasks)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = localTasks.findIndex((t) => t.id === active.id)
    const newIndex = localTasks.findIndex((t) => t.id === over.id)

    const newTasks = arrayMove(localTasks, oldIndex, newIndex).map((task, index) => ({
      ...task,
      order: index,
    }))

    setLocalTasks(newTasks)

    try {
      const reorderedTasks = newTasks.map((t) => ({ id: t.id, order: t.order }))
      await fetch(`/api/jobs/${jobId}/tasks/reorder`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: reorderedTasks }),
      })
      onTasksChange()
    } catch (error) {
      console.error('Error reordering tasks:', error)
      setLocalTasks(tasks)
    }
  }

  const handleToggle = async (taskId: string) => {
    const task = localTasks.find((t) => t.id === taskId)
    if (!task) return

    const newEnabled = !task.enabled
    setLocalTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, enabled: newEnabled } : t)))

    try {
      await fetch(`/api/jobs/${jobId}/tasks/${taskId}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: newEnabled }),
      })
      onTasksChange()
    } catch (error) {
      console.error('Error toggling task:', error)
    }
  }

  const handleRun = async (taskId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/tasks/${taskId}/run`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        onTasksChange()
      }
    } catch (error) {
      console.error('Error running task:', error)
    }
  }

  const handleDuplicate = async (taskId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/tasks/${taskId}/duplicate`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        onTasksChange()
      }
    } catch (error) {
      console.error('Error duplicating task:', error)
    }
  }

  const handleDelete = async (taskId: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบ Task นี้?')) return

    try {
      const res = await fetch(`/api/jobs/${jobId}/tasks/${taskId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        onTasksChange()
      }
    } catch (error) {
      console.error('Error deleting task:', error)
    }
  }

  const handleUpdate = async (taskId: string, data: Partial<Task>) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (result.success) {
        onTasksChange()
      }
    } catch (error) {
      console.error('Error updating task:', error)
    }
  }

  const sortedTasks = useMemo(() => {
    return [...localTasks].sort((a, b) => a.order - b.order)
  }, [localTasks])

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={sortedTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {sortedTasks.map((task, index) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              index={index}
              onToggle={handleToggle}
              onRun={handleRun}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
