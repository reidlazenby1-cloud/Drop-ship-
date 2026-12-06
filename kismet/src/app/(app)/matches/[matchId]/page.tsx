import type { Metadata } from 'next'
import { Reveal } from '@/components/app/reveal'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireMember } from '@/lib/auth/viewer'
import { getViewerSummary } from '@/lib/data/app'
import { getCatalog } from '@/lib/data/catalog'
import { ChatThread } from '@/components/chat/chat-thread'
import type { ChatMessage, ReactionMap } from '@/components/chat/types'
import type { ProfileCard } from '@/lib/types'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Chat', robots: { index: false } }

export default function ChatPage(props: PageProps<'/matches/[matchId]'>) {
  return (
    <Reveal fallback={<ChatSkeleton />}>
      <ChatLoader params={props.params} />
    </Reveal>
  )
}

async function ChatLoader({ params }: { params: PageProps<'/matches/[matchId]'>['params'] }) {
  const { matchId } = await params
  const viewer = await requireMember(`/matches/${matchId}`)
  const supabase = await createClient()
  const [matchResult, messagesResult, summary, catalog] = await Promise.all([
    supabase.rpc('get_match', { p_match_id: matchId }),
    supabase
      .from('messages')
      .select('*, message_reactions(user_id, emoji)')
      .eq('match_id', matchId)
      .order('created_at', { ascending: false })
      .limit(50),
    getViewerSummary(supabase, viewer),
    getCatalog(),
  ])

  const match = matchResult.data as unknown as {
    match_id: string
    created_at: string
    other: ProfileCard
    first_match_safety: boolean
  } | null

  if (!match) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-[2.75rem] leading-[1.02] font-semibold">This chat has ended</h1>
        <p className="text-muted-foreground mt-3">
          This conversation isn&apos;t available anymore. The match may have ended.
        </p>
        <Button asChild className="mt-6">
          <Link href="/matches">Back to matches</Link>
        </Button>
      </div>
    )
  }

  const rows = (messagesResult.data ?? []).reverse()
  const imagePaths = rows.filter((r) => r.image_path).map((r) => r.image_path as string)
  const signed = new Map<string, string>()
  if (imagePaths.length) {
    const { data } = await supabase.storage.from('chat-media').createSignedUrls(imagePaths, 60 * 60 * 12)
    for (const item of data ?? []) if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl)
  }
  const messages: ChatMessage[] = rows.map((row) => ({
    ...(row as unknown as ChatMessage),
    imageUrl: row.image_path ? (signed.get(row.image_path) ?? null) : null,
  }))
  const reactions: ReactionMap = Object.fromEntries(
    rows.map((row) => [row.id, Object.fromEntries((row.message_reactions ?? []).map((r) => [r.user_id, r.emoji]))]),
  )

  return (
    <ChatThread
      key={matchId}
      matchId={matchId}
      createdAt={match.created_at}
      other={match.other}
      viewer={summary}
      initialMessages={messages}
      initialReactions={reactions}
      showSafety={match.first_match_safety}
      interestLabels={Object.fromEntries(catalog.interests.map((i) => [i.id, i.label]))}
    />
  )
}

function ChatSkeleton() {
  return (
    <div className="flex h-dvh flex-col">
      <div className="border-border flex items-center gap-3 border-b p-3">
        <div className="skeleton size-10 rounded-full" />
        <div className="skeleton h-5 w-32" />
      </div>
      <div className="flex-1 space-y-3 p-4">
        <div className="skeleton h-10 w-2/3 rounded-3xl" />
        <div className="skeleton ml-auto h-10 w-1/2 rounded-3xl" />
        <div className="skeleton h-16 w-3/5 rounded-3xl" />
      </div>
    </div>
  )
}
