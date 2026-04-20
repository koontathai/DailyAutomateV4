'use client'

import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { GripVertical, Play, Copy, Trash2, Settings, MoreVertical } from 'lucide-react'
import { getTaskTypeIcon, getTaskTypeLabel } from '@/lib/utils/helpers'
import { TaskForm } from './task-form'
import type { Task } from '@/lib/db/schema'

interface SortableTaskCardProps {
  task: Task
  index: number
  onToggle: (taskId: string) => void
  onRun: (taskId: string) => void
  onDuplicate: (taskId: string) => void
  onDelete: (taskId: string) => void
  onUpdate: (taskId: string, data: Partial<Task>) => void
}

export function SortableTaskCard({ task, index, onToggle, onRun, onDuplicate, onDelete, onUpdate }: SortableTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  const [editOpen, setEditOpen] = useState(false)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <>
      <div ref={setNodeRef} style={style}>
        <Card className={isDragging ? 'shadow-lg' : ''}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
              >
                <GripVertical className="h-4 w-4 text-muted-foreground" />
              </div>

              <span className="text-sm font-medium text-muted-foreground w-6 text-center">
                {index + 1}
              </span>

              <span className="text-lg">{getTaskTypeIcon(task.type)}</span>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium truncate">{task.name}</h4>
                  <Badge variant="secondary" className="text-xs">
                    {getTaskTypeLabel(task.type)}
                  </Badge>
                  <Badge
                    variant={task.onFailure === 'stop_job' ? 'destructive' : 'outline'}
                    className="text-xs"
                  >
                    {task.onFailure === 'stop_job' ? 'หยุดเมื่อผิดพลาด' : 'ทำงานต่อ'}
                  </Badge>
                </div>
                {task.description && (
                  <p className="text-sm text-muted-foreground truncate mt-1">
                    {task.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 mr-2">
                  <span className="text-xs text-muted-foreground">
                    {task.enabled ? 'เปิด' : 'ปิด'}
                  </span>
                  <Switch
                    checked={task.enabled}
                    onCheckedChange={() => onToggle(task.id)}
                  />
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setEditOpen(true)}>
                      <Settings className="h-4 w-4 mr-2" />
                      แก้ไข
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onRun(task.id)}>
                      <Play className="h-4 w-4 mr-2" />
                      รันทดสอบ
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onDuplicate(task.id)}>
                      <Copy className="h-4 w-4 mr-2" />
                      ทำซ้ำ
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-red-600"
                      onClick={() => onDelete(task.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      ลบ
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>แก้ไข Task</DialogTitle>
          </DialogHeader>
          <TaskForm
            jobId={task.jobId}
            task={task}
            onSubmit={async (data) => {
              await onUpdate(task.id, {
                ...data,
                config: typeof data.config === 'string' ? data.config : JSON.stringify(data.config),
              })
              setEditOpen(false)
            }}
            onCancel={() => setEditOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
