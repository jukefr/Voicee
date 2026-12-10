import type { TranslationMessages } from '../types';

export const fr: TranslationMessages = {
  app: {
    documentTitle: 'Voicee : entraînement vocal transféminin',
    skipLink: 'Aller à l’espace de travail',
    brandHomeAria: 'Accueil Voicee',
    primaryNavAria: 'Navigation principale',
    mobileNavAria: 'Navigation mobile',
    switchToLight: 'Passer au papier clair',
    switchToDark: 'Passer au papier sombre',
    languageSelectAria: 'Langue de l’application',
    languageAuto: 'Auto',
    dbError:
      'Le stockage local du navigateur est indisponible. Réessayez ou vérifiez les autorisations de stockage.',
  },
  nav: {
    studio: 'Studio',
    practice: 'Exercices',
    journal: 'Journal',
    guide: 'Guide',
  },
  micErrors: {
    unsupported:
      'La capture micro est indisponible dans ce contexte. Ouvrez Voicee en HTTPS ou dans l’application installée.',
    'web-audio-unsupported': 'Web Audio n’est pas pris en charge sur cet appareil.',
    interrupted:
      'La session audio a été interrompue par le système ou une autre application. Appuyez sur Lancer le micro pour reprendre.',
    'track-ended':
      'L’entrée micro s’est arrêtée (casque débranché ou interrupteur micro coupé). Appuyez sur Lancer le micro pour reconnecter.',
    denied:
      'L’autorisation micro a été refusée. Activez le micro pour Voicee dans les réglages système puis relancez.',
    'not-found':
      'Aucun micro détecté sur cet appareil. Branchez un casque ou vérifiez l’interrupteur micro du système.',
    generic:
      'Impossible de démarrer le micro. Vérifiez qu’une autre application ne l’utilise pas déjà.',
  },
  quadrants: {
    'small-light': {
      label: 'Petit + léger (équilibré)',
      shortTitle: 'Petit + léger',
      shortSub: 'Zone cible',
    },
    'large-light': {
      label: 'Grand + léger (creux)',
      shortTitle: 'Grand + léger',
      shortSub: 'Creux ou soufflé',
    },
    'small-heavy': {
      label: 'Petit + lourd (serré)',
      shortTitle: 'Petit + lourd',
      shortSub: 'Comprimé ou tendu',
    },
    'large-heavy': {
      label: 'Grand + lourd (base)',
      shortTitle: 'Grand + lourd',
      shortSub: 'Voix de poitrine',
    },
  },
  onboarding: {
    title: 'Bienvenue sur Voicee : démarrez en 3 étapes simples',
    subtitle:
      'Tout tourne hors ligne sur votre appareil. Cherchez une voix détendue plutôt que de forcer la hauteur.',
    step1Title: '1. Choisissez un objectif confortable',
    step1Body: 'Sélectionnez un préréglage ci-dessous (modifiable à tout moment dans Guide).',
    step2Title: '2. Visez la zone bleu ciel',
    step2Body:
      'Appuyez sur Lancer le micro et parlez naturellement. Amenez le curseur vers Petit + léger (en haut à droite) sans forcer.',
    step3Title: '3. Privilégiez des séances courtes',
    step3Body:
      '5 à 15 minutes avec de l’eau à portée de main valent mieux que de longues séances. Enregistrez un extrait pour entendre votre vraie voix.',
    goalLabel: 'Objectif de départ',
    startWarmup: 'Échauffement 2 min',
    dismiss: 'Compris, masquer l’aide',
  },
  studio: {
    heading: 'Studio acoustique en direct',
    sub: 'Équilibrez la taille vocale et le poids vocal ensemble plutôt que de monter uniquement la hauteur.',
    analysisModeAria: 'Mode d’analyse',
    modeVoiced: 'Voix parlée',
    modeWhisper: 'Résonance chuchotée',
    activeDrillAria: 'Exercice guidé actif',
    activeDrillTitle: 'Exercice actif : {title}',
    routineProgress: 'Routine : {title} (exercice {step} sur {total})',
    nextRoutineDrill: 'Exercice suivant',
    clearDrill: 'Quitter l’exercice',
    stepCounter: 'Étape {step} sur {total} ({sec} s)',
    prevStepAria: 'Étape précédente',
    nextStepAria: 'Étape suivante',
    stepTimerStart: 'Lancer le rythme',
    stepTimerPause: 'Pause',
    stepTimerReset: 'Réinitialiser',
    strainCheckPrefix: 'Vigilance tension : {text}',
    quickCheckinLabel: 'Suivi rapide après l’exercice',
    logRelaxed: 'Détendue',
    logNeutral: 'Neutre',
    logTension: 'Tension',
    logTenseNotice:
      'Enregistré. Arrêtez l’exercice pour le moment, buvez de l’eau et faites un rire silencieux doux avant de reparler.',
    logRoutineCompleteNotice:
      'Routine terminée ({title}). Les {total} exercices sont finis ; hydratez-vous et reposez votre voix.',
    logSavedNotice: 'Exercice enregistré dans l’historique local.',
    logErrorNotice: 'Impossible d’enregistrer ce suivi localement.',
    audioInterruptedTitle: 'Session audio interrompue',
    micUnavailableTitle: 'Micro indisponible',
    recordingNotSavedTitle: 'Enregistrement non sauvegardé',
    recordingTooShort: 'Enregistrement trop court pour l’analyse. Parlez au moins une seconde.',
    recordingSaveError:
      'Impossible de sauvegarder cet enregistrement localement. Vérifiez l’espace libre.',
    anchorPlaybackErrorTitle: 'Erreur de lecture du repère',
    anchorPlaybackError:
      'Impossible de lire le clip repère. Vérifiez le mode silencieux ou la sortie audio.',
    feelingUpdateError: 'Impossible de mettre à jour le confort de gorge localement.',
    overfullTitle: 'Alerte tension / compression',
    overfullBody:
      'Une petite taille avec un poids lourd peut sembler serrée. Faites une pause, inspirez en rire silencieux et allégez le grain.',
    breathyTitle: 'Fuite d’air excessive détectée',
    breathyBody:
      'Votre voix paraît soufflée plutôt que finement légère. Essayez un doux « mmm » pour retrouver une fermeture nette.',
    openingMic: 'Ouverture du micro…',
    stopMic: 'Arrêter le micro',
    startMic: 'Lancer le micro',
    recordTake: 'Enregistrer',
    stopRecording: 'Arrêter ({sec}s)',
    stopTone: 'Arrêter le son',
    toneLabel: 'Note {note} {hz} Hz',
    toneDownAria: 'Baisser la note repère d’un demi-ton',
    toneUpAria: 'Monter la note repère d’un demi-ton',
    inputLabel: 'Entrée',
    inputLevelAria: 'Niveau d’entrée {db} décibels',
    idle: 'Inactif',
    anchorRegionAria: 'Clip repère épinglé au Studio',
    anchorClipTitle: 'Clip repère : {title}',
    stopAnchor: 'Arrêter le repère',
    playAnchor: 'Écouter le repère',
    unpinAnchorAria: 'Désépingler le repère {title}',
    readoutsHeading: 'Mesures acoustiques en direct',
    explainMetricsShow: 'Que signifient ces mesures ?',
    explainMetricsHide: 'Masquer les explications',
    simpleViewToggle: 'Affichage simple',
    detailedViewToggle: 'Détails techniques',
    pitchLabel: 'Hauteur (F0)',
    sizeLabel: 'Taille vocale (résonance)',
    weightLabel: 'Poids vocal (masse glottique)',
    intonationLabel: 'Amplitude d’intonation',
    pitchExplain:
      'Hauteur de la note musicale. Utile comme repère, mais la résonance et le poids comptent bien davantage.',
    sizeExplain:
      'Clarté et compacité de votre conduit vocal (plus élevé = plus petit et brillant). Façonné par la langue et la gorge.',
    weightExplain:
      'Épaisseur de fermeture des plis vocaux (plus bas = plus léger et fin). Visez la légèreté sans excès de souffle.',
    intonationExplain:
      'Variation mélodique de la voix sur une phrase. De douces vagues sonnent plus naturel qu’un ton plat.',
    unvoiced: 'Non voisé',
    waiting: 'En attente',
    off: 'Éteint',
    belowTarget: 'sous la cible',
    aboveTarget: 'au-dessus de la cible',
    inTargetBand: 'dans la cible',
    pitchPausedWhisper: 'Hauteur en pause (mode chuchoté)',
    targetHzRange: 'Cible {min} à {max}\u00A0Hz',
    targetSizeMin: 'Cible {min}+ sur 100',
    targetWeightMax: 'Cible sous {max} (plus bas = plus léger)',
    intonationFlat: 'Contour plat ; essayez de douces inflexions',
    intonationExpressive: 'Plage conversationnelle expressive',
    intonationWide: 'Large amplitude expressive',
    intonationDefaultMeta: 'Mouvement mélodique sur 6 s',
    centroidMeta: 'centroïde {hz}\u00A0Hz',
    sizeDescSmallBright: 'Petit et brillant',
    sizeDescCompact: 'Compact équilibré',
    sizeDescMid: 'Neutre moyen',
    sizeDescLargeDark: 'Grand et sombre',
    weightDescBreathy: 'Soufflé ou aéré',
    weightDescLight: 'Léger et fin',
    weightDescBalanced: 'Poids équilibré',
    weightDescMedium: 'Moyennement lourd',
    weightDescHeavy: 'Grain lourd',
    coachLabel: 'Repère en direct',
    coachIdle:
      'Appuyez sur Lancer le micro et lisez une phrase ci-dessous, ou écoutez la note repère pour caler votre oreille.',
    coachWaiting:
      'À l’écoute : parlez à un volume détendu. Si rien ne bouge, baissez le seuil de bruit dans Guide.',
    coachInTarget:
      'En plein dans votre zone équilibrée Petit + léger. Ressentez le relâchement de votre gorge et gardez-le en douceur.',
    coachSmallLightClose:
      'Bonne direction : éclairez légèrement la voyelle ou allégez encore un peu le grain pour entrer dans la cible.',
    coachLargeLight:
      'Poids léger, résonance ample : esquissez un léger sourire ou pensez à un « i » brillant pour décaler la taille à droite.',
    coachSmallHeavy:
      'Taille brillante mais poids dense : prenez une inspiration en rire silencieux et allégez le son sans pousser.',
    coachLargeHeavy:
      'Base de poitrine détendue : commencez par alléger le grain (monter), puis éclairez la voyelle (aller à droite).',
    coachWhisperDark:
      'Chuchotement sombre : glissez doucement de « haaa » vers un « hiii » plus petit et brillant.',
    coachWhisperBright:
      'Résonance chuchotée claire et compacte : tenez cette forme deux secondes, relâchez et buvez de l’eau.',
    coachBreathy:
      'Trop d’air s’échappe : faites un doux « mmm » une seconde pour retrouver une fermeture fine et propre.',
    latestTakeAria: 'Dernier enregistrement',
    savedLocally: 'Enregistré localement : {title}',
    throatFeelLabel: 'Gorge',
    throatComfortAria: 'Confort de gorge pour cet enregistrement',
    feelingRelaxed: 'Détendue',
    feelingNeutral: 'Neutre',
    feelingTense: 'Tendue',
    feltTenseAdvice:
      'Tension ressentie : faites une pause, buvez de l’eau et reposez votre gorge avant une autre prise.',
    pinAsAnchor: 'Épingler comme repère',
    pinnedAsAnchor: 'Repère épinglé',
    reviewInJournal: 'Voir dans le Journal',
    discardTake: 'Supprimer',
    discardTakeAria: 'Supprimer {title} du stockage local',
    discardedNotice: '« {title} » supprimée du stockage local.',
    undoDiscard: 'Annuler',
    discardError: 'Impossible de supprimer cette prise du stockage local.',
    takeSummaryWhisperSilent: 'Prise chuchotée, aucun signal au-dessus du seuil',
    takeSummaryWhisper: 'Résonance chuchotée, taille moyenne {size} / 100',
    takeSummaryNoVoice:
      'Aucune voix détectée au-dessus du seuil (vérifiez le micro ou baissez le seuil de bruit)',
    takeSummaryVoiced:
      'Médiane {pitch}\u00A0Hz, taille {size}, poids {weight}, plénitude {fullness}%',
    takeFeedbackBalanced:
      'Bel équilibre : petite résonance et poids léger. Réécoutez-vous pour ancrer la sensation.',
    takeFeedbackHollow:
      'Poids léger, résonance un peu creuse. Essayez de démarrer sur une voyelle brillante comme « si ».',
    takeFeedbackOverfull:
      'Résonance claire mais poids un peu appuyé. Allégez légèrement le grain à la prochaine prise.',
    takeFeedbackBaseline:
      'Prise de base détendue, idéale pour mesurer vos progrès. Essayez un doux « mmm » avant la suite.',
    takeFeedbackWhisper:
      'Extrait chuchoté enregistré. Comparez la brillance entre vos prises dans le Journal.',
    customPromptLabel: 'Votre texte personnalisé',
    customPromptFocus: 'Texte personnel enregistré dans Guide et Réglages',
    prevPromptAria: 'Texte précédent',
    nextPromptAria: 'Texte suivant',
    promptCounter: '{current} / {total}',
    editCustomScript: 'Texte perso',
    saveCustomScript: 'Enregistrer',
    cancelCustomScript: 'Annuler',
    customScriptPlaceholder:
      'Écrivez une phrase du quotidien, comme votre salutation ou votre commande de café.',
    largeTextLabel: 'Grand texte',
    normalTextLabel: 'Texte normal',
    focusPrefix: 'Objectif : {focus}',
  },
  matrix: {
    heading: 'Matrice de plénitude',
    micOff: 'Micro éteint',
    listening: 'En attente de voix',
    whisperSize: 'Taille chuchotée {size} / 100',
    unvoicedSize: 'Taille non voisée {size} / 100',
    inTargetBadge: 'Dans la cible',
    axisLighter: 'Plus léger',
    axisHeavier: 'Plus lourd',
    axisLarge: 'Grande taille (sombre)',
    axisSmall: 'Petite taille (brillant)',
    legendSky: 'Passe 1 : zone cible petit + léger',
    legendPink: 'Passe 2 : zone de tension serrée',
    ariaDefault:
      'Graphique de plénitude vocale comparant la taille vocale de grande à petite au poids vocal de lourd à léger. La zone cible est en haut à droite.',
    ariaWhisper:
      'Jauge de taille chuchotée : taille {size} sur 100. Le poids vocal est en pause en mode chuchoté.',
    ariaVoiced:
      'Graphique de plénitude : taille {size} sur 100, poids {weight} sur 100, actuellement dans {quadrant}.',
  },
  contour: {
    whisperTitle: 'Contour de résonance chuchotée ({sec} s)',
    pitchTitle: 'Contour de hauteur ({sec} s)',
    whisperRange: 'Taille cible {min} à 100',
    pitchRange: 'Cible {min} à {max}\u00A0Hz',
  },
  practice: {
    heading: 'Exercices guidés',
    sub: 'Séances courtes et structurées : échauffement SOVT, poids vocal, taille vocale, plénitude et prosodie.',
    todayNone: '0 min enregistrée aujourd’hui',
    todayUnderMin: 'Moins d’1 min aujourd’hui ({drills})',
    todayMins: '{mins} min aujourd’hui ({drills})',
    drillSingular: '1 exercice',
    drillPlural: '{count} exercices',
    streakDays: 'Série de {days} j',
    weekSessions: '{count} sur 7 jours',
    recommendedBadge: 'Commencer ici',
    restReminderTitle: 'Rappel de repos vocal',
    restBoth:
      'Vous avez pratiqué {mins} minutes et signalé une tension aujourd’hui. Faites une pause, hydratez-vous et reposez votre voix.',
    restTime:
      'Vous avez pratiqué {mins} minutes aujourd’hui. Des blocs de 5 à 15 minutes protègent votre voix ; hydratez-vous avant de reprendre.',
    restTense:
      'Vous avez noté une tension aujourd’hui. Restez sur des exercices SOVT très doux ou reposez votre voix.',
    routinesHeading: 'Routines quotidiennes',
    closeRoutine: 'Fermer la routine',
    chooseRoutineAria: 'Choisir une routine quotidienne guidée',
    routineMeta: '{count} exercices ({mins} min)',
    routineDoneSuffix: ', {done} fait(s)',
    routineOrderAria: 'Ordre des exercices : {title}',
    routineDoneAria: 'Terminé aujourd’hui',
    routineDoneLabel: 'Fait',
    launchRoutineInStudio: 'Lancer dans le Studio',
    filterAria: 'Filtrer les exercices par pilier',
    exerciseListAria: 'Liste des exercices',
    categories: {
      all: 'Tous',
      warmup: 'Échauffement et SOVT',
      weight: 'Poids vocal',
      size: 'Taille vocale',
      fullness: 'Plénitude',
      prosody: 'Prosodie',
      integration: 'Parole quotidienne',
    },
    levels: {
      Foundation: 'Bases',
      Core: 'Cœur',
      Transfer: 'Transfert',
    },
    modeLabel: {
      whisper: 'Mode résonance chuchotée',
      voiced: 'Mode voix parlée',
    },
    paceTimerLabel: 'Minuteur guidé',
    startTimer: 'Démarrer',
    resume: 'Reprendre',
    pause: 'Pause',
    reset: 'Réinitialiser',
    openInStudio: 'Ouvrir dans le Studio',
    stepsAria: 'Étapes de l’exercice',
    jumpStepHint: 'Touchez une étape pour y sauter',
    practiceCue: 'Repère de pratique',
    whyWorks: 'Pourquoi ça marche',
    strainCheck: 'Vigilance tension',
    checkinHeading: 'Comment s’est sentie votre gorge après cet exercice ?',
    relaxed: 'Détendue',
    neutral: 'Neutre',
    feltTension: 'Tension ressentie',
    nextInRoutine: 'Suivant dans la routine',
    loggedTenseNotice:
      'Enregistré. Arrêtez pour le moment, buvez de l’eau et faites un rire silencieux doux avant de reparler.',
    loggedOkNotice: 'Séance enregistrée dans l’historique local.',
    logErrorNotice: 'Impossible de sauvegarder cette séance localement.',
  },
  journal: {
    heading: 'Journal vocal',
    sub: 'Enregistrements privés et suivi acoustique sur l’appareil. L’audio reste dans IndexedDB local et ne quitte jamais votre téléphone.',
    exportBackup: 'Exporter',
    importBackup: 'Importer',
    importAria: 'Importer une sauvegarde JSON Voicee',
    undoRemoved: 'Enregistrement « {title} » supprimé.',
    undoDelete: 'Annuler',
    playbackAria: 'Lecture de l’enregistrement actif',
    playingPrefix: 'Lecture : ',
    readyPrefix: 'Prêt : ',
    selectedFallback: 'Enregistrement sélectionné',
    speedAria: 'Vitesse de lecture',
    loadingAria: 'Chargement du journal vocal',
    loadErrorTitle: 'Impossible de lire les enregistrements locaux',
    retry: 'Réessayer',
    emptyHeading: 'Aucun enregistrement pour l’instant',
    emptyBody:
      'La conduction osseuse rend votre voix plus grave dans votre tête qu’elle ne l’est pour les autres. Enregistrer dix secondes au Studio est le meilleur moyen d’entendre vos vrais progrès.',
    emptyLogsNoteOne: 'Vous avez complété 1 exercice guidé sur cet appareil.',
    emptyLogsNoteMany: 'Vous avez complété {count} exercices guidés sur cet appareil.',
    openStudioToRecord: 'Ouvrir le Studio pour enregistrer',
    progressTitle: 'Aperçu des progrès (première à dernière prise voisée)',
    progressSub: 'Comparaison entre « {first} » et « {latest} » sur {count} prises voisées.',
    progressPitch: 'Évolution hauteur',
    progressSize: 'Évolution taille',
    progressWeight: 'Évolution poids',
    progressFullness: 'Évolution plénitude',
    trendPitch: 'Hauteur médiane au fil des prises',
    trendFullness: 'Équilibre de plénitude au fil des prises',
    trendSize: 'Taille vocale au fil des prises',
    trendWeight: 'Poids vocal au fil des prises',
    trendAria: '{title} sur {count} enregistrements.',
    showMoreTrends: 'Afficher taille et poids',
    hideMoreTrends: 'Masquer taille et poids',
    compareHeading: 'Comparaison A/B côte à côte',
    clearCompare: 'Effacer',
    comparePickOneMore:
      '« {title} » sélectionné. Choisissez un deuxième enregistrement pour comparer l’évolution.',
    earlierTakeA: 'Prise antérieure (A)',
    newerTakeB: 'Prise plus récente (B)',
    measuredShift: 'Écart mesuré (A vers B)',
    playSlot: 'Lire {slot}',
    pauseSlot: 'Pause {slot}',
    pitchField: 'Hauteur : {value}',
    sizeField: 'Taille : {value}',
    weightField: 'Poids : {value}',
    fullnessField: 'Plénitude : {value}',
    sizeWeightField: 'Taille / Poids : {value}',
    higherBrighter: '{delta} (plus haut = plus brillant)',
    lowerLighter: '{delta} (plus bas = plus léger)',
    na: 'N/D',
    naWhisper: 'N/D (chuchoté)',
    naNoSignal: 'N/D (sans signal)',
    whisperTag: 'Chuchoté',
    whisperResonance: 'Résonance chuchotée',
    noVoiceDetected: 'Aucune voix détectée',
    noSignalDetected: 'Aucun signal détecté',
    searchPlaceholder: 'Rechercher titres ou notes…',
    searchAria: 'Rechercher dans les enregistrements',
    filterAll: 'Tous',
    filterVoiced: 'Voisés',
    filterWhisper: 'Chuchotés',
    filterRelaxed: 'Détendus',
    filterPinned: 'Épinglé',
    noFilterMatches: 'Aucun enregistrement ne correspond à ce filtre.',
    clearFilters: 'Réinitialiser les filtres',
    colRecording: 'Enregistrement',
    colDuration: 'Durée',
    colPitch: 'Hauteur médiane',
    colSizeWeight: 'Taille / Poids',
    colFullness: 'Plénitude',
    colActions: 'Actions',
    anchorBadge: 'Clip repère du Studio',
    throatRelaxed: 'Gorge : détendue',
    throatNeutral: 'Gorge : neutre',
    throatTense: 'Gorge : tendue',
    notePrefix: 'Note : {note}',
    editTitleAria: 'Modifier le titre de l’enregistrement',
    editTitlePlaceholder: 'Titre de l’enregistrement',
    editNoteAria: 'Modifier la note de l’enregistrement',
    editNotePlaceholder: 'Début détendu et lumineux',
    saveNote: 'Enregistrer',
    throatFeelLabel: 'Gorge',
    throatComfortForAria: 'Confort de gorge pour {title}',
    editBtn: 'Modifier',
    doneBtn: 'Fini',
    playAria: 'Lire {title}',
    pauseAria: 'Mettre en pause {title}',
    pinAria: 'Épingler {title} comme repère au Studio',
    unpinAria: 'Désépingler {title} comme repère au Studio',
    compareAria: 'Comparer {title}',
    editAria: 'Modifier la note et le confort de {title}',
    closeEditAria: 'Fermer l’éditeur de {title}',
    downloadAria: 'Télécharger le WAV de {title}',
    deleteAria: 'Supprimer {title}',
    eraseHeading: 'Effacer les données locales',
    eraseBody:
      'Tout est conservé uniquement sur cet appareil. Pour repartir à zéro, vous pouvez effacer définitivement tous les enregistrements et journaux.',
    eraseBtn: 'Effacer toutes les données locales',
    eraseConfirmLabel:
      'Tapez {word} pour confirmer la suppression de {takes} enregistrements et {logs} suivis',
    confirmErase: 'Confirmer l’effacement',
    cancel: 'Annuler',
    backupShared:
      'Feuille d’export ouverte pour {takes} prises et {logs} suivis.',
    backupExported: '{takes} prises et {logs} suivis exportés.',
    backupCreateError: 'Impossible de créer le fichier de sauvegarde.',
    wavShared: 'Feuille d’export ouverte pour {filename}.',
    wavSaved: '{filename} enregistré dans vos téléchargements.',
    wavExportError: 'Impossible d’exporter le fichier WAV sur cet appareil.',
    backupImported: '{takes} prises et {logs} suivis importés.',
    backupInvalidError:
      'Fichier illisible. Sélectionnez une sauvegarde JSON exportée par Voicee.',
    playbackError:
      'Impossible de lire cet enregistrement. Vérifiez le mode silencieux ou la sortie audio.',
    saveNoteError: 'Impossible d’enregistrer la note localement.',
    updateFeelingError: 'Impossible de mettre à jour le confort de gorge.',
    importedFallbackTitle: 'Enregistrement importé',
    durationSecUnit: '{sec} s',
  },
  guide: {
    heading: 'Guide et réglages',
    sub: 'Ajustez vos objectifs, choisissez la langue, revoyez les bases vocales et vérifiez le fonctionnement hors ligne.',
    languageHeading: 'Langue',
    languageIntro:
      'Voicee est traduite dans les 12 langues les plus parlées au monde, exercices et textes inclus, 100 % hors ligne.',
    languageGroupAria: 'Choisir la langue de l’application',
    languageAutoLabel: 'Auto (langue de l’appareil)',
    languageAutoDetected: 'Détectée : {lang}',
    targetsHeading: 'Objectifs vocaux personnels',
    targetsIntro:
      'Aucune hauteur unique ne définit une voix féminine. Choisissez une plage confortable pour débuter et ajustez-la progressivement.',
    presetsAria: 'Préréglages d’objectifs',
    pitchRange: '{min} à {max}\u00A0Hz',
    pitchFloor: 'Hauteur cible minimale',
    pitchCeiling: 'Hauteur cible maximale',
    pitchBandHelp: 'Définit la bande cible sur les courbes du Studio.',
    sizeGoal: 'Objectif de taille vocale (brillance)',
    sizeGoalUnit: '{val}+ / 100',
    weightCeiling: 'Plafond de poids vocal (plus bas = plus léger)',
    weightCeilingUnit: 'Sous {val} / 100',
    refTone: 'Note repère de référence',
    previewTone: 'Écouter la note repère',
    playingTone: 'Lecture en cours…',
    noiseGate: 'Seuil de bruit ambiant',
    noiseGateHelp:
      'Montez vers -34 dB dans une pièce bruyante ; baissez vers -58 dB pour les exercices chuchotés.',
    calibrateNoiseBtn: 'Mesurer le bruit ambiant',
    calibrateNoiseWorking: 'Mesure de la pièce…',
    calibrateNoiseDone:
      'Ambiance mesurée à {ambient} dBFS. Seuil réglé à {gate} dBFS.',
    calibrateNoiseError:
      'Impossible d’accéder au micro pour calibrer la pièce. Vérifiez les autorisations.',
    resetTargetsBtn: 'Réinitialiser les objectifs',
    resetTargetsDone: 'Objectifs réinitialisés sur Féminine équilibrée.',
    customScriptLabel: 'Texte personnalisé pour le Studio',
    customScriptPlaceholder:
      'Écrivez une phrase que vous dites souvent, comme votre bonjour ou votre commande.',
    customScriptHelp:
      'Enregistré localement et affiché en premier dans les textes du Studio.',
    appearanceLabel: 'Apparence du papier',
    appearanceAria: 'Thème visuel',
    lightStock: 'Papier coton clair',
    darkStock: 'Papier encre sombre',
    comfortHeading: 'Confort et lisibilité',
    simpleReadoutsLabel: 'Affichage simple au Studio (masquer F1/F2/F3 et H1*-H2*)',
    simpleReadoutsHelp:
      'Activez pour des repères épurés ; désactivez pour voir les formants et la pente harmonique.',
    largePromptLabel: 'Texte de lecture agrandi au Studio',
    largePromptHelp:
      'Plus facile à lire lorsque le téléphone est posé sur un bureau.',
    showOnboardingBtn: 'Réafficher le guide rapide au Studio',
    showOnboardingDone: 'Les conseils de départ s’afficheront dans le Studio.',
    shortcutsHeading: 'Raccourcis clavier bureau (Studio)',
    shortcuts: [
      { key: 'M', action: 'Lancer ou arrêter le micro' },
      { key: 'R', action: 'Démarrer ou arrêter un enregistrement' },
      { key: 'T', action: 'Lire ou arrêter la note repère' },
      { key: '[ / ]', action: 'Texte précédent ou suivant' },
    ],
    primerHeading: 'Science de la féminisation vocale',
    primer: [
      {
        term: 'Taille vocale (résonance et longueur du conduit)',
        body: 'La résonance détermine si le conduit vocal paraît grand ou petit en élevant les formants (F1, F2, F3). Un espace plus compact et une langue légèrement avancée éclairent chaque voyelle sans forcer la hauteur.',
      },
      {
        term: 'Poids vocal (masse des plis vocaux)',
        body: 'Le poids reflète l’épaisseur d’accolement des plis vocaux. Un poids lourd crée un bourdonnement grave ; un poids léger donne une voix souple et claire. Cherchez une fermeture fine, sans souffle excessif.',
      },
      {
        term: 'Plénitude (équilibre taille et poids)',
        body: 'L’oreille perçoit la taille et le poids ensemble. Grand + léger sonne creux. Petit + lourd sonne serré et fatigue la gorge. Petit + léger correspond à une voix féminine naturelle.',
      },
      {
        term: 'Hauteur et prosodie',
        body: 'La hauteur soutient le reste sans suffire seule. Une voix détendue à 175 Hz avec petite taille, poids léger et mélodie vivante sonne bien plus naturelle qu’une voix tendue et monotone à 230 Hz.',
      },
    ],
    faqHeading: 'Questions fréquentes',
    faq: [
      {
        question: 'Pourquoi ma voix sonne-t-elle si différemment en enregistrement ?',
        answer:
          'Dans votre tête, les vibrations graves passent par les os du crâne (conduction osseuse), rendant votre voix plus sombre pour vous que pour les autres. Les courts extraits du Studio révèlent votre vrai timbre.',
      },
      {
        question: 'Faut-il une voix très aiguë pour sonner féminine ?',
        answer:
          'Non. Beaucoup de voix féminines naturelles se situent entre 165 et 195 Hz. La perception dépend surtout d’une taille compacte et d’un poids léger.',
      },
      {
        question: 'Ma gorge semble fatiguée ou serrée, que faire ?',
        answer:
          'Arrêtez immédiatement les exercices actifs, buvez de l’eau et faites quelques secondes de rire silencieux ou de trilles labiaux doux. L’entraînement ne doit jamais faire mal.',
      },
      {
        question: 'Mon micro ne fonctionne pas sur iPhone ou GrapheneOS',
        answer:
          'Vérifiez que Voicee est ouverte en HTTPS (ou comme app installée), que le micro est autorisé dans les réglages et que l’interrupteur micro de GrapheneOS est activé.',
      },
    ],
    safetyHeading: 'Sécurité vocale et repos',
    safetyP1:
      'Pratiquez par séances courtes de cinq à quinze minutes plutôt que par marathons. Gardez de l’eau à portée, échauffez-vous avec des trilles labiaux ou une paille et arrêtez dès la moindre gêne, picotement ou enrouement persistant.',
    safetyP2:
      'En cas d’inconfort durable, reposez votre voix et consultez un·e orthophoniste spécialisé·e en accompagnement vocal trans.',
    privacyHeading: 'Confidentialité hors ligne et plateforme',
    privacyRuntimeKey: 'Plateforme',
    privacyNetworkKey: 'Activité réseau',
    privacyNetworkVal: 'Zéro requête, 100 % hors ligne',
    privacyDspKey: 'Moteur DSP',
    privacyDspVal: 'JavaScript pur (sans WASM, sûr sans JIT)',
    privacyFontsKey: 'Polices et ressources',
    privacyFontsVal: 'Intégrées localement (aucun CDN externe)',
    privacyPlayKey: 'Google Play Services',
    privacyPlayVal: 'Non requis (natif GrapheneOS)',
    privacyLocalDataKey: 'Données locales sur l’appareil',
    privacyLocalDataVal: '{takes} enregistrements, {logs} suivis',
    platformLabels: {
      ios: 'iOS',
      android: 'Android / GrapheneOS',
      web: 'Web / PWA',
    },
  },
  presets: {
    'balanced-fem': {
      label: 'Féminine équilibrée',
      description: 'Plage médium-haute confortable avec taille claire et poids léger.',
    },
    'warm-contralto': {
      label: 'Contralto chaleureuse',
      description: 'Plage féminine plus grave reposant surtout sur petite taille et poids léger.',
    },
    'bright-fem': {
      label: 'Brillante et haute',
      description: 'Registre féminin plus élevé avec résonance orale claire et poids aérien.',
    },
    androgynous: {
      label: 'Androgyne',
      description: 'Plage neutre avec brillance modérée et poids équilibré.',
    },
  },
  prompts: {
    'rainbow-1': {
      label: 'Passage de l’arc-en-ciel (début)',
      focus: 'Test clinique de parole continue',
      text: 'Lorsque la lumière du soleil frappe les gouttes de pluie dans l’air, elles agissent comme un prisme et forment un arc-en-ciel. L’arc-en-ciel divise la lumière blanche en de nombreuses belles couleurs.',
    },
    'rainbow-2': {
      label: 'Passage de l’arc-en-ciel (suite)',
      focus: 'Résonance stable sur toutes les voyelles',
      text: 'Ces couleurs dessinent une grande arche arrondie très haut dans le ciel, dont les extrémités disparaissent au-delà de l’horizon. Selon la légende, un chaudron d’or repose tout au bout.',
    },
    'bright-anchors': {
      label: 'Phrase repère aux voyelles claires',
      focus: 'Garder une petite taille sur les voyelles antérieures',
      text: 'Ici, la brise légère rafraîchit l’été. Dis-moi si le thé vert infuse encore dans la cuisine.',
    },
    'dark-vowel-bridge': {
      label: 'Équilibre sur voyelles sombres',
      focus: 'Maintenir une taille compacte sur a, o, ou',
      text: 'Paule a apporté une soupe chaude d’automne dans le salon, puis s’est arrêtée près de la grande fenêtre pour regarder tomber la neige.',
    },
    'prosody-everyday': {
      label: 'Intonation conversationnelle',
      focus: 'Accentuation par la hauteur et fluidité',
      text: 'Franchement, je pensais que la librairie fermait à six heures, alors je suis arrivée tôt et j’ai pris un café au coin de la rue.',
    },
    'phone-greeting': {
      label: 'Démarrage téléphonique à froid',
      focus: 'Attaque nette dès le premier mot',
      text: 'Bonjour, merci de prendre mon appel. Je souhaitais décaler mon rendez-vous de jeudi à la semaine prochaine si vous avez une disponibilité.',
    },
  },
  routines: {
    'daily-balanced': {
      title: 'Parcours quotidien équilibré',
      focus: 'Échauffement, poids, taille, plénitude et parole quotidienne',
    },
    'quick-reset': {
      title: 'Réinitialisation rapide de résonance',
      focus: 'Relâchement express de la gorge, petite taille et phrase repère',
    },
    'connected-prosody': {
      title: 'Parole continue et prosodie',
      focus: 'Préparation SOVT, volume naturel, voyelles, accentuation et lecture',
    },
  },
  exercises: {
    'sovt-lip-trill': {
      title: 'Glissés en trille labial',
      goal: 'Échauffer les plis vocaux avec un souffle régulier et très peu de pression avant de pratiquer.',
      science:
        'Les exercices à conduit vocal semi-occlus (SOVT) créent une douce contre-pression acoustique qui régularise la vibration sans serrer la gorge.',
      watchFor:
        'Si le trille s’arrête, posez délicatement un doigt près de chaque joue pour détendre les lèvres au lieu de forcer.',
      samplePrompt: 'Brrrrr glissé en douceur d’une note confortable vers cinq demi-tons plus haut, puis retour.',
      steps: [
        'Prenez une inspiration basse et détendue, épaules souples et mâchoire relâchée.',
        'Soufflez doucement entre les lèvres fermées pour produire un « brrrr » régulier sur une note confortable.',
        'Glissez lentement cinq demi-tons vers le haut puis redescendez à volume léger.',
        'Reposez-vous dix secondes, buvez de l’eau et sentez l’ouverture de votre gorge.',
      ],
    },
    'sovt-straw-hum': {
      title: 'Bourdonnements à la paille',
      goal: 'Équilibrer la pression d’air et soulager la fatigue entre des exercices plus exigeants.',
      science:
        'Fredonner dans une fine paille (ou les lèvres pincées en « ou ») égalise la pression sur les plis vocaux et facilite une vibration fine.',
      watchFor:
        'Faites passer tout l’air par la paille ou les lèvres, sans fuite par le nez. Arrêtez si vous avez la tête qui tourne.',
      samplePrompt: 'Fredonnez doucement dans une paille ou un tout petit « ou », en dessinant de lentes collines.',
      steps: [
        'Placez doucement les lèvres autour d’une paille (ou formez une minuscule ouverture « ou »).',
        'Fredonnez doucement sur une hauteur médiane confortable sans pousser le volume.',
        'Tracez de lentes vagues mélodiques dans votre zone cible.',
        'Retirez la paille et dites « un, deux, trois » avec le même souffle facile.',
      ],
    },
    'yawn-sigh-fvf': {
      title: 'Rire silencieux et soupir bâillé',
      goal: 'Écarter les fausses cordes vocales et relâcher la constriction de la gorge.',
      science:
        'Des fausses cordes serrées ajoutent dureté et fatigue. Un rire amusé silencieux élargit l’espace au-dessus des plis vocaux pour un son net.',
      watchFor:
        'Ne forcez jamais un étirement douloureux. Restez doux, comme au tout début d’un bâillement discret.',
      samplePrompt: 'Inspiration en rire silencieux ouvert, puis soupir léger « haaah » du haut vers le milieu.',
      steps: [
        'Imaginez une blague discrète : laissez la gorge s’ouvrir doucement sur une inspiration silencieuse.',
        'Expirez un « haaah » très doux presque chuchoté en gardant cette ouverture.',
        'Ajoutez une voix très légère au soupir en descendant doucement depuis votre hauteur cible.',
        'Vérifiez que mâchoire, base de langue et cou restent parfaitement souples.',
      ],
    },
    'weight-thick-thin': {
      title: 'Glissé d’épais à fin',
      goal: 'Isoler la masse vocale en allégeant le grain à mesure que la hauteur monte.',
      science:
        'Le poids vocal reflète l’épaisseur du contact des plis. Alléger en montant entraîne une vibration fine sans casser en fausset soufflé.',
      watchFor:
        'Surveillez le Poids et l’alerte de souffle au Studio : visez Léger sans basculer dans un pur chuchotement.',
      samplePrompt: 'Tenez un « ah » grave et dense, puis glissez vers votre cible en allégeant le grain.',
      steps: [
        'Prononcez un court « ah » grave et confortable avec un grain plein et lourd.',
        'Glissez vers votre hauteur cible en rendant volontairement le son plus fin et léger.',
        'Maintenez cette légèreté trois secondes en haut sans laisser fuir trop d’air.',
        'Dites ensuite « bonjour, comment ça va » en démarrant directement sur cette attaque légère.',
      ],
    },
    'weight-volume-decouple': {
      title: 'Dissocier volume et poids léger',
      goal: 'Séparer le poids vocal du volume pour rester légère à niveau conversationnel.',
      science:
        'On confond souvent légèreté et voix basse. Une vraie clarté associe fermeture fine et résonance projetée à volume normal.',
      watchFor: 'Gardez le larynx et la gorge détendus en montant au volume normal d’une pièce.',
      samplePrompt: 'Comptez « un, deux, trois, quatre, cinq » bas et lourd d’abord, puis volume normal et léger.',
      steps: [
        'Comptez de 1 à 5 à voix basse, mais en gardant volontairement un grain grave et lourd.',
        'Comptez ensuite de 1 à 5 plus clairement et plus finement à un volume normal.',
        'Alternez une phrase lourde et une phrase légère pour affiner votre oreille.',
      ],
    },
    'weight-fry-onset': {
      title: 'Attaques fines en douceur',
      goal: 'Démarrer les phrases proprement avec une fermeture légère plutôt qu’un coup de glotte ou un souffle.',
      science:
        'Un coup de glotte dur tire vers le poids lourd, tandis qu’un excès d’air fatigue. Une attaque équilibrée installe tout de suite la vibration fine.',
      watchFor: 'Si les mots commencent par un clic sec dans la gorge, adoucissez le début avec un petit « m ».',
      samplePrompt: 'Mmm-ici, mmm-aimable, mmm-encore un matin clair et léger.',
      steps: [
        'Fredonnez un « mmm » léger dans votre bande cible.',
        'Ouvrez doucement de « mmm » vers « mi, mé, ma, mo » sans retomber dans le poids lourd.',
        'Retirez le fredonnement et dites « ici, aimable, encore un matin » avec la même attaque douce.',
      ],
    },
    'size-whisper-siren': {
      title: 'Sirène chuchotée (ha vers hi)',
      goal: 'Entendre et piloter la taille du conduit vocal directement sans interférence de la hauteur.',
      science:
        'Chuchoter supprime la hauteur (F0) et laisse la résonance pure du conduit vocal. Passer de « ha » sombre à « hi » clair réduit l’espace acoustique.',
      watchFor:
        'Utilisez le Studio en mode Chuchoté. Gardez un souffle très doux pour ne pas dessécher la gorge ; buvez de l’eau ensuite.',
      samplePrompt: 'Chuchotez doucement : « haaaa » (grand, sombre) glissant vers « hiiii » (petit, brillant).',
      steps: [
        'Passez le Studio en mode Résonance chuchotée pour suivre la brillance non voisée.',
        'Chuchotez un « haaaa » sombre et détendu et observez le curseur de Taille à gauche.',
        'Éclaircissez progressivement vers « hiiii » en réduisant l’espace jusqu’à déplacer la Taille à droite.',
        'Tenez cette forme deux secondes, reposez-vous et répétez calmement trois fois.',
      ],
    },
    'size-big-small-dog': {
      title: 'Halètement gros chien / petit chien',
      goal: 'Sentir le raccourcissement du conduit vocal sans effort grâce à deux images simples.',
      science:
        'Le halètement non voisé contourne les réflexes habituels de parole. Passer d’un gros chien creux à un petit chiot clair relève la résonance naturellement.',
      watchFor: 'Gardez des séquences courtes (3 à 4 secondes) pour éviter d’hyperventiler ou d’assécher la gorge.',
      samplePrompt: 'Halètement silencieux : trois souffles lents de gros chien, puis trois légers de petit chien.',
      steps: [
        'Haletez doucement trois secondes comme un grand chien (son grave et creux).',
        'Passez aussitôt à un minuscule halètement clair de petit chien pendant trois secondes.',
        'Faites une pause et avalez doucement ; sentez combien cette petite résonance demande peu d’effort.',
        'Depuis cette posture compacte, dites doucement un « salut » léger.',
      ],
    },
    'size-vowel-scaling': {
      title: 'Échelle de voyelles claires (i vers a)',
      goal: 'Conserver une taille brillante même sur les voyelles plus sombres comme « a » et « ou ».',
      science:
        'La voyelle antérieure /i/ élève naturellement F2. Enchaîner /i/ vers /e/, /a/ et /o/ apprend à garder un espace compact sur tous les sons.',
      watchFor:
        'Observez la Taille en passant de « i » à « a » : si elle glisse à gauche, gardez la langue légèrement plus haute et avancée.',
      samplePrompt: 'Si, sé, sa, so, sou, en gardant la clarté de « si » dans chaque voyelle.',
      steps: [
        'Dites un « si » léger et clair et repérez la position du curseur de Taille.',
        'Reliez « si » en douceur vers « sé » et « sa » sur un même souffle sans assombrir le timbre.',
        'Dites maintenant « pile, pelle, pâle, pôle, poule » en gardant la Taille dans le quadrant haut droit.',
      ],
    },
    'fullness-four-quadrants': {
      title: 'Tour des quatre quadrants',
      goal: 'Former votre oreille à la plénitude équilibrée en explorant les quatre quadrants.',
      science:
        'La perception repose sur l’accord entre taille et poids. Tester Grand+Léger (creux) et Petit+Lourd (serré) permet de se recentrer aussitôt dans Petit+Léger.',
      watchFor:
        'Ne restez qu’un instant dans Petit+Lourd afin d’entendre la compression sans fatiguer la gorge.',
      samplePrompt: 'Lisez « Le soleil se lève sur la baie calme » une fois dans chaque quadrant.',
      steps: [
        'Bas gauche (Grand + lourd) : lisez la phrase dans une voix grave détendue.',
        'Haut gauche (Grand + léger) : gardez la gorge ample, mais rendez le poids très fin et creux.',
        'Bas droite (Petit + lourd) : éclairez brièvement avec un grain plus lourd pour reconnaître la tension.',
        'Haut droite (Petit + léger) : retirez le poids tout en gardant la petite taille jusqu’à l’équilibre naturel.',
      ],
    },
    'fullness-anchor-phrases': {
      title: 'Phrases repères de résonance',
      goal: 'Verrouiller rapidement Petit + léger grâce à des mots riches en voyelles claires.',
      science:
        'Commencer sur des syllabes à F2 élevé (« si », « thé », « brise ») prépositionne la langue et le larynx avant les voyelles neutres.',
      watchFor:
        'Réécoutez une prise juste après : votre oreille interne entend votre voix plus grave qu’elle n’est.',
      samplePrompt: 'Si, thé, brise légère. Ici l’été reste vif et clair.',
      steps: [
        'Écoutez une fois votre note repère pour guider votre oreille.',
        'Prononcez « si, thé, brise légère » de façon fine et lumineuse.',
        'Enchaînez sur « Ici l’été reste vif et clair » et enregistrez une prise.',
        'Réécoutez votre prise et comparez avec votre ressenti interne.',
      ],
    },
    'prosody-pitch-emphasis': {
      title: 'Accentuation par la hauteur',
      goal: 'Mettre un mot en valeur par une douce montée mélodique plutôt qu’un volume plus lourd.',
      science:
        'La prosodie féminine accentue souvent par de souples courbes de hauteur (+2 à +4 demi-tons) et des voyelles légèrement allongées plutôt que par la force.',
      watchFor:
        'Surveillez l’Amplitude d’intonation au Studio : visez 4 à 8 demi-tons sur la phrase en gardant un poids léger.',
      samplePrompt:
        'Je n’ai pas dit qu’elle avait pris mon manteau. (Déplacez la légère montée de hauteur à chaque essai.)',
      steps: [
        'Lisez la phrase en élevant légèrement la hauteur sur « elle » à volume égal.',
        'Recommencez en élevant doucement la hauteur sur « pris » sans ajouter de poids.',
        'Recommencez sur « mon » et terminez la phrase en douceur.',
        'Enregistrez un passage et vérifiez les courbes souples sur le graphique.',
      ],
    },
    'integration-rainbow': {
      title: 'Lecture du Passage de l’arc-en-ciel',
      goal: 'Tenir taille équilibrée, poids léger et mélodie naturelle sur un paragraphe complet.',
      science:
        'Ce texte phonétiquement varié sert de repère clinique pour suivre l’évolution de votre parole continue au fil des semaines.',
      watchFor: 'Respirez naturellement aux virgules ; manquer d’air alourdit la fin des phrases.',
      samplePrompt:
        'Lorsque la lumière du soleil frappe les gouttes de pluie dans l’air, elles agissent comme un prisme et forment un arc-en-ciel. L’arc-en-ciel divise la lumière blanche en de nombreuses belles couleurs.',
      steps: [
        'Faites deux inspirations en rire silencieux et un mot repère clair (« si »).',
        'Appuyez sur Enregistrer au Studio et lisez à un rythme calme et naturel.',
        'Arrêtez, réécoutez et notez le confort de votre gorge.',
        'Comparez votre prise avec un enregistrement plus ancien dans le Journal.',
      ],
    },
    'integration-daily-scripts': {
      title: 'Scripts du quotidien (téléphone et café)',
      goal: 'Développer un démarrage à froid immédiat sur les trois premières secondes d’un échange réel.',
      science:
        'Le téléphone retire les repères visuels et teste le réflexe d’attaque. S’entraîner sur de courtes phrases réelles ancre l’automatisme.',
      watchFor: 'Commencez chaque phrase après dix secondes de silence complet pour pratiquer le démarrage à froid.',
      samplePrompt:
        'Bonjour, je pourrais avoir un latte glacé à l’avoine à emporter, s’il vous plaît ? Merci beaucoup, bonne journée.',
      steps: [
        'Restez en silence dix secondes, mâchoire et épaules relâchées.',
        'Démarrez à froid : « Bonjour, je pourrais avoir un latte glacé à l’avoine à emporter ? »',
        'Pause de dix secondes, puis phrase téléphone : « Allô, bonjour, j’appelle pour confirmer mon rendez-vous. »',
        'Enregistrez votre ouverture favorite et vérifiez que le tout premier mot est clair et léger.',
      ],
    },
  },
};
