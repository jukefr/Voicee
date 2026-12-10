import type { TranslationMessages } from '../types';

export const en: TranslationMessages = {
  app: {
    documentTitle: 'Voicee: transfeminine voice training',
    skipLink: 'Skip to workspace',
    brandHomeAria: 'Voicee home',
    primaryNavAria: 'Primary navigation',
    mobileNavAria: 'Mobile navigation',
    switchToLight: 'Switch to light stock',
    switchToDark: 'Switch to dark stock',
    languageSelectAria: 'App language',
    languageAuto: 'Auto',
    dbError:
      'Local browser storage is currently unavailable. Retry or check storage permissions.',
  },
  nav: {
    studio: 'Studio',
    practice: 'Practice',
    journal: 'Journal',
    guide: 'Guide',
  },
  micErrors: {
    unsupported:
      'Microphone capture is unavailable in this browser context. Open Voicee over HTTPS or in the installed app.',
    'web-audio-unsupported': 'Web Audio is not supported on this device.',
    interrupted:
      'Audio session was interrupted by the system or another app. Tap Start mic to resume.',
    'track-ended':
      'Microphone input ended (headset disconnected or system microphone toggle turned off). Tap Start mic to reconnect.',
    denied:
      'Microphone permission was denied. Enable Microphone for Voicee in system settings, then tap Start mic again.',
    'not-found':
      'No microphone input was detected on this device. Connect a headset or check your system microphone toggle.',
    generic:
      'Could not start microphone capture. Check that another app is not holding the microphone.',
  },
  quadrants: {
    'small-light': {
      label: 'Small + light (balanced)',
      shortTitle: 'Small + light',
      shortSub: 'Balanced target',
    },
    'large-light': {
      label: 'Large + light (hollow)',
      shortTitle: 'Large + light',
      shortSub: 'Hollow or airy',
    },
    'small-heavy': {
      label: 'Small + heavy (overfull)',
      shortTitle: 'Small + heavy',
      shortSub: 'Overfull or pressed',
    },
    'large-heavy': {
      label: 'Large + heavy (baseline)',
      shortTitle: 'Large + heavy',
      shortSub: 'Baseline chest',
    },
  },
  onboarding: {
    title: 'Welcome to Voicee: start in 3 easy steps',
    subtitle:
      'Everything runs offline on your device. Aim for comfortable, relaxed sound rather than forcing high pitch.',
    step1Title: '1. Choose a comfortable goal',
    step1Body: 'Pick a voice preset below (you can fine-tune it anytime in Guide).',
    step2Title: '2. Aim for the sky-blue box',
    step2Body:
      'Tap Start mic and speak naturally. Move the marker toward Small + light (upper right) without straining.',
    step3Title: '3. Keep sessions short',
    step3Body:
      '5 to 15 minutes with water nearby beats long marathons. Record a quick take to hear your real voice.',
    goalLabel: 'Starting target preset',
    startWarmup: 'Start 2-min warmup',
    dismiss: 'Got it, hide tips',
  },
  studio: {
    heading: 'Live acoustic studio',
    sub: 'Balance vocal size and vocal weight together rather than pushing pitch alone.',
    analysisModeAria: 'Analysis mode',
    modeVoiced: 'Voiced speech',
    modeWhisper: 'Whisper resonance',
    activeDrillAria: 'Active guided drill',
    activeDrillTitle: 'Active drill: {title}',
    routineProgress: 'Routine: {title} (drill {step} of {total})',
    nextRoutineDrill: 'Next routine drill',
    clearDrill: 'Clear drill',
    stepCounter: 'Step {step} of {total} ({sec}s)',
    prevStepAria: 'Previous drill step',
    nextStepAria: 'Next drill step',
    stepTimerStart: 'Start pace',
    stepTimerPause: 'Pause pace',
    stepTimerReset: 'Reset pace',
    strainCheckPrefix: 'Strain check: {text}',
    quickCheckinLabel: 'Quick completion check-in',
    logRelaxed: 'Log relaxed',
    logNeutral: 'Log neutral',
    logTension: 'Log tension',
    logTenseNotice:
      'Logged. Stop drilling for now, sip water, and do a gentle silent-laugh release before speaking again.',
    logRoutineCompleteNotice:
      'Routine complete ({title}). All {total} drills finished; hydrate and rest your voice.',
    logSavedNotice: 'Drill logged to local practice history.',
    logErrorNotice: 'Could not save this drill check-in to local storage.',
    audioInterruptedTitle: 'Audio session interrupted',
    micUnavailableTitle: 'Microphone unavailable',
    recordingNotSavedTitle: 'Recording not saved',
    recordingTooShort: 'Recording was too short to analyze. Speak for at least one second.',
    recordingSaveError:
      'Could not save this recording to local storage. Check available device space.',
    anchorPlaybackErrorTitle: 'Anchor playback error',
    anchorPlaybackError:
      'Could not play anchor clip. Check device mute switch or audio output.',
    feelingUpdateError: 'Could not update throat comfort in local storage.',
    overfullTitle: 'Overfull tension check',
    overfullBody:
      'Small size paired with heavy weight can feel pressed. Pause, take a silent-laugh breath, and soften the fold buzz.',
    breathyTitle: 'Excessive air escape detected',
    breathyBody:
      'Your voice is reading breathy rather than cleanly thin. Try a brief gentle hum (“mmm”) to reconnect clean fold closure.',
    openingMic: 'Opening mic…',
    stopMic: 'Stop mic',
    startMic: 'Start mic',
    recordTake: 'Record take',
    stopRecording: 'Stop ({sec}s)',
    stopTone: 'Stop tone',
    toneLabel: 'Tone {note} {hz} Hz',
    toneDownAria: 'Lower reference tone one semitone',
    toneUpAria: 'Raise reference tone one semitone',
    inputLabel: 'Input',
    inputLevelAria: 'Input level {db} decibels',
    idle: 'Idle',
    anchorRegionAria: 'Pinned Studio anchor clip',
    anchorClipTitle: 'Anchor clip: {title}',
    stopAnchor: 'Stop anchor',
    playAnchor: 'Play anchor',
    unpinAnchorAria: 'Unpin anchor {title}',
    readoutsHeading: 'Live acoustic measurements',
    explainMetricsShow: 'What do these mean?',
    explainMetricsHide: 'Hide explanations',
    simpleViewToggle: 'Simple readouts',
    detailedViewToggle: 'Technical details',
    pitchLabel: 'Pitch (F0)',
    sizeLabel: 'Vocal size (resonance)',
    weightLabel: 'Vocal weight (fold mass)',
    intonationLabel: 'Intonation spread',
    pitchExplain:
      'How high or low the musical note is. Helpful as a guide, but resonance and weight matter more for gender perception.',
    sizeExplain:
      'How bright and compact your vocal tract sounds (higher = smaller and brighter). Shaped by tongue and throat space.',
    weightExplain:
      'How thick or buzz-heavy your vocal fold closure is (lower = lighter and softer). Aim for light without leaking air.',
    intonationExplain:
      'How much your pitch rises and falls across words. Gentle melodic waves sound more natural than a flat monotone.',
    unvoiced: 'Unvoiced',
    waiting: 'Waiting',
    off: 'Off',
    belowTarget: 'below target',
    aboveTarget: 'above target',
    inTargetBand: 'in target band',
    pitchPausedWhisper: 'Pitch paused for whisper siren',
    targetHzRange: 'Target {min} to {max}\u00A0Hz',
    targetSizeMin: 'Target {min}+ out of 100',
    targetWeightMax: 'Target under {max} (lighter is lower)',
    intonationFlat: 'Flat contour; try gentle pitch waves',
    intonationExpressive: 'Expressive conversational range',
    intonationWide: 'Wide expressive sweep',
    intonationDefaultMeta: 'Pitch movement over last 6 s',
    centroidMeta: 'centroid {hz}\u00A0Hz',
    sizeDescSmallBright: 'Small and bright',
    sizeDescCompact: 'Compact balanced',
    sizeDescMid: 'Mid neutral',
    sizeDescLargeDark: 'Large and dark',
    weightDescBreathy: 'Airy or breathy',
    weightDescLight: 'Light and thin',
    weightDescBalanced: 'Balanced weight',
    weightDescMedium: 'Medium heavy',
    weightDescHeavy: 'Heavy buzz',
    coachLabel: 'Live cue',
    coachIdle:
      'Tap Start mic and read a sentence below, or play the anchor tone first to gently orient your ear.',
    coachWaiting:
      'Listening: speak at a relaxed conversational volume. If nothing appears, lower the room noise gate in Guide.',
    coachInTarget:
      'Right inside your balanced Small + light zone. Notice how relaxed your throat feels here and hold it gently.',
    coachSmallLightClose:
      'Balanced direction: brighten the vowel slightly or soften the fold buzz a touch to enter your target box.',
    coachLargeLight:
      'Light weight, roomy resonance: think of a gentle smile or a bright “ee” tongue position to bring size right.',
    coachSmallHeavy:
      'Bright size with heavy buzz: take a silent-laugh breath and let the sound feel lighter rather than pushed.',
    coachLargeHeavy:
      'Relaxed chest baseline: first peel off heavy buzz (move up), then brighten the vowel space (move right).',
    coachWhisperDark:
      'Darker whisper space: smoothly glide from “ha” toward a smaller, brighter “hee” to shift the bar right.',
    coachWhisperBright:
      'Bright compact whisper resonance: hold that easy throat shape for two seconds, then relax and sip water.',
    coachBreathy:
      'Extra air is escaping: try a soft “mmm” hum for one second to reconnect clean, light vocal fold closure.',
    latestTakeAria: 'Latest recorded take',
    savedLocally: 'Saved locally: {title}',
    throatFeelLabel: 'Throat feel',
    throatComfortAria: 'Throat comfort for this recording',
    feelingRelaxed: 'Relaxed',
    feelingNeutral: 'Neutral',
    feelingTense: 'Tense',
    feltTenseAdvice:
      'Felt tense: pause, sip water, and rest your throat before recording another take.',
    pinAsAnchor: 'Pin as anchor',
    pinnedAsAnchor: 'Pinned anchor',
    reviewInJournal: 'Review in Journal',
    discardTake: 'Discard',
    discardTakeAria: 'Discard {title} from local storage',
    discardedNotice: 'Discarded “{title}” from local storage.',
    undoDiscard: 'Undo',
    discardError: 'Could not delete this take from local storage.',
    takeSummaryWhisperSilent: 'Whisper take, no signal detected above noise gate',
    takeSummaryWhisper: 'Whisper resonance take, mean size {size} / 100',
    takeSummaryNoVoice:
      'No voice detected above noise gate (check mic input or lower room noise gate)',
    takeSummaryVoiced:
      'Median {pitch}\u00A0Hz, size {size}, weight {weight}, fullness {fullness}%',
    takeFeedbackBalanced:
      'Nice balance: small resonance paired with light weight. Listen back to lock in the feel.',
    takeFeedbackHollow:
      'Light weight, slightly hollow resonance. Next take, try starting from a bright “see” vowel.',
    takeFeedbackOverfull:
      'Bright resonance with heavier weight. Next take, lighten the fold buzz so your throat stays easy.',
    takeFeedbackBaseline:
      'Relaxed baseline take, great for tracking progress. Try a light hum before your next take.',
    takeFeedbackWhisper:
      'Whisper resonance clip saved. Compare brightness across takes in Journal.',
    customPromptLabel: 'Your custom script',
    customPromptFocus: 'Personal practice text from Guide and Settings',
    prevPromptAria: 'Previous reading prompt',
    nextPromptAria: 'Next reading prompt',
    promptCounter: '{current} / {total}',
    editCustomScript: 'Custom script',
    saveCustomScript: 'Save script',
    cancelCustomScript: 'Cancel',
    customScriptPlaceholder:
      'Write a real line you say often, such as your greeting, coffee order, or name.',
    largeTextLabel: 'Larger text',
    normalTextLabel: 'Standard text',
    focusPrefix: 'Focus: {focus}',
  },
  matrix: {
    heading: 'Fullness matrix',
    micOff: 'Microphone off',
    listening: 'Listening for voice',
    whisperSize: 'Whisper size {size} / 100',
    unvoicedSize: 'Unvoiced size {size} / 100',
    inTargetBadge: 'In target',
    axisLighter: 'Lighter weight',
    axisHeavier: 'Heavier weight',
    axisLarge: 'Large size (dark)',
    axisSmall: 'Small size (bright)',
    legendSky: 'Pass 1: target small + light zone',
    legendPink: 'Pass 2: overfull strain zone',
    ariaDefault:
      'Vocal fullness chart comparing vocal size from large to small against vocal weight from heavy to light. Target region is upper right, small and light.',
    ariaWhisper:
      'Whisper vocal size meter: size {size} out of 100. Vocal weight is paused during whisper drills.',
    ariaVoiced:
      'Vocal fullness chart: size {size} out of 100, weight {weight} out of 100, currently in {quadrant}.',
  },
  contour: {
    whisperTitle: 'Whisper resonance contour (last {sec} s)',
    pitchTitle: 'Pitch contour (last {sec} s)',
    whisperRange: 'Target size {min} to 100',
    pitchRange: 'Target {min} to {max}\u00A0Hz',
  },
  practice: {
    heading: 'Guided practice drills',
    sub: 'Short, structured sessions across SOVT warmup, vocal weight, vocal size, fullness, and prosody.',
    todayNone: '0 min logged today',
    todayUnderMin: 'Under 1 min logged today ({drills})',
    todayMins: '{mins} min logged today ({drills})',
    drillSingular: '1 drill',
    drillPlural: '{count} drills',
    streakDays: '{days}-day streak',
    weekSessions: '{count} in last 7 days',
    recommendedBadge: 'Start here',
    restReminderTitle: 'Vocal rest reminder',
    restBoth:
      'You have logged {mins} minutes and throat tension today. Pause active drilling, hydrate, and rest your voice before continuing.',
    restTime:
      'You have logged {mins} minutes of practice today. Short 5 to 15 minute blocks protect vocal fold endurance; hydrate and rest before doing more.',
    restTense:
      'You logged throat tension earlier today. Keep remaining work to gentle SOVT warmups or rest your voice and hydrate.',
    routinesHeading: 'Daily practice routines',
    closeRoutine: 'Close routine',
    chooseRoutineAria: 'Choose a guided daily routine',
    routineMeta: '{count} drills ({mins} min)',
    routineDoneSuffix: ', {done} done',
    routineOrderAria: '{title} drill order',
    routineDoneAria: 'Completed today',
    routineDoneLabel: 'Done',
    launchRoutineInStudio: 'Launch in Studio',
    filterAria: 'Filter drills by training pillar',
    exerciseListAria: 'Exercise list',
    categories: {
      all: 'All drills',
      warmup: 'Warmup and SOVT',
      weight: 'Vocal weight',
      size: 'Vocal size',
      fullness: 'Fullness',
      prosody: 'Prosody',
      integration: 'Everyday speech',
    },
    levels: {
      Foundation: 'Foundation',
      Core: 'Core',
      Transfer: 'Transfer',
    },
    modeLabel: {
      whisper: 'Whisper resonance mode',
      voiced: 'Voiced speech mode',
    },
    paceTimerLabel: 'Guided pace timer',
    startTimer: 'Start timer',
    resume: 'Resume',
    pause: 'Pause',
    reset: 'Reset',
    openInStudio: 'Open in Studio',
    stepsAria: 'Drill steps',
    jumpStepHint: 'Tap any step to jump there',
    practiceCue: 'Practice cue',
    whyWorks: 'Why this works',
    strainCheck: 'Strain check',
    checkinHeading: 'How did your throat feel after this drill?',
    relaxed: 'Relaxed',
    neutral: 'Neutral',
    feltTension: 'Felt tension',
    nextInRoutine: 'Next in routine',
    loggedTenseNotice:
      'Logged. Stop drilling for now, sip water, and do a gentle silent-laugh release before speaking again.',
    loggedOkNotice: 'Session logged to your local device history.',
    logErrorNotice: 'Could not save this practice session to local storage.',
  },
  journal: {
    heading: 'Voice journal',
    sub: 'Private on-device recordings and acoustic history. Audio stays in local IndexedDB and never leaves your phone.',
    exportBackup: 'Export backup',
    importBackup: 'Import backup',
    importAria: 'Import Voicee JSON backup',
    undoRemoved: 'Removed recording “{title}”.',
    undoDelete: 'Undo delete',
    playbackAria: 'Active recording playback',
    playingPrefix: 'Playing: ',
    readyPrefix: 'Ready: ',
    selectedFallback: 'Selected recording',
    speedAria: 'Playback speed',
    loadingAria: 'Loading local voice journal',
    loadErrorTitle: 'Could not read local recordings',
    retry: 'Retry',
    emptyHeading: 'No recordings saved yet',
    emptyBody:
      'Bone conduction makes your voice sound darker inside your own head than it sounds to listeners. Recording a ten-second take in Studio is the fastest way to hear your real size, weight, and progress over weeks.',
    emptyLogsNoteOne: 'You have completed 1 guided drill on this device.',
    emptyLogsNoteMany: 'You have completed {count} guided drills on this device.',
    openStudioToRecord: 'Open Studio to record',
    progressTitle: 'Progress snapshot (earliest to latest voiced take)',
    progressSub: 'Comparing “{first}” to “{latest}” across {count} voiced takes.',
    progressPitch: 'Pitch shift',
    progressSize: 'Size shift',
    progressWeight: 'Weight shift',
    progressFullness: 'Fullness shift',
    trendPitch: 'Median pitch across takes',
    trendFullness: 'Fullness balance across takes',
    trendSize: 'Vocal size across takes',
    trendWeight: 'Vocal weight across takes',
    trendAria: '{title} across {count} recorded takes.',
    showMoreTrends: 'Show Size & Weight trends',
    hideMoreTrends: 'Hide Size & Weight trends',
    compareHeading: 'Side-by-side A/B comparison',
    clearCompare: 'Clear comparison',
    comparePickOneMore:
      'Selected “{title}” for A/B comparison. Tap the compare button on one more recording to see the shift.',
    earlierTakeA: 'Earlier take (A)',
    newerTakeB: 'Newer take (B)',
    measuredShift: 'Measured shift (A to B)',
    playSlot: 'Play {slot}',
    pauseSlot: 'Pause {slot}',
    pitchField: 'Pitch: {value}',
    sizeField: 'Size: {value}',
    weightField: 'Weight: {value}',
    fullnessField: 'Fullness: {value}',
    sizeWeightField: 'Size / Weight: {value}',
    higherBrighter: '{delta} (higher is brighter)',
    lowerLighter: '{delta} (lower is lighter)',
    na: 'N/A',
    naWhisper: 'N/A (whisper)',
    naNoSignal: 'N/A (no signal)',
    whisperTag: 'Whisper',
    whisperResonance: 'Whisper resonance',
    noVoiceDetected: 'No voice detected',
    noSignalDetected: 'No signal detected',
    searchPlaceholder: 'Search recordings or notes…',
    searchAria: 'Search recordings',
    filterAll: 'All',
    filterVoiced: 'Voiced',
    filterWhisper: 'Whisper',
    filterRelaxed: 'Relaxed',
    filterPinned: 'Pinned',
    noFilterMatches: 'No recordings match your current search or filter.',
    clearFilters: 'Clear filters',
    colRecording: 'Recording',
    colDuration: 'Duration',
    colPitch: 'Median pitch',
    colSizeWeight: 'Size / Weight',
    colFullness: 'Fullness',
    colActions: 'Actions',
    anchorBadge: 'Studio anchor clip',
    throatRelaxed: 'Throat: relaxed',
    throatNeutral: 'Throat: neutral',
    throatTense: 'Throat: tense',
    notePrefix: 'Note: {note}',
    editTitleAria: 'Edit recording title',
    editTitlePlaceholder: 'Recording title',
    editNoteAria: 'Edit recording note',
    editNotePlaceholder: 'Relaxed, bright start',
    saveNote: 'Save note',
    throatFeelLabel: 'Throat feel',
    throatComfortForAria: 'Throat comfort for {title}',
    editBtn: 'Edit',
    doneBtn: 'Done',
    playAria: 'Play {title}',
    pauseAria: 'Pause {title}',
    pinAria: 'Pin {title} as Studio anchor',
    unpinAria: 'Unpin {title} as Studio anchor',
    compareAria: 'Compare {title}',
    editAria: 'Edit note and throat feel for {title}',
    closeEditAria: 'Close editor for {title}',
    downloadAria: 'Download WAV for {title}',
    deleteAria: 'Delete {title}',
    eraseHeading: 'Erase local data',
    eraseBody:
      'Everything is stored solely on this device. If you want a fresh start, you can permanently erase all recordings and drill logs.',
    eraseBtn: 'Erase all local data',
    eraseConfirmLabel:
      'Type {word} to confirm erasing {takes} recordings and {logs} drill logs',
    confirmErase: 'Confirm erase',
    cancel: 'Cancel',
    backupShared:
      'Opened system export sheet for {takes} takes and {logs} logs.',
    backupExported: 'Exported {takes} takes and {logs} practice logs.',
    backupCreateError: 'Could not create local backup file.',
    wavShared: 'Opened system export sheet for {filename}.',
    wavSaved: 'Saved {filename} to your downloads.',
    wavExportError: 'Could not export WAV recording on this device.',
    backupImported: 'Imported {takes} takes and {logs} practice logs.',
    backupInvalidError:
      'Could not read that backup file. Select a Voicee JSON export.',
    playbackError:
      'Could not play this recording. Check device mute switch or audio output.',
    saveNoteError: 'Could not save recording note to local storage.',
    updateFeelingError: 'Could not update throat comfort in local storage.',
    importedFallbackTitle: 'Imported recording',
    durationSecUnit: '{sec} s',
  },
  guide: {
    heading: 'Guide and settings',
    sub: 'Tune personal targets, choose your language, review voice training fundamentals, and inspect offline device behavior.',
    languageHeading: 'Language',
    languageIntro:
      'Voicee is translated into the 12 most spoken languages in the world, including all guided drills and reading scripts, 100% offline.',
    languageGroupAria: 'Choose app language',
    languageAutoLabel: 'Auto (device default)',
    languageAutoDetected: 'Detected: {lang}',
    targetsHeading: 'Personal voice targets',
    targetsIntro:
      'No single pitch defines a feminine voice. Choose a comfortable starting band and adjust it as your coordination develops.',
    presetsAria: 'Target presets',
    pitchRange: '{min} to {max}\u00A0Hz',
    pitchFloor: 'Target pitch floor',
    pitchCeiling: 'Target pitch ceiling',
    pitchBandHelp: 'Used for the target band in Studio contour charts.',
    sizeGoal: 'Vocal size goal (brightness threshold)',
    sizeGoalUnit: '{val}+ / 100',
    weightCeiling: 'Vocal weight ceiling (lower is lighter)',
    weightCeilingUnit: 'Under {val} / 100',
    refTone: 'Reference anchor tone',
    previewTone: 'Preview anchor tone',
    playingTone: 'Playing tone…',
    noiseGate: 'Room noise gate',
    noiseGateHelp:
      'Raise toward -34 dB in noisy rooms; lower toward -58 dB for quiet whisper drills.',
    calibrateNoiseBtn: 'Measure quiet room',
    calibrateNoiseWorking: 'Listening for room noise…',
    calibrateNoiseDone:
      'Room measured at {ambient} dBFS. Noise gate set to {gate} dBFS.',
    calibrateNoiseError:
      'Could not access the microphone to measure room noise. Check microphone permissions.',
    resetTargetsBtn: 'Reset targets to default',
    resetTargetsDone: 'Targets reset to Feminine balanced defaults.',
    customScriptLabel: 'Custom reading script for Studio',
    customScriptPlaceholder:
      'Write a real sentence you say often, such as your greeting or coffee order.',
    customScriptHelp:
      'Saved locally and pinned as the first reading prompt in Studio.',
    appearanceLabel: 'Paper stock appearance',
    appearanceAria: 'Paper stock theme',
    lightStock: 'Light cotton stock',
    darkStock: 'Dark print stock',
    comfortHeading: 'Comfort and readability',
    simpleReadoutsLabel: 'Simple Studio readouts (hide F1/F2/F3 and H1*-H2* jargon)',
    simpleReadoutsHelp:
      'Turn on for clean beginner labels; turn off to inspect exact formant frequencies and harmonic tilt.',
    largePromptLabel: 'Larger reading prompt text in Studio',
    largePromptHelp:
      'Makes scripts easier to read when your phone sits on a desk.',
    showOnboardingBtn: 'Show quick-start guide in Studio',
    showOnboardingDone: 'Quick-start tips will show on the Studio tab.',
    shortcutsHeading: 'Desktop keyboard shortcuts (Studio)',
    shortcuts: [
      { key: 'M', action: 'Start or stop microphone' },
      { key: 'R', action: 'Start or stop recording a take' },
      { key: 'T', action: 'Play or stop reference anchor tone' },
      { key: '[ / ]', action: 'Previous or next reading prompt' },
    ],
    primerHeading: 'Voice feminization science',
    primer: [
      {
        term: 'Vocal size (resonance and tract length)',
        body: 'Resonance shapes how large or small the vocal tract sounds by shifting formant frequencies (F1, F2, F3) upward. A shorter vocal tract and slightly higher forward tongue position brighten every vowel without forcing pitch uncomfortably high.',
      },
      {
        term: 'Vocal weight (glottal fold mass)',
        body: 'Weight is how thickly your vocal folds close on each vibration cycle. Heavy weight produces dense low buzz; light thin weight sounds agile and clear. Aim for thin clean closure rather than leaky breathiness.',
      },
      {
        term: 'Fullness (the balance between size and weight)',
        body: 'Gender perception listens to size and weight together. Large + light sounds hollow or hooty. Small + heavy sounds pressed and risks vocal strain. Small + light is the natural balanced feminine configuration.',
      },
      {
        term: 'Pitch and prosody',
        body: 'Pitch is supportive rather than primary. A relaxed voice at 175 Hz with small size, light weight, and expressive pitch-led word emphasis reads far more naturally than a strained monotone at 230 Hz.',
      },
    ],
    faqHeading: 'Common questions',
    faq: [
      {
        question: 'Why does my voice sound so different in recordings?',
        answer:
          'Inside your head you hear low vibrations traveling through your skull bones (bone conduction), which makes your voice sound darker and heavier to you than it does to everyone else. Short recordings in Studio let you hear what listeners actually hear.',
      },
      {
        question: 'Do I need a very high pitch to sound feminine?',
        answer:
          'No. Many natural feminine voices sit around 165 to 195 Hz. Listeners rely far more on compact vocal size and light vocal weight than pitch alone.',
      },
      {
        question: 'My throat feels tired or tight. What should I do?',
        answer:
          'Stop active drilling right away, drink water, and try a few seconds of silent-laugh breathing or gentle lip trills. Voice training should feel light and easy, never sore or squeezed.',
      },
      {
        question: 'My microphone is not working on iPhone or GrapheneOS',
        answer:
          'Make sure Voicee is opened over HTTPS (or as the installed app), Microphone permission is enabled in system settings, and the GrapheneOS hardware microphone toggle in Quick Settings is turned on.',
      },
    ],
    safetyHeading: 'Vocal safety and rest protocol',
    safetyP1:
      'Practice in short five to fifteen minute sessions rather than long marathons. Keep water nearby, warm up with lip trills or straw hums, and stop right away if you feel throat tightness, scratchiness, pain, or hoarseness that lasts past an hour.',
    safetyP2:
      'If persistent discomfort occurs, rest your voice and consider working with a licensed gender-affirming speech-language pathologist (SLP).',
    privacyHeading: 'Offline privacy and platform status',
    privacyRuntimeKey: 'Runtime platform',
    privacyNetworkKey: 'Network usage',
    privacyNetworkVal: 'Zero requests, 100% offline',
    privacyDspKey: 'DSP engine',
    privacyDspVal: 'Pure JavaScript (no WASM, JIT-free safe)',
    privacyFontsKey: 'Fonts and assets',
    privacyFontsVal: 'Bundled locally (no external CDN)',
    privacyPlayKey: 'Google Play Services',
    privacyPlayVal: 'Not required (GrapheneOS native)',
    privacyLocalDataKey: 'Local data on device',
    privacyLocalDataVal: '{takes} recordings, {logs} drill logs',
    platformLabels: {
      ios: 'iOS',
      android: 'Android / GrapheneOS',
      web: 'Web / PWA',
    },
  },
  presets: {
    'balanced-fem': {
      label: 'Feminine balanced',
      description:
        'Comfortable mid-high speaking range with bright size and light fold weight.',
    },
    'warm-contralto': {
      label: 'Warm contralto',
      description:
        'Lower feminine pitch band relying primarily on small size and light weight.',
    },
    'bright-fem': {
      label: 'Bright and higher',
      description:
        'Higher feminine register with bright oral resonance and buoyant weight.',
    },
    androgynous: {
      label: 'Androgynous',
      description:
        'Gender-neutral range with moderate resonance brightness and balanced weight.',
    },
  },
  prompts: {
    'rainbow-1': {
      label: 'Rainbow Passage (opening)',
      focus: 'Clinical connected-speech check',
      text: 'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rainbow is a division of white light into many beautiful colors.',
    },
    'rainbow-2': {
      label: 'Rainbow Passage (part two)',
      focus: 'Sustained resonance across vowels',
      text: 'These take the shape of a long round arch, with its path high above, and its two ends apparently beyond the horizon. There is, according to legend, a boiling pot of gold at one end.',
    },
    'bright-anchors': {
      label: 'Front-vowel anchor line',
      focus: 'Keeping small size on bright vowels',
      text: 'Easy street keeps the evening breeze light. Please see if the green tea is still steeping in the kitchen.',
    },
    'dark-vowel-bridge': {
      label: 'Dark-vowel balance check',
      focus: 'Holding compact size through ah, oh, oo',
      text: 'Paula brought warm autumn soup across the hall, then paused by the tall window to watch the snow fall.',
    },
    'prosody-everyday': {
      label: 'Conversational intonation',
      focus: 'Pitch-led word stress and flow',
      text: 'Honestly, I thought the bookstore closed at six, so I walked over early and grabbed a coffee on the corner instead.',
    },
    'phone-greeting': {
      label: 'Phone and greeting cold start',
      focus: 'First-word onset and clarity',
      text: 'Hi there, thanks for taking my call. I was hoping to reschedule my Thursday visit for sometime next week if anything is open.',
    },
  },
  routines: {
    'daily-balanced': {
      title: 'Daily balanced flow',
      focus: 'Warmup, weight, size, fullness, and everyday transfer',
    },
    'quick-reset': {
      title: 'Quick resonance reset',
      focus: 'Fast throat release, small resonance check, and anchor lock-in',
    },
    'connected-prosody': {
      title: 'Connected speech and prosody',
      focus:
        'SOVT prep, conversational volume, vowel scaling, pitch emphasis, and Rainbow Passage',
    },
  },
  exercises: {
    'sovt-lip-trill': {
      title: 'Lip trill pitch glides',
      goal: 'Warm up the vocal folds with steady airflow and low collision pressure before training.',
      science:
        'Semi-occluded vocal tract (SOVT) exercises create gentle acoustic back-pressure above the vocal folds, helping them vibrate evenly without throat squeeze.',
      watchFor:
        'If the trill stops, place one finger gently beside each cheek to relax your lips instead of pushing harder with your throat.',
      samplePrompt:
        'Brrrrr glide smoothly from a comfortable low note up five semitones and back down.',
      steps: [
        'Take a relaxed low breath with soft shoulders and loose jaw.',
        'Blow gentle air through closed lips into a steady “brrrr” on one comfortable pitch.',
        'Glide slowly up five semitones and back down, keeping the volume light.',
        'Rest for ten seconds, sip water, and notice whether your throat feels open.',
      ],
    },
    'sovt-straw-hum': {
      title: 'Straw phonation hums',
      goal: 'Balance subglottal air pressure and reset vocal fatigue between heavier drills.',
      science:
        'Humming through a narrow drinking straw (or small pursed lips) equalizes pressure across the vocal folds, making thin fold vibration easier to access cleanly.',
      watchFor:
        'Keep air moving only through the straw or small lip opening, not leaking through the nose. Stop if you feel lightheaded.',
      samplePrompt:
        'Hum gently through a straw or tiny “oo” lip shape, tracing slow hills in pitch.',
      steps: [
        'Seal lips lightly around a straw (or make a tiny pursed “oo” opening).',
        'Hum softly at a mid-comfortable pitch without pushing volume.',
        'Draw slow gentle pitch waves up and down across your target band.',
        'Remove the straw and speak “one, two, three” keeping the same easy airflow.',
      ],
    },
    'yawn-sigh-fvf': {
      title: 'Silent laugh and yawn sigh',
      goal: 'Retract the false vocal folds and release throat constriction.',
      science:
        'Tight false vocal folds add harshness and strain when raising resonance. A silent amused laugh widens the space above the true folds so sound stays clean.',
      watchFor:
        'Do not force a wide painful stretch. Keep it gentle, like the very start of a quiet yawn.',
      samplePrompt:
        'Silent open laugh breath in, then release a soft sigh on “haaah” from high to comfortable.',
      steps: [
        'Imagine hearing a quiet joke: let your throat open gently on a silent inward breath.',
        'Exhale a soft, whisper-quiet “haaah” keeping that open feeling.',
        'Add a very light voice to the sigh, floating down from your upper target pitch.',
        'Check jaw, tongue base, and neck muscles for zero tightness.',
      ],
    },
    'weight-thick-thin': {
      title: 'Thick to thin glide',
      goal: 'Isolate vocal fold mass by shedding heavy buzz as pitch rises smoothly.',
      science:
        'Vocal weight tracks how thickly the vocal folds collide on each cycle. Peeling away mass as you glide upward trains thin-fold vibration without breaking into airy falsetto.',
      watchFor:
        'Watch the Weight readout and Breathiness alert in Studio: aim for Light without dropping into pure whispering air.',
      samplePrompt:
        'Sustain “ah” at a low heavy buzz, then glide up toward your target pitch while peeling off the buzz.',
      steps: [
        'Speak a short “ah” at a comfortable low pitch with full, heavy buzz.',
        'Slide upward toward your target pitch while intentionally making the sound thinner and lighter.',
        'Hold the light quality on the top note for three seconds without letting excess air leak.',
        'Now speak “hello, how are you” starting straight from that light top onset.',
      ],
    },
    'weight-volume-decouple': {
      title: 'Soft versus light decoupling',
      goal: 'Separate vocal weight from speaking loudness so you can stay light at normal volume.',
      science:
        'Many learners confuse light weight with whispering softly. Real speaking clarity needs thin fold closure paired with clean resonant projection rather than muffled quietness.',
      watchFor:
        'Keep your larynx and throat relaxed as you bring volume up to conversational level.',
      samplePrompt:
        'Say “one, two, three, four, five” quiet and heavy first, then conversational volume and light.',
      steps: [
        'Count 1 to 5 quietly, but keep a deliberate low heavy buzz.',
        'Now count 1 to 5 slightly brighter and thinner at easy room volume.',
        'Alternate one heavy phrase and one light phrase to train your ear to hear the fold mass.',
      ],
    },
    'weight-fry-onset': {
      title: 'Gentle thin onset glides',
      goal: 'Start phrases cleanly with balanced light closure rather than a hard glottal slam or breathy puff.',
      science:
        'Hard glottal stops push fold contact toward heavy weight, while excessive “h” starts cause vocal fatigue. Smooth balanced onsets lock in thin fold vibration immediately.',
      watchFor:
        'If words start with a sharp click in the throat, soften the start with a tiny glide from “m” or “n”.',
      samplePrompt: 'Mmm-easy, mmm-always, mmm-every morning feels bright and clear.',
      steps: [
        'Hum a light “mmm” right inside your target pitch band.',
        'Open smoothly from “mmm” into “me, may, my, mo” without dropping into heavy weight.',
        'Drop the hum and speak “easy, always, every morning” using the same clean onset.',
      ],
    },
    'size-whisper-siren': {
      title: 'Whisper siren (ha to hee)',
      goal: 'Hear and control vocal tract size directly without pitch getting in the way.',
      science:
        'Whispering removes vocal fold pitch (F0), leaving pure vocal tract resonance (F2/F3 and spectral brightness). Shifting from dark “ha” to bright “hee” shrinks the acoustic space.',
      watchFor:
        'Use Studio in Whisper mode for this drill. Keep airflow soft so you do not dry out your throat; sip water right after.',
      samplePrompt:
        'Whisper softly: “haaaa” (cavernous, dark) gliding smoothly to “heeee” (small, bright).',
      steps: [
        'Switch Studio to Whisper resonance mode so the meter tracks unvoiced brightness.',
        'Whisper a relaxed dark “haaaa” and watch the Size marker sit to the left.',
        'Smoothly brighten the whisper toward “heeee”, shrinking oral and throat space until Size moves right.',
        'Hold the bright whisper shape for two seconds, rest, and repeat gently three times.',
      ],
    },
    'size-big-small-dog': {
      title: 'Big dog to small dog pant',
      goal: 'Feel easy larynx and pharynx shortening by contrasting two clear physical images.',
      science:
        'Unvoiced panting bypasses habitual speaking motor patterns. Moving from a large warm hound pant to a tiny bright puppy pant shifts R1 upward naturally.',
      watchFor:
        'Keep each burst short (three to four seconds) so you never hyperventilate or dry your vocal folds.',
      samplePrompt:
        'Unvoiced pant: three slow large-dog breaths, then three light small-dog breaths.',
      steps: [
        'Pant softly for three seconds like a large warm dog (low, hollow sound).',
        'Shift immediately to a tiny, bright small-dog pant for three seconds.',
        'Pause and swallow gently; feel how little physical effort the small resonance needs.',
        'From the small-dog posture, gently voice one light “hey there”.',
      ],
    },
    'size-vowel-scaling': {
      title: 'Bright vowel scaling (ee to ah)',
      goal: 'Keep compact bright vocal size intact even on naturally darker vowels like “ah” and “oo”.',
      science:
        'Front vowels like /i/ (“ee”) naturally raise F2. Bridging /i/ directly into /e/, /a/, and /o/ teaches your tongue and pharynx to hold smaller size across all speech sounds.',
      watchFor:
        'Watch the Size cursor as you move from “ee” to “ah”: notice the moment it drifts left and gently keep your tongue slightly higher and forward.',
      samplePrompt: 'See, say, sah, so, sue, keeping the brightness of “see” inside every vowel.',
      steps: [
        'Speak a light, bright “see” and note where the Size marker settles.',
        'Connect “see” smoothly into “say” and “sah” in one breath without letting resonance drop dark.',
        'Now speak “heat, hat, hot, hoot” keeping Size steady in the upper right quadrant.',
      ],
    },
    'fullness-four-quadrants': {
      title: 'Four-quadrant fullness tour',
      goal: 'Train your ear to recognize balanced fullness by intentionally visiting all four Size and Weight quadrants.',
      science:
        'Perceptual gender depends on size and weight matching. Experiencing Large+Light (hollow) and Small+Heavy (overfull/pressed) teaches instant self-correction into Small+Light.',
      watchFor:
        'Spend only a brief moment in Small+Heavy so you hear the pressed quality without straining your throat.',
      samplePrompt:
        'Read “The sun rises over the quiet bay” once in each quadrant of the fullness matrix.',
      steps: [
        'Bottom left (Large + heavy): read the sentence in a relaxed deep baseline.',
        'Top left (Large + light): keep the big dark throat space, but make the fold weight very light and hollow.',
        'Bottom right (Small + heavy): briefly brighten size with heavier buzz so you recognize overfull tension.',
        'Top right (Small + light): peel away the weight while holding small size until the voice clicks into natural fullness.',
      ],
    },
    'fullness-anchor-phrases': {
      title: 'Resonance anchor phrases',
      goal: 'Lock into balanced Small + Light quickly using front-vowel starter words.',
      science:
        'Starting an utterance on high-F2 consonants and vowels (“key”, “see”, “sweet”, “easy”) pre-positions the tongue and larynx before neutral vowels follow.',
      watchFor:
        'Listen back to one recorded clip right after finishing; your bone-conducted hearing makes your own voice sound darker than it really is.',
      samplePrompt: 'Key, see, sweet tea. Easy street keeps the evening breeze light.',
      steps: [
        'Play your reference tone once to orient your ear.',
        'Speak the anchor words “key, see, sweet tea” lightly and brightly.',
        'Flow directly into “Easy street keeps the evening breeze light” and record one take.',
        'Play your take back and compare what you heard in your head to the recording.',
      ],
    },
    'prosody-pitch-emphasis': {
      title: 'Pitch-led word emphasis',
      goal: 'Emphasize words using gentle pitch lift instead of louder heavy vocal weight.',
      science:
        'Masculine-coded speech often stresses key words by pushing louder, heavier vocal weight. Feminine prosody uses smoother pitch climbs (+2 to +4 semitones) and slightly elongated vowels.',
      watchFor:
        'Check the Intonation spread readout in Studio: aim for expressive movement (around 4 to 8 semitones across a phrase) while Weight stays light.',
      samplePrompt:
        'I did not say she took my coat. (Shift which word gets a light pitch lift each repeat.)',
      steps: [
        'Read the sentence lifting pitch gently on “she” while keeping volume steady.',
        'Repeat, lifting pitch gently on “took” without adding chest buzz.',
        'Repeat, lifting pitch on “my” and letting the sentence end softly.',
        'Record one pass and review your pitch contour trace for smooth hills.',
      ],
    },
    'integration-rainbow': {
      title: 'Rainbow Passage voice check',
      goal: 'Hold balanced size, light weight, and natural intonation across a phonetically balanced paragraph.',
      science:
        'The Rainbow Passage contains nearly every sound of spoken English and is the clinical SLP benchmark for measuring connected-speech voice changes over weeks.',
      watchFor:
        'Pause naturally at commas to breathe; running out of air pulls vocal weight heavy at the end of long sentences.',
      samplePrompt:
        'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rainbow is a division of white light into many beautiful colors.',
      steps: [
        'Do two quick silent-laugh breaths and one bright anchor word (“see”).',
        'Tap Record in Studio and read the passage at an unhurried conversational pace.',
        'Stop recording, listen back, and log how relaxed your throat felt.',
        'Compare today against an earlier Rainbow Passage take in Journal.',
      ],
    },
    'integration-daily-scripts': {
      title: 'Everyday phone and cafe scripts',
      goal: 'Build instant cold-start recall for the first three seconds of real conversations.',
      science:
        'Phone calls and quick errands remove visual context and test automatic voice onset. Practicing realistic short openers makes your trained coordination habitual.',
      watchFor:
        'Start each script after ten seconds of complete silence so you practice finding Small + Light from cold rest.',
      samplePrompt:
        'Hi, could I please get an iced oat latte to go? Thanks so much, have a lovely afternoon.',
      steps: [
        'Sit quietly for ten seconds with relaxed jaw and shoulders.',
        'Cold-start the greeting: “Hi, could I please get an iced oat latte to go?”',
        'Pause ten seconds, then cold-start a phone opener: “Hello, this is me calling to confirm my appointment.”',
        'Record your favorite opener and check that the very first word lands light and bright.',
      ],
    },
  },
};
