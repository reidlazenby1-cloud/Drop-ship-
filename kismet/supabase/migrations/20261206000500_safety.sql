-- =============================================================================
-- Trust & safety
--
--   1. Message risk scanning: every message is tagged with risk flags (off-platform contact, money,
--      crypto/investment, links) by a trigger. Nothing is blocked; the recipient sees a calm
--      "Be careful" note and the sender's risk score goes up. The patterns are generated from
--      src/lib/safety/patterns.ts (a unit test keeps the two copies identical).
--   2. Behavioral risk score (private.member_risk, service role and admins only) from swipe ratio,
--      robotic swipe timing, copy-pasted openers, reports and flagged messages. Above the threshold the
--      account is shadow-restricted: hidden from discovery and daily picks, likes not delivered,
--      messages to new matches held. It then waits in the admin Risk queue.
--   3. Statements of reasons (DSA Art. 17) for every moderation decision, shown to the member.
--   4. Fraud-ban notices (Romance Scam Prevention Act): everyone who matched or messaged with a member
--      banned for fraud in the last 90 days gets an in-app notice and an email, once.
--   5. Share My Date: a 48-hour, revocable link for a trusted contact with the plan and the match.
--
-- Redefined (copied from their latest definitions, change marked "safety:"):
--   private.broadcast_message, public.mark_read, public.get_matches, public.get_unread_counts.
-- Restriction reuses profiles.hidden_pending_review, which discovery, daily picks, likes received,
-- like counts, lifecycle likes and swipe() already respect, so none of those are redefined.
-- =============================================================================

-- New notification types. Only used inside plpgsql bodies, which run after this migration commits.
alter type public.notification_type add value if not exists 'safety_notice';
alter type public.notification_type add value if not exists 'moderation';

-- -----------------------------------------------------------------------------
-- 1. Message risk scanning
-- -----------------------------------------------------------------------------
alter table public.messages
  add column risk_flags text[] not null default '{}'
    constraint messages_risk_flags_known check (risk_flags <@ array['off_platform', 'money', 'crypto', 'link']::text[]);

create index messages_flagged_idx on public.messages (sender_id, created_at desc) where risk_flags <> '{}';

-- The detector rules. Generated from src/lib/safety/patterns.ts: edit there, then paste the block the
-- parity test prints. Text is normalized first (public.risk_scan_text) so plain ARE regexes work.
create table private.message_risk_patterns (
  position smallint primary key,
  id text not null unique,
  flags text[] not null check (flags <@ array['off_platform', 'money', 'crypto', 'link']::text[] and cardinality(flags) > 0),
  pattern text not null,
  note text not null
);

