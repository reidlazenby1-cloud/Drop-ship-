import { brand } from '@/config/brand'

/**
 * Dating guides: evergreen advice pages that bring people in from search. Plain data so they render on the server
 * with no extra dependencies. Add a guide by appending to GUIDES; the index, sitemap and related links pick it up.
 */
export type GuideBlock =
  | { type: 'p'; text: string; link?: { href: string; label: string } }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'compare'; weak: string; strong: string; why: string }
  | { type: 'tip'; text: string }

export type Guide = {
  slug: string
  title: string
  description: string
  category: 'Profile' | 'Messaging' | 'Dating'
  published: string
  updated: string
  intro: string
  sections: { heading: string; blocks: GuideBlock[] }[]
  takeaway: string
}

export const GUIDES: Guide[] = [
  {
    slug: 'dating-profile-tips',
    title: 'How to write a dating profile that gets replies',
    description:
      'Photos, prompts and the small details that make someone want to say hello. A practical guide with examples, plus a checklist before you publish.',
    category: 'Profile',
    published: '2026-12-03',
    updated: '2026-12-03',
    intro:
      'Most profiles fail the same way: they’re accurate but forgettable. “I love travel, food and laughing” describes nearly everyone. The goal of a profile isn’t to describe you completely. It’s to give the right person an easy, specific reason to say hello.',
    sections: [
      {
        heading: 'Lead with a photo that is clearly you',
        blocks: [
          {
            type: 'p',
            text: 'Your first photo does most of the work. Make it a recent, well-lit photo of just you, where your face is easy to see. No sunglasses, no group shot, no photo from six years ago.',
          },
          {
            type: 'list',
            items: [
              'First photo: you alone, face visible, relaxed or smiling, taken in the last year.',
              'Second photo: a full-length shot, so there are no surprises when you meet.',
              'Then show your life: a hobby in progress, a trip, your dog, you with friends where you’re easy to pick out.',
              'Skip heavy filters, mirror selfies in a messy room and photos where someone has been cropped out.',
            ],
          },
          {
            type: 'tip',
            text: 'Ask a friend to pick your first photo. People are surprisingly bad at choosing their own.',
          },
        ],
      },
      {
        heading: 'Answer prompts with specifics, not adjectives',
        blocks: [
          {
            type: 'p',
            text: 'Adjectives are claims. Specifics are evidence. “I’m adventurous” asks the reader to take your word for it. “Last spring I signed up for a pottery class on a whim and now own fourteen lopsided mugs” shows it, and gives them something to ask about.',
          },
          {
            type: 'compare',
            weak: 'My ideal first date: something fun and relaxed.',
            strong:
              'My ideal first date: tacos from the truck by the river, then a walk until one of us admits our feet hurt.',
            why: 'It’s a plan. Someone can say yes to it, or suggest their favorite truck instead.',
          },
          {
            type: 'compare',
            weak: 'I’m looking for someone who is kind and has a good sense of humor.',
            strong: 'I’m looking for someone who texts back, tips well and will fight me on the best pizza in town.',
            why: 'Everyone wants kind and funny. Specific standards show your personality and attract people who share them.',
          },
          {
            type: 'p',
            text: 'A good test: could a stranger reply to this answer with a question? If not, add a detail.',
          },
        ],
      },
      {
        heading: 'Be upfront about what you want',
        blocks: [
          {
            type: 'p',
            text: 'It can feel safer to stay vague about whether you want something long-term, or kids, or a partner who drinks. It’s not. Vagueness doesn’t attract more of the right people. It just delays a conversation you were going to have anyway, usually until after a few dates.',
          },
          {
            type: 'p',
            text: `That’s why ${brand.name} asks what you’re looking for, plus where you stand on kids, drinking and smoking, and shows it on your profile. Answering honestly costs you a few matches. They’re the matches that were headed for mismatched expectations.`,
          },
        ],
      },
      {
        heading: 'Keep it positive and current',
        blocks: [
          {
            type: 'list',
            items: [
              'Leave out the list of what you don’t want. “No drama, no games” reads as bitter, even when it’s fair. Say what you do want instead.',
              'Don’t apologize for being on a dating app. Everyone reading it’s too.',
              'Refresh your photos and prompts every few months. A profile that matches the person who shows up builds trust from the first minute.',
            ],
          },
        ],
      },
      {
        heading: 'A quick checklist before you publish',
        blocks: [
          {
            type: 'list',
            items: [
              'My first photo is recent, clear and just me.',
              'At least one photo shows something I love doing.',
              'Each prompt has a detail someone could ask about.',
              'I’ve said what I’m looking for.',
              'Nothing in my profile is a complaint about past dates.',
            ],
          },
        ],
      },
    ],
    takeaway:
      'Profiles that get replies aren’t the most impressive ones. They’re the easiest to respond to. Give people a specific detail, a clear intention and a face they’ll recognize on the first date.',
  },
  {
    slug: 'first-message-ideas',
    title: 'First message ideas that actually start a conversation',
    description:
      'Why “hey” gets ignored, how to write an opener in under a minute, and examples for every kind of profile.',
    category: 'Messaging',
    published: '2026-12-03',
    updated: '2026-12-03',
    intro:
      '“Hey” is the most common opener in online dating and one of the least likely to get a reply. Not because it’s rude, but because it hands the other person all the work. A good first message does three things: it shows you read their profile, it’s easy to answer and it’s short.',
    sections: [
      {
        heading: 'Start from something specific on their profile',
        blocks: [
          {
            type: 'p',
            text: 'Pick one detail, like a prompt answer, a photo or an interest you share, and build your opener on it. A specific opener proves you’re not sending the same line to everyone, which is the fastest way to stand out.',
          },
          {
            type: 'compare',
            weak: 'Hey, how is your week going?',
            strong:
              'Okay, I need to know: is the taco place in your second photo the one downtown? I’m looking for a new favorite.',
            why: 'It’s personal, it’s easy to answer and it opens two directions at once: tacos and their neighborhood.',
          },
        ],
      },
      {
        heading: 'End with a question they can actually answer',
        blocks: [
          {
            type: 'p',
            text: 'Big open questions like “So, tell me about yourself!” are surprisingly hard to answer. Narrow ones are easy, and more fun.',
          },
          {
            type: 'list',
            items: [
              'Instead of “What do you like to do?”, try “Your Sunday sounds perfect. Farmers market first or coffee first?”',
              'Instead of “You like to travel?”, try “What’s the best meal you’ve had on a trip?”',
              'Instead of “Nice dog”, try “Your dog looks like they have opinions. What’s their worst habit?”',
            ],
          },
        ],
      },
      {
        heading: 'Openers for every kind of profile',
        blocks: [
          {
            type: 'steps',
            items: [
              {
                title: 'When you share an interest',
                text: '“Fellow live music person. What’s the best small show you’ve ever been to?”',
              },
              {
                title: 'When their prompt is funny',
                text: 'Play along. If their unpopular opinion is that cereal is a soup, take a side and defend it in one line.',
              },
              {
                title: 'When you want the same thing',
                text: '“Looks like we both want something long-term and neither of us is in a rush. What does a great first date look like to you?”',
              },
              {
                title: 'When their profile is short',
                text: 'Ask about their best photo. People choose photos they’re proud of, and there’s usually a story behind one.',
              },
            ],
          },
        ],
      },
      {
        heading: 'What to skip',
        blocks: [
          {
            type: 'list',
            items: [
              'Comments on their body. Even compliments land badly coming from a stranger.',
              'Copy-paste lines. If your opener would work on anyone, it won’t work on most people.',
              'Essays. Two or three sentences is plenty. Save the life story for the date.',
              `Asking for their number right away. Plenty of people find it a red flag, and on ${brand.name} links and contact details stay locked until they reply anyway.`,
            ],
          },
        ],
      },
      {
        heading: 'If they don’t reply',
        blocks: [
          {
            type: 'p',
            text: 'Silence is usually not about you. People get busy, open apps at odd hours and lose track of conversations. One light follow-up after a couple of days is fine. More than one is not. Then move on: the right conversation feels easy, and you’ll recognize it when it starts.',
          },
        ],
      },
    ],
    takeaway: `On ${brand.name}, every like can carry a comment on a specific photo or prompt, and if they like you back, that comment becomes your first message. It’s the easiest specific opener there is.`,
  },
  {
    slug: 'what-are-you-looking-for',
    title: 'How to ask what someone is looking for, without it being weird',
    description:
      'When to bring up long-term versus casual, kids and other big questions, with natural ways to ask and how to read the answer.',
    category: 'Dating',
    published: '2026-12-03',
    updated: '2026-12-03',
    intro:
      'It’s the most important question in dating and the one people most often avoid. Ask too early and you worry it sounds intense. Wait too long and you might find out months in that you want different things. Here’s how to make it a normal part of getting to know someone.',
    sections: [
      {
        heading: 'Why it’s worth asking early',
        blocks: [
          {
            type: 'p',
            text: 'Chemistry is great at telling you whether you enjoy someone. It’s bad at telling you whether you want the same future. Two people can have a wonderful time together while one wants marriage and kids and the other wants to keep things light. Neither is wrong. They’re just not on the same page, and the longer that goes unsaid, the more it costs both of them.',
          },
          {
            type: 'p',
            text: 'Asking early isn’t about planning a wedding on the first date. It’s about checking that you’re headed in a similar direction before either of you invests a lot.',
          },
        ],
      },
      {
        heading: 'When to bring it up',
        blocks: [
          {
            type: 'list',
            items: [
              'Before the first date, if it’s not already on their profile. A light version works: “Before we meet, what are you hoping to find on here?”',
              'On the first or second date, in a relaxed moment. Not in the first five minutes, and not while you’re saying goodbye.',
              'Again after a few weeks of dating, when it’s natural to ask where things are going.',
            ],
          },
        ],
      },
      {
        heading: 'Ways to ask that feel natural',
        blocks: [
          {
            type: 'steps',
            items: [
              {
                title: 'Make it about the app',
                text: '“What made you sign up?” or “What are you hoping to find on here?” are easy ways in, because everyone has an answer.',
              },
              {
                title: 'Go first',
                text: 'Share your answer before asking for theirs. “I’m looking for something long-term, but I’m not in a rush. How about you?” makes it a conversation instead of an interview.',
              },
              {
                title: 'Keep the tone light',
                text: '“I’m at the point where I’d like to find my person. Is that where you’re too, or are you still figuring it out?” gives them an easy way to answer honestly either way.',
              },
            ],
          },
        ],
      },
      {
        heading: 'Reading the answer',
        blocks: [
          {
            type: 'p',
            text: 'Listen for specifics. “I want a relationship, and eventually kids” is a clear answer. “I’m just seeing what happens” might mean they’re open, or that they’d rather not say. It’s fine to follow up kindly: “Totally fair. Would you be open to something serious if it came along?”',
          },
          {
            type: 'p',
            text: 'If their answer doesn’t match yours, believe them. People rarely change what they want because of a great date, and you deserve someone who wants what you want.',
          },
        ],
      },
      {
        heading: 'Topics worth covering eventually',
        blocks: [
          {
            type: 'list',
            items: [
              'What kind of relationship they want: long-term, casual, or open to either.',
              'Kids: whether they want them, already have them or aren’t sure.',
              'Lifestyle basics that matter to you, like drinking, smoking or faith.',
              'Where they want to live in the next few years.',
            ],
          },
          {
            type: 'p',
            text: 'You don’t need all of these on a first date. But if one of them is a dealbreaker for you, it’s better to know before you’re attached.',
          },
        ],
      },
    ],
    takeaway: `${brand.name} makes the first part of this conversation automatic. Everyone says what they’re looking for and where they stand on kids, drinking and smoking, and your ${brand.signatureFeature} score shows how well you line up before you match. You still talk about the rest, but you start on the same page.`,
  },
  {
    slug: 'first-date-ideas',
    title: 'First date ideas that make conversation easy',
    description:
      'Low-pressure first date ideas for every kind of person, how to suggest one so it actually happens, and how to keep it safe.',
    category: 'Dating',
    published: '2026-12-03',
    updated: '2026-12-03',
    intro:
      'The best first dates are short, public and give you something to talk about besides each other. A long dinner can feel like a job interview with breadsticks. Here are ideas that take the pressure off, and how to suggest one.',
    sections: [
      {
        heading: 'What makes a good first date',
        blocks: [
          {
            type: 'list',
            items: [
              'Public and easy to get to on your own. Safety comes first, always.',
              'Short by default, easy to extend. An hour that turns into three is a great sign. Three hours you can’t escape is not.',
              'Something to do or look at, so pauses feel natural instead of awkward.',
              'Affordable for both people, so nobody feels strange about who pays.',
            ],
          },
        ],
      },
      {
        heading: 'Ideas for every kind of person',
        blocks: [
          {
            type: 'steps',
            items: [
              {
                title: 'Coffee and a walk',
                text: 'The classic for a reason. Grab coffee, then walk somewhere with something to look at, like a park, a waterfront or a neighborhood you both like. Easy to end, easy to extend.',
              },
              {
                title: 'A food market or food truck park',
                text: 'Lots of small choices to make together, and “what should we try next?” is a great conversation starter.',
              },
              {
                title: 'Trivia night',
                text: 'Built-in teamwork and plenty to laugh about. You’ll also learn how they handle not knowing an answer.',
              },
              {
                title: 'A museum or gallery',
                text: 'Endless prompts for conversation, starting with “would you hang this in your living room?” Many have late hours or free days.',
              },
              {
                title: 'Mini golf, bowling or a board game café',
                text: 'A little friendly competition breaks the ice, and none of it requires any skill.',
              },
              {
                title: 'A show at a small venue',
                text: 'Often better as a second date, since it’s harder to talk. For a first date, pick a place with a bar where you can chat between sets.',
              },
            ],
          },
        ],
      },
      {
        heading: 'How to suggest it',
        blocks: [
          {
            type: 'p',
            text: 'Be specific. “We should hang out sometime” is easy to agree to and easy to never do. “Want to get coffee Saturday morning and walk the river trail?” is a real plan someone can say yes to.',
          },
          {
            type: 'p',
            text: 'Offer flexibility on timing, not on the plan: “Saturday morning or Sunday afternoon, whichever is better for you.”',
          },
        ],
      },
      {
        heading: 'Keep it safe and easy',
        blocks: [
          {
            type: 'list',
            items: [
              'Meet in a public place, and get there and back on your own.',
              'Tell a friend where you’re going and who you’re meeting.',
              'Keep it to one drink, or none, until you know someone better.',
              'Trust your gut. Leaving early is always allowed.',
            ],
          },
          {
            type: 'p',
            text: `Our safety center has the full checklist, and on ${brand.name} your first match comes with a quick safety card before you chat.`,
            link: { href: '/safety', label: 'Read the safety center' },
          },
        ],
      },
    ],
    takeaway:
      'The goal of a first date isn’t to impress. It’s to find out whether you’d like a second one. Pick something easy, keep it short and give yourselves something to talk about. If you already know you want the same things, the conversation does the rest.',
  },
]

export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug) ?? null
}

/** Reading time from the actual text, so it stays right as guides are edited. */
export function readingMinutes(guide: Guide) {
  const text = [
    guide.intro,
    guide.takeaway,
    ...guide.sections.flatMap((s) => [
      s.heading,
      ...s.blocks.flatMap((b) => {
        if (b.type === 'p' || b.type === 'tip') return [b.text]
        if (b.type === 'list') return b.items
        if (b.type === 'steps') return b.items.flatMap((i) => [i.title, i.text])
        return [b.weak, b.strong, b.why]
      }),
    ]),
  ].join(' ')
  return Math.max(2, Math.round(text.split(/\s+/).length / 220))
}

export function formatGuideDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
