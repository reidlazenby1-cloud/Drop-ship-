'use client'

import { useCallback, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import { Minus, Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { cropToBlob, type PixelCrop } from '@/lib/crop'

export function CropDialog({
  src,
  open,
  onCancel,
  onCropped,
}: {
  src: string | null
  open: boolean
  onCancel: () => void
  onCropped: (blob: Blob) => void
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<PixelCrop | null>(null)
  const [busy, setBusy] = useState(false)

  const onComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), [])

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onCancel() : undefined)}>
      <DialogContent className="max-w-md p-5" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Frame it</DialogTitle>
          <DialogDescription>Drag to position, pinch or slide to zoom. Faces first.</DialogDescription>
        </DialogHeader>
        <div className="bg-iron-900 relative aspect-[4/5] w-full overflow-hidden rounded-2xl">
          {src ? (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              aspect={4 / 5}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onComplete}
              objectFit="cover"
              showGrid={false}
              style={{ cropAreaStyle: { border: '3px solid #D4FF3A', borderRadius: 18 } }}
            />
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <Minus className="text-muted-foreground size-4" aria-hidden />
          <Slider
            min={1}
            max={3}
            step={0.01}
            value={[zoom]}
            onValueChange={(v) => setZoom(v[0] ?? 1)}
            aria-label="Zoom"
          />
          <Plus className="text-muted-foreground size-4" aria-hidden />
        </div>
        <DialogFooter>
          <Button variant="muted" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            loading={busy}
            disabled={!area}
            onClick={async () => {
              if (!src || !area) return
              setBusy(true)
              try {
                onCropped(await cropToBlob(src, area))
              } finally {
                setBusy(false)
                setZoom(1)
                setCrop({ x: 0, y: 0 })
              }
            }}
          >
            Use photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