insert into private.message_risk_patterns (position, id, flags, pattern, note) values
-- risk-patterns:start
  (1, 'email', '{off_platform}', $re$[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$re$, $note$An email address$note$),
  (2, 'email_spelled_out', '{off_platform}', $re$[a-z0-9._-]{2,} ?(\(at\)|\[at\]|\{at\}| at ) ?(gmail|googlemail|yahoo|hotmail|outlook|icloud|aol|protonmail|proton|gmx|yandex|live|msn) ?(\.|\(dot\)|\[dot\]| dot ) ?(com|net|org|co|me|uk|de|fr|ca|au|ch|es|it|nl)[^a-z0-9]$re$, $note$An email address written out to dodge filters ("jess at gmail dot com")$note$),
  (3, 'phone_words', '{off_platform}', $re$[^a-z]((zero|oh|one|two|three|four|five|six|seven|eight|nine)[ ,.-]*){7,}$re$, $note$A phone number spelled out in words$note$),
  (4, 'handle_mine', '{off_platform}', $re$[^a-z0-9](my|your|ur) (whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr|e-?mail|gmail)( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))? ?(:|=|->) ?[@$]?[a-z0-9._-]{3,}$re$, $note$A handle given with a colon ("my snap: jess22")$note$),
  (5, 'handle_mine_at', '{off_platform}', $re$[^a-z0-9](my|your|ur) (whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr|e-?mail|gmail)( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))? (is|at|on|->) (@[a-z0-9._-]{2,}|\$[a-z][a-z0-9._-]{1,})$re$, $note$A handle with an @ ("my ig is @jess.k")$note$),
  (6, 'handle_mine_token', '{off_platform}', $re$[^a-z0-9](my|your|ur) (whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr|e-?mail|gmail)( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))? (is|at) (?=[a-z0-9._-]*([0-9_]|[a-z0-9]\.[a-z0-9]))[a-z0-9._-]{3,}$re$, $note$A handle that looks like a username ("my insta is jess_k22"), never a plain word ("is private")$note$),
  (7, 'handle_bare', '{off_platform}', $re$[^a-z0-9](whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr)( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))? ?(:|=|->) ?[@$]?[a-z0-9._-]{3,}$re$, $note$A platform followed by a handle ("snap: jess22")$note$),
  (8, 'handle_platform_at', '{off_platform}', $re$[^a-z0-9](whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr)( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))? ?(is |at |on |-> )?@[a-z0-9._-]{2,}$re$, $note$A platform followed by an @handle ("telegram @jessk")$note$),
  (9, 'handle_invite', '{off_platform}', $re$[^a-z0-9](add|follow|find|text|dm|msg|message|hmu|ping|hit me up) (me )?(on |at |via )?@[a-z0-9._]{2,}$re$, $note$An invitation to an @handle ("add me @jess_k")$note$),
  (10, 'invite', '{off_platform}', $re$[^a-z0-9](add|text|message|msg|dm|hit(?= (me|us|u) )|find|follow|reach|contact|call|chat|talk|move|switch|continue|hmu|ping|write|facetime|video ?call|vc) (to (you|u) )?(me |us |you |u )?(up )?(on|via|over on|over to|over|to|in|through|thru|using) (whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr)(?=[^a-z0-9])$re$, $note$An invitation to move the chat ("text me on WhatsApp", "let's move to Telegram")$note$),
  (11, 'move_chat', '{off_platform}', $re$[^a-z0-9](move|switch|take|continue|carry on) (this|it|things|the chat|this chat|our chat|the conversation|this conversation|our conversation|the convo|this convo|our convo)( over)? (on|to|onto|over to|over on|via|in) (whats ?app|telegram|snap ?chat|snap|insta ?gram|insta|ig|kik|we ?chat|signal|viber|discord|facebook|fb|messenger|skype|hangouts|google chat|tik ?tok|onlyfans|fansly|line app|imessage|session app|threema|wickr)(?=[^a-z0-9])$re$, $note$Moving the conversation elsewhere ("let's move this over to Telegram")$note$),
  (12, 'platform_verb', '{off_platform}', $re$[^a-z0-9](whats ?app|telegram|kik|snap ?chat|we ?chat|viber|skype|facetime) (me|us)(?=[^a-z0-9])$re$, $note$A platform used as a verb ("WhatsApp me")$note$),
  (13, 'snap_me', '{off_platform}', $re$[^a-z0-9]snap me (at|on|@|:)$re$, $note$"snap me at ..." (but never "oh snap")$note$),
  (14, 'do_you_have', '{off_platform}', $re$[^a-z0-9](do|d) (you|u|ya) (have|use|got) (whats ?app|telegram|kik|we ?chat|viber|hangouts|google chat|line app|skype|threema|wickr|session app)(?=[^a-z0-9])$re$, $note$Asking about private messaging apps ("do you have WhatsApp?")$note$),
  (15, 'are_you_on', '{off_platform}', $re$[^a-z0-9](are|r) (you|u) on (whats ?app|telegram|kik|we ?chat|viber|hangouts|google chat|line app|skype|threema|wickr|session app|signal)(?=[^a-z0-9])$re$, $note$Asking about private messaging apps ("are you on Telegram?")$note$),
  (16, 'messenger_link', '{off_platform,link}', $re$[^a-z0-9](t\.me|wa\.me|telegram\.me|telegram\.dog|chat\.whatsapp\.com|api\.whatsapp\.com|snapchat\.com|instagram\.com|m\.me|discord\.gg|discord\.com|kik\.me|onlyfans\.com|fansly\.com)(?=[^a-z0-9])$re$, $note$A link straight into another messaging app$note$),
  (17, 'payment_handle', '{off_platform,money}', $re$[^a-z0-9]((my|your|ur) )?(cash ?app|venmo|zelle|pay ?pal|apple cash|chime)( (id|handle|username|user name|name|account|acc|number|addy|tag|info|details))? ?((is|at|on) )?(:|=|->)? ?(@[a-z0-9._-]{2,}|\$[a-z][a-z0-9._-]{1,}|(?=[a-z0-9._-]*[0-9_])[a-z0-9._-]{3,})$re$, $note$A payment app handle ("my cashapp is $jessk", "venmo: jess-k-22")$note$),
  (18, 'payment_link', '{off_platform,money,link}', $re$[^a-z0-9](cash\.app|venmo\.com|paypal\.me|paypal\.com)(?=[^a-z0-9])$re$, $note$A payment link$note$),
  (19, 'send_me_money', '{money}', $re$[^a-z0-9](send|wire|lend|loan|transfer|give|spot|pay|venmo|zelle|cash ?app|paypal) (me|us)( (some|the|a few|a little|a bit of|like))? (money|cash|funds|bucks|dollars|\$ ?[0-9][0-9,.]*|[0-9][0-9,.]* ?(dollars|bucks|usd|euros?|pounds|gbp|eur|k))(?=[^a-z0-9])$re$, $note$Asking to be sent money ("send me $200", "spot me 20 bucks")$note$),
  (20, 'send_money', '{money}', $re$[^a-z0-9](send|wire|lend|loan|transfer) (the |some |a few |a little )?(money|funds|\$ ?[0-9][0-9,.]*|[0-9][0-9,.]* ?(dollars|bucks|usd|euros?|pounds|gbp|eur))(?=[^a-z0-9])$re$, $note$Talking about wiring or sending money ("wire the money")$note$),
  (21, 'help_pay', '{money}', $re$[^a-z0-9](help|helping) (me |us )?(out )?(with|pay|pay for|cover|towards|toward) (my |the |our |some |a |this )?(rent|bills?|tickets?|flight|plane ticket|visa|hospital|medical|surgery|customs|taxes|tax|deposit|tuition|loan|fees?|fine|bail|lawyer|electricity|phone bill)(?=[^a-z0-9])$re$, $note$Asking for help with bills, fees or tickets$note$),
  (22, 'gift_cards', '{money}', $re$[^a-z0-9](buy|send|get|grab|purchase) (me|us) (an? |some |the |a few |\$?[0-9]+ )?([a-z]+ )?(gift ?cards?|itunes cards?|steam cards?|google play cards?|apple cards?)(?=[^a-z0-9])$re$, $note$Asking for gift cards$note$),
  (23, 'gift_card_codes', '{money}', $re$[^a-z0-9](gift ?cards?|itunes|steam|google play|apple|amazon|razer gold|ebay) (card )?(codes?|pins?|numbers?)(?=[^a-z0-9])$re$, $note$Asking for gift card codes$note$),
  (24, 'wire_services', '{money}', $re$[^a-z0-9](western union|moneygram|money gram|wire transfer|bank transfer|routing number|account number|bank details|bank account (number|details|info)|sort code|iban|swift code|bank login|online banking login)(?=[^a-z0-9])$re$, $note$Wire services and bank details$note$),
  (25, 'need_money', '{money}', $re$[^a-z0-9](i|we|im) (really |urgently |desperately )?(need|needs|neede?d|am short|m short|short) (some |a little |a bit of |the )?(money|cash|funds|bucks|dollars|\$ ?[0-9][0-9,.]*|[0-9][0-9,.]* ?(dollars|bucks|usd|euros?|pounds|gbp|eur|k))(?=[^a-z0-9])$re$, $note$Saying they need money ("I need $500 for my visa")$note$),
  (26, 'pay_fees', '{money}', $re$[^a-z0-9](pay|cover|clear|settle) (the |my |for |for the |for my |off )?(customs|clearance|release|delivery|processing|shipping|hospital|medical|visa|lawyer|legal|court|tax|withdrawal|unlock) (fee|fees|charges?|bills?|payment|deposit)(?=[^a-z0-9])$re$, $note$A fee that needs paying (customs, hospital, release, withdrawal)$note$),
  (27, 'investment_pitch', '{crypto}', $re$[^a-z0-9](guaranteed (returns?|profits?|income|roi|gains)|(investment|trading|crypto|forex|bitcoin|btc|usdt|mining) (platform|app|site|website|account|opportunity|plan|strategy|signals?|mentor|expert|group|program|pool)|forex|binary options?|liquidity mining|cloud mining|mining pool|double (your|ur) (money|investment|bitcoin|btc|crypto)|passive income|insider (information|info|tips?)|trading (signals?|bot|account|platform))(?=[^a-z0-9])$re$, $note$Investment pitch language$note$),
  (28, 'percent_returns', '{crypto}', $re$[^a-z0-9][0-9]+(\.[0-9]+)? ?(%|percent) (daily|weekly|monthly|per day|per week|per month|returns?|profits?|roi|gains?)(?=[^a-z0-9])$re$, $note$Promised returns ("30% weekly")$note$),
  (29, 'expert_relative', '{crypto}', $re$[^a-z0-9](my|an?) (uncle|aunt|auntie|cousin|mentor|teacher|tutor) (is an? |who is an? |works as an? |is a professional |who is a professional )?(crypto analyst|trading analyst|crypto expert|investment expert|investment advisor|trader|insider)(?=[^a-z0-9])$re$, $note$The classic "my uncle is a trader" opener$note$),
  (30, 'crypto_and_investing', '{crypto}', $re$^(?=.*[^a-z0-9](bitcoin|btc|ethereum|eth|usdt|tether|crypto|cryptocurrency|cryptocurrencies|binance|coinbase|blockchain|altcoins?|defi|nfts?|dogecoin|solana|xrp|metamask|trust wallet|wallet address)[^a-z0-9])(?=.*[^a-z0-9](invest|investing|investment|investments|invested|trade|trading|trader|profit|profits|profitable|returns|roi|earn|earning|earnings|income|platform|mining|portfolio|gains|deposit|withdraw|withdrawal)[^a-z0-9])$re$, $note$Crypto mentioned together with investing or profit (either alone is fine)$note$),
  (31, 'url', '{link}', $re$(https?://|www\.)[a-z0-9]$re$, $note$A web address$note$),
  (32, 'short_link', '{link}', $re$[^a-z0-9](bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rebrand\.ly|linktr\.ee|lnk\.to|beacons\.ai)(?=[^a-z0-9])$re$, $note$A link shortener$note$),
  (33, 'domain', '{link}', $re$[^a-z0-9@._-][a-z0-9][a-z0-9-]{1,62}\.(com|net|org|io|co|app|ly|gg|tv|xyz|link|info|biz|uk|ca|au|de|fr|dev|cc|ws|bio|fans|vip|ai|site|online|store|shop|icu|buzz|cam)(?=[^a-z0-9])$re$, $note$A bare domain ("jessphoto.co"); common words that follow a missing space ("fun.live") are not on the list$note$)
-- risk-patterns:end
;

-- Mirror of scanText() in src/lib/safety/detectors.ts: lowercase, accents and apostrophes removed,
-- zero-width characters dropped, whitespace collapsed, padded with a space on each side, and spaced
-- out single letters joined ("w h a t s a p p" -> "whatsapp").
create or replace function public.risk_scan_text(p_text text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select regexp_replace(
    ' ' || btrim(regexp_replace(regexp_replace(
      lower(regexp_replace(normalize(left(coalesce(p_text, ''), 4000), nfd), '[̀-ͯ]', '', 'g')),
      '[''‘’`´​‌‍⁠﻿]', '', 'g'),
      '[\t\n\v\f\r    -     　]+', ' ', 'g')) || ' ',
    '(?<= [a-z]) (?=[a-z] )', '', 'g');
$$;

-- A run of digits and separators with 10 or more digits (times, dates, heights and prices never get there).
create or replace function private.has_phone_number(p_scanned text)
returns boolean
language sql
immutable
parallel safe
set search_path = ''
as $$
  select exists (
    select 1
    from regexp_matches(p_scanned, '\+?\(?[0-9][0-9 ().-]{8,}[0-9]', 'g') as m
    where length(regexp_replace(m[1], '[^0-9]', '', 'g')) >= 10
  );
$$;

-- The flags for a message, in canonical order. Mirror of scanMessage().
create or replace function public.message_risk_flags(p_text text)
returns text[]
language plpgsql
stable
parallel safe
set search_path = ''
as $$
declare
  v_scan text;
  v_found text[] := '{}';
  r record;
begin
  if p_text is null then
    return '{}';
  end if;
  v_scan := public.risk_scan_text(p_text);
  if btrim(v_scan) = '' then
    return '{}';
  end if;
  -- One alternation per flag set: a handful of regexes that stay in the backend's compiled-regex
  -- cache (it holds 32), instead of recompiling every rule for every message.
  for r in
    select p.flags, string_agg('(?:' || p.pattern || ')', '|' order by p.position) as pattern
    from private.message_risk_patterns p
    group by p.flags
    order by min(p.position)
  loop
    -- A group whose flags are all found already can't change the answer.
    if not (r.flags <@ v_found) and v_scan ~ r.pattern then
      v_found := v_found || r.flags;
    end if;
  end loop;
  if not ('off_platform' = any (v_found)) and private.has_phone_number(v_scan) then
    v_found := v_found || 'off_platform'::text;
  end if;
  return array(
    select f from unnest(array['off_platform', 'money', 'crypto', 'link']) with ordinality as u(f, i)
    where f = any (v_found)
    order by i
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Risk data (service role and admins only)
-- -----------------------------------------------------------------------------
create table private.risk_settings (
  id boolean primary key default true check (id),
  restrict_threshold smallint not null default 60 check (restrict_threshold between 1 and 100),
  watch_threshold smallint not null default 30 check (watch_threshold between 1 and 100),
  -- Tell members as soon as they're restricted (true), or only when a moderator decides (false).
  -- Deceptive high-volume commercial content is exempt from immediate statements (DSA Art. 17(2)),
  -- and telling a scam operation which accounts were caught helps it more than it helps anyone else.
  disclose_restrictions boolean not null default false,
  updated_at timestamptz not null default now(),
  check (watch_threshold < restrict_threshold)
);
insert into private.risk_settings default values;

create table private.member_risk (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  score smallint not null default 0 check (score between 0 and 100),
  signals jsonb not null default '{}'::jsonb,
  assessed_at timestamptz not null default now(),
  -- Evidence from before a moderator cleared or warned the member is not counted again.
  baseline_at timestamptz,
  restricted_at timestamptz,
  restriction_reason text,
  restriction_signals jsonb,
  automated boolean not null default true,
  review_status text not null default 'none' check (review_status in ('none', 'pending', 'cleared', 'warned', 'banned')),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text,
  warnings smallint not null default 0
);
create index member_risk_review_idx on private.member_risk (review_status, restricted_at);
create index member_risk_score_idx on private.member_risk (score desc) where score > 0;

-- Messages from a restricted member to a new match wait here until a moderator clears the member.
create table private.held_messages (
  message_id uuid primary key references public.messages (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  held_at timestamptz not null default now()
);
create index held_messages_sender_idx on private.held_messages (sender_id, match_id);
create index held_messages_match_idx on private.held_messages (match_id);

-- The app's own icebreakers are the same for everyone, so they never count as copy-pasted openers.
-- Generated from src/lib/safety/openers.ts.
create table private.suggested_openers (
  normalized text primary key
);
insert into private.suggested_openers (normalized) values
-- suggested-openers:start
  ($o$beach people whats your favorite beach and why$o$),
  ($o$board game people what game turns you competitive$o$),
  ($o$brunch people sweet or savory and where$o$),
  ($o$cat people unite do you have one pictures are mandatory$o$),
  ($o$fellow baker whats your signature bake$o$),
  ($o$fellow coffee person where do you get your best cup in town$o$),
  ($o$fellow gamer what are you playing right now$o$),
  ($o$fellow photographer what do you love to shoot$o$),
  ($o$fellow runner whats your favorite route around here$o$),
  ($o$festival people best one youve been to$o$),
  ($o$gym people early riser or after work crowd$o$),
  ($o$i have a guess for the lie in your two truths want to hear it$o$),
  ($o$looks like were on the same page about what we want what does a great first date look like to you$o$),
  ($o$movie people what could you rewatch forever$o$),
  ($o$museum people whats the best exhibit youve seen$o$),
  ($o$plant people how many do you have and how many are thriving$o$),
  ($o$reality tv people which show are you watching right now no judgment$o$),
  ($o$road trip people whats the best one youve done$o$),
  ($o$we both camp tent van or cabin with wi fi$o$),
  ($o$we both cook whats the dish youd make to impress someone$o$),
  ($o$we both like karaoke whats your go to song$o$),
  ($o$we both like stand up whos the funniest comic youve seen live$o$),
  ($o$we both love a hike whats the best trail youve done near here$o$),
  ($o$we both love art whos an artist youd travel to see$o$),
  ($o$we both love live music best show youve ever been to$o$),
  ($o$we both love podcasts whats the one youd recommend to everyone$o$),
  ($o$we both love wine red white or whatevers open$o$),
  ($o$we both read whats the best book youve finished this year$o$),
  ($o$were both dog people is there a dog in your life or just in your dreams$o$),
  ($o$were both into new restaurants whats the best one youve tried lately$o$),
  ($o$were both into pizza hot take whats the best slice in town$o$),
  ($o$were both into sushi omakase or your go to roll$o$),
  ($o$were both into tacos wheres the best taco in town choose wisely$o$),
  ($o$were both into travel best place youve been and wheres next$o$),
  ($o$were both into true crime which case can you not stop thinking about$o$),
  ($o$whats the best thing that happened to you this week$o$),
  ($o$yoga people studio regular or living room flow$o$)
-- suggested-openers:end
;

alter table private.risk_settings enable row level security;
alter table private.member_risk enable row level security;
alter table private.held_messages enable row level security;
alter table private.suggested_openers enable row level security;
alter table private.message_risk_patterns enable row level security;

-- -----------------------------------------------------------------------------
-- 3. Statements of reasons (DSA Art. 17)
-- -----------------------------------------------------------------------------
create table public.moderation_statements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  decision text not null check (decision in (
    'visibility_restriction', 'restriction_lifted', 'warning', 'account_suspension', 'account_ban',
    'content_removal', 'feature_restriction'
  )),
  category text not null check (category in (
    'scam_fraud', 'spam', 'fake_profile', 'harassment', 'hate', 'inappropriate_content', 'minor_safety', 'other'
  )),
  -- What we did, in a sentence.
  summary text not null check (char_length(summary) between 1 and 300),
  -- The facts and circumstances we relied on.
  facts text not null check (char_length(facts) between 1 and 2000),
  -- 'terms': our Community Guidelines and Terms; 'law': illegal content.
  ground text not null default 'terms' check (ground in ('terms', 'law')),
  ground_detail text not null,
  automated_detection boolean not null default false,
  automated_decision boolean not null default false,
  scope text not null,
  ends_at timestamptz,
  source text not null check (source in ('risk', 'admin', 'reports', 'photo_review', 'verification')),
  related_id text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Null while a restriction is provisional and undisclosed (see risk_settings.disclose_restrictions).
  visible_at timestamptz
);
create index moderation_statements_user_idx on public.moderation_statements (user_id, created_at desc);

alter table public.moderation_statements enable row level security;
revoke all on public.moderation_statements from anon, authenticated;
grant select on public.moderation_statements to authenticated;
create policy "moderation_statements: read own" on public.moderation_statements
  for select to authenticated
  using ((user_id = (select auth.uid()) and visible_at is not null) or (select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 4. Fraud-ban notices (Romance Scam Prevention Act)
-- -----------------------------------------------------------------------------
create table private.fraud_notices (
  id uuid primary key default gen_random_uuid(),
  banned_user_id uuid references public.profiles (id) on delete set null,
  banned_name text not null,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  interaction text not null check (interaction in ('matched', 'messaged')),
  last_interaction_at timestamptz not null,
  notification_id uuid references public.notifications (id) on delete set null,
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'skipped', 'failed')),
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (banned_user_id, recipient_id)
);
create index fraud_notices_recipient_idx on private.fraud_notices (recipient_id, created_at desc);
alter table private.fraud_notices enable row level security;

-- -----------------------------------------------------------------------------
-- 5. Share My Date
-- -----------------------------------------------------------------------------
create table private.date_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  match_id uuid references public.matches (id) on delete set null,
  other_id uuid references public.profiles (id) on delete set null,
  other_name text not null,
  -- sha256 of the link token; the token itself is shown once and never stored.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  starts_at timestamptz not null,
  time_zone text not null,
  place text not null check (char_length(place) between 2 and 120),
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  view_count integer not null default 0,
  last_viewed_at timestamptz
);
create index date_shares_owner_idx on private.date_shares (owner_id, created_at desc);
alter table private.date_shares enable row level security;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function private.risk_restricted(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user is not null and exists (
    select 1 from private.member_risk r
    where r.user_id = p_user and r.restricted_at is not null and r.review_status = 'pending'
  );
$$;

-- Mirror of normalizeOpener() in src/lib/safety/openers.ts.
create or replace function private.fold_text(p_text text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select btrim(regexp_replace(regexp_replace(
    lower(regexp_replace(normalize(coalesce(p_text, ''), nfd), '[̀-ͯ]', '', 'g')),
    '[''‘’`´]', '', 'g'), '[^a-z0-9]+', ' ', 'g'));
$$;

create or replace function private.normalize_opener(p_body text, p_name text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select btrim(case
    when private.fold_text(p_name) = '' then ' ' || private.fold_text(p_body) || ' '
    else replace(' ' || private.fold_text(p_body) || ' ', ' ' || private.fold_text(p_name) || ' ', ' ~ ')
  end);
$$;

create or replace function private.is_suggested_opener(p_normalized text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.suggested_openers s where s.normalized = p_normalized)
    or p_normalized ~ '^were both into [a-z0-9 ]+ how did you get into it$';
$$;

-- Hold a message from a restricted member when the match is newer than the restriction, or the other
-- person hasn't written anything yet (so a scam script can't keep working its open conversations).
create or replace function private.should_hold(p_match_id uuid, p_sender uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_restricted_at timestamptz;
  v_match public.matches;
begin
  select r.restricted_at into v_restricted_at
  from private.member_risk r
  where r.user_id = p_sender and r.restricted_at is not null and r.review_status = 'pending';
  if v_restricted_at is null then
    return false;
  end if;
  select * into v_match from public.matches where id = p_match_id;
  if v_match.id is null then
    return false;
  end if;
  return v_match.created_at >= v_restricted_at or not exists (
    select 1 from public.messages msg
    where msg.match_id = p_match_id
      and msg.sender_id = case when v_match.user_a = p_sender then v_match.user_b else v_match.user_a end
  );
end;
$$;

-- RLS helper: a held message is visible to its sender (who must not be able to tell) and admins only.
create or replace function public.message_visible(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from private.held_messages h
    where h.message_id = p_message_id and h.sender_id is distinct from (select auth.uid())
  ) or public.is_admin();
$$;

create policy "messages: held messages stay with the sender" on public.messages
  as restrictive
  for select to authenticated
  using (public.message_visible(id));

-- -----------------------------------------------------------------------------
-- Message triggers
-- -----------------------------------------------------------------------------
create or replace function private.messages_risk_scan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.body is not null then
    begin
      new.risk_flags := public.message_risk_flags(new.body);
    exception when others then
      -- Never lose a message because of the scanner.
      raise warning 'message risk scan failed: %', sqlerrm;
      new.risk_flags := '{}';
    end;
  end if;
  return new;
end;
$$;

create trigger messages_risk_scan
  before insert on public.messages
  for each row execute function private.messages_risk_scan();

-- Holds and risk assessment. Named to run before messages_broadcast (AFTER triggers fire in name
-- order), so a held message is never broadcast, previewed or notified.
create or replace function private.messages_assess_risk()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_opener boolean;
begin
  v_opener := not exists (
    select 1 from public.messages msg
    where msg.match_id = new.match_id and msg.sender_id = new.sender_id and msg.id <> new.id
  );
  if cardinality(new.risk_flags) > 0 or v_opener then
    begin
      perform private.assess_member_risk(new.sender_id);
    exception when others then
      raise warning 'risk assessment failed for %: %', new.sender_id, sqlerrm;
    end;
  end if;
  if private.should_hold(new.match_id, new.sender_id) then
    insert into private.held_messages (message_id, match_id, sender_id)
    values (new.id, new.match_id, new.sender_id)
    on conflict (message_id) do nothing;
  end if;
  return null;
end;
$$;

create trigger messages_assess_risk
  after insert on public.messages
  for each row execute function private.messages_assess_risk();

-- safety: held messages are not broadcast to the chat or the other person's match list.
create or replace function private.broadcast_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.matches;
begin
  if exists (select 1 from private.held_messages h where h.message_id = new.id) then
    perform realtime.send(jsonb_build_object('match_id', new.match_id, 'kind', 'message'), 'match_updated', 'user:' || new.sender_id::text, true);
    return null;
  end if;
  perform realtime.send(to_jsonb(new), 'message', 'chat:' || new.match_id::text, true);
  select * into v_match from public.matches where id = new.match_id;
  perform realtime.send(jsonb_build_object('match_id', new.match_id, 'kind', 'message'), 'match_updated', 'user:' || v_match.user_a::text, true);
  perform realtime.send(jsonb_build_object('match_id', new.match_id, 'kind', 'message'), 'match_updated', 'user:' || v_match.user_b::text, true);
  return null;
end;
$$;

-- The match list preview never shows a held message to the other person (the sender's own list
-- shows it; see get_matches).
create or replace function private.matches_hold_preview()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.last_message_sender is not null
     and new.last_message_at is distinct from old.last_message_at
     and exists (
       select 1 from private.held_messages h
       join public.messages msg on msg.id = h.message_id
       where h.match_id = new.id and h.sender_id = new.last_message_sender and msg.created_at = new.last_message_at
     ) then
    new.last_message_at := old.last_message_at;
    new.last_message_preview := old.last_message_preview;
    new.last_message_sender := old.last_message_sender;
  end if;
  return new;
end;
$$;

create trigger matches_hold_preview
  before update of last_message_at on public.matches
  for each row execute function private.matches_hold_preview();

-- Likes from a restricted member are not delivered, and nobody is notified about a held message.
create or replace function private.notifications_safety_gate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type in ('like', 'superlike') then
    -- Like notifications are aggregated without an actor; the liker is the caller.
    if private.risk_restricted(coalesce(new.actor_id, (select auth.uid()))) then
      return null;
    end if;
  elsif new.type = 'message' and new.actor_id is not null and new.match_id is not null then
    if exists (
      select 1 from private.held_messages h
      where h.message_id = (
        select msg.id from public.messages msg
        where msg.match_id = new.match_id and msg.sender_id = new.actor_id
        order by msg.created_at desc, msg.id desc
        limit 1
      )
    ) then
      return null;
    end if;
  end if;
  return new;
end;
$$;

create trigger notifications_safety_gate
  before insert or update of count on public.notifications
  for each row execute function private.notifications_safety_gate();

-- safety: held messages are left unread until they're delivered.
create or replace function public.mark_read(p_match_id uuid)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer;
begin
  if not public.is_match_participant(p_match_id) then
    return 0;
  end if;
  update public.messages
  set read_at = now()
  where match_id = p_match_id and sender_id <> v_uid and read_at is null
    and not exists (select 1 from private.held_messages h where h.message_id = messages.id);
  get diagnostics v_count = row_count;
  update public.notifications
  set read_at = now()
  where user_id = v_uid and match_id = p_match_id and read_at is null and type in ('message', 'match');
  if v_count > 0 then
    perform realtime.send(
      jsonb_build_object('reader_id', v_uid, 'read_at', now()),
      'read', 'chat:' || p_match_id::text, true
    );
  end if;
  return v_count;
end;
$$;

-- safety: unread counts skip held messages; the sender sees their own held message as the preview.
create or replace function public.get_matches()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select coalesce(jsonb_agg(row_data order by sort_at desc), '[]'::jsonb) into v_result
  from (
    select
      jsonb_build_object(
        'match_id', m.id,
        'created_at', m.created_at,
        'last_message_at', case when held.created_at > coalesce(m.last_message_at, '-infinity') then held.created_at else m.last_message_at end,
        'preview', case
          when held.created_at > coalesce(m.last_message_at, '-infinity')
            then case when held.kind = 'image' then '📷 Photo' else left(held.body, 120) end
          else m.last_message_preview
        end,
        'last_sender_is_me', case when held.created_at > coalesce(m.last_message_at, '-infinity') then true else m.last_message_sender = v_uid end,
        'unread_count', (
          select count(*) from public.messages msg
          where msg.match_id = m.id and msg.read_at is null and msg.sender_id <> v_uid
            and not exists (select 1 from private.held_messages h where h.message_id = msg.id)
        ),
        'other', private.mini_card(case when m.user_a = v_uid then m.user_b else m.user_a end)
      ) as row_data,
      greatest(coalesce(m.last_message_at, m.created_at), held.created_at) as sort_at
    from public.matches m
    join public.profiles other on other.id = case when m.user_a = v_uid then m.user_b else m.user_a end
    left join lateral (
      select msg.created_at, msg.kind, msg.body
      from private.held_messages h
      join public.messages msg on msg.id = h.message_id
      where h.match_id = m.id and h.sender_id = v_uid
      order by msg.created_at desc
      limit 1
    ) held on true
    where v_uid in (m.user_a, m.user_b)
      and m.unmatched_at is null
      and other.status in ('active', 'paused')
      and not public.is_blocked_pair(m.user_a, m.user_b)
  ) rows;
  return v_result;
end;
$$;

-- safety: held messages don't count as unread.
create or replace function public.get_unread_counts()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'notifications', (select count(*) from public.notifications n where n.user_id = (select auth.uid()) and n.read_at is null),
    'messages', (
      select count(*) from public.messages msg
      join public.matches m on m.id = msg.match_id
      where (select auth.uid()) in (m.user_a, m.user_b)
        and m.unmatched_at is null
        and msg.sender_id <> (select auth.uid())
        and msg.read_at is null
        and not public.is_blocked_pair(m.user_a, m.user_b)
        and not exists (select 1 from private.held_messages h where h.message_id = msg.id)
    ),
    'likes', public.get_like_count()
  );
$$;

-- -----------------------------------------------------------------------------
-- Risk scoring
-- -----------------------------------------------------------------------------
-- Signals with points. Each looks at its own window, never before the member's baseline (the last
-- time a moderator cleared or warned them).
--   swipe_ratio        24h: 100+ swipes and more than 95% likes                         25
--   swipe_timing       latest 61 swipes within a session: 30+ gaps, spread under 15%      35
--   duplicate_openers  7d: the same opener (name swapped out) in 5+ / 10+ new matches     35 / 50
--   reports            30d, not dismissed, per reporter: scam or fake 25, other 15        cap 75
--   flagged_messages   7d, matches with a flag: off-platform 8, money 18, crypto 20,
--                      link 4 (each capped at 4 matches' worth for links/contact,
--                      3 for money and crypto)                                            cap 70
create or replace function private.compute_member_risk(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_base timestamptz;
  v_signals jsonb := '{}'::jsonb;
  v_swipes integer;
  v_likes integer;
  v_gaps integer;
  v_mean numeric;
  v_sd numeric;
  v_dupes integer;
  v_sample text;
  v_scam integer;
  v_other integer;
  v_off integer;
  v_money integer;
  v_crypto integer;
  v_link integer;
  v_points integer;
begin
  select coalesce(r.baseline_at, '-infinity'::timestamptz) into v_base from private.member_risk r where r.user_id = p_user;
  v_base := coalesce(v_base, '-infinity'::timestamptz);

  select count(*), count(*) filter (where s.action in ('like', 'superlike'))
  into v_swipes, v_likes
  from public.swipes s
  where s.swiper_id = p_user and s.created_at > now() - interval '24 hours' and s.created_at >= v_base;
  if v_swipes >= 100 and v_likes::numeric / v_swipes > 0.95 then
    v_signals := v_signals || jsonb_build_object('swipe_ratio', jsonb_build_object(
      'points', 25, 'swipes', v_swipes, 'likes', v_likes, 'ratio', round(v_likes::numeric / v_swipes, 3)));
  end if;

  select count(*), avg(gap), stddev_pop(gap) into v_gaps, v_mean, v_sd
  from (
    select extract(epoch from (x.created_at - lag(x.created_at) over (order by x.created_at))) as gap
    from (
      select s.created_at from public.swipes s
      where s.swiper_id = p_user and s.created_at > now() - interval '24 hours' and s.created_at >= v_base
      order by s.created_at desc
      limit 61
    ) x
  ) g
  where gap is not null and gap <= 600;
  if v_gaps >= 30 and v_mean > 0 and v_sd / v_mean < 0.15 then
    v_signals := v_signals || jsonb_build_object('swipe_timing', jsonb_build_object(
      'points', 35, 'intervals', v_gaps, 'mean_seconds', round(v_mean, 2), 'variation', round(v_sd / v_mean, 3)));
  end if;

  select count(*), min(o.body) into v_dupes, v_sample
  from (
    select distinct on (msg.match_id) msg.match_id, msg.body,
      private.normalize_opener(msg.body, other.display_name) as normalized
    from public.messages msg
    join public.matches m on m.id = msg.match_id
    join public.profiles other on other.id = case when m.user_a = p_user then m.user_b else m.user_a end
    where msg.sender_id = p_user
      and msg.kind = 'text'
      and msg.body is not null
      and msg.created_at > now() - interval '7 days' and msg.created_at >= v_base
      and not exists (
        select 1 from public.messages earlier
        where earlier.match_id = msg.match_id and earlier.created_at < msg.created_at
      )
    order by msg.match_id, msg.created_at
  ) o
  where char_length(o.normalized) >= 20 and not private.is_suggested_opener(o.normalized)
  group by o.normalized
  order by count(*) desc
  limit 1;
  if coalesce(v_dupes, 0) >= 5 then
    v_signals := v_signals || jsonb_build_object('duplicate_openers', jsonb_build_object(
      'points', case when v_dupes >= 10 then 50 else 35 end, 'matches', v_dupes, 'sample', left(v_sample, 200)));
  end if;

  select count(*) filter (where worst = 2), count(*) filter (where worst = 1) into v_scam, v_other
  from (
    select r.reporter_id, max(case when r.reason in ('spam_scam', 'fake_profile') then 2 else 1 end) as worst
    from public.reports r
    where r.reported_id = p_user and r.status <> 'dismissed'
      and r.created_at > now() - interval '30 days' and r.created_at >= v_base
    group by r.reporter_id
  ) x;
  if v_scam + v_other > 0 then
    v_signals := v_signals || jsonb_build_object('reports', jsonb_build_object(
      'points', least(75, v_scam * 25 + v_other * 15), 'scam_or_fake', v_scam, 'other', v_other));
  end if;

  select
    count(distinct msg.match_id) filter (where 'off_platform' = any (msg.risk_flags)),
    count(distinct msg.match_id) filter (where 'money' = any (msg.risk_flags)),
    count(distinct msg.match_id) filter (where 'crypto' = any (msg.risk_flags)),
    count(distinct msg.match_id) filter (where 'link' = any (msg.risk_flags))
  into v_off, v_money, v_crypto, v_link
  from public.messages msg
  where msg.sender_id = p_user and msg.risk_flags <> '{}'
    and msg.created_at > now() - interval '7 days' and msg.created_at >= v_base;
  v_points := least(70, least(v_off, 4) * 8 + least(v_money, 3) * 18 + least(v_crypto, 3) * 20 + least(v_link, 3) * 4);
  if v_points > 0 then
    v_signals := v_signals || jsonb_build_object('flagged_messages', jsonb_build_object(
      'points', v_points, 'off_platform', v_off, 'money', v_money, 'crypto', v_crypto, 'link', v_link));
  end if;

  return v_signals;
end;
$$;

create or replace function private.risk_score(p_signals jsonb)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select least(100, coalesce(sum((value ->> 'points')::integer), 0))::smallint
  from jsonb_each(coalesce(p_signals, '{}'::jsonb));
$$;

-- Plain-language facts for a statement of reasons.
create or replace function private.risk_facts(p_signals jsonb)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_parts text[] := '{}';
  v_flags jsonb := p_signals -> 'flagged_messages';
begin
  if v_flags is not null then
    if (v_flags ->> 'money')::integer > 0 then
      v_parts := v_parts || format('messages asking for money in %s conversation%s', v_flags ->> 'money', case when (v_flags ->> 'money')::integer = 1 then '' else 's' end);
    end if;
    if (v_flags ->> 'crypto')::integer > 0 then
      v_parts := v_parts || format('messages promoting crypto or investments in %s conversation%s', v_flags ->> 'crypto', case when (v_flags ->> 'crypto')::integer = 1 then '' else 's' end);
    end if;
    if (v_flags ->> 'off_platform')::integer > 0 then
      v_parts := v_parts || format('requests to move to another app in %s conversation%s', v_flags ->> 'off_platform', case when (v_flags ->> 'off_platform')::integer = 1 then '' else 's' end);
    end if;
    if (v_flags ->> 'link')::integer > 0 then
      v_parts := v_parts || format('links sent in %s conversation%s', v_flags ->> 'link', case when (v_flags ->> 'link')::integer = 1 then '' else 's' end);
    end if;
  end if;
  if p_signals ? 'duplicate_openers' then
    v_parts := v_parts || format('the same opening message sent to %s matches', p_signals -> 'duplicate_openers' ->> 'matches');
  end if;
  if p_signals ? 'swipe_ratio' then
    v_parts := v_parts || format('%s likes out of %s swipes in a day', p_signals -> 'swipe_ratio' ->> 'likes', p_signals -> 'swipe_ratio' ->> 'swipes');
  end if;
  if p_signals ? 'swipe_timing' then
    v_parts := v_parts || 'swiping at a machine-like, regular pace'::text;
  end if;
  if p_signals ? 'reports' then
    v_parts := v_parts || format('reports from %s other member%s',
      (p_signals -> 'reports' ->> 'scam_or_fake')::integer + (p_signals -> 'reports' ->> 'other')::integer,
      case when (p_signals -> 'reports' ->> 'scam_or_fake')::integer + (p_signals -> 'reports' ->> 'other')::integer = 1 then '' else 's' end);
  end if;
  if cardinality(v_parts) = 0 then
    return 'Activity on your account that matches patterns we see in scams and spam.';
  end if;
  return 'Our automated checks found ' || array_to_string(v_parts, '; ') || '.';
end;
$$;

create or replace function private.risk_category(p_signals jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce((p_signals -> 'flagged_messages' ->> 'money')::integer, 0) > 0
      or coalesce((p_signals -> 'flagged_messages' ->> 'crypto')::integer, 0) > 0
      or coalesce((p_signals -> 'reports' ->> 'scam_or_fake')::integer, 0) > 0 then 'scam_fraud'
    when p_signals ?| array['duplicate_openers', 'swipe_ratio', 'swipe_timing', 'flagged_messages'] then 'spam'
    when p_signals ? 'reports' then 'harassment'
    else 'scam_fraud'
  end;
$$;

-- Category from free text (a ban reason or report reason).
create or replace function private.statement_category(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_text ~* '(scam|fraud|money|crypto|romance|extort|spam_scam)' then 'scam_fraud'
    when p_text ~* '(spam|bot|automat|advertis|selling|promot)' then 'spam'
    when p_text ~* '(fake|catfish|impersonat|false identity|stolen photo)' then 'fake_profile'
    when p_text ~* '(underage|minor|under 18)' then 'minor_safety'
    when p_text ~* '(hate|slur|racis)' then 'hate'
    when p_text ~* '(harass|threat|abus|bully|stalk|offline_behavior)' then 'harassment'
    when p_text ~* '(nud|sexual|explicit|inappropriate|photo)' then 'inappropriate_content'
    else 'other'
  end;
$$;

create or replace function private.guideline_for(p_category text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_category
    when 'scam_fraud' then 'Community Guidelines, 4. No scams, spam or selling'
    when 'spam' then 'Community Guidelines, 4. No scams, spam or selling'
    when 'fake_profile' then 'Community Guidelines, 1. Be real'
    when 'minor_safety' then 'Community Guidelines, 1. Be real (18 and over only)'
    when 'harassment' then 'Community Guidelines, 2. Respect people'
    when 'hate' then 'Community Guidelines, 2. Respect people'
    when 'inappropriate_content' then 'Community Guidelines, 3. Keep it clean'
    else 'Community Guidelines and Terms of Service'
  end;
$$;

-- Records a statement of reasons. p_notify: 'none', 'in_app' or 'email' (in-app and email, for
-- members who can't sign in any more). Marks the member as handled for this transaction so the generic
-- profile trigger doesn't write a second statement for the same change.
create or replace function private.record_statement(
  p_user uuid,
  p_decision text,
  p_category text,
  p_summary text,
  p_facts text,
  p_source text,
  p_scope text,
  p_visible boolean default true,
  p_automated_detection boolean default false,
  p_automated_decision boolean default false,
  p_ends_at timestamptz default null,
  p_related_id text default null,
  p_notify text default 'none'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.moderation_statements (
    user_id, decision, category, summary, facts, ground, ground_detail, automated_detection, automated_decision,
    scope, ends_at, source, related_id, created_by, visible_at
  )
  values (
    p_user, p_decision, p_category, left(p_summary, 300), left(coalesce(nullif(btrim(p_facts), ''), p_summary), 2000),
    case when p_category = 'minor_safety' then 'law' else 'terms' end, private.guideline_for(p_category),
    p_automated_detection, p_automated_decision, p_scope, p_ends_at, p_source, p_related_id,
    case when public.is_admin() then (select auth.uid()) end,
    case when p_visible then now() end
  )
  returning id into v_id;

  if p_visible and p_notify in ('in_app', 'email') then
    perform private.notify(
      p_user, 'moderation', null, null,
      jsonb_build_object('statement_id', v_id, 'decision', p_decision, 'summary', left(p_summary, 300)),
      p_notify = 'email'
    );
  end if;
  return v_id;
end;
$$;

-- Provisional (undisclosed) statements become visible once a moderator decides.
create or replace function private.reveal_statements(p_user uuid)
returns integer
language sql
security definer
set search_path = ''
as $$
  with revealed as (
    update public.moderation_statements set visible_at = now()
    where user_id = p_user and visible_at is null
    returning 1
  )
  select count(*)::integer from revealed;
$$;

create or replace function private.restrict_member(p_user uuid, p_reason text, p_admin uuid default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_risk private.member_risk;
  v_disclose boolean;
  v_category text;
begin
  update private.member_risk
  set restricted_at = now(), restriction_reason = p_reason, restriction_signals = signals,
      automated = p_admin is null, review_status = 'pending', reviewed_at = null, reviewed_by = null, review_note = null
  where user_id = p_user and restricted_at is null and review_status <> 'banned'
  returning * into v_risk;
  if v_risk.user_id is null then
    return false;
  end if;

  perform set_config('kismet.statement_recorded', p_user::text, true);
  update public.profiles set hidden_pending_review = true where id = p_user and not hidden_pending_review;
  perform set_config('kismet.statement_recorded', '', true);
  -- Picks already dealt today (or still showing from yesterday in another time zone) disappear.
  delete from public.daily_picks where target_id = p_user and day >= current_date - 1;

  select disclose_restrictions into v_disclose from private.risk_settings;
  v_category := private.risk_category(v_risk.signals);
  perform private.record_statement(
    p_user, 'visibility_restriction', v_category,
    'Your profile is hidden from discovery and new conversations are paused while we review your account.',
    case when p_admin is null then private.risk_facts(v_risk.signals) else coalesce(p_reason, private.risk_facts(v_risk.signals)) end,
    'risk', 'Until a moderator reviews your account', coalesce(v_disclose, false),
    true, p_admin is null, null, null,
    case when coalesce(v_disclose, false) then 'in_app' else 'none' end
  );
  insert into public.admin_actions (admin_id, action, target_user_id, target_id, details)
  values (p_admin, 'risk.restrict', p_user, null, jsonb_build_object(
    'score', v_risk.score, 'signals', v_risk.signals, 'reason', p_reason, 'automated', p_admin is null));
  return true;
end;
$$;

-- Recomputes the member's score and restricts them when it crosses the threshold.
create or replace function private.assess_member_risk(p_user uuid)
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
  v_settings private.risk_settings;
  v_signals jsonb;
  v_score smallint;
  v_risk private.member_risk;
begin
  select * into v_profile from public.profiles where id = p_user;
  if v_profile.id is null or v_profile.role = 'admin' or v_profile.is_demo or v_profile.status not in ('active', 'paused') then
    return 0;
  end if;
  select * into v_settings from private.risk_settings;
  v_signals := private.compute_member_risk(p_user);
  v_score := private.risk_score(v_signals);
  insert into private.member_risk as r (user_id, score, signals, assessed_at)
  values (p_user, v_score, v_signals, now())
  on conflict (user_id) do update set score = excluded.score, signals = excluded.signals, assessed_at = excluded.assessed_at
  returning * into v_risk;
  if v_score >= v_settings.restrict_threshold and v_risk.restricted_at is null and v_risk.review_status <> 'banned' then
    perform private.restrict_member(p_user, 'Risk score ' || v_score || ' reached the threshold of ' || v_settings.restrict_threshold);
  end if;
  return v_score;
end;
$$;

-- Swipes: assess from the 31st swipe of the day, then every 10th (the swipe signals need volume).
create or replace function private.swipes_assess_risk()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if private.risk_restricted(new.swiper_id) then
    return null;
  end if;
  select count(*) into v_count from public.swipes
  where swiper_id = new.swiper_id and created_at > now() - interval '24 hours';
  if v_count >= 31 and v_count % 10 = 1 then
    begin
      perform private.assess_member_risk(new.swiper_id);
    exception when others then
      raise warning 'risk assessment failed for %: %', new.swiper_id, sqlerrm;
    end;
  end if;
  return null;
end;
$$;

create trigger swipes_assess_risk
  after insert on public.swipes
  for each row execute function private.swipes_assess_risk();

create or replace function private.reports_assess_risk()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reported_id is not null then
    begin
      perform private.assess_member_risk(new.reported_id);
    exception when others then
      raise warning 'risk assessment failed for %: %', new.reported_id, sqlerrm;
    end;
  end if;
  return null;
end;
$$;

create trigger reports_assess_risk
  after insert on public.reports
  for each row execute function private.reports_assess_risk();

-- Delivers everything held for a member: realtime, previews, unread counts and notifications.
create or replace function private.release_held_messages(p_user uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_msg public.messages;
  v_match public.matches;
  v_other uuid;
  v_preview text;
  v_count integer := 0;
begin
  for v_msg in
    select msg.* from private.held_messages h
    join public.messages msg on msg.id = h.message_id
    where h.sender_id = p_user
    order by msg.created_at
  loop
    delete from private.held_messages where message_id = v_msg.id;
    v_count := v_count + 1;
    select * into v_match from public.matches where id = v_msg.match_id;
    v_other := case when v_match.user_a = p_user then v_match.user_b else v_match.user_a end;
    if v_match.unmatched_at is not null or public.is_blocked_pair(p_user, v_other)
       or not exists (select 1 from public.profiles p where p.id = v_other and p.status in ('active', 'paused')) then
      continue;
    end if;
    v_preview := case when v_msg.kind = 'image' then '📷 Photo' else left(v_msg.body, 120) end;
    update public.matches
    set last_message_at = v_msg.created_at, last_message_preview = v_preview, last_message_sender = p_user
    where id = v_match.id and (last_message_at is null or last_message_at <= v_msg.created_at);
    perform realtime.send(to_jsonb(v_msg), 'message', 'chat:' || v_match.id::text, true);
    perform realtime.send(jsonb_build_object('match_id', v_match.id, 'kind', 'message'), 'match_updated', 'user:' || v_other::text, true);
    perform private.notify_message(v_other, p_user, v_match.id, v_preview);
  end loop;
  return v_count;
end;
$$;

-- -----------------------------------------------------------------------------
-- Statements for decisions made elsewhere (admin user actions, report hides, photo review,
-- verification), and fraud notices for fraud bans from any path.
-- -----------------------------------------------------------------------------

-- While a risk review is open, only the risk decision can bring the profile back (a dismissed report
-- or a manual "unhide" would otherwise end a shadow restriction behind the reviewer's back).
create or replace function private.profiles_keep_risk_hidden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.hidden_pending_review and not new.hidden_pending_review
     and coalesce(current_setting('kismet.risk_release', true), '') <> new.id::text
     and private.risk_restricted(new.id) then
    new.hidden_pending_review := true;
  end if;
  return new;
end;
$$;

create trigger profiles_keep_risk_hidden
  before update of hidden_pending_review on public.profiles
  for each row execute function private.profiles_keep_risk_hidden();

create or replace function private.profiles_moderation_statements()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_handled boolean := coalesce(current_setting('kismet.statement_recorded', true), '') = new.id::text;
  v_category text;
  v_reason text := nullif(btrim(coalesce(new.status_reason, '')), '');
begin
  if new.status is distinct from old.status and new.status in ('banned', 'suspended') then
    update private.member_risk
    set review_status = case when new.status = 'banned' then 'banned' else review_status end
    where user_id = new.id and new.status = 'banned';
    if not v_handled and coalesce(v_reason, '') <> 'underage_self_reported' then
      v_category := private.statement_category(coalesce(v_reason, ''));
      perform private.record_statement(
        new.id,
        case when new.status = 'banned' then 'account_ban' else 'account_suspension' end,
        v_category,
        case when new.status = 'banned' then 'Your account was closed for breaking our Community Guidelines.'
          else 'Your account is suspended for breaking our Community Guidelines.' end,
        coalesce(v_reason, 'A moderator reviewed your account and found that it broke our Community Guidelines.'),
        'admin',
        case when new.status = 'banned' then 'Permanent: your account and its profile are removed from the service'
          else 'Your whole account, until the suspension ends' end,
        true, false, false, new.suspended_until, null,
        case when new.status = 'banned' then 'email' else 'none' end
      );
    end if;
    if new.status = 'banned' and v_reason ~* '(scam|fraud|fake profile|catfish|false identity|romance)' then
      perform private.send_fraud_notices(new.id);
    end if;
  end if;

  if new.hidden_pending_review is distinct from old.hidden_pending_review and not v_handled and new.status = 'active' then
    if new.hidden_pending_review then
      if public.is_admin() then
        perform private.record_statement(
          new.id, 'visibility_restriction', 'other',
          'Your profile is hidden from discovery while we review your account.',
          'A moderator is reviewing your profile after a report or a check.',
          'admin', 'Until the review is finished', true, false, false, null, null, 'in_app');
      else
        -- Hidden automatically by reports: disclosed with the outcome of the review.
        perform private.record_statement(
          new.id, 'visibility_restriction',
          coalesce((
            select private.statement_category(r.reason::text) from public.reports r
            where r.reported_id = new.id and r.status = 'open'
            order by r.created_at desc limit 1
          ), 'other'),
          'Your profile was hidden from discovery while we reviewed reports about it.',
          'Several members reported your profile in a short time, so it was hidden until a moderator could look.',
          'reports', 'Until a moderator reviewed the reports', false, true, true);
      end if;
    elsif private.reveal_statements(new.id) > 0 then
      perform private.record_statement(
        new.id, 'restriction_lifted', 'other',
        'Your profile is visible in discovery again.',
        'A moderator reviewed your account and lifted the restriction.',
        case when public.is_admin() then 'admin' else 'reports' end, 'Your profile', true);
    end if;
  end if;
  return null;
end;
$$;

create trigger profiles_moderation_statements
  after update of status, hidden_pending_review on public.profiles
  for each row execute function private.profiles_moderation_statements();

create or replace function private.admin_actions_statements()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(new.details ->> 'reason', '')), '');
begin
  if new.target_user_id is null then
    return null;
  end if;
  if new.action = 'photo.reject' then
    perform private.record_statement(
      new.target_user_id, 'content_removal', private.statement_category(coalesce(v_reason, 'photo')),
      'A photo was removed from your profile.',
      coalesce('Reason: ' || v_reason, 'A moderator found that the photo broke our photo rules.'),
      'photo_review', 'That photo', true, false, false, null, new.target_id);
  elsif new.action = 'verification.revoke' then
    perform private.record_statement(
      new.target_user_id, 'feature_restriction', private.statement_category(coalesce(v_reason, 'fake profile')),
      'Your verified badge was removed.',
      coalesce('Reason: ' || v_reason, 'A moderator found that your profile photos no longer match your verification.'),
      'verification', 'Your verified badge', true);
  end if;
  return null;
end;
$$;

create trigger admin_actions_statements
  after insert on public.admin_actions
  for each row execute function private.admin_actions_statements();

-- -----------------------------------------------------------------------------
-- Fraud-ban notices
-- -----------------------------------------------------------------------------
-- Everyone who matched or exchanged messages with the banned member in the last 90 days gets one
-- notice (in-app and email), recorded in private.fraud_notices. Idempotent.
create or replace function private.send_fraud_notices(p_banned uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_row record;
  v_notice_id uuid;
  v_notification_id uuid;
  v_count integer := 0;
begin
  select display_name into v_name from public.profiles where id = p_banned;
  if v_name is null then
    return 0;
  end if;
  for v_row in
    select x.recipient_id, x.interaction, x.last_interaction_at
    from (
      select
        case when m.user_a = p_banned then m.user_b else m.user_a end as recipient_id,
        case when msgs.last_at is not null then 'messaged' else 'matched' end as interaction,
        greatest(m.created_at, msgs.last_at) as last_interaction_at,
        m.created_at as matched_at
      from public.matches m
      left join lateral (
        select max(msg.created_at) as last_at
        from public.messages msg
        where msg.match_id = m.id
          and msg.created_at > now() - interval '90 days'
          and not exists (select 1 from private.held_messages h where h.message_id = msg.id)
      ) msgs on true
      where p_banned in (m.user_a, m.user_b)
    ) x
    join public.profiles r on r.id = x.recipient_id
    where (x.matched_at > now() - interval '90 days' or x.interaction = 'messaged')
      and r.status <> 'banned'
    order by x.last_interaction_at desc
  loop
    insert into private.fraud_notices (banned_user_id, banned_name, recipient_id, interaction, last_interaction_at)
    values (p_banned, v_name, v_row.recipient_id, v_row.interaction, v_row.last_interaction_at)
    on conflict (banned_user_id, recipient_id) do nothing
    returning id into v_notice_id;
    if v_notice_id is null then
      continue;
    end if;
    v_notification_id := private.notify(
      v_row.recipient_id, 'safety_notice', null, null,
      jsonb_build_object('notice_id', v_notice_id, 'name', v_name, 'interaction', v_row.interaction,
        'last_interaction_at', v_row.last_interaction_at),
      true
    );
    update private.fraud_notices set notification_id = v_notification_id where id = v_notice_id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Email queue for safety notices and statements (the notifications queue, claimed here first; the
-- generic worker never claims these types while they're pending, and this reclaims its own stale rows
-- after 5 minutes, before the generic 10-minute reclaim).
create or replace function public.claim_safety_emails(p_limit integer default 50)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  with picked as (
    select n.id
    from public.notifications n
    where n.type in ('safety_notice', 'moderation')
      and (
        n.email_status = 'pending'
        or (n.email_status = 'processing' and n.email_claimed_at < now() - interval '5 minutes')
      )
    order by n.created_at
    limit least(greatest(coalesce(p_limit, 50), 1), 200)
    for update of n skip locked
  ),
  claimed as (
    update public.notifications n
    set email_status = 'processing', email_claimed_at = now()
    from picked
    where n.id = picked.id
    returning n.*
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'type', c.type,
    'data', c.data,
    'email', u.email,
    'recipient_id', c.user_id,
    'recipient_name', p.display_name,
    'recipient_status', p.status,
    'statement', (
      select jsonb_build_object(
        'decision', s.decision, 'category', s.category, 'summary', s.summary, 'facts', s.facts,
        'ground', s.ground, 'ground_detail', s.ground_detail, 'automated_detection', s.automated_detection,
        'automated_decision', s.automated_decision, 'scope', s.scope, 'ends_at', s.ends_at, 'created_at', s.created_at)
      from public.moderation_statements s
      where c.type = 'moderation' and s.id = (c.data ->> 'statement_id')::uuid
    )
  )), '[]'::jsonb)
  into v_result
  from claimed c
  join public.profiles p on p.id = c.user_id
  left join auth.users u on u.id = c.user_id;
  return v_result;
end;
$$;

create or replace function public.finish_safety_email(p_id uuid, p_status text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_status not in ('sent', 'skipped', 'failed') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;
  update public.notifications
  set email_status = p_status, emailed_at = case when p_status = 'sent' then now() else emailed_at end
  where id = p_id and type in ('safety_notice', 'moderation');
  update private.fraud_notices
  set email_status = p_status, emailed_at = case when p_status = 'sent' then now() else emailed_at end
  where notification_id = p_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Admin: Risk queue
-- -----------------------------------------------------------------------------
create or replace function public.admin_risk_queue(p_view text default 'review', p_limit integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_settings private.risk_settings;
  v_items jsonb;
begin
  perform private.require_admin();
  if p_view not in ('review', 'watch', 'decided') then
    raise exception 'invalid_view' using errcode = 'P0001';
  end if;
  select * into v_settings from private.risk_settings;

  select coalesce(jsonb_agg(item order by ord), '[]'::jsonb) into v_items
  from (
    select
      row_number() over (order by
        case when p_view = 'review' then extract(epoch from r.restricted_at) end asc,
        case when p_view = 'watch' then r.score end desc,
        case when p_view = 'decided' then extract(epoch from r.reviewed_at) end desc
      ) as ord,
      jsonb_build_object(
        'user_id', r.user_id,
        'member', private.mini_card(r.user_id),
        'joined_at', p.created_at,
        'status', p.status,
        'hidden', p.hidden_pending_review,
        'score', r.score,
        'signals', r.signals,
        'assessed_at', r.assessed_at,
        'restricted_at', r.restricted_at,
        'restriction_reason', r.restriction_reason,
        'restriction_signals', r.restriction_signals,
        'automated', r.automated,
        'review_status', r.review_status,
        'reviewed_at', r.reviewed_at,
        'reviewed_by', (select display_name from public.profiles a where a.id = r.reviewed_by),
        'review_note', r.review_note,
        'warnings', r.warnings,
        'held_count', (select count(*) from private.held_messages h where h.sender_id = r.user_id),
        'match_count_7d', (
          select count(*) from public.matches m
          where r.user_id in (m.user_a, m.user_b) and m.created_at > now() - interval '7 days'
        ),
        'notices_sent', (select count(*) from private.fraud_notices f where f.banned_user_id = r.user_id),
        'flagged', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', x.id, 'body', left(x.body, 500), 'flags', x.risk_flags, 'created_at', x.created_at,
            'held', exists (select 1 from private.held_messages h where h.message_id = x.id)
          ) order by x.created_at desc)
          from (
            select msg.id, msg.body, msg.risk_flags, msg.created_at
            from public.messages msg
            where msg.sender_id = r.user_id and msg.risk_flags <> '{}'
            order by msg.created_at desc
            limit 8
          ) x
        ), '[]'::jsonb),
        'reports', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', x.id, 'reason', x.reason, 'details', x.details, 'status', x.status, 'created_at', x.created_at
          ) order by x.created_at desc)
          from (
            select rep.id, rep.reason, rep.details, rep.status, rep.created_at
            from public.reports rep
            where rep.reported_id = r.user_id
            order by rep.created_at desc
            limit 8
          ) x
        ), '[]'::jsonb)
      ) as item
    from private.member_risk r
    join public.profiles p on p.id = r.user_id
    where case p_view
      when 'review' then r.review_status = 'pending' and r.restricted_at is not null
      when 'watch' then r.restricted_at is null and r.review_status <> 'banned' and r.score >= v_settings.watch_threshold
        and p.status in ('active', 'paused')
      else r.review_status in ('cleared', 'warned', 'banned') and r.reviewed_at is not null
    end
    order by ord
    limit least(greatest(coalesce(p_limit, 50), 1), 200)
  ) q;

  return jsonb_build_object(
    'items', v_items,
    'counts', jsonb_build_object(
      'review', (select count(*) from private.member_risk where review_status = 'pending' and restricted_at is not null),
      'watch', (
        select count(*) from private.member_risk r join public.profiles p on p.id = r.user_id
        where r.restricted_at is null and r.review_status <> 'banned' and r.score >= v_settings.watch_threshold
          and p.status in ('active', 'paused')
      ),
      'decided', (select count(*) from private.member_risk where review_status in ('cleared', 'warned', 'banned') and reviewed_at is not null)
    ),
    'settings', jsonb_build_object(
      'restrict_threshold', v_settings.restrict_threshold,
      'watch_threshold', v_settings.watch_threshold,
      'disclose_restrictions', v_settings.disclose_restrictions
    )
  );
end;
$$;

-- p_action: 'clear' (no violation), 'warn' (violation, keep the account), 'ban' (fraud), 'restrict'
-- (from the watch list). p_reason is shown to the member for warn and ban; p_note stays internal.
create or replace function public.admin_risk_decide(p_user uuid, p_action text, p_reason text default null, p_note text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_profile public.profiles;
  v_risk private.member_risk;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_was_restricted boolean;
  v_released integer := 0;
  v_notices integer := 0;
  v_keep_hidden boolean;
begin
  if p_action not in ('clear', 'warn', 'ban', 'restrict') then
    raise exception 'invalid_action' using errcode = 'P0001';
  end if;
  if p_user = v_admin then
    raise exception 'cannot_moderate_self' using errcode = 'P0001';
  end if;
  select * into v_profile from public.profiles where id = p_user for update;
  if v_profile.id is null then
    raise exception 'user_not_found' using errcode = 'P0001';
  end if;
  if p_action in ('warn', 'ban') and (v_reason is null or char_length(v_reason) < 10) then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  if char_length(coalesce(v_reason, '')) > 500 or char_length(coalesce(v_note, '')) > 1000 then
    raise exception 'reason_too_long' using errcode = 'P0001';
  end if;

  insert into private.member_risk (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into v_risk from private.member_risk where user_id = p_user for update;
  v_was_restricted := v_risk.restricted_at is not null and v_risk.review_status = 'pending';

  if p_action = 'restrict' then
    if v_profile.status not in ('active', 'paused') then
      raise exception 'account_not_active' using errcode = 'P0001';
    end if;
    if v_was_restricted then
      raise exception 'already_restricted' using errcode = 'P0001';
    end if;
    perform private.restrict_member(p_user, coalesce(v_reason, 'Restricted by a moderator'), v_admin);
    update private.member_risk set review_note = v_note where user_id = p_user;
    perform private.audit('risk.restrict', p_user, null, jsonb_build_object('reason', v_reason, 'note', v_note));
    return jsonb_build_object('status', 'restricted');
  end if;

  if p_action = 'ban' then
    if v_profile.status = 'banned' then
      raise exception 'already_banned' using errcode = 'P0001';
    end if;
    update private.member_risk
    set review_status = 'banned', reviewed_at = now(), reviewed_by = v_admin, review_note = v_note
    where user_id = p_user;
    perform private.reveal_statements(p_user);
    perform private.record_statement(
      p_user, 'account_ban', 'scam_fraud',
      'Your account was closed for fraud.',
      v_reason || case when v_risk.restriction_signals is not null then E'\n\n' || private.risk_facts(v_risk.restriction_signals) else '' end,
      'risk', 'Permanent: your account and its profile are removed from the service',
      true, v_risk.restricted_at is not null, false, null, null, 'email'
    );
    perform set_config('kismet.statement_recorded', p_user::text, true);
    -- Bans the account (email hash, open reports actioned, audit row); the profile trigger sends the
    -- fraud notices because the reason says fraud.
    perform public.admin_set_user_status(p_user, 'ban', 'Fraud: ' || v_reason, null);
    perform set_config('kismet.statement_recorded', '', true);
    select count(*) into v_notices from private.fraud_notices where banned_user_id = p_user;
    perform private.audit('risk.ban', p_user, null, jsonb_build_object('reason', v_reason, 'note', v_note, 'notices', v_notices));
    return jsonb_build_object('status', 'banned', 'notices', v_notices);
  end if;

  -- clear / warn: the evidence so far is settled; the member starts again from zero.
  update private.member_risk
  set restricted_at = null,
      review_status = case when p_action = 'warn' then 'warned' else 'cleared' end,
      reviewed_at = now(), reviewed_by = v_admin, review_note = v_note,
      warnings = warnings + case when p_action = 'warn' then 1 else 0 end,
      baseline_at = now(), score = 0, signals = '{}'::jsonb, assessed_at = now()
  where user_id = p_user;

  if v_was_restricted then
    -- Reports can still keep the profile hidden on their own (an underage report, or 3+ open reports).
    v_keep_hidden := exists (
      select 1 from public.reports r where r.reported_id = p_user and r.status = 'open' and r.reason = 'underage'
    ) or (
      select count(distinct r.reporter_id) from public.reports r
      where r.reported_id = p_user and r.status = 'open' and r.created_at > now() - interval '7 days'
    ) >= 3;
    perform set_config('kismet.risk_release', p_user::text, true);
    perform set_config('kismet.statement_recorded', p_user::text, true);
    update public.profiles set hidden_pending_review = false where id = p_user and hidden_pending_review and not v_keep_hidden;
    perform set_config('kismet.statement_recorded', '', true);
    perform set_config('kismet.risk_release', '', true);
    v_released := private.release_held_messages(p_user);
    perform private.reveal_statements(p_user);
  end if;

  if p_action = 'warn' then
    perform private.record_statement(
      p_user, 'warning', private.risk_category(coalesce(v_risk.restriction_signals, v_risk.signals)),
      'We''re warning you about how you''ve been using ' || 'the app' || '. Another violation can close your account.',
      v_reason || case when v_was_restricted then E'\n\nThe limits on your account have been lifted.' else '' end,
      'risk', 'A warning on your account; no features are limited', true,
      v_risk.restricted_at is not null, false, null, null, 'in_app'
    );
  elsif v_was_restricted then
    perform private.record_statement(
      p_user, 'restriction_lifted', private.risk_category(coalesce(v_risk.restriction_signals, v_risk.signals)),
      'The limits on your account have been lifted.',
      'A moderator reviewed your account and found no violation. Your profile is visible again and messages you sent while it was under review have been delivered.',
      'risk', 'Your profile and messages', true, false, false, null, null, 'in_app'
    );
  end if;

  perform private.audit('risk.' || p_action, p_user, null, jsonb_build_object(
    'reason', v_reason, 'note', v_note, 'released_messages', v_released, 'was_restricted', v_was_restricted));
  return jsonb_build_object('status', case when p_action = 'warn' then 'warned' else 'cleared' end, 'released', v_released);
end;
$$;

-- -----------------------------------------------------------------------------
-- Member: safety center (notices, statements, date shares)
-- -----------------------------------------------------------------------------
create or replace function public.get_my_safety()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'notices', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'name', f.banned_name, 'interaction', f.interaction,
        'last_interaction_at', f.last_interaction_at, 'created_at', f.created_at
      ) order by f.created_at desc)
      from private.fraud_notices f where f.recipient_id = v_uid
    ), '[]'::jsonb),
    'statements', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'decision', s.decision, 'category', s.category, 'summary', s.summary, 'facts', s.facts,
        'ground', s.ground, 'ground_detail', s.ground_detail, 'automated_detection', s.automated_detection,
        'automated_decision', s.automated_decision, 'scope', s.scope, 'ends_at', s.ends_at,
        'created_at', s.created_at, 'visible_at', s.visible_at
      ) order by s.created_at desc)
      from public.moderation_statements s where s.user_id = v_uid and s.visible_at is not null
    ), '[]'::jsonb),
    'shares', public.get_my_date_shares(null)
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- Share My Date
-- -----------------------------------------------------------------------------
create or replace function private.date_share_json(p_share private.date_shares)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_share.id,
    'match_id', p_share.match_id,
    'other_name', p_share.other_name,
    'starts_at', p_share.starts_at,
    'time_zone', p_share.time_zone,
    'place', p_share.place,
    'notes', p_share.notes,
    'created_at', p_share.created_at,
    'expires_at', p_share.expires_at,
    'revoked_at', p_share.revoked_at,
    'view_count', p_share.view_count,
    'last_viewed_at', p_share.last_viewed_at,
    'status', case
      when p_share.revoked_at is not null then 'revoked'
      when p_share.expires_at <= now() then 'expired'
      else 'active'
    end
  );
