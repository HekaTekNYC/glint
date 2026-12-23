// Page copy. Matches the approved v2 design (canvas "MT Beta Sign-up Page", GlintV2 frames).

export const LINES = [
  { id: '1', color: '#EE352E' }, { id: '2', color: '#EE352E' }, { id: '3', color: '#EE352E' },
  { id: '4', color: '#00933C' }, { id: '5', color: '#00933C' }, { id: '6', color: '#00933C' },
  { id: '7', color: '#B933AD' },
  { id: 'A', color: '#0039A6' }, { id: 'B', color: '#FF6319' }, { id: 'C', color: '#0039A6' },
  { id: 'D', color: '#FF6319' }, { id: 'E', color: '#0039A6' }, { id: 'F', color: '#FF6319' },
  { id: 'G', color: '#6CBE45' }, { id: 'J', color: '#996633' }, { id: 'L', color: '#A7A9AC', dark: true },
  { id: 'M', color: '#FF6319' }, { id: 'N', color: '#FCCC0A', dark: true }, { id: 'Q', color: '#FCCC0A', dark: true },
  { id: 'R', color: '#FCCC0A', dark: true }, { id: 'S', color: '#808183', name: 'S shuttle' },
  { id: 'W', color: '#FCCC0A', dark: true }, { id: 'Z', color: '#996633' },
  { id: 'SIR', color: '#0039A6', name: 'Staten Island Railway' },
];

export const TIMES = [
  ['am', 'Morning rush'], ['pm', 'Evening rush'], ['mid', 'Midday'],
  ['late', 'Late night'], ['wk', 'Weekends'], ['var', 'Variable schedule'],
];

export const SOURCES = [
  ['reddit', 'Reddit'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'],
  ['friend', 'Friend or coworker'], ['community', 'NYC community group'],
  ['search', 'Online search'], ['other', 'Other'],
];

export const WITHOUT = [
  { t: '8:10 am', s: 'You reach the platform. The sign says 4 minutes.' },
  { t: '8:22 am', s: 'It still says 4 minutes. The platform is packed.' },
  { t: '8:31 am', s: 'An official delay notice appears. You start looking for another route.' },
];

export const WITH_GLINT = [
  { t: '8:05 am', s: 'Before you leave, you check your commute. Riders on your line have reported trains being held.' },
  { t: '8:07 am', s: 'You compare other routes and head for a different line.' },
  { t: '8:10 am', s: 'A rider at the affected station confirms the delay for everyone behind them.' },
];

export const POINTS = [
  { title: 'Real reports from real riders', body: 'See what riders are reporting, when they reported it and how many others have confirmed it. Confirmations add confidence, not certainty.' },
  { title: 'Live trains and trip planning', body: 'Live train positions, arrivals by direction and trip planning across the subway, with official MTA alerts built in.' },
  { title: 'A more accessible commute', body: 'Plan step-free trips and see elevator information alongside what riders are reporting.' },
  { title: 'Your trust matters', body: "Reports never show who sent them. Essential transit information stays free, and we don't sell personal data." },
];

export const STEPS = [
  'Join the waitlist.',
  "If you're picked for a testing group, we email your invitation.",
  'Use Glint on your normal subway trips.',
  'Report what you actually see, when it is safe to do so.',
  'Confirm, dispute or mark a report as over only when you can see it yourself.',
  "Tell us honestly what works, what's wrong and what's confusing.",
];

export const FAQ = [
  { q: 'What is Glint?', a: 'An independent NYC subway app with live trains, arrivals and trip planning, plus reports from riders about what is happening right now, shown next to official MTA alerts.' },
  { q: 'Is the beta free?', a: 'Yes. The beta is free. Essential transit information, reporting and confirming will stay free.' },
  { q: 'Which subway lines are supported?', a: 'The whole subway. We invite testers in groups by line, so riders who share a commute can see each other’s reports.' },
  { q: 'How do invitations work?', a: 'We review the waitlist and invite small groups at a time. If you are picked, we email you an invitation with install steps for your phone.' },
  { q: 'What if I’m not in the first group?', a: 'You stay on the waitlist. We add more groups over time, and we will email you if you are picked.' },
  { q: 'Do I need an account?', a: 'You can look at trains, arrivals and reports without one. To report, confirm or save routes, you sign in.' },
  { q: 'What information do you collect?', a: 'On this page: your email, phone type, the lines you ride and, if you choose, when you ride and how you heard about us. We use it to run the waitlist and form testing groups, and we never sell personal data.' },
  { q: 'Is Glint part of the MTA?', a: 'No. Glint is independent and not affiliated with or endorsed by the MTA. It shows official MTA information alongside rider reports.' },
  { q: 'How do I give feedback?', a: 'Testers can reply to any beta email. Every message reaches the two of us.' },
];
