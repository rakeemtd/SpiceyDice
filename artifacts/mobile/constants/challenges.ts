export interface Challenge {
  id: string;
  text: string;
  theme: 'spicy' | 'funny';
  isCustom?: boolean;
}

export const DEFAULT_CHALLENGES: Challenge[] = [
  { id: 's1', text: 'Kiss the person to your left for 3 seconds', theme: 'spicy' },
  { id: 's2', text: 'Do 10 push-ups with someone sitting on your back', theme: 'spicy' },
  { id: 's3', text: "Stare into someone's eyes for 30 seconds without laughing", theme: 'spicy' },
  { id: 's4', text: 'Give someone a 1-minute shoulder massage', theme: 'spicy' },
  { id: 's5', text: "Whisper something sweet in someone's ear", theme: 'spicy' },
  { id: 's6', text: 'Slow dance with the person across from you for 30 seconds', theme: 'spicy' },
  { id: 's7', text: 'Let the group pick any dare for you — no refusing', theme: 'spicy' },
  { id: 's8', text: 'Say something genuinely sweet about every person in the group', theme: 'spicy' },
  { id: 's9', text: 'Do a 10-second hug with whoever you choose', theme: 'spicy' },
  { id: 's10', text: 'Act out your best romantic movie scene with a partner', theme: 'spicy' },
  { id: 's11', text: 'Let someone draw on your arm for 30 seconds', theme: 'spicy' },
  { id: 's12', text: 'Describe your ideal partner in 30 seconds — no names allowed', theme: 'spicy' },
  { id: 's13', text: 'Give a compliment to every person without repeating yourself', theme: 'spicy' },
  { id: 's14', text: 'Tell the group your most embarrassing crush story', theme: 'spicy' },

  { id: 'f1', text: 'Do your best chicken impression for 30 seconds', theme: 'funny' },
  { id: 'f2', text: 'Text your mom "I just ran over a squirrel" — show everyone the reply', theme: 'funny' },
  { id: 'f3', text: "Try to lick your elbow for 10 seconds (you won't!)", theme: 'funny' },
  { id: 'f4', text: 'Do a dramatic slow-motion run across the entire room', theme: 'funny' },
  { id: 'f5', text: 'Speak in a random accent for the next 3 rounds', theme: 'funny' },
  { id: 'f6', text: 'Moonwalk across the room. No excuses.', theme: 'funny' },
  { id: 'f7', text: 'Do your best robot dance for 30 seconds', theme: 'funny' },
  { id: 'f8', text: 'Call someone and sing them Happy Birthday right now', theme: 'funny' },
  { id: 'f9', text: 'Do a dramatic reading of the last text you received', theme: 'funny' },
  { id: 'f10', text: 'Pretend to be a seal for a full minute — no breaks', theme: 'funny' },
  { id: 'f11', text: 'Let the group give you a nickname for the rest of the night', theme: 'funny' },
  { id: 'f12', text: 'Do your best impression of the person on your right', theme: 'funny' },
  { id: 'f13', text: 'Try to juggle 3 objects for 30 seconds — any objects', theme: 'funny' },
  { id: 'f14', text: 'Narrate everything you do for the next 2 minutes like a nature documentary', theme: 'funny' },
];