$$;

-- Returns the link token once; only its hash is stored.
create or replace function public.create_date_share(
  p_match_id uuid,
  p_starts_at timestamptz,
  p_place text,
  p_notes text default null,
  p_time_zone text default 'UTC'
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me public.profiles;
  v_match public.matches;
  v_other public.profiles;
  v_place text := btrim(regexp_replace(coalesce(p_place, ''), '\s+', ' ', 'g'));
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_tz text := coalesce(nullif(btrim(p_time_zone), ''), 'UTC');
  v_token text;
  v_share private.date_shares;
begin
  select * into v_me from public.profiles where id = (select auth.uid());
  if v_me.id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_me.status not in ('active', 'paused') then
    raise exception 'account_not_active' using errcode = 'P0001';
  end if;
  select * into v_match from public.matches where id = p_match_id;
  if v_match.id is null or v_me.id not in (v_match.user_a, v_match.user_b) or v_match.unmatched_at is not null then
    raise exception 'match_unavailable' using errcode = 'P0001';
  end if;
  select * into v_other from public.profiles
  where id = case when v_match.user_a = v_me.id then v_match.user_b else v_match.user_a end;
  if v_other.id is null or v_other.status not in ('active', 'paused') or public.is_blocked_pair(v_me.id, v_other.id) then
    raise exception 'match_unavailable' using errcode = 'P0001';
  end if;

  if char_length(v_place) < 2 or char_length(v_place) > 120 then
    raise exception 'invalid_place' using errcode = 'P0001';
  end if;
  if v_notes is not null and char_length(v_notes) > 500 then
    raise exception 'notes_too_long' using errcode = 'P0001';
  end if;
  if p_starts_at is null or p_starts_at < now() - interval '12 hours' or p_starts_at > now() + interval '48 hours' then
    raise exception 'invalid_date_time' using errcode = 'P0001';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = v_tz) then
    raise exception 'invalid_time_zone' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('date_shares:' || v_me.id::text, 0));
  if (select count(*) from private.date_shares where owner_id = v_me.id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  if (
    select count(*) from private.date_shares
    where owner_id = v_me.id and match_id = p_match_id and revoked_at is null and expires_at > now()
  ) >= 3 then
    raise exception 'too_many_shares' using errcode = 'P0001';
  end if;

  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  insert into private.date_shares (
    owner_id, match_id, other_id, other_name, token_hash, starts_at, time_zone, place, notes, expires_at
  )
  values (
    v_me.id, p_match_id, v_other.id, v_other.display_name,
    encode(extensions.digest(v_token, 'sha256'), 'hex'),
    p_starts_at, v_tz, v_place, v_notes, now() + interval '48 hours'
  )
  returning * into v_share;
  return private.date_share_json(v_share) || jsonb_build_object('token', v_token);
end;
$$;

create or replace function public.get_my_date_shares(p_match_id uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(private.date_share_json(s) order by s.created_at desc), '[]'::jsonb)
  from private.date_shares s
  where s.owner_id = (select auth.uid())
    and (p_match_id is null or s.match_id = p_match_id)
    and s.created_at > now() - interval '7 days';
$$;

create or replace function public.revoke_date_share(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_share private.date_shares;
begin
  update private.date_shares set revoked_at = coalesce(revoked_at, now())
  where id = p_id and owner_id = (select auth.uid())
  returning * into v_share;
  if v_share.id is null then
    raise exception 'share_not_found' using errcode = 'P0001';
  end if;
  return private.date_share_json(v_share);
end;
$$;

-- For the public /s/[token] page (service role). Expired and revoked links return their status only.
create or replace function public.view_date_share(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_share private.date_shares;
  v_owner text;
  v_photo jsonb;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then
    return null;
  end if;
  select * into v_share from private.date_shares
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if v_share.id is null then
    return null;
  end if;
  if v_share.revoked_at is not null then
    return jsonb_build_object('status', 'revoked');
  end if;
  if v_share.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;
  update private.date_shares set view_count = view_count + 1, last_viewed_at = now() where id = v_share.id;
  select display_name into v_owner from public.profiles where id = v_share.owner_id;
  select jsonb_build_object('path', ph.path, 'thumb_path', ph.thumb_path, 'blur', ph.blur_data_url)
  into v_photo
  from public.photos ph
  where ph.user_id = v_share.other_id and ph.status = 'approved'
  order by ph.position
  limit 1;
  return jsonb_build_object(
    'status', 'active',
    'owner_name', coalesce(split_part(v_owner, ' ', 1), 'Your friend'),
    'other_name', split_part(v_share.other_name, ' ', 1),
    'photo', v_photo,
    'starts_at', v_share.starts_at,
    'time_zone', v_share.time_zone,
    'place', v_share.place,
    'notes', v_share.notes,
    'created_at', v_share.created_at,
    'expires_at', v_share.expires_at
  );
end;
$$;

-- Plans are personal: delete them 30 days after the link expired.
create or replace function private.prune_date_shares()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.date_shares where expires_at < now() - interval '30 days';
$$;

select cron.schedule('date-shares-prune', '37 4 * * *', 'select private.prune_date_shares()');

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
revoke all on function
  public.risk_scan_text(text),
  public.message_risk_flags(text),
  public.claim_safety_emails(integer),
  public.finish_safety_email(uuid, text),
  public.view_date_share(text),
  public.admin_risk_queue(text, integer),
  public.admin_risk_decide(uuid, text, text, text),
  public.get_my_safety(),
  public.create_date_share(uuid, timestamptz, text, text, text),
  public.get_my_date_shares(uuid),
  public.revoke_date_share(uuid),
  public.message_visible(uuid)
from public, anon;

grant execute on function
  public.risk_scan_text(text),
  public.message_risk_flags(text),
  public.claim_safety_emails(integer),
  public.finish_safety_email(uuid, text),
  public.view_date_share(text)
to service_role;

grant execute on function
  public.admin_risk_queue(text, integer),
  public.admin_risk_decide(uuid, text, text, text),
  public.get_my_safety(),
  public.create_date_share(uuid, timestamptz, text, text, text),
  public.get_my_date_shares(uuid),
  public.revoke_date_share(uuid),
  public.message_visible(uuid)
to authenticated;
