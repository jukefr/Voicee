import type { AnalysisMode } from '../audio/types';

export type ExerciseCategory =
  | 'warmup'
  | 'weight'
  | 'size'
  | 'fullness'
  | 'prosody'
  | 'integration';

export interface ExerciseStep {
  cue: string;
  durationSec: number;
}

export interface VoiceExercise {
  id: string;
  title: string;
  category: ExerciseCategory;
  durationSec: number;
  level: 'Foundation' | 'Core' | 'Transfer';
  mode: AnalysisMode;
  goal: string;
  science: string;
  watchFor: string;
  samplePrompt: string;
  steps: ExerciseStep[];
}

export const CATEGORY_LABELS: Record<ExerciseCategory | 'all', string> = {
  all: 'All drills',
  warmup: 'Warmup and SOVT',
  weight: 'Vocal weight',
  size: 'Vocal size',
  fullness: 'Fullness',
  prosody: 'Prosody',
  integration: 'Everyday speech',
};

export const EXERCISES: VoiceExercise[] = [
  {
    id: 'sovt-lip-trill',
    title: 'Lip trill pitch glides',
    category: 'warmup',
    durationSec: 120,
    level: 'Foundation',
    mode: 'voiced',
    goal: 'Warm up the vocal folds with steady airflow and low collision pressure before training.',
    science:
      'Semi-occluded vocal tract (SOVT) exercises create gentle acoustic back-pressure above the vocal folds, helping them vibrate evenly without throat squeeze.',
    watchFor:
      'If the trill stops, place one finger gently beside each cheek to relax your lips instead of pushing harder with your throat.',
    samplePrompt: 'Brrrrr glide smoothly from a comfortable low note up five semitones and back down.',
    steps: [
      { cue: 'Take a relaxed low breath with soft shoulders and loose jaw.', durationSec: 15 },
      { cue: 'Blow gentle air through closed lips into a steady “brrrr” on one comfortable pitch.', durationSec: 30 },
      { cue: 'Glide slowly up five semitones and back down, keeping the volume light.', durationSec: 45 },
      { cue: 'Rest for ten seconds, sip water, and notice whether your throat feels open.', durationSec: 30 },
    ],
  },
  {
    id: 'sovt-straw-hum',
    title: 'Straw phonation hums',
    category: 'warmup',
    durationSec: 120,
    level: 'Foundation',
    mode: 'voiced',
    goal: 'Balance subglottal air pressure and reset vocal fatigue between heavier drills.',
    science:
      'Humming through a narrow drinking straw (or small pursed lips) equalizes pressure across the vocal folds, making thin fold vibration easier to access cleanly.',
    watchFor:
      'Keep air moving only through the straw or small lip opening, not leaking through the nose. Stop if you feel lightheaded.',
    samplePrompt: 'Hum gently through a straw or tiny “oo” lip shape, tracing slow hills in pitch.',
    steps: [
      { cue: 'Seal lips lightly around a straw (or make a tiny pursed “oo” opening).', durationSec: 15 },
      { cue: 'Hum softly at a mid-comfortable pitch without pushing volume.', durationSec: 35 },
      { cue: 'Draw slow gentle pitch waves up and down across your target band.', durationSec: 50 },
      { cue: 'Remove the straw and speak “one, two, three” keeping the same easy airflow.', durationSec: 20 },
    ],
  },
  {
    id: 'yawn-sigh-fvf',
    title: 'Silent laugh and yawn sigh',
    category: 'warmup',
    durationSec: 90,
    level: 'Foundation',
    mode: 'voiced',
    goal: 'Retract the false vocal folds and release throat constriction.',
    science:
      'Tight false vocal folds add harshness and strain when raising resonance. A silent amused laugh widens the space above the true folds so sound stays clean.',
    watchFor:
      'Do not force a wide painful stretch. Keep it gentle, like the very start of a quiet yawn.',
    samplePrompt: 'Silent open laugh breath in, then release a soft sigh on “haaah” from high to comfortable.',
    steps: [
      { cue: 'Imagine hearing a quiet joke: let your throat open gently on a silent inward breath.', durationSec: 20 },
      { cue: 'Exhale a soft, whisper-quiet “haaah” keeping that open feeling.', durationSec: 25 },
      { cue: 'Add a very light voice to the sigh, floating down from your upper target pitch.', durationSec: 30 },
      { cue: 'Check jaw, tongue base, and neck muscles for zero tightness.', durationSec: 15 },
    ],
  },
  {
    id: 'weight-thick-thin',
    title: 'Thick to thin glide',
    category: 'weight',
    durationSec: 150,
    level: 'Foundation',
    mode: 'voiced',
    goal: 'Isolate vocal fold mass by shedding heavy buzz as pitch rises smoothly.',
    science:
      'Vocal weight tracks how thickly the vocal folds collide on each cycle. Peeling away mass as you glide upward trains thin-fold vibration without breaking into airy falsetto.',
    watchFor:
      'Watch the Weight readout and Breathiness alert in Studio: aim for Light without dropping into pure whispering air.',
    samplePrompt: 'Sustain “ah” at a low heavy buzz, then glide up toward your target pitch while peeling off the buzz.',
    steps: [
      { cue: 'Speak a short “ah” at a comfortable low pitch with full, heavy buzz.', durationSec: 25 },
      { cue: 'Slide upward toward your target pitch while intentionally making the sound thinner and lighter.', durationSec: 45 },
      { cue: 'Hold the light quality on the top note for three seconds without letting excess air leak.', durationSec: 40 },
      { cue: 'Now speak “hello, how are you” starting straight from that light top onset.', durationSec: 40 },
    ],
  },
  {
    id: 'weight-volume-decouple',
    title: 'Soft versus light decoupling',
    category: 'weight',
    durationSec: 120,
    level: 'Core',
    mode: 'voiced',
    goal: 'Separate vocal weight from speaking loudness so you can stay light at normal volume.',
    science:
      'Many learners confuse light weight with whispering softly. Real speaking clarity needs thin fold closure paired with clean resonant projection rather than muffled quietness.',
    watchFor:
      'Keep your larynx and throat relaxed as you bring volume up to conversational level.',
    samplePrompt: 'Say “one, two, three, four, five” quiet and heavy first, then conversational volume and light.',
    steps: [
      { cue: 'Count 1 to 5 quietly, but keep a deliberate low heavy buzz.', durationSec: 30 },
      { cue: 'Now count 1 to 5 slightly brighter and thinner at easy room volume.', durationSec: 45 },
      { cue: 'Alternate one heavy phrase and one light phrase to train your ear to hear the fold mass.', durationSec: 45 },
    ],
  },
  {
    id: 'weight-fry-onset',
    title: 'Gentle thin onset glides',
    category: 'weight',
    durationSec: 120,
    level: 'Core',
    mode: 'voiced',
    goal: 'Start phrases cleanly with balanced light closure rather than a hard glottal slam or breathy puff.',
    science:
      'Hard glottal stops push fold contact toward heavy weight, while excessive “h” starts cause vocal fatigue. Smooth balanced onsets lock in thin fold vibration immediately.',
    watchFor:
      'If words start with a sharp click in the throat, soften the start with a tiny glide from “m” or “n”.',
    samplePrompt: 'Mmm-easy, mmm-always, mmm-every morning feels bright and clear.',
    steps: [
      { cue: 'Hum a light “mmm” right inside your target pitch band.', durationSec: 25 },
      { cue: 'Open smoothly from “mmm” into “me, may, my, mo” without dropping into heavy weight.', durationSec: 45 },
      { cue: 'Drop the hum and speak “easy, always, every morning” using the same clean onset.', durationSec: 50 },
    ],
  },
  {
    id: 'size-whisper-siren',
    title: 'Whisper siren (ha to hee)',
    category: 'size',
    durationSec: 120,
    level: 'Foundation',
    mode: 'whisper',
    goal: 'Hear and control vocal tract size directly without pitch getting in the way.',
    science:
      'Whispering removes vocal fold pitch (F0), leaving pure vocal tract resonance (F2/F3 and spectral brightness). Shifting from dark “ha” to bright “hee” shrinks the acoustic space.',
    watchFor:
      'Use Studio in Whisper mode for this drill. Keep airflow soft so you do not dry out your throat; sip water right after.',
    samplePrompt: 'Whisper softly: “haaaa” (cavernous, dark) gliding smoothly to “heeee” (small, bright).',
    steps: [
      { cue: 'Switch Studio to Whisper resonance mode so the meter tracks unvoiced brightness.', durationSec: 15 },
      { cue: 'Whisper a relaxed dark “haaaa” and watch the Size marker sit to the left.', durationSec: 30 },
      { cue: 'Smoothly brighten the whisper toward “heeee”, shrinking oral and throat space until Size moves right.', durationSec: 45 },
      { cue: 'Hold the bright whisper shape for two seconds, rest, and repeat gently three times.', durationSec: 30 },
    ],
  },
  {
    id: 'size-big-small-dog',
    title: 'Big dog to small dog pant',
    category: 'size',
    durationSec: 90,
    level: 'Foundation',
    mode: 'whisper',
    goal: 'Feel effortless larynx and pharynx shortening by contrasting two clear physical images.',
    science:
      'Unvoiced panting bypasses habitual speaking motor patterns. Moving from a large warm hound pant to a tiny bright puppy pant shifts R1 upward naturally.',
    watchFor:
      'Keep each burst short (three to four seconds) so you never hyperventilate or dry your vocal folds.',
    samplePrompt: 'Unvoiced pant: three slow large-dog breaths, then three light small-dog breaths.',
    steps: [
      { cue: 'Pant softly for three seconds like a large warm dog (low, hollow sound).', durationSec: 20 },
      { cue: 'Shift immediately to a tiny, bright small-dog pant for three seconds.', durationSec: 25 },
      { cue: 'Pause and swallow gently; feel how little physical effort the small resonance needs.', durationSec: 20 },
      { cue: 'From the small-dog posture, gently voice one light “hey there”.', durationSec: 25 },
    ],
  },
  {
    id: 'size-vowel-scaling',
    title: 'Bright vowel scaling (ee to ah)',
    category: 'size',
    durationSec: 150,
    level: 'Core',
    mode: 'voiced',
    goal: 'Keep compact bright vocal size intact even on naturally darker vowels like “ah” and “oo”.',
    science:
      'Front vowels like /i/ (“ee”) naturally elevate F2. Bridging /i/ directly into /e/, /a/, and /o/ teaches your tongue and pharynx to hold smaller size across all speech sounds.',
    watchFor:
      'Watch the Size cursor as you move from “ee” to “ah”: notice the moment it drifts left and gently keep your tongue slightly higher and forward.',
    samplePrompt: 'See, say, sah, so, sue, keeping the brightness of “see” inside every vowel.',
    steps: [
      { cue: 'Speak a light, bright “see” and note where the Size marker settles.', durationSec: 30 },
      { cue: 'Connect “see” smoothly into “say” and “sah” in one breath without letting resonance drop dark.', durationSec: 50 },
      { cue: 'Now speak “heat, hat, hot, hoot” keeping Size steady in the upper right quadrant.', durationSec: 70 },
    ],
  },
  {
    id: 'fullness-four-quadrants',
    title: 'Four-quadrant fullness tour',
    category: 'fullness',
    durationSec: 160,
    level: 'Core',
    mode: 'voiced',
    goal: 'Train your ear to recognize balanced fullness by intentionally visiting all four Size and Weight quadrants.',
    science:
      'Perceptual gender depends on size and weight matching. Experiencing Large+Light (hollow) and Small+Heavy (overfull/pressed) teaches instant self-correction into Small+Light.',
    watchFor:
      'Spend only a brief moment in Small+Heavy so you hear the pressed quality without straining your throat.',
    samplePrompt: 'Read “The sun rises over the quiet bay” once in each quadrant of the fullness matrix.',
    steps: [
      { cue: 'Bottom left (Large + heavy): read the sentence in a relaxed deep baseline.', durationSec: 30 },
      { cue: 'Top left (Large + light): keep the big dark throat space, but make the fold weight very light and hollow.', durationSec: 40 },
      { cue: 'Bottom right (Small + heavy): briefly brighten size with heavier buzz so you recognize overfull tension.', durationSec: 30 },
      { cue: 'Top right (Small + light): peel away the weight while holding small size until the voice clicks into natural fullness.', durationSec: 60 },
    ],
  },
  {
    id: 'fullness-anchor-phrases',
    title: 'Resonance anchor phrases',
    category: 'fullness',
    durationSec: 150,
    level: 'Core',
    mode: 'voiced',
    goal: 'Lock into balanced Small + Light quickly using front-vowel starter words.',
    science:
      'Starting an utterance on high-F2 consonants and vowels (“key”, “see”, “sweet”, “easy”) pre-positions the tongue and larynx before neutral vowels follow.',
    watchFor:
      'Listen back to one recorded clip right after finishing; your bone-conducted hearing makes your own voice sound darker than it really is.',
    samplePrompt: 'Key, see, sweet tea. Easy street keeps the evening breeze light.',
    steps: [
      { cue: 'Play your reference tone once to orient your ear.', durationSec: 20 },
      { cue: 'Speak the anchor words “key, see, sweet tea” lightly and brightly.', durationSec: 40 },
      { cue: 'Flow directly into “Easy street keeps the evening breeze light” and record one take.', durationSec: 50 },
      { cue: 'Play your take back and compare what you heard in your head to the recording.', durationSec: 40 },
    ],
  },
  {
    id: 'prosody-pitch-emphasis',
    title: 'Pitch-led word emphasis',
    category: 'prosody',
    durationSec: 150,
    level: 'Core',
    mode: 'voiced',
    goal: 'Emphasize words using gentle pitch lift instead of louder heavy vocal weight.',
    science:
      'Masculine-coded speech often stresses key words by pushing louder, heavier vocal weight. Feminine prosody uses smoother pitch climbs (+2 to +4 semitones) and slightly elongated vowels.',
    watchFor:
      'Check the Intonation spread readout in Studio: aim for expressive movement (around 4 to 8 semitones across a phrase) while Weight stays light.',
    samplePrompt: 'I did not say she took my coat. (Shift which word gets a light pitch lift each repeat.)',
    steps: [
      { cue: 'Read the sentence lifting pitch gently on “she” while keeping volume steady.', durationSec: 35 },
      { cue: 'Repeat, lifting pitch gently on “took” without adding chest buzz.', durationSec: 35 },
      { cue: 'Repeat, lifting pitch on “my” and letting the sentence end softly.', durationSec: 40 },
      { cue: 'Record one pass and review your pitch contour trace for smooth hills.', durationSec: 40 },
    ],
  },
  {
    id: 'integration-rainbow',
    title: 'Rainbow Passage voice check',
    category: 'integration',
    durationSec: 180,
    level: 'Transfer',
    mode: 'voiced',
    goal: 'Hold balanced size, light weight, and natural intonation across a phonetically balanced paragraph.',
    science:
      'The Rainbow Passage contains nearly every sound of spoken English and is the clinical SLP benchmark for measuring connected-speech voice changes over weeks.',
    watchFor:
      'Pause naturally at commas to breathe; running out of air pulls vocal weight heavy at the end of long sentences.',
    samplePrompt:
      'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rainbow is a division of white light into many beautiful colors.',
    steps: [
      { cue: 'Do two quick silent-laugh breaths and one bright anchor word (“see”).', durationSec: 20 },
      { cue: 'Tap Record in Studio and read the passage at an unhurried conversational pace.', durationSec: 70 },
      { cue: 'Stop recording, listen back, and log how relaxed your throat felt.', durationSec: 50 },
      { cue: 'Compare today against an earlier Rainbow Passage take in Journal.', durationSec: 40 },
    ],
  },
  {
    id: 'integration-daily-scripts',
    title: 'Everyday phone and cafe scripts',
    category: 'integration',
    durationSec: 150,
    level: 'Transfer',
    mode: 'voiced',
    goal: 'Build instant cold-start recall for the first three seconds of real conversations.',
    science:
      'Phone calls and quick errands remove visual context and test automatic voice onset. Practicing realistic short openers makes your trained coordination habitual.',
    watchFor:
      'Start each script after ten seconds of complete silence so you practice finding Small + Light from cold rest.',
    samplePrompt:
      'Hi, could I please get an iced oat latte to go? Thanks so much, have a lovely afternoon.',
    steps: [
      { cue: 'Sit quietly for ten seconds with relaxed jaw and shoulders.', durationSec: 20 },
      { cue: 'Cold-start the greeting: “Hi, could I please get an iced oat latte to go?”', durationSec: 40 },
      { cue: 'Pause ten seconds, then cold-start a phone opener: “Hello, this is me calling to confirm my appointment.”', durationSec: 50 },
      { cue: 'Record your favorite opener and check that the very first word lands light and bright.', durationSec: 40 },
    ],
  },
];

