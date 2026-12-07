'use client'

import { useRef, useState } from 'react'
import { LocateFixed, MapPin, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

export type CityOption = {
  id: number
  label: string
  region_name: string | null
  country_name: string
  population: number
}

/**
 * City-level location only. "Use my location" sends coordinates rounded to ~1 km to the database,
 * which answers with the nearest listed city; the coordinates are never stored.
 */
export function CityPicker({
  value,
  onChange,
}: {
  value: { id: number; label: string } | null
  onChange: (city: { id: number; label: string }) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CityOption[]>([])
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const requestId = useRef(0)

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = (text: string) => {
    setQuery(text)
    if (timer.current) clearTimeout(timer.current)
    const q = text.trim()
    const id = ++requestId.current
    if (q.length < 2) {
      setResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    timer.current = setTimeout(async () => {
      const { data } = await getSupabaseBrowser().rpc('search_cities', { p_query: q, p_limit: 8 })
      if (id === requestId.current) {
        setResults(data ?? [])
        setSearching(false)
      }
    }, 180)
  }

  const locate = () => {
    if (!('geolocation' in navigator)) {
      toast.error("Your browser can't share location. Search for your city instead.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Math.round(pos.coords.latitude * 100) / 100
        const lng = Math.round(pos.coords.longitude * 100) / 100
        const { data, error } = await getSupabaseBrowser().rpc('nearest_city', { p_lat: lat, p_lng: lng })
        setLocating(false)
        const city = data?.[0]
        if (error || !city) {
          toast.error("Couldn't find a city near you. Search instead.")
          return
        }
        onChange({ id: city.id, label: city.label })
        search('')
      },
      () => {
        setLocating(false)
        toast.error('Location is off. Search for your city instead.')
      },
      { enableHighAccuracy: false, maximumAge: 10 * 60 * 1000, timeout: 10000 },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {value ? (
        <div className="border-primary bg-primary/10 flex items-center gap-3 rounded-2xl border-2 p-4">
          <MapPin className="text-link size-5" />
          <div>
            <p className="text-muted-foreground text-xs font-bold tracking-wider uppercase">Your city</p>
            <p className="text-lg font-extrabold">{value.label}</p>
          </div>
        </div>
      ) : null}
      <Button type="button" variant="outline" size="lg" onClick={locate} loading={locating} className="w-full">
        {locating ? null : <LocateFixed />}
        Use my location
      </Button>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Search your city"
          className="pl-12"
          aria-label="Search your city"
          autoComplete="off"
        />
      </div>
      {query.trim().length >= 2 ? (
        <ul className="border-border bg-card flex flex-col overflow-hidden rounded-2xl border" role="listbox">
          {results.length === 0 && !searching ? (
            <li className="text-muted-foreground p-4 text-sm">No cities found. Try the nearest bigger city.</li>
          ) : null}
          {results.map((city) => (
            <li key={city.id}>
              <button
                type="button"
                role="option"
                aria-selected={value?.id === city.id}
                onClick={() => {
                  onChange({ id: city.id, label: city.label })
                  search('')
                }}
                className={cn(
                  'border-border hover:bg-foreground/5 flex w-full items-center justify-between gap-3 border-b px-4 py-3 text-left last:border-0',
                  value?.id === city.id && 'bg-primary/10',
                )}
              >
                <span className="font-semibold">{city.label}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {city.region_name ? `${city.region_name}, ` : ''}
                  {city.country_name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-muted-foreground text-sm">
        Only your city shows on your profile. Distances are rounded and measured city to city, never from where you are.
      </p>
    </div>
  )
}
