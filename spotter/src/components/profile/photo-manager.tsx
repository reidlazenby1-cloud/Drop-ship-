'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'motion/react'
import { Clock, GripVertical, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { CropDialog } from './crop-dialog'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { friendlyError } from '@/lib/errors'
import { MAX_PHOTOS, MIN_PHOTOS } from '@/lib/photos'
import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { MyPhoto } from '@/lib/data/me'

type Tile = MyPhoto & { uploading?: boolean }

export function PhotoManager({
  initial,
  onChange,
  minRequired = MIN_PHOTOS,
}: {
  initial: MyPhoto[]
  onChange?: (photos: MyPhoto[]) => void
  minRequired?: number
}) {
  // Stable id so dnd-kit's accessibility ids match between server and client render.
  const dndId = useId()
  const [photos, setPhotos] = useState<Tile[]>(initial)
  const [cropSrc, setCropSrc] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Tile | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })
  useEffect(() => {
    onChangeRef.current?.(photos.filter((p) => !p.uploading))
  }, [photos])

  const commit = (next: Tile[]) => setPhotos(next)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = photos.findIndex((p) => p.id === active.id)
    const newIndex = photos.findIndex((p) => p.id === over.id)
    const previous = photos
    const next = arrayMove(photos, oldIndex, newIndex).map((p, i) => ({ ...p, position: i }))
    commit(next)
    const { error } = await getSupabaseBrowser().rpc('reorder_photos', {
      p_photo_ids: next.filter((p) => !p.uploading).map((p) => p.id),
    })
    if (error) {
      commit(previous)
      toast.error(friendlyError(error))
    }
  }

  const pickFile = () => fileRef.current?.click()

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error("That file isn't a photo.")
      return
    }
    setCropSrc(URL.createObjectURL(file))
  }

  const upload = async (blob: Blob) => {
    const src = cropSrc
    setCropSrc(null)
    const tempId = `uploading-${Date.now()}`
    const previewUrl = URL.createObjectURL(blob)
    setPhotos((current) => [
      ...current,
      {
        id: tempId,
        position: current.length,
        status: 'pending',
        blur: '',
        url: previewUrl,
        thumbUrl: previewUrl,
        uploading: true,
      },
    ])
    if (src) URL.revokeObjectURL(src)
    try {
      const body = new FormData()
      body.append('file', blob, 'photo.jpg')
      const res = await fetch('/api/photos', { method: 'POST', body })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message ?? 'Upload failed')
      setPhotos((current) => current.map((p) => (p.id === tempId ? { ...json.photo, uploading: false } : p)))
      if (json.photo.status === 'pending') {
        toast.success('Photo added. It shows on your profile once it passes review.')
      }
    } catch (error) {
      setPhotos((current) => current.filter((p) => p.id !== tempId))
      toast.error(error instanceof Error ? error.message : 'Upload failed. Try again.')
    } finally {
      URL.revokeObjectURL(previewUrl)
    }
  }

  const confirmDelete = async () => {
    const target = pendingDelete
    setPendingDelete(null)
    if (!target) return
    const previous = photos
    commit(photos.filter((p) => p.id !== target.id).map((p, i) => ({ ...p, position: i })))
    const res = await fetch(`/api/photos/${target.id}`, { method: 'DELETE' })
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      commit(previous)
      toast.error(json.message ?? 'Could not delete that photo.')
    }
  }

  const slots = Array.from({ length: MAX_PHOTOS - photos.length })
  const uploadingAny = photos.some((p) => p.uploading)

  return (
    <div>
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={photos.map((p) => p.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-3 gap-2.5">
            {photos.map((photo, index) => (
              <SortableTile
                key={photo.id}
                photo={photo}
                index={index}
                onDelete={() => {
                  if (photos.filter((p) => !p.uploading).length <= minRequired && minRequired > 0) {
                    toast.error(friendlyError('photo_minimum'))
                    return
                  }
                  setPendingDelete(photo)
                }}
              />
            ))}
            {slots.map((_, i) => (
              <button
                key={`empty-${i}`}
                type="button"
                onClick={pickFile}
                disabled={uploadingAny}
                className={cn(
                  'group border-foreground/20 bg-muted/50 text-muted-foreground hover:border-primary hover:text-foreground flex aspect-[4/5] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed transition disabled:opacity-50',
                  i === 0 && photos.length < minRequired && 'border-primary/60 text-foreground',
                )}
              >
                <ImagePlus className="size-6 transition-transform group-hover:scale-110" />
                <span className="text-xs font-bold tracking-wide uppercase">
                  {photos.length + i < minRequired ? 'Required' : 'Add'}
                </span>
              </button>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <p className="text-muted-foreground mt-3 text-sm">
        Drag to reorder. Your first photo is your cover: make it your face, not your lats.
      </p>
      <CropDialog
        src={cropSrc}
        open={Boolean(cropSrc)}
        onCancel={() => {
          if (cropSrc) URL.revokeObjectURL(cropSrc)
          setCropSrc(null)
        }}
        onCropped={upload}
      />
      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(o) => (!o ? setPendingDelete(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete photo?</AlertDialogTitle>
          <AlertDialogDescription>
            It disappears from your profile right away. This can&apos;t be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction destructive onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SortableTile({ photo, index, onDelete }: { photo: Tile; index: number; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: photo.id,
    disabled: photo.uploading,
  })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : undefined }}
      className={cn('relative aspect-[4/5] touch-manipulation', isDragging && 'scale-105')}
      {...attributes}
      {...listeners}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        className={cn(
          'bg-muted relative size-full overflow-hidden rounded-2xl',
          isDragging && 'ring-primary shadow-2xl ring-4',
        )}
      >
        {photo.thumbUrl || photo.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.thumbUrl ?? photo.url ?? ''}
            alt={`Your photo ${index + 1}`}
            className="size-full object-cover select-none"
            draggable={false}
            style={photo.blur ? { backgroundImage: `url(${photo.blur})`, backgroundSize: 'cover' } : undefined}
          />
        ) : null}
        {index === 0 ? (
          <span className="bg-primary text-primary-foreground absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-black tracking-wider uppercase">
            Cover
          </span>
        ) : null}
        {photo.status === 'pending' && !photo.uploading ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white uppercase backdrop-blur">
            <Clock className="size-3" /> In review
          </span>
        ) : null}
        {photo.uploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
            <span className="animate-pulse text-xs font-bold tracking-wider text-white uppercase">Uploading…</span>
          </div>
        ) : (
          <>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onDelete}
              aria-label={`Delete photo ${index + 1}`}
              className="hover:bg-destructive absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1.5 text-white backdrop-blur transition"
            >
              <Trash2 className="size-3.5" />
            </button>
            <GripVertical className="absolute right-1.5 bottom-2 size-4 text-white/80 drop-shadow" aria-hidden />
          </>
        )}
      </motion.div>
    </div>
  )
}
