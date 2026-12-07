import { brand } from '@/config/brand'

/** Landing page FAQ. Also emitted as FAQPage structured data, so keep answers plain text. */
export const FAQ: { q: string; a: string }[] = [
  {
    q: `Is ${brand.name} free?`,
    a: `Yes. Creating a profile, seeing ${brand.signatureFeature} scores, liking, matching and messaging are free, with a daily allowance of likes. ${brand.premiumName} is an optional subscription that removes the cap and adds extras like seeing who liked you, more daily picks, rewind and dealbreaker filters. ${brand.selectName} adds priority likes and a weekly boost. Safety tools are free for everyone.`,
  },
  {
    q: `What is ${brand.signatureFeature}?`,
    a: `A compatibility score from 0 to 100 on every profile, with the reasons behind it. It weighs what you are both looking for (40%), lifestyle: kids, drinking and smoking (25%), shared interests (25%) and your prompts (10%). Every score comes with plain-English reasons, like "You both want kids" or "Both into hiking and live music".`,
  },
  {
    q: 'Do I have to answer every question?',
    a: 'Only what you are looking for is required, because that is the heart of the score. Kids, drinking and smoking are optional. A skipped question counts as neutral, never against you, and you can change your answers anytime.',
  },
  {
    q: 'Who can see my profile?',
    a: 'Only members 18 and over whose preferences match yours both ways. They see your first name, age, photos, prompts, interests, what you are looking for, your city and a rounded distance. Never your email, your birthday or your exact location.',
  },
  {
    q: 'How do you keep it safe?',
    a: 'Every photo is reviewed, and you can get a Verified badge by taking a selfie with a random pose that a person checks against your photos (the selfie is deleted after review). Every profile and chat has report and block, first messages cannot contain links, contact details or photos until the other person replies, and a team reviews every report. Blocking is permanent and works both ways.',
  },
  {
    q: 'Who is it for?',
    a: 'Adults 18 and over of every gender and orientation, whether you want something long-term, something casual or you are still figuring it out. You choose who you want to see, and you only see people who want to see you too.',
  },
  {
    q: 'Can I take a break or leave?',
    a: 'Pause your profile anytime to disappear from discovery while keeping your matches, or delete your account and data permanently from Settings. You can also download a copy of your data.',
  },
  {
    q: 'Is there an app?',
    a: `${brand.name} runs in your browser and installs like an app. On iPhone, tap Share and then Add to Home Screen. On Android, tap Install when your browser offers it.`,
  },
]
