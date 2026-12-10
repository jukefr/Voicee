export interface ReadingPrompt {
  id: string;
  label: string;
  focus: string;
  text: string;
}

export const READING_PROMPTS: ReadingPrompt[] = [
  {
    id: 'rainbow-1',
    label: 'Rainbow Passage (opening)',
    focus: 'Clinical connected-speech check',
    text: 'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rainbow is a division of white light into many beautiful colors.',
  },
  {
    id: 'rainbow-2',
    label: 'Rainbow Passage (part two)',
    focus: 'Sustained resonance across vowels',
    text: 'These take the shape of a long round arch, with its path high above, and its two ends apparently beyond the horizon. There is, according to legend, a boiling pot of gold at one end.',
  },
  {
    id: 'bright-anchors',
    label: 'Front-vowel anchor line',
    focus: 'Keeping small size on bright vowels',
    text: 'Easy street keeps the evening breeze light. Please see if the green tea is still steeping in the kitchen.',
  },
  {
    id: 'dark-vowel-bridge',
    label: 'Dark-vowel balance check',
    focus: 'Holding compact size through ah, oh, oo',
    text: 'Paula brought warm autumn soup across the hall, then paused by the tall window to watch the snow fall.',
  },
  {
    id: 'prosody-everyday',
    label: 'Conversational intonation',
    focus: 'Pitch-led word stress and flow',
    text: 'Honestly, I thought the bookstore closed at six, so I walked over early and grabbed a coffee on the corner instead.',
  },
  {
    id: 'phone-greeting',
    label: 'Phone and greeting cold start',
    focus: 'First-word onset and clarity',
    text: 'Hi there, thanks for taking my call. I was hoping to reschedule my Thursday visit for sometime next week if anything is open.',
  },
];
