export type ChatMessage = {
  id: string
  match_id: string
  sender_id: string | null
  kind: 'text' | 'image'
  body: string | null
  image_path: string | null
  image_width: number | null
  image_height: number | null
  context:
    { kind: 'photo'; thumb_path: string; blur?: string } | { kind: 'prompt'; prompt: string; answer: string } | null
  created_at: string
  read_at: string | null
  /** Set by the database scanner: off_platform, money, crypto, link. */
  risk_flags?: string[] | null
  // client-only
  pending?: boolean
  failed?: boolean
  imageUrl?: string | null
}

export type ReactionMap = Record<string, Record<string, string>> // messageId -> userId -> emoji

export const REACTIONS = ['❤️', '🔥', '💪', '😂', '😮', '👀'] as const
