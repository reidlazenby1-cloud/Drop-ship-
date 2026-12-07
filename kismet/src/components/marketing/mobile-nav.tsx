'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'

const loadSheet = () => import('./mobile-nav-sheet')
const MobileNavSheet = dynamic(() => loadSheet().then((m) => m.MobileNavSheet), { ssr: false })

/**
 * The site menu on phones: a bottom sheet, easy to reach with one thumb. Its code (the drawer and its
 * dialog primitives) is fetched when a finger or the keyboard first reaches the button, not with the page.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const warm = () => void loadSheet()
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="md:hidden"
        onPointerDown={warm}
        onFocus={warm}
        onClick={() => {
          setUsed(true)
          setOpen(true)
        }}
      >
        <Menu />
      </Button>
      {used ? <MobileNavSheet open={open} onOpenChange={setOpen} /> : null}
    </>
  )
}
