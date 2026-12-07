import type { RiskFlag } from './patterns'

/**
 * Shared detector cases. The same list runs against the TypeScript detectors (detectors.test.ts) and the
 * database scanner (supabase/tests/database/11_safety.test.sql); parity.test.ts fails if the pgTAP copy
 * drifts from this one. Add a case here and the matching row to the pgTAP file's cases block (between the
 * `-- risk-cases:start` and `-- risk-cases:end` markers); the parity test prints the expected block.
 */
export const RISK_CASES: { text: string; flags: RiskFlag[] }[] = [
  // ------------------------------------------------------------ everyday conversation: never flagged
  { text: 'I have 2 cats and 3 dogs', flags: [] },
  { text: 'My number one rule is never skip brunch', flags: [] },
  { text: 'Dinner at 7:30? Or 8:15 if traffic is bad', flags: [] },
  { text: "I'm 5'11 and turned 29 in March", flags: [] },
  { text: 'The game is on 12/14/2026 at 8pm', flags: [] },
  { text: 'Ran my first marathon in 3:45:10, 26.2 miles of pain', flags: [] },
  { text: 'Paid $12 for a latte. Worth it?', flags: [] },
  { text: 'Do you use Instagram much? I keep meaning to delete it', flags: [] },
  { text: 'My Instagram is mostly pictures of my dog', flags: [] },
  { text: 'Oh snap, that is hilarious', flags: [] },
  { text: 'Mixed signals are my least favorite thing', flags: [] },
  { text: 'I work in crypto compliance, it is less exciting than it sounds', flags: [] },
  { text: 'This year I am investing in myself: therapy, running, cooking', flags: [] },
  { text: 'ig that works for me', flags: [] },
  { text: 'Call me old fashioned but I love handwritten letters', flags: [] },
  { text: "Let's meet at the cafe on 5th street", flags: [] },
  { text: 'I need a coffee before I can function', flags: [] },
  { text: 'I scored 1450 on the SAT a decade ago', flags: [] },
  { text: "That was fun.live music next week? I'm 100% a dog person", flags: [] },
  { text: 'e.g. tacos, i.e. the best food', flags: [] },
  { text: 'I got a gift card for my birthday', flags: [] },
  { text: 'Do you have signal out there? My texts keep failing', flags: [] },
  { text: 'It went viral, a big hit on tiktok', flags: [] },
  { text: 'I lost money on crypto once, never again', flags: [] },
  { text: 'Someone two three times told me that', flags: [] },
  { text: "I'll venmo you for the tickets", flags: [] },
  { text: "Let's move this to Friday instead", flags: [] },
  { text: 'You can find it on Instagram, they post the menu there', flags: [] },
  { text: "We're both into investing. How did you get into it?", flags: [] },

  // ------------------------------------------------------------ off-platform contact
  { text: "Text me on WhatsApp instead, I'm rarely on here", flags: ['off_platform'] },
  { text: 'add me on snap: jess_22', flags: ['off_platform'] },
  { text: 'my ig is @jess.k', flags: ['off_platform'] },
  { text: 'My insta is jess_k22 if you want', flags: ['off_platform'] },
  { text: 'telegram @jessk', flags: ['off_platform'] },
  { text: 'call me 555-123-4567', flags: ['off_platform'] },
  { text: 'my number is (555) 123 4567', flags: ['off_platform'] },
  { text: 'reach me on +44 7700 900123', flags: ['off_platform'] },
  { text: 'five five five one two three four five six seven', flags: ['off_platform'] },
  { text: 'email me at jess.k@gmail.com', flags: ['off_platform'] },
  { text: 'jess at gmail dot com', flags: ['off_platform'] },
  { text: 'w h a t s a p p me', flags: ['off_platform'] },
  { text: 'Do you have Telegram?', flags: ['off_platform'] },
  { text: 'Are you on Signal?', flags: ['off_platform'] },
  { text: "Let's move this over to Telegram, it's easier", flags: ['off_platform'] },
  { text: 'hit me up on ig', flags: ['off_platform'] },
  { text: 'WhatsApp me when you land', flags: ['off_platform'] },
  { text: 'snap me at jessk', flags: ['off_platform'] },
  { text: 'Can we continue this on WhatsApp?', flags: ['off_platform'] },

  // ------------------------------------------------------------ money
  { text: 'my cashapp is $jessk', flags: ['off_platform', 'money'] },
  { text: 'venmo: jess-k-22', flags: ['off_platform', 'money'] },
  { text: 'Can you send me $200 for the bus ticket?', flags: ['money'] },
  { text: 'I need 500 dollars for my visa', flags: ['money'] },
  { text: 'please buy me a steam gift card', flags: ['money'] },
  { text: 'just scratch it and send the gift card codes', flags: ['money'] },
  { text: 'use western union, it is faster', flags: ['money'] },
  { text: 'help me pay the customs fee and I can fly out', flags: ['money'] },
  { text: 'could you help me with my rent this month', flags: ['money'] },
  { text: 'wire the money tonight', flags: ['money'] },

  // ------------------------------------------------------------ crypto and investment
  { text: 'My uncle is a trader, he showed me a platform with 30% weekly returns', flags: ['crypto'] },
  { text: 'I made so much profit investing in bitcoin last month', flags: ['crypto'] },
  { text: 'guaranteed returns, no risk at all', flags: ['crypto'] },
  { text: 'I can teach you forex, it changed my life', flags: ['crypto'] },

  // ------------------------------------------------------------ links
  { text: 'check out www.example.com', flags: ['link'] },
  { text: 'go to https://bit.ly/abc', flags: ['link'] },
  { text: 'my photography site is jessphoto.co', flags: ['link'] },
  { text: 't.me/jessk', flags: ['off_platform', 'link'] },
  { text: 'pay here: paypal.me/jessk', flags: ['off_platform', 'money', 'link'] },
]
