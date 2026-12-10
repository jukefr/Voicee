import type { AnalysisMode, FullnessQuadrant } from '../audio/types';
import type { ExerciseCategory } from '../data/exercises';

export type LocaleCode =
  | 'en'
  | 'zh'
  | 'hi'
  | 'es'
  | 'fr'
  | 'ar'
  | 'bn'
  | 'pt'
  | 'ru'
  | 'ur'
  | 'id'
  | 'de';

export type LocaleSetting = 'auto' | LocaleCode;

export interface LocaleMeta {
  code: LocaleCode;
  nativeName: string;
  englishName: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
  deleteConfirmWord: string;
}

/**
 * The 12 most spoken languages in the world (total speakers),
 * ordered by global speaker population.
 */
export const SUPPORTED_LOCALES: readonly LocaleMeta[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    shortLabel: 'EN',
    dir: 'ltr',
    deleteConfirmWord: 'DELETE',
  },
  {
    code: 'zh',
    nativeName: '中文 (简体)',
    englishName: 'Chinese (Simplified)',
    shortLabel: '中文',
    dir: 'ltr',
    deleteConfirmWord: '删除',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    shortLabel: 'हिन्दी',
    dir: 'ltr',
    deleteConfirmWord: 'हटाएं',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    shortLabel: 'ES',
    dir: 'ltr',
    deleteConfirmWord: 'ELIMINAR',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    shortLabel: 'FR',
    dir: 'ltr',
    deleteConfirmWord: 'SUPPRIMER',
  },
  {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    shortLabel: 'عربي',
    dir: 'rtl',
    deleteConfirmWord: 'حذف',
  },
  {
    code: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    shortLabel: 'বাংলা',
    dir: 'ltr',
    deleteConfirmWord: 'মুছুন',
  },
  {
    code: 'pt',
    nativeName: 'Português',
    englishName: 'Portuguese',
    shortLabel: 'PT',
    dir: 'ltr',
    deleteConfirmWord: 'APAGAR',
  },
  {
    code: 'ru',
    nativeName: 'Русский',
    englishName: 'Russian',
    shortLabel: 'RU',
    dir: 'ltr',
    deleteConfirmWord: 'УДАЛИТЬ',
  },
  {
    code: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    shortLabel: 'اردو',
    dir: 'rtl',
    deleteConfirmWord: 'حذف',
  },
  {
    code: 'id',
    nativeName: 'Bahasa Indonesia',
    englishName: 'Indonesian',
    shortLabel: 'ID',
    dir: 'ltr',
    deleteConfirmWord: 'HAPUS',
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    shortLabel: 'DE',
    dir: 'ltr',
    deleteConfirmWord: 'LÖSCHEN',
  },
] as const;

export const LOCALE_CODES: readonly LocaleCode[] = SUPPORTED_LOCALES.map((l) => l.code);

export type MicErrorCode =
  | 'unsupported'
  | 'web-audio-unsupported'
  | 'interrupted'
  | 'track-ended'
  | 'denied'
  | 'not-found'
  | 'generic';

export interface ExerciseTranslation {
  title: string;
  goal: string;
  science: string;
  watchFor: string;
  samplePrompt: string;
  steps: string[];
}

export interface RoutineTranslation {
  title: string;
  focus: string;
}

export interface PromptTranslation {
  label: string;
  focus: string;
  text: string;
}

export interface PresetTranslation {
  label: string;
  description: string;
}