export interface PracticeRoutine {
  id: string;
  title: string;
  focus: string;
  exerciseIds: string[];
}

export const PRACTICE_ROUTINES: PracticeRoutine[] = [
  {
    id: 'daily-balanced',
    title: 'Daily balanced flow',
    focus: 'Warmup, weight, size, fullness, and everyday transfer',
    exerciseIds: [
      'sovt-lip-trill',
      'weight-thick-thin',
      'size-whisper-siren',
      'fullness-anchor-phrases',
      'integration-daily-scripts',
    ],
  },
  {
    id: 'quick-reset',
    title: 'Quick resonance reset',
    focus: 'Fast throat release, small resonance check, and anchor lock-in',
    exerciseIds: ['yawn-sigh-fvf', 'size-big-small-dog', 'fullness-anchor-phrases'],
  },
  {
    id: 'connected-prosody',
    title: 'Connected speech and prosody',
    focus: 'SOVT prep, conversational volume, vowel scaling, pitch emphasis, and Rainbow Passage',
    exerciseIds: [
      'sovt-straw-hum',
      'weight-volume-decouple',
      'size-vowel-scaling',
      'prosody-pitch-emphasis',
      'integration-rainbow',
    ],
  },
];

export function getRoutineExercises(routine: PracticeRoutine): VoiceExercise[] {
  return routine.exerciseIds
    .map((id) => EXERCISES.find((ex) => ex.id === id))
    .filter((ex): ex is VoiceExercise => ex !== undefined);
}

export function getRoutineDurationSec(routine: PracticeRoutine): number {
  return getRoutineExercises(routine).reduce((sum, ex) => sum + ex.durationSec, 0);
}
