/**
 * Message risk patterns, shared with the database.
 *
 * The database scans every message in a BEFORE INSERT trigger (public.message_risk_flags, seeded from
 * the same list into private.message_risk_patterns by supabase/migrations/20261206000500_safety.sql).
 * This file is the source of truth: a unit test fails if the migration's copy drifts, and the same test
 * cases run against both engines (vitest here, pgTAP in supabase/tests/database/11_safety.test.sql).
 *
 * Rules that keep the two regex engines (JavaScript and Postgres ARE) in step:
 * - text is normalized first (see scanText) and padded with a space on both sides, so word
 *   boundaries are written as [^a-z0-9] and never as \b, \m or \M;
 * - only constructs both engines treat the same: classes, groups, alternation, {n,m}, lookahead;
 * - everything is lowercase ASCII; no flags.
 *
 * Patterns are deliberately conservative: a hit never blocks a message, it shows the recipient a calm
 * "Be careful" note and adds a little to the sender's risk score.
 */

export const RISK_FLAGS = ['off_platform', 'money', 'crypto', 'link'] as const
export type RiskFlag = (typeof RISK_FLAGS)[number]

export type RiskPattern = {
  id: string
  flags: RiskFlag[]
  source: string
  note: string
}

/** Apps people get pushed to when a scammer wants to leave the platform's safety tools behind. */
const MESSENGERS =
  'whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr'
/** Payment apps: a handle here is also a money signal. */
const PAYMENTS = 'cash ?app|venmo|zelle|pay ?pal|apple cash|chime'
/** "my snap name", "your telegram id", ... */
const FIELD = '( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))?'
/** High-risk messaging apps scammers ask about by name ("do you have WhatsApp?"). */
const PRIVATE_APPS =
  'whats ?app|telegram|kik|we ?chat|viber|hangouts|google chat|line app|skype|threema|wickr|session app'
const MONEY_AMOUNT =
  '(money|cash|funds|bucks|dollars|\\$ ?[0-9][0-9,.]*|[0-9][0-9,.]* ?(dollars|bucks|usd|euros?|pounds|gbp|eur|k))'

function pattern(id: string, flags: RiskFlag[], source: string, note: string): RiskPattern {
  return { id, flags, source, note }
}