export interface PrimerItem {
  term: string;
  body: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ShortcutItem {
  key: string;
  action: string;
}

export interface TranslationMessages {
  app: {
    documentTitle: string;
    skipLink: string;
    brandHomeAria: string;
    primaryNavAria: string;
    mobileNavAria: string;
    switchToLight: string;
    switchToDark: string;
    languageSelectAria: string;
    languageAuto: string;
    dbError: string;
  };
  nav: {
    studio: string;
    practice: string;
    journal: string;
    guide: string;
  };
  micErrors: Record<MicErrorCode, string>;
  quadrants: Record<
    FullnessQuadrant,
    {
      label: string;
      shortTitle: string;
      shortSub: string;
    }
  >;
  onboarding: {
    title: string;
    subtitle: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    goalLabel: string;
    startWarmup: string;
    dismiss: string;
  };
  studio: {
    heading: string;
    sub: string;
    analysisModeAria: string;
    modeVoiced: string;
    modeWhisper: string;
    activeDrillAria: string;
    activeDrillTitle: string;
    routineProgress: string;
    nextRoutineDrill: string;
    clearDrill: string;
    stepCounter: string;
    prevStepAria: string;
    nextStepAria: string;
    stepTimerStart: string;
    stepTimerPause: string;
    stepTimerReset: string;
    strainCheckPrefix: string;
    quickCheckinLabel: string;
    logRelaxed: string;
    logNeutral: string;
    logTension: string;
    logTenseNotice: string;
    logRoutineCompleteNotice: string;
    logSavedNotice: string;
    logErrorNotice: string;
    audioInterruptedTitle: string;
    micUnavailableTitle: string;
    recordingNotSavedTitle: string;
    recordingTooShort: string;
    recordingSaveError: string;
    anchorPlaybackErrorTitle: string;
    anchorPlaybackError: string;
    feelingUpdateError: string;
    overfullTitle: string;
    overfullBody: string;
    breathyTitle: string;
    breathyBody: string;
    openingMic: string;
    stopMic: string;
    startMic: string;
    recordTake: string;
    stopRecording: string;
    stopTone: string;
    toneLabel: string;
    toneDownAria: string;
    toneUpAria: string;
    inputLabel: string;
    inputLevelAria: string;
    idle: string;
    anchorRegionAria: string;
    anchorClipTitle: string;
    stopAnchor: string;
    playAnchor: string;
    unpinAnchorAria: string;
    readoutsHeading: string;
    explainMetricsShow: string;
    explainMetricsHide: string;
    simpleViewToggle: string;
    detailedViewToggle: string;
    pitchLabel: string;
    sizeLabel: string;
    weightLabel: string;
    intonationLabel: string;
    pitchExplain: string;
    sizeExplain: string;
    weightExplain: string;
    intonationExplain: string;
    unvoiced: string;
    waiting: string;
    off: string;
    belowTarget: string;
    aboveTarget: string;
    inTargetBand: string;
    pitchPausedWhisper: string;
    targetHzRange: string;
    targetSizeMin: string;
    targetWeightMax: string;
    intonationFlat: string;
    intonationExpressive: string;
    intonationWide: string;
    intonationDefaultMeta: string;
    centroidMeta: string;
    sizeDescSmallBright: string;
    sizeDescCompact: string;
    sizeDescMid: string;
    sizeDescLargeDark: string;
    weightDescBreathy: string;
    weightDescLight: string;
    weightDescBalanced: string;
    weightDescMedium: string;
    weightDescHeavy: string;
    coachLabel: string;
    coachIdle: string;
    coachWaiting: string;
    coachInTarget: string;
    coachSmallLightClose: string;
    coachLargeLight: string;
    coachSmallHeavy: string;
    coachLargeHeavy: string;
    coachWhisperDark: string;
    coachWhisperBright: string;
    coachBreathy: string;
    latestTakeAria: string;
    savedLocally: string;
    throatFeelLabel: string;
    throatComfortAria: string;
    feelingRelaxed: string;
    feelingNeutral: string;
    feelingTense: string;
    feltTenseAdvice: string;
    pinAsAnchor: string;
    pinnedAsAnchor: string;
    reviewInJournal: string;
    discardTake: string;
    discardTakeAria: string;
    discardedNotice: string;
    undoDiscard: string;
    discardError: string;
    takeSummaryWhisperSilent: string;
    takeSummaryWhisper: string;
    takeSummaryNoVoice: string;
    takeSummaryVoiced: string;
    takeFeedbackBalanced: string;
    takeFeedbackHollow: string;
    takeFeedbackOverfull: string;
    takeFeedbackBaseline: string;
    takeFeedbackWhisper: string;
    customPromptLabel: string;
    customPromptFocus: string;
    prevPromptAria: string;
    nextPromptAria: string;
    promptCounter: string;
    editCustomScript: string;
    saveCustomScript: string;
    cancelCustomScript: string;
    customScriptPlaceholder: string;
    largeTextLabel: string;
    normalTextLabel: string;
    focusPrefix: string;
  };
  matrix: {
    heading: string;
    micOff: string;
    listening: string;
    whisperSize: string;
    unvoicedSize: string;
    inTargetBadge: string;
    axisLighter: string;
    axisHeavier: string;
    axisLarge: string;
    axisSmall: string;
    legendSky: string;
    legendPink: string;
    ariaDefault: string;
    ariaWhisper: string;
    ariaVoiced: string;
  };
  contour: {
    whisperTitle: string;
    pitchTitle: string;
    whisperRange: string;
    pitchRange: string;
  };
  practice: {
    heading: string;
    sub: string;
    todayNone: string;
    todayUnderMin: string;
    todayMins: string;
    drillSingular: string;
    drillPlural: string;
    streakDays: string;
    weekSessions: string;
    recommendedBadge: string;
    restReminderTitle: string;
    restBoth: string;
    restTime: string;
    restTense: string;
    routinesHeading: string;
    closeRoutine: string;
    chooseRoutineAria: string;
    routineMeta: string;
    routineDoneSuffix: string;
    routineOrderAria: string;
    routineDoneAria: string;
    routineDoneLabel: string;
    launchRoutineInStudio: string;
    filterAria: string;
    exerciseListAria: string;
    categories: Record<ExerciseCategory | 'all', string>;
    levels: Record<'Foundation' | 'Core' | 'Transfer', string>;
    modeLabel: Record<AnalysisMode, string>;
    paceTimerLabel: string;
    startTimer: string;
    resume: string;
    pause: string;
    reset: string;
    openInStudio: string;
    stepsAria: string;
    jumpStepHint: string;
    practiceCue: string;
    whyWorks: string;
    strainCheck: string;
    checkinHeading: string;
    relaxed: string;
    neutral: string;
    feltTension: string;
    nextInRoutine: string;
    loggedTenseNotice: string;
    loggedOkNotice: string;
    logErrorNotice: string;
  };
  journal: {
    heading: string;
    sub: string;
    exportBackup: string;
    importBackup: string;
    importAria: string;
    undoRemoved: string;
    undoDelete: string;
    playbackAria: string;
    playingPrefix: string;
    readyPrefix: string;
    selectedFallback: string;
    speedAria: string;
    loadingAria: string;
    loadErrorTitle: string;
    retry: string;
    emptyHeading: string;
    emptyBody: string;
    emptyLogsNoteOne: string;
    emptyLogsNoteMany: string;
    openStudioToRecord: string;
    progressTitle: string;
    progressSub: string;
    progressPitch: string;
    progressSize: string;
    progressWeight: string;
    progressFullness: string;
    trendPitch: string;
    trendFullness: string;
    trendSize: string;
    trendWeight: string;
    trendAria: string;
    showMoreTrends: string;
    hideMoreTrends: string;
    compareHeading: string;
    clearCompare: string;
    comparePickOneMore: string;
    earlierTakeA: string;
    newerTakeB: string;
    measuredShift: string;
    playSlot: string;
    pauseSlot: string;
    pitchField: string;
    sizeField: string;
    weightField: string;
    fullnessField: string;
    sizeWeightField: string;
    higherBrighter: string;
    lowerLighter: string;
    na: string;
    naWhisper: string;
    naNoSignal: string;
    whisperTag: string;
    whisperResonance: string;
    noVoiceDetected: string;
    noSignalDetected: string;
    searchPlaceholder: string;
    searchAria: string;
    filterAll: string;
    filterVoiced: string;
    filterWhisper: string;
    filterRelaxed: string;
    filterPinned: string;
    noFilterMatches: string;
    clearFilters: string;
    colRecording: string;
    colDuration: string;
    colPitch: string;
    colSizeWeight: string;
    colFullness: string;
    colActions: string;
    anchorBadge: string;
    throatRelaxed: string;
    throatNeutral: string;
    throatTense: string;
    notePrefix: string;
    editTitleAria: string;
    editTitlePlaceholder: string;
    editNoteAria: string;
    editNotePlaceholder: string;
    saveNote: string;
    throatFeelLabel: string;
    throatComfortForAria: string;
    editBtn: string;
    doneBtn: string;
    playAria: string;
    pauseAria: string;
    pinAria: string;
    unpinAria: string;
    compareAria: string;
    editAria: string;
    closeEditAria: string;
    downloadAria: string;
    deleteAria: string;
    eraseHeading: string;
    eraseBody: string;
    eraseBtn: string;
    eraseConfirmLabel: string;
    confirmErase: string;
    cancel: string;
    backupShared: string;
    backupExported: string;
    backupCreateError: string;
    wavShared: string;
    wavSaved: string;
    wavExportError: string;
    backupImported: string;
    backupInvalidError: string;
    playbackError: string;
    saveNoteError: string;
    updateFeelingError: string;
    importedFallbackTitle: string;
    durationSecUnit: string;
  };
  guide: {
    heading: string;
    sub: string;
    languageHeading: string;
    languageIntro: string;
    languageGroupAria: string;
    languageAutoLabel: string;
    languageAutoDetected: string;
    targetsHeading: string;
    targetsIntro: string;
    presetsAria: string;
    pitchRange: string;
    pitchFloor: string;
    pitchCeiling: string;
    pitchBandHelp: string;
    sizeGoal: string;
    sizeGoalUnit: string;
    weightCeiling: string;
    weightCeilingUnit: string;
    refTone: string;
    previewTone: string;
    playingTone: string;
    noiseGate: string;
    noiseGateHelp: string;
    calibrateNoiseBtn: string;
    calibrateNoiseWorking: string;
    calibrateNoiseDone: string;
    calibrateNoiseError: string;
    resetTargetsBtn: string;
    resetTargetsDone: string;
    customScriptLabel: string;
    customScriptPlaceholder: string;
    customScriptHelp: string;
    appearanceLabel: string;
    appearanceAria: string;
    lightStock: string;
    darkStock: string;
    comfortHeading: string;
    simpleReadoutsLabel: string;
    simpleReadoutsHelp: string;
    largePromptLabel: string;
    largePromptHelp: string;
    showOnboardingBtn: string;
    showOnboardingDone: string;
    shortcutsHeading: string;
    shortcuts: ShortcutItem[];
    primerHeading: string;
    primer: PrimerItem[];
    faqHeading: string;
    faq: FaqItem[];
    safetyHeading: string;
    safetyP1: string;
    safetyP2: string;
    privacyHeading: string;
    privacyRuntimeKey: string;
    privacyNetworkKey: string;
    privacyNetworkVal: string;
    privacyDspKey: string;
    privacyDspVal: string;
    privacyFontsKey: string;
    privacyFontsVal: string;
    privacyPlayKey: string;
    privacyPlayVal: string;
    privacyLocalDataKey: string;
    privacyLocalDataVal: string;
    platformLabels: Record<'ios' | 'android' | 'web', string>;
  };
  presets: Record<string, PresetTranslation>;
  prompts: Record<string, PromptTranslation>;
  routines: Record<string, RoutineTranslation>;
  exercises: Record<string, ExerciseTranslation>;
}
