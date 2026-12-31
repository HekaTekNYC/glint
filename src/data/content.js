// Page copy. Matches the V2 waitlist frames (GLINT_Waitlist_Desktop and _Mobile).

import { NAME } from './site.mjs';

export const LINES = [
  { id: '1', color: '#EE352E' }, { id: '2', color: '#EE352E' }, { id: '3', color: '#EE352E' },
  { id: '4', color: '#00933C' }, { id: '5', color: '#00933C' }, { id: '6', color: '#00933C' },
  { id: '7', color: '#B933AD' },
  { id: 'A', color: '#0039A6' }, { id: 'B', color: '#FF6319' }, { id: 'C', color: '#0039A6' },
  { id: 'D', color: '#FF6319' }, { id: 'E', color: '#0039A6' }, { id: 'F', color: '#FF6319' },
  { id: 'G', color: '#6CBE45' }, { id: 'J', color: '#996633' }, { id: 'L', color: '#A7A9AC' },
  { id: 'M', color: '#FF6319' }, { id: 'N', color: '#FCCC0A' }, { id: 'Q', color: '#FCCC0A' },
  { id: 'R', color: '#FCCC0A' }, { id: 'S', color: '#808183', name: 'S shuttle' },
  { id: 'W', color: '#FCCC0A' }, { id: 'Z', color: '#996633' },
  { id: 'SIR', color: '#0039A6', name: 'Staten Island Railway' },
];

// Order used everywhere on the page: by trunk line, not alphabetical
export const LINE_ORDER = '1 2 3 4 5 6 7 A C E B D F M G J Z L N Q R W S SIR'.split(' ');
export const lineName = (l) => l.name || `${l.id} train`;

export const TIMES = [
  ['am', 'Morning rush'], ['pm', 'Evening rush'], ['mid', 'Midday'],
  ['late', 'Late night'], ['wk', 'Weekends'], ['var', 'Variable schedule'],
];

export const SOURCES = [
  ['reddit', 'Reddit'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'],
  ['friend', 'Friend or coworker'], ['community', 'NYC community group'],
  ['search', 'Online search'], ['other', 'Other'],
];

export const SCREENS = [
  { img: 'report', title: 'Say what’s happening.', body: 'Your train stopped? Tell riders behind you. Others can confirm what they see.',
    alt: `${NAME} app: the report screen, with six choices: Service, Safety, Conditions, Crowding, Access and Police` },
  { img: 'alert', title: 'See the MTA’s alert too.', body: 'Official service changes and reports from other riders, in one place.',
    alt: `${NAME} app: Brooklyn Bridge–City Hall station, with an elevator outage reported by the MTA and two riders above the next trains` },
  { img: 'switch', title: 'Your train’s stuck.', body: 'Here’s your way around it.',
    alt: `${NAME} app: an alert on a locked phone. The 4 is delayed after 14 St-Union Sq, and taking the 6 instead arrives 7 minutes sooner` },
  { img: 'trip', title: 'Then get there.', body: 'Plan a route and follow it stop by stop.',
    alt: `${NAME} app: a trip in progress on the 4, getting off at 86 St in 3 stops, with a delay reported after 14 St-Union Sq` },
];

export const FAQ = [
  { q: 'Do I need the app to check my train?', a: `No. "You good?" works right here, free. The ${NAME} app is separate, and it's still being tested.` },
  { q: 'When can I get the app?', a: "We're inviting testers in small groups first. If you're picked, we'll email you how to install it." },
  { q: 'Is this part of the MTA?', a: `No. ${NAME} is independent. It shows official MTA information next to what riders report.` },
  { q: 'What do you do with my email?', a: 'We use it to run the list and send beta emails. Your other answers help us form testing groups. We only send news if you ask for it, and we don\'t sell personal data.' },
  { q: `Is ${NAME} the final name?`, a: "Maybe not. It's our working name. If it changes, we'll email you, and you won't have to do anything." },
];
