'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowUp,
  Ban,
  CalendarHeart,
  Flag,
  ImagePlus,
  MoreVertical,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { MessageBubble } from './message-bubble'
import { MessageSafetyNote } from './message-safety-note'
import { ShareDateDialog } from './share-date-dialog'
import type { ChatMessage, ReactionMap } from './types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ReportDialog } from '@/components/safety/safety-menu'
import { FirstDateSafetyTips } from '@/components/safety/first-date-safety'
import { SamePageOrb } from '@/components/cards/same-page-orb'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { useBroadcastChannel } from '@/lib/client/realtime'
import { friendlyError } from '@/lib/errors'
import { publicPhotoUrl } from '@/lib/photos'
import { downscaleToBlob } from '@/lib/crop'
import { buildIcebreakers } from '@/lib/icebreakers'
import { GOALS } from '@/lib/compat'
import { cn } from '@/lib/utils'
import type { ProfileCard, ViewerSummary } from '@/lib/types'
import { fire } from '@/lib/client/fire'
import { RelativeTime } from '@/components/ui/relative-time'
import { VerifiedBadge } from '@/components/cards/verified-badge'
import { isRiskFlag } from '@/lib/safety/detectors'
import { ARE_YOU_SURE_COPY, detectHarassment, type HarassmentKind } from '@/lib/safety/harassment'

const LINK_RE =
  /(https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|io|co|me|app|ly|gg)\b|@[a-z0-9._%+-]+\.[a-z]{2,}|\d{3}[\s.-]?\d{3}[\s.-]?\d{4})/i
const PAGE = 50

type Props = {
  matchId: string
  createdAt: string
  other: ProfileCard
  viewer: ViewerSummary
  initialMessages: ChatMessage[]
  initialReactions: ReactionMap
  showSafety: boolean
  interestLabels: Record<string, string>
}

