import { describe, expect, it } from 'vitest'
import { detectHarassment, harassmentText } from './harassment'

describe('detectHarassment', () => {
  it.each([
    ["you're such an idiot", 'insult'],
    ['ur a loser lol', 'insult'],
    ['you are so ugly', 'insult'],
    ['you ugly cow', 'insult'],
    ['ur fat', 'insult'],
    ['fuck you', 'insult'],
    ['f*ck you', null],
    ['nobody will ever love you', 'insult'],
    ['y0u are a l0ser', 'insult'],
    ['you are stuuupid', 'insult'],
    ['kill yourself', 'self_harm'],
    ['kys', 'self_harm'],
    ["I'm gonna hurt you", 'threat'],
    ['I know where you live', 'threat'],
    ['send nudes', 'sexual'],
    ['show me your tits', 'sexual'],
  ])('%s -> %s', (text, kind) => {
    expect(detectHarassment(text)).toBe(kind)
  })

  it.each([
    "I'm such an idiot, I forgot my keys",
    'this traffic is fucking awful',
    "you're killing me haha",
    'I love your ugly christmas sweater',
    "you're so funny",
    'that pig roast was amazing',
    'I will beat you at mario kart',
    "you're a freak for liking pineapple pizza",
    'drop dead gorgeous view up here',
    'I have 2 cats and spent $40 on toys',
    'You are nothing like I expected, in a good way',
  ])('leaves alone: %s', (text) => {
    expect(detectHarassment(text)).toBeNull()
  })

  it('ignores empty input', () => {
    expect(detectHarassment('')).toBeNull()
    expect(detectHarassment(null)).toBeNull()
  })

  it('normalizes leetspeak only inside words', () => {
    expect(harassmentText('l0s3r $40')).toBe(' loser 40 ')
  })
})