export const RISK_PATTERNS: RiskPattern[] = [
  // ---------------------------------------------------------------- off-platform contact
  pattern('email', ['off_platform'], '[a-z0-9._%+-]+@[a-z0-9-]+(\\.[a-z0-9-]+)*\\.[a-z]{2,}', 'An email address'),
  pattern(
    'email_spelled_out',
    ['off_platform'],
    '[a-z0-9._-]{2,} ?(\\(at\\)|\\[at\\]|\\{at\\}| at ) ?(gmail|googlemail|yahoo|hotmail|outlook|icloud|aol|protonmail|proton|gmx|yandex|live|msn) ?(\\.|\\(dot\\)|\\[dot\\]| dot ) ?(com|net|org|co|me|uk|de|fr|ca|au|ch|es|it|nl)[^a-z0-9]',
    'An email address written out to dodge filters ("jess at gmail dot com")',
  ),
  pattern(
    'phone_words',
    ['off_platform'],
    '[^a-z]((zero|oh|one|two|three|four|five|six|seven|eight|nine)[ ,.-]*){7,}',
    'A phone number spelled out in words',
  ),
  pattern(
    'handle_mine',
    ['off_platform'],
    `[^a-z0-9](my|your|ur) (${MESSENGERS}|e-?mail|gmail)${FIELD} ?(:|=|->) ?[@$]?[a-z0-9._-]{3,}`,
    'A handle given with a colon ("my snap: jess22")',
  ),
  pattern(
    'handle_mine_at',
    ['off_platform'],
    `[^a-z0-9](my|your|ur) (${MESSENGERS}|e-?mail|gmail)${FIELD} (is|at|on|->) (@[a-z0-9._-]{2,}|\\$[a-z][a-z0-9._-]{1,})`,
    'A handle with an @ ("my ig is @jess.k")',
  ),
  pattern(
    'handle_mine_token',
    ['off_platform'],
    `[^a-z0-9](my|your|ur) (${MESSENGERS}|e-?mail|gmail)${FIELD} (is|at) (?=[a-z0-9._-]*([0-9_]|[a-z0-9]\\.[a-z0-9]))[a-z0-9._-]{3,}`,
    'A handle that looks like a username ("my insta is jess_k22"), never a plain word ("is private")',
  ),
  pattern(
    'handle_bare',
    ['off_platform'],
    `[^a-z0-9](${MESSENGERS})${FIELD} ?(:|=|->) ?[@$]?[a-z0-9._-]{3,}`,
    'A platform followed by a handle ("snap: jess22")',
  ),
  pattern(
    'handle_platform_at',
    ['off_platform'],
    `[^a-z0-9](${MESSENGERS})${FIELD} ?(is |at |on |-> )?@[a-z0-9._-]{2,}`,
    'A platform followed by an @handle ("telegram @jessk")',
  ),
  pattern(
    'handle_invite',
    ['off_platform'],
    '[^a-z0-9](add|follow|find|text|dm|msg|message|hmu|ping|hit me up) (me )?(on |at |via )?@[a-z0-9._]{2,}',
    'An invitation to an @handle ("add me @jess_k")',
  ),
  pattern(
    'invite',
    ['off_platform'],
    `[^a-z0-9](add|text|message|msg|dm|hit(?= (me|us|u) )|find|follow|reach|contact|call|chat|talk|move|switch|continue|hmu|ping|write|facetime|video ?call|vc) (to (you|u) )?(me |us |you |u )?(up )?(on|via|over on|over to|over|to|in|through|thru|using) (${MESSENGERS})(?=[^a-z0-9])`,
    'An invitation to move the chat ("text me on WhatsApp", "let\'s move to Telegram")',
  ),
  pattern(
    'move_chat',
    ['off_platform'],
    `[^a-z0-9](move|switch|take|continue|carry on) (this|it|things|the chat|this chat|our chat|the conversation|this conversation|our conversation|the convo|this convo|our convo)( over)? (on|to|onto|over to|over on|via|in) (${MESSENGERS})(?=[^a-z0-9])`,
    'Moving the conversation elsewhere ("let\'s move this over to Telegram")',
  ),
  pattern(
    'platform_verb',
    ['off_platform'],
    '[^a-z0-9](whats ?app|telegram|kik|snap ?chat|we ?chat|viber|skype|facetime) (me|us)(?=[^a-z0-9])',
    'A platform used as a verb ("WhatsApp me")',
  ),
  pattern('snap_me', ['off_platform'], '[^a-z0-9]snap me (at|on|@|:)', '"snap me at ..." (but never "oh snap")'),
  pattern(
    'do_you_have',
    ['off_platform'],
    `[^a-z0-9](do|d) (you|u|ya) (have|use|got) (${PRIVATE_APPS})(?=[^a-z0-9])`,
    'Asking about private messaging apps ("do you have WhatsApp?")',
  ),
  pattern(
    'are_you_on',
    ['off_platform'],
    `[^a-z0-9](are|r) (you|u) on (${PRIVATE_APPS}|signal)(?=[^a-z0-9])`,
    'Asking about private messaging apps ("are you on Telegram?")',
  ),
  pattern(
    'messenger_link',
    ['off_platform', 'link'],
    '[^a-z0-9](t\\.me|wa\\.me|telegram\\.me|telegram\\.dog|chat\\.whatsapp\\.com|api\\.whatsapp\\.com|snapchat\\.com|instagram\\.com|m\\.me|discord\\.gg|discord\\.com|kik\\.me|onlyfans\\.com|fansly\\.com)(?=[^a-z0-9])',
    'A link straight into another messaging app',
  ),
  pattern(
    'payment_handle',
    ['off_platform', 'money'],
    `[^a-z0-9]((my|your|ur) )?(${PAYMENTS})${FIELD} ?((is|at|on) )?(:|=|->)? ?(@[a-z0-9._-]{2,}|\\$[a-z][a-z0-9._-]{1,}|(?=[a-z0-9._-]*[0-9_])[a-z0-9._-]{3,})`,
    'A payment app handle ("my cashapp is $jessk", "venmo: jess-k-22")',
  ),
  pattern(
    'payment_link',
    ['off_platform', 'money', 'link'],
    '[^a-z0-9](cash\\.app|venmo\\.com|paypal\\.me|paypal\\.com)(?=[^a-z0-9])',
    'A payment link',
  ),

  // ---------------------------------------------------------------- money requests
  pattern(
    'send_me_money',
    ['money'],
    `[^a-z0-9](send|wire|lend|loan|transfer|give|spot|pay|venmo|zelle|cash ?app|paypal) (me|us)( (some|the|a few|a little|a bit of|like))? ${MONEY_AMOUNT}(?=[^a-z0-9])`,
    'Asking to be sent money ("send me $200", "spot me 20 bucks")',
  ),
  pattern(
    'send_money',
    ['money'],
    `[^a-z0-9](send|wire|lend|loan|transfer) (the |some |a few |a little )?(money|funds|\\$ ?[0-9][0-9,.]*|[0-9][0-9,.]* ?(dollars|bucks|usd|euros?|pounds|gbp|eur))(?=[^a-z0-9])`,
    'Talking about wiring or sending money ("wire the money")',
  ),
  pattern(
    'help_pay',
    ['money'],
    '[^a-z0-9](help|helping) (me |us )?(out )?(with|pay|pay for|cover|towards|toward) (my |the |our |some |a |this )?(rent|bills?|tickets?|flight|plane ticket|visa|hospital|medical|surgery|customs|taxes|tax|deposit|tuition|loan|fees?|fine|bail|lawyer|electricity|phone bill)(?=[^a-z0-9])',
    'Asking for help with bills, fees or tickets',
  ),
  pattern(
    'gift_cards',
    ['money'],
    '[^a-z0-9](buy|send|get|grab|purchase) (me|us) (an? |some |the |a few |\\$?[0-9]+ )?([a-z]+ )?(gift ?cards?|itunes cards?|steam cards?|google play cards?|apple cards?)(?=[^a-z0-9])',
    'Asking for gift cards',
  ),
  pattern(
    'gift_card_codes',
    ['money'],
    '[^a-z0-9](gift ?cards?|itunes|steam|google play|apple|amazon|razer gold|ebay) (card )?(codes?|pins?|numbers?)(?=[^a-z0-9])',
    'Asking for gift card codes',
  ),
  pattern(
    'wire_services',
    ['money'],
    '[^a-z0-9](western union|moneygram|money gram|wire transfer|bank transfer|routing number|account number|bank details|bank account (number|details|info)|sort code|iban|swift code|bank login|online banking login)(?=[^a-z0-9])',
    'Wire services and bank details',
  ),
  pattern(
    'need_money',
    ['money'],
    `[^a-z0-9](i|we|im) (really |urgently |desperately )?(need|needs|neede?d|am short|m short|short) (some |a little |a bit of |the )?${MONEY_AMOUNT}(?=[^a-z0-9])`,
    'Saying they need money ("I need $500 for my visa")',
  ),
  pattern(
    'pay_fees',
    ['money'],
    '[^a-z0-9](pay|cover|clear|settle) (the |my |for |for the |for my |off )?(customs|clearance|release|delivery|processing|shipping|hospital|medical|visa|lawyer|legal|court|tax|withdrawal|unlock) (fee|fees|charges?|bills?|payment|deposit)(?=[^a-z0-9])',
    'A fee that needs paying (customs, hospital, release, withdrawal)',
  ),

  // ---------------------------------------------------------------- crypto and investment pitches
  pattern(
    'investment_pitch',
    ['crypto'],
    '[^a-z0-9](guaranteed (returns?|profits?|income|roi|gains)|(investment|trading|crypto|forex|bitcoin|btc|usdt|mining) (platform|app|site|website|account|opportunity|plan|strategy|signals?|mentor|expert|group|program|pool)|forex|binary options?|liquidity mining|cloud mining|mining pool|double (your|ur) (money|investment|bitcoin|btc|crypto)|passive income|insider (information|info|tips?)|trading (signals?|bot|account|platform))(?=[^a-z0-9])',
    'Investment pitch language',
  ),
  pattern(
    'percent_returns',
    ['crypto'],
    '[^a-z0-9][0-9]+(\\.[0-9]+)? ?(%|percent) (daily|weekly|monthly|per day|per week|per month|returns?|profits?|roi|gains?)(?=[^a-z0-9])',
    'Promised returns ("30% weekly")',
  ),
  pattern(
    'expert_relative',
    ['crypto'],
    '[^a-z0-9](my|an?) (uncle|aunt|auntie|cousin|mentor|teacher|tutor) (is an? |who is an? |works as an? |is a professional |who is a professional )?(crypto analyst|trading analyst|crypto expert|investment expert|investment advisor|trader|insider)(?=[^a-z0-9])',
    'The classic "my uncle is a trader" opener',
  ),
  pattern(
    'crypto_and_investing',
    ['crypto'],
    '^(?=.*[^a-z0-9](bitcoin|btc|ethereum|eth|usdt|tether|crypto|cryptocurrency|cryptocurrencies|binance|coinbase|blockchain|altcoins?|defi|nfts?|dogecoin|solana|xrp|metamask|trust wallet|wallet address)[^a-z0-9])(?=.*[^a-z0-9](invest|investing|investment|investments|invested|trade|trading|trader|profit|profits|profitable|returns|roi|earn|earning|earnings|income|platform|mining|portfolio|gains|deposit|withdraw|withdrawal)[^a-z0-9])',
    'Crypto mentioned together with investing or profit (either alone is fine)',
  ),

  // ---------------------------------------------------------------- links
  pattern('url', ['link'], '(https?://|www\\.)[a-z0-9]', 'A web address'),
  pattern(
    'short_link',
    ['link'],
    '[^a-z0-9](bit\\.ly|tinyurl\\.com|t\\.co|goo\\.gl|is\\.gd|cutt\\.ly|rebrand\\.ly|linktr\\.ee|lnk\\.to|beacons\\.ai)(?=[^a-z0-9])',
    'A link shortener',
  ),
  pattern(
    'domain',
    ['link'],
    '[^a-z0-9@._-][a-z0-9][a-z0-9-]{1,62}\\.(com|net|org|io|co|app|ly|gg|tv|xyz|link|info|biz|uk|ca|au|de|fr|dev|cc|ws|bio|fans|vip|ai|site|online|store|shop|icu|buzz|cam)(?=[^a-z0-9])',
    'A bare domain ("jessphoto.co"); common words that follow a missing space ("fun.live") are not on the list',
  ),
]

/** Phone-number candidates: a run of digits and separators, counted afterwards (10+ digits). */
export const PHONE_CANDIDATE = '\\+?\\(?[0-9][0-9 ().-]{8,}[0-9]'
export const PHONE_MIN_DIGITS = 10