export function ChatThread(props: Props) {
  const { matchId, other, viewer, interestLabels } = props
  const router = useRouter()
  const supabase = getSupabaseBrowser()
  const [messages, setMessages] = useState<ChatMessage[]>(props.initialMessages)
  const [reactions, setReactions] = useState<ReactionMap>(props.initialReactions)
  const [hasMore, setHasMore] = useState(props.initialMessages.length >= PAGE)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [online, setOnline] = useState(false)
  const [showSafety, setShowSafety] = useState(props.showSafety)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  // Safety: the message a "Does this bother you?" report is about, Share My Date, and "Are you sure?".
  const [reportMessageId, setReportMessageId] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [reconsider, setReconsider] = useState<{ text: string; kind: HarassmentKind } | null>(null)
  const [confirm, setConfirm] = useState<'unmatch' | 'block' | null>(null)
  const [ended, setEnded] = useState(false)
  const [uploading, setUploading] = useState(false)

  const scroller = useRef<HTMLDivElement>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTypingSent = useRef(0)
  const channelRef = useRef<import('@supabase/supabase-js').RealtimeChannel | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const tempCounter = useRef(0)
  const [dayLabels] = useState(() => {
    const now = new Date()
    return { today: now.toDateString(), yesterday: new Date(now.getTime() - 86_400_000).toDateString() }
  })

  const theyReplied = messages.some((m) => m.sender_id === other.id)
  const iSent = messages.some((m) => m.sender_id === viewer.id)
  const firstContact = !theyReplied
  const hasLink = firstContact && LINK_RE.test(text)

  const icebreakers = useMemo(
    () => buildIcebreakers(other.name, other.prompts, other.score, (id) => interestLabels[id] ?? id),
    [other, interestLabels],
  )

  const scrollToBottom = useCallback((smooth = true) => {
    requestAnimationFrame(() => {
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
    })
  }, [])

  const markRead = useCallback(() => {
    if (document.visibilityState !== 'visible') return
    fire(supabase.rpc('mark_read', { p_match_id: matchId }))
  }, [supabase, matchId])

  useEffect(() => {
    scrollToBottom(false)
    markRead()
    const onVisible = () => markRead()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [scrollToBottom, markRead])

  const signImage = useCallback(
    async (path: string) => {
      const { data } = await supabase.storage.from('chat-media').createSignedUrl(path, 60 * 60 * 12)
      return data?.signedUrl ?? null
    },
    [supabase],
  )

  const messagesRef = useRef(messages)
  useEffect(() => {
    messagesRef.current = messages
  })

  /** Fills any gap from before the live channel connected (or while the tab slept). */
  const catchUp = useCallback(async () => {
    const lastSaved = [...messagesRef.current]
      .reverse()
      .find((m) => !m.pending && !m.failed && !m.id.startsWith('temp-'))
    let query = supabase
      .from('messages')
      .select('*, message_reactions(user_id, emoji)')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true })
      .limit(100)
    if (lastSaved) query = query.gt('created_at', lastSaved.created_at)
    const { data } = await query
    if (!data?.length) return
    const fresh: ChatMessage[] = await Promise.all(
      data.map(async (row) => ({
        ...(row as unknown as ChatMessage),
        imageUrl: row.image_path ? await signImage(row.image_path) : null,
      })),
    )
    setMessages((current) => {
      const known = new Set(current.map((m) => m.id))
      const merged = [...current, ...fresh.filter((m) => !known.has(m.id))]
      return merged.sort(
        (x, y) => (x.pending ? 1 : 0) - (y.pending ? 1 : 0) || x.created_at.localeCompare(y.created_at),
      )
    })
    setReactions((current) => {
      const next = { ...current }
      for (const row of data) {
        next[row.id] = Object.fromEntries(
          (row.message_reactions ?? []).map((r: { user_id: string; emoji: string }) => [r.user_id, r.emoji]),
        )
      }
      return next
    })
    if (fresh.some((m) => m.sender_id !== viewer.id)) markRead()
    scrollToBottom()
  }, [supabase, matchId, signImage, markRead, scrollToBottom, viewer.id])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void catchUp()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    }
  }, [catchUp])

  // Live updates: messages, reactions, read receipts, unmatch.
  useBroadcastChannel(
    `chat:${matchId}`,
    {
      message: (payload) => {
        const incoming = payload as unknown as ChatMessage
        setMessages((current) => (current.some((m) => m.id === incoming.id) ? current : [...current, incoming]))
        if (incoming.sender_id !== viewer.id) {
          setTyping(false)
          markRead()
          if (incoming.kind === 'image' && incoming.image_path) {
            void signImage(incoming.image_path).then((url) =>
              setMessages((current) => current.map((m) => (m.id === incoming.id ? { ...m, imageUrl: url } : m))),
            )
          }
        }
        scrollToBottom()
      },
      reaction: (payload) => {
        const { message_id, user_id, emoji } = payload as { message_id: string; user_id: string; emoji: string | null }
        setReactions((current) => {
          const forMessage = { ...(current[message_id] ?? {}) }
          if (emoji) forMessage[user_id] = emoji
          else delete forMessage[user_id]
          return { ...current, [message_id]: forMessage }
        })
      },
      read: (payload) => {
        const { reader_id, read_at } = payload as { reader_id: string; read_at: string }
        if (reader_id === viewer.id) return
        setMessages((current) => current.map((m) => (m.sender_id === viewer.id && !m.read_at ? { ...m, read_at } : m)))
      },
      unmatched: () => setEnded(true),
    },
    { onReady: () => void catchUp() },
  )

  // Typing indicator + presence ("Active now").
  useBroadcastChannel(
    `typing:${matchId}`,
    {
      typing: (payload) => {
        if (payload.user_id !== other.id) return
        setTyping(true)
        if (typingTimer.current) clearTimeout(typingTimer.current)
        typingTimer.current = setTimeout(() => setTyping(false), 4000)
        scrollToBottom()
      },
    },
    {
      presenceKey: viewer.id,
      onPresence: (keys) => setOnline(keys.includes(other.id)),
      onReady: (channel) => {
        channelRef.current = channel
      },
    },
  )

  const sendTyping = () => {
    const now = Date.now()
    if (now - lastTypingSent.current < 2000) return
    lastTypingSent.current = now
    void channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { user_id: viewer.id } })
  }

  const send = async (body: string, retryId?: string) => {
    const trimmed = body.trim()
    if (!trimmed) return
    const tempId = retryId ?? `temp-${++tempCounter.current}`
    const optimistic: ChatMessage = {
      id: tempId,
      match_id: matchId,
      sender_id: viewer.id,
      kind: 'text',
      body: trimmed,
      image_path: null,
      image_width: null,
      image_height: null,
      context: null,
      created_at: new Date().toISOString(),
      read_at: null,
      pending: true,
    }
    setMessages((current) =>
      retryId ? current.map((m) => (m.id === retryId ? optimistic : m)) : [...current, optimistic],
    )
    if (!retryId) setText('')
    scrollToBottom()
    const { data, error } = await supabase.rpc('send_message', { p_match_id: matchId, p_body: trimmed })
    if (error || !data) {
      setMessages((current) => current.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)))
      toast.error(friendlyError(error))
      return
    }
    const saved = data as unknown as ChatMessage
    setMessages((current) => {
      const withoutDup = current.filter((m) => m.id !== saved.id)
      return withoutDup.map((m) => (m.id === tempId ? saved : m))
    })
  }

  /** "Are you sure?": hurtful-sounding messages get one tap to reconsider before they go. */
  const submit = () => {
    if (hasLink || !text.trim()) return
    const kind = detectHarassment(text)
    if (kind && reconsider?.text !== text) {
      setReconsider({ text, kind })
      return
    }
    setReconsider(null)
    void send(text)
  }

  const sendImage = async (file: File) => {
    setUploading(true)
    try {
      const blob = await downscaleToBlob(file)
      const body = new FormData()
      body.append('file', blob, 'photo.jpg')
      const res = await fetch(`/api/chat/${matchId}/images`, { method: 'POST', body })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message ?? 'Could not send that photo.')
      const saved = { ...(json.message as ChatMessage), imageUrl: json.url as string | null }
      setMessages((current) =>
        current.some((m) => m.id === saved.id)
          ? current.map((m) => (m.id === saved.id ? saved : m))
          : [...current, saved],
      )
      scrollToBottom()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not send that photo.')
    } finally {
      setUploading(false)
    }
  }

  const react = async (messageId: string, emoji: string | null) => {
    setReactions((current) => {
      const forMessage = { ...(current[messageId] ?? {}) }
      if (emoji) forMessage[viewer.id] = emoji
      else delete forMessage[viewer.id]
      return { ...current, [messageId]: forMessage }
    })
    const { error } = await supabase.rpc('react_to_message', { p_message_id: messageId, p_emoji: emoji ?? undefined })
    if (error) toast.error(friendlyError(error))
  }

  const loadOlder = async () => {
    if (loadingOlder || !hasMore || messages.length === 0) return
    setLoadingOlder(true)
    const el = scroller.current
    const previousHeight = el?.scrollHeight ?? 0
    const { data, error } = await supabase
      .from('messages')
      .select('*, message_reactions(user_id, emoji)')
      .eq('match_id', matchId)
      .lt('created_at', messages[0]!.created_at)
      .order('created_at', { ascending: false })
      .limit(PAGE)
    setLoadingOlder(false)
    if (error) return
    const rows = (data ?? []).reverse()
    setHasMore(rows.length >= PAGE)
    const older: ChatMessage[] = await Promise.all(
      rows.map(async (row) => ({
        ...(row as unknown as ChatMessage),
        imageUrl: row.image_path ? await signImage(row.image_path) : null,
      })),
    )
    setReactions((current) => {
      const next = { ...current }
      for (const row of data ?? []) {
        next[row.id] = Object.fromEntries(
          (row.message_reactions ?? []).map((r: { user_id: string; emoji: string }) => [r.user_id, r.emoji]),
        )
      }
      return next
    })
    setMessages((current) => [...older, ...current])
    requestAnimationFrame(() => {
      if (el) el.scrollTop = el.scrollHeight - previousHeight
    })
  }

  const doUnmatch = async () => {
    const { error } = await supabase.rpc('unmatch', { p_match_id: matchId })
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    toast.success(`Unmatched with ${other.name}.`)
    router.replace('/matches')
  }

  const doBlock = async () => {
    const { error } = await supabase.rpc('block_user', { p_target: other.id })
    if (error) {
      toast.error(friendlyError(error))
      return
    }
    toast.success(`${other.name} is blocked.`)
    router.replace('/matches')
  }

  const lastMineIndex = messages.map((m) => m.sender_id).lastIndexOf(viewer.id)
  const cover = other.photos[0]

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-border bg-background/90 z-10 flex items-center gap-2 border-b px-2 pt-[max(env(safe-area-inset-top),0.5rem)] pb-2 backdrop-blur-xl">
        <Link
          href="/matches"
          aria-label="Back to matches"
          className="hover:bg-foreground/8 inline-flex size-10 items-center justify-center rounded-full"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <Link
          href={`/u/${other.id}`}
          className="hover:bg-foreground/5 flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-1 py-1"
        >
          <span className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={publicPhotoUrl(cover?.thumb_path) ?? ''}
              alt=""
              className="bg-muted size-10 rounded-full object-cover"
            />
            {online ? (
              <span className="border-background bg-brand-400 absolute right-0 bottom-0 size-3 rounded-full border-2" />
            ) : null}
          </span>
          <span className="min-w-0">
            <h1 className="block truncate text-base leading-tight font-extrabold">
              {other.name}
              {other.verified ? <VerifiedBadge className="ml-1" /> : null}
            </h1>
            <span className="text-muted-foreground block truncate text-xs font-semibold">
              {typing
                ? 'typing…'
                : online
                  ? 'Active now'
                  : other.score
                    ? `${other.score.total}% match${other.looking_for ? ` · ${GOALS[other.looking_for].short}` : ''}`
                    : other.city}
            </span>
          </span>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Conversation options"
            className="hover:bg-foreground/8 inline-flex size-10 items-center justify-center rounded-full"
          >
            <MoreVertical className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/u/${other.id}`}>
                <UserRound /> View profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setShowSafety(true)}>
              <ShieldCheck /> Safety tips
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setShareOpen(true)}>
              <CalendarHeart /> Share my date
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setConfirm('unmatch')}>
              <X /> Unmatch
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setReportOpen(true)}>
              <Flag /> Report {other.name}
            </DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={() => setConfirm('block')}>
              <Ban /> Block {other.name}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-3 pb-4 lg:px-[max(1.5rem,calc((100%-46rem)/2))]"
        onScroll={(e) => {
          if (e.currentTarget.scrollTop < 80) void loadOlder()
        }}
      >
        {hasMore ? (
          <div className="flex justify-center py-2">
            <Button size="sm" variant="ghost" loading={loadingOlder} onClick={loadOlder}>
              Load earlier
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center px-4 pt-6 pb-4 text-center">
            <SamePageOrb value={other.score?.total ?? 0} label="match" />
            <p className="font-display mt-3 text-3xl leading-none font-semibold">You matched with {other.name}</p>
            <p className="text-muted-foreground mt-1 text-sm">
              <RelativeTime date={props.createdAt} suffix=" ago" />
            </p>
          </div>
        )}

        <AnimatePresence>
          {showSafety ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              className="border-border bg-card mx-auto mb-4 max-w-md rounded-3xl border p-4"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-extrabold">
                  <ShieldCheck className="text-link size-5" /> First date safety
                </p>
                <button
                  type="button"
                  aria-label="Dismiss safety tips"
                  onClick={() => {
                    setShowSafety(false)
                    fire(supabase.rpc('ack_first_match_safety'))
                  }}
                  className="text-muted-foreground hover:bg-foreground/10 rounded-full p-1"
                >
                  <X className="size-4" />
                </button>
              </div>
              <FirstDateSafetyTips tone="default" className="mt-3" />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {messages.map((message, index) => {
          const previous = messages[index - 1]
          const mine = message.sender_id === viewer.id
          const newDay =
            !previous || new Date(previous.created_at).toDateString() !== new Date(message.created_at).toDateString()
          const grouped =
            !newDay &&
            previous?.sender_id === message.sender_id &&
            new Date(message.created_at).getTime() - new Date(previous.created_at).getTime() < 3 * 60_000
          const receipt =
            mine && index === lastMineIndex && !message.pending && !message.failed
              ? message.read_at
                ? `Read ${new Date(message.read_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
                : 'Sent'
              : null
          return (
            <Fragment key={message.id}>
              {newDay ? <DayDivider date={message.created_at} labels={dayLabels} /> : null}
              <MessageBubble
                message={message}
                mine={mine}
                grouped={grouped}
                reactions={reactions[message.id]}
                myId={viewer.id}
                receipt={receipt}
                onReact={(emoji) => void react(message.id, emoji)}
                onRetry={() => void send(message.body ?? '', message.id)}
                onOpenImage={setLightbox}
              />
              {!mine && !message.pending ? (
                <MessageSafetyNote
                  flags={(message.risk_flags ?? []).filter(isRiskFlag)}
                  offensive={Boolean(message.body && detectHarassment(message.body))}
                  onReport={() => {
                    setReportMessageId(message.id)
                    setReportOpen(true)
                  }}
                />
              ) : null}
            </Fragment>
          )
        })}

        <AnimatePresence>
          {typing ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-muted mt-3 inline-flex items-center gap-1 rounded-3xl px-4 py-3"
              aria-label={`${other.name} is typing`}
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="bg-foreground/60 size-2 rounded-full"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {ended ? (
        <div className="safe-bottom border-border bg-background text-muted-foreground border-t px-4 pt-3 text-center text-sm">
          This conversation has ended.{' '}
          <Link href="/matches" className="text-link font-bold">
            Back to matches
          </Link>
        </div>
      ) : (
        <footer className="safe-bottom border-border bg-background/95 border-t px-3 pt-2 backdrop-blur-xl lg:px-[max(1.5rem,calc((100%-46rem)/2))]">
          {!iSent ? (
            <div className="no-scrollbar -mx-3 mb-2 flex gap-2 overflow-x-auto px-3 pb-1">
              <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs font-black tracking-wider uppercase">
                <Sparkles className="size-3.5" /> Icebreakers
              </span>
              {icebreakers.map((line) => (
                <button
                  key={line}
                  type="button"
                  onClick={() => setText(line)}
                  className="border-border bg-card hover:border-primary shrink-0 rounded-full border px-3 py-1.5 text-left text-sm font-semibold transition"
                >
                  {line}
                </button>
              ))}
            </div>
          ) : null}
          {firstContact && iSent ? (
            <p className="text-muted-foreground mb-1.5 text-center text-xs">
              Links, contact info and photos unlock once {other.name} replies.
            </p>
          ) : null}
          {hasLink ? (
            <p className="text-destructive mb-1.5 text-center text-xs font-semibold">
              Links and contact info unlock once they reply.
            </p>
          ) : null}
          <AnimatePresence>
            {reconsider && reconsider.text === text ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                role="alert"
                data-testid="are-you-sure"
                className="glass mb-2 rounded-3xl px-4 py-3"
              >
                <p className="text-sm font-extrabold">Are you sure?</p>
                <p className="text-muted-foreground mt-0.5 text-sm">{ARE_YOU_SURE_COPY[reconsider.kind]}</p>
                <div className="mt-2.5 flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      setReconsider(null)
                      document.getElementById('chat-composer')?.focus()
                    }}
                  >
                    Edit message
                  </Button>
                  <Button size="sm" variant="ghost" onClick={submit}>
                    Send anyway
                  </Button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <button
              type="button"
              disabled={!theyReplied || uploading}
              onClick={() => fileRef.current?.click()}
              title={theyReplied ? 'Send a photo' : 'Photos unlock once they reply'}
              aria-label={theyReplied ? 'Send a photo' : 'Photos unlock once they reply'}
              className="text-muted-foreground hover:bg-foreground/8 hover:text-foreground mb-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition disabled:opacity-35"
            >
              <ImagePlus className={cn('size-6', uploading && 'animate-pulse')} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void sendImage(file)
              }}
            />
            <textarea
              id="chat-composer"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                sendTyping()
              }}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  window.matchMedia('(pointer: fine)').matches
                ) {
                  e.preventDefault()
                  submit()
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={iSent ? 'Message' : `Say something better than "hey"`}
              aria-label="Message"
              className="border-input bg-card focus-visible:border-ring [field-sizing:content] max-h-36 min-h-11 flex-1 resize-none rounded-3xl border-2 px-4 py-2.5 text-[15px] focus-visible:outline-none"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.85 }}
              disabled={!text.trim() || hasLink}
              aria-label="Send"
              className="bg-primary text-primary-foreground shadow-glow mb-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition disabled:opacity-35 disabled:shadow-none"
            >
              <ArrowUp className="size-5" strokeWidth={3} />
            </motion.button>
          </form>
        </footer>
      )}

      <Dialog open={Boolean(lightbox)} onOpenChange={(o) => (!o ? setLightbox(null) : undefined)}>
        <DialogContent className="max-w-3xl bg-black p-2">
          <DialogTitle className="sr-only">Photo</DialogTitle>
          {lightbox ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lightbox} alt="Photo" className="max-h-[80dvh] w-full rounded-2xl object-contain" />
          ) : null}
        </DialogContent>
      </Dialog>

      <ReportDialog
        open={reportOpen}
        userId={other.id}
        name={other.name}
        context={
          reportMessageId ? { source: 'message', matchId, messageId: reportMessageId } : { source: 'chat', matchId }
        }
        onOpenChange={(o) => {
          setReportOpen(o)
          if (!o) setReportMessageId(null)
        }}
        onReported={() => router.replace('/matches')}
      />

      <ShareDateDialog open={shareOpen} onOpenChange={setShareOpen} matchId={matchId} name={other.name} />

      <AlertDialog open={Boolean(confirm)} onOpenChange={(o) => (!o ? setConfirm(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogTitle>{confirm === 'block' ? `Block ${other.name}?` : `Unmatch ${other.name}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {confirm === 'block'
              ? "You'll never see each other again and this chat disappears for both of you. They won't be told."
              : 'This chat disappears for both of you and you won’t be shown to each other again.'}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction destructive onClick={() => void (confirm === 'block' ? doBlock() : doUnmatch())}>
              {confirm === 'block' ? 'Block' : 'Unmatch'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function DayDivider({ date, labels }: { date: string; labels: { today: string; yesterday: string } }) {
  const d = new Date(date)
  const label =
    d.toDateString() === labels.today
      ? 'Today'
      : d.toDateString() === labels.yesterday
        ? 'Yesterday'
        : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  return (
    <div className="text-muted-foreground my-4 flex items-center gap-3 text-[11px] font-black tracking-widest uppercase">
      <span className="bg-border h-px flex-1" />
      {label}
      <span className="bg-border h-px flex-1" />
    </div>
  )
}
