import type { TranslationMessages } from '../types';

export const es: TranslationMessages = {
  app: {
    documentTitle: 'Voicee: entrenamiento vocal transfemenino',
    skipLink: 'Ir al espacio de trabajo',
    brandHomeAria: 'Inicio de Voicee',
    primaryNavAria: 'Navegación principal',
    mobileNavAria: 'Navegación móvil',
    switchToLight: 'Cambiar a papel claro',
    switchToDark: 'Cambiar a papel oscuro',
    languageSelectAria: 'Idioma de la aplicación',
    languageAuto: 'Auto',
    dbError:
      'El almacenamiento local del navegador no está disponible ahora. Reintenta o revisa los permisos de almacenamiento.',
  },
  nav: {
    studio: 'Estudio',
    practice: 'Práctica',
    journal: 'Diario',
    guide: 'Guía',
  },
  micErrors: {
    unsupported:
      'La captura de micrófono no está disponible en este navegador. Abre Voicee por HTTPS o en la app instalada.',
    'web-audio-unsupported': 'Este dispositivo no admite Web Audio.',
    interrupted:
      'La sesión de audio fue interrumpida por el sistema u otra app. Pulsa Iniciar micro para reanudar.',
    'track-ended':
      'La entrada del micrófono se detuvo (auriculares desconectados o interruptor del micrófono apagado). Pulsa Iniciar micro para reconectar.',
    denied:
      'Se denegó el permiso del micrófono. Activa el micrófono para Voicee en los ajustes del sistema y vuelve a pulsar Iniciar micro.',
    'not-found':
      'No se detectó ningún micrófono en este dispositivo. Conecta unos auriculares o revisa el interruptor de micrófono.',
    generic:
      'No se pudo iniciar el micrófono. Comprueba que otra aplicación no lo esté usando.',
  },
  quadrants: {
    'small-light': {
      label: 'Pequeño + ligero (equilibrado)',
      shortTitle: 'Pequeño + ligero',
      shortSub: 'Zona objetivo',
    },
    'large-light': {
      label: 'Grande + ligero (hueco)',
      shortTitle: 'Grande + ligero',
      shortSub: 'Hueco o airoso',
    },
    'small-heavy': {
      label: 'Pequeño + pesado (comprimido)',
      shortTitle: 'Pequeño + pesado',
      shortSub: 'Tenso o apretado',
    },
    'large-heavy': {
      label: 'Grande + pesado (base)',
      shortTitle: 'Grande + pesado',
      shortSub: 'Base de pecho',
    },
  },
  onboarding: {
    title: 'Te damos la bienvenida a Voicee: empieza en 3 pasos sencillos',
    subtitle:
      'Todo funciona sin conexión en tu dispositivo. Busca un sonido cómodo y relajado en lugar de forzar un tono agudo.',
    step1Title: '1. Elige una meta cómoda',
    step1Body: 'Selecciona un perfil abajo (puedes ajustarlo en cualquier momento en Guía).',
    step2Title: '2. Apunta al recuadro azul celeste',
    step2Body:
      'Pulsa Iniciar micro y habla con naturalidad. Lleva el cursor hacia Pequeño + ligero (arriba a la derecha) sin forzar.',
    step3Title: '3. Haz sesiones cortas',
    step3Body:
      'De 5 a 15 minutos con agua cerca funcionan mejor que sesiones largas. Graba una toma breve para oír tu voz real.',
    goalLabel: 'Perfil inicial de objetivos',
    startWarmup: 'Calentamiento de 2 min',
    dismiss: 'Entendido, ocultar consejos',
  },
  studio: {
    heading: 'Estudio acústico en vivo',
    sub: 'Equilibra tamaño vocal y peso vocal juntos en lugar de subir solo el tono.',
    analysisModeAria: 'Modo de análisis',
    modeVoiced: 'Voz hablada',
    modeWhisper: 'Resonancia en susurro',
    activeDrillAria: 'Ejercicio guiado activo',
    activeDrillTitle: 'Ejercicio activo: {title}',
    routineProgress: 'Rutina: {title} (ejercicio {step} de {total})',
    nextRoutineDrill: 'Siguiente ejercicio',
    clearDrill: 'Quitar ejercicio',
    stepCounter: 'Paso {step} de {total} ({sec} s)',
    prevStepAria: 'Paso anterior del ejercicio',
    nextStepAria: 'Siguiente paso del ejercicio',
    stepTimerStart: 'Iniciar ritmo',
    stepTimerPause: 'Pausar ritmo',
    stepTimerReset: 'Reiniciar ritmo',
    strainCheckPrefix: 'Control de tensión: {text}',
    quickCheckinLabel: 'Registro rápido al terminar',
    logRelaxed: 'Relajada',
    logNeutral: 'Neutra',
    logTension: 'Con tensión',
    logTenseNotice:
      'Registrado. Haz una pausa ahora, bebe agua y realiza una respiración suave de risa silenciosa antes de volver a hablar.',
    logRoutineCompleteNotice:
      'Rutina completada ({title}). Terminaste los {total} ejercicios; hidrátate y descansa la voz.',
    logSavedNotice: 'Ejercicio guardado en el historial local.',
    logErrorNotice: 'No se pudo guardar este registro en el almacenamiento local.',
    audioInterruptedTitle: 'Sesión de audio interrumpida',
    micUnavailableTitle: 'Micrófono no disponible',
    recordingNotSavedTitle: 'Grabación no guardada',
    recordingTooShort: 'La grabación fue demasiado corta para analizarla. Habla al menos un segundo.',
    recordingSaveError:
      'No se pudo guardar la grabación en el almacenamiento local. Comprueba el espacio disponible.',
    anchorPlaybackErrorTitle: 'Error al reproducir referencia',
    anchorPlaybackError:
      'No se pudo reproducir el clip de referencia. Revisa el interruptor de silencio o la salida de audio.',
    feelingUpdateError: 'No se pudo actualizar la sensación de garganta en el almacenamiento local.',
    overfullTitle: 'Aviso de voz comprimida',
    overfullBody:
      'Un tamaño pequeño con peso pesado puede sentirse apretado. Haz una pausa, inhala con una risa silenciosa y suaviza el zumbido.',
    breathyTitle: 'Demasiado escape de aire',
    breathyBody:
      'Tu voz suena muy airosa en lugar de ligera y limpia. Prueba un suave «mmm» para reconectar un cierre limpio.',
    openingMic: 'Abriendo micro…',
    stopMic: 'Detener micro',
    startMic: 'Iniciar micro',
    recordTake: 'Grabar toma',
    stopRecording: 'Detener ({sec}s)',
    stopTone: 'Detener tono',
    toneLabel: 'Tono {note} {hz} Hz',
    toneDownAria: 'Bajar tono de referencia un semitono',
    toneUpAria: 'Subir tono de referencia un semitono',
    inputLabel: 'Entrada',
    inputLevelAria: 'Nivel de entrada {db} decibelios',
    idle: 'En espera',
    anchorRegionAria: 'Clip de referencia fijado en Estudio',
    anchorClipTitle: 'Clip de referencia: {title}',
    stopAnchor: 'Detener referencia',
    playAnchor: 'Oír referencia',
    unpinAnchorAria: 'Desfijar referencia {title}',
    readoutsHeading: 'Mediciones acústicas en vivo',
    explainMetricsShow: '¿Qué significa esto?',
    explainMetricsHide: 'Ocultar explicaciones',
    simpleViewToggle: 'Vista sencilla',
    detailedViewToggle: 'Detalles técnicos',
    pitchLabel: 'Tono (F0)',
    sizeLabel: 'Tamaño vocal (resonancia)',
    weightLabel: 'Peso vocal (masa glótica)',
    intonationLabel: 'Rango de entonación',
    pitchExplain:
      'Qué tan aguda o grave es la nota musical. Sirve de guía, pero la resonancia y el peso influyen mucho más.',
    sizeExplain:
      'Qué tan brillante y compacto suena tu tracto vocal (más alto = más pequeño y brillante). Depende de la lengua y la garganta.',
    weightExplain:
      'Qué tan denso o pesado es el cierre de tus cuerdas vocales (más bajo = más ligero y suave). Busca ligereza sin soplo excesivo.',
    intonationExplain:
      'Cuánto sube y baja tu tono al hablar. Ondas melódicas suaves suenan más naturales que una línea plana.',
    unvoiced: 'Sin voz',
    waiting: 'Esperando',
    off: 'Apagado',
    belowTarget: 'bajo la meta',
    aboveTarget: 'sobre la meta',
    inTargetBand: 'en la banda meta',
    pitchPausedWhisper: 'Tono en pausa para susurro',
    targetHzRange: 'Meta: {min} a {max}\u00A0Hz',
    targetSizeMin: 'Meta: {min}+ de 100',
    targetWeightMax: 'Meta: menos de {max} (más bajo = más ligero)',
    intonationFlat: 'Contorno plano; prueba ondas suaves de tono',
    intonationExpressive: 'Rango conversacional expresivo',
    intonationWide: 'Recorrido muy expresivo',
    intonationDefaultMeta: 'Movimiento del tono en los últimos 6 s',
    centroidMeta: 'centroide {hz}\u00A0Hz',
    sizeDescSmallBright: 'Pequeño y brillante',
    sizeDescCompact: 'Compacto equilibrado',
    sizeDescMid: 'Neutro medio',
    sizeDescLargeDark: 'Grande y oscuro',
    weightDescBreathy: 'Airoso o soplado',
    weightDescLight: 'Ligero y fino',
    weightDescBalanced: 'Peso equilibrado',
    weightDescMedium: 'Medio pesado',
    weightDescHeavy: 'Zumbido pesado',
    coachLabel: 'Guía en vivo',
    coachIdle:
      'Pulsa Iniciar micro y lee una frase abajo, o reproduce primero el tono guía para orientar el oído.',
    coachWaiting:
      'Escuchando: habla a un volumen conversacional relajado. Si no detecta voz, baja la puerta de ruido en Guía.',
    coachInTarget:
      'Justo en tu zona equilibrada Pequeño + ligero. Nota qué relajada se siente tu garganta y mantenlo con suavidad.',
    coachSmallLightClose:
      'Buen equilibrio: aclara un poco la vocal o suaviza ligeramente el peso para entrar en tu recuadro meta.',
    coachLargeLight:
      'Peso ligero con resonancia amplia: piensa en una leve sonrisa o una «i» brillante para mover el tamaño a la derecha.',
    coachSmallHeavy:
      'Tamaño brillante con peso denso: inhala en risa silenciosa y aligera el sonido sin empujarlo.',
    coachLargeHeavy:
      'Base relajada de pecho: primero aligera el zumbido (sube en el gráfico) y luego aclara el espacio vocal (a la derecha).',
    coachWhisperDark:
      'Susurro oscuro: desliza con suavidad de «jaaa» hacia una «jiii» más pequeña y brillante.',
    coachWhisperBright:
      'Resonancia en susurro brillante y compacta: sostén esa forma dos segundos, descansa y bebe agua.',
    coachBreathy:
      'Se escapa demasiado aire: prueba un suave «mmm» un segundo para recuperar un cierre limpio y ligero.',
    latestTakeAria: 'Última toma grabada',
    savedLocally: 'Guardada localmente: {title}',
    throatFeelLabel: 'Garganta',
    throatComfortAria: 'Comodidad de garganta en esta grabación',
    feelingRelaxed: 'Relajada',
    feelingNeutral: 'Neutra',
    feelingTense: 'Tensa',
    feltTenseAdvice:
      'Notaste tensión: haz una pausa, bebe agua y descansa la garganta antes de grabar otra toma.',
    pinAsAnchor: 'Fijar como referencia',
    pinnedAsAnchor: 'Referencia fijada',
    reviewInJournal: 'Ver en Diario',
    discardTake: 'Descartar',
    discardTakeAria: 'Descartar {title} del almacenamiento local',
    discardedNotice: 'Se descartó «{title}» del almacenamiento local.',
    undoDiscard: 'Deshacer',
    discardError: 'No se pudo eliminar esta toma del almacenamiento local.',
    takeSummaryWhisperSilent: 'Toma en susurro, no se detectó señal por encima del umbral',
    takeSummaryWhisper: 'Resonancia en susurro, tamaño medio {size} / 100',
    takeSummaryNoVoice:
      'No se detectó voz sobre la puerta de ruido (revisa el micrófono o baja el umbral)',
    takeSummaryVoiced:
      'Mediana {pitch}\u00A0Hz, tamaño {size}, peso {weight}, plenitud {fullness}%',
    takeFeedbackBalanced:
      'Buen equilibrio: resonancia pequeña con peso ligero. Escúchate para memorizar la sensación.',
    takeFeedbackHollow:
      'Peso ligero, resonancia algo hueca. En la próxima toma, empieza con una vocal brillante como «sí».',
    takeFeedbackOverfull:
      'Resonancia brillante con algo de peso extra. En la próxima toma, suaviza el zumbido para evitar fatiga.',
    takeFeedbackBaseline:
      'Toma base relajada, ideal para medir tu avance. Prueba un suave «mmm» ligero antes de la siguiente.',
    takeFeedbackWhisper:
      'Clip de resonancia en susurro guardado. Compara el brillo entre tomas en el Diario.',
    customPromptLabel: 'Tu texto personalizado',
    customPromptFocus: 'Texto personal guardado en Guía y Ajustes',
    prevPromptAria: 'Texto anterior',
    nextPromptAria: 'Texto siguiente',
    promptCounter: '{current} / {total}',
    editCustomScript: 'Texto propio',
    saveCustomScript: 'Guardar texto',
    cancelCustomScript: 'Cancelar',
    customScriptPlaceholder:
      'Escribe una frase que uses a menudo, como tu saludo, tu pedido de café o tu nombre.',
    largeTextLabel: 'Texto grande',
    normalTextLabel: 'Texto normal',
    focusPrefix: 'Enfoque: {focus}',
  },
  matrix: {
    heading: 'Matriz de plenitud',
    micOff: 'Micrófono apagado',
    listening: 'Escuchando voz',
    whisperSize: 'Tamaño en susurro {size} / 100',
    unvoicedSize: 'Tamaño sin voz {size} / 100',
    inTargetBadge: 'En meta',
    axisLighter: 'Más ligero',
    axisHeavier: 'Más pesado',
    axisLarge: 'Grande (oscuro)',
    axisSmall: 'Pequeño (brillante)',
    legendSky: 'Placa 1: zona objetivo pequeño + ligero',
    legendPink: 'Placa 2: zona de tensión comprimida',
    ariaDefault:
      'Gráfico de plenitud vocal que compara tamaño vocal de grande a pequeño frente a peso vocal de pesado a ligero. La zona meta está arriba a la derecha.',
    ariaWhisper:
      'Medidor de tamaño en susurro: tamaño {size} de 100. El peso vocal está en pausa durante ejercicios de susurro.',
    ariaVoiced:
      'Gráfico de plenitud vocal: tamaño {size} de 100, peso {weight} de 100, actualmente en {quadrant}.',
  },
  contour: {
    whisperTitle: 'Contorno de resonancia en susurro (últimos {sec} s)',
    pitchTitle: 'Contorno de tono (últimos {sec} s)',
    whisperRange: 'Tamaño meta {min} a 100',
    pitchRange: 'Meta {min} a {max}\u00A0Hz',
  },
  practice: {
    heading: 'Ejercicios guiados',
    sub: 'Sesiones breves y estructuradas de calentamiento SOVT, peso vocal, tamaño vocal, plenitud y prosodia.',
    todayNone: '0 min registrados hoy',
    todayUnderMin: 'Menos de 1 min hoy ({drills})',
    todayMins: '{mins} min registrados hoy ({drills})',
    drillSingular: '1 ejercicio',
    drillPlural: '{count} ejercicios',
    streakDays: 'Racha de {days} d',
    weekSessions: '{count} en 7 días',
    recommendedBadge: 'Empieza aquí',
    restReminderTitle: 'Recordatorio de descanso vocal',
    restBoth:
      'Hoy registraste {mins} minutos y tensión en la garganta. Pausa la práctica activa, hidrátate y descansa la voz.',
    restTime:
      'Hoy registraste {mins} minutos de práctica. Los bloques cortos de 5 a 15 minutos cuidan tus cuerdas vocales; hidrátate y descansa.',
    restTense:
      'Registraste tensión en la garganta hoy. Limítate a calentamientos SOVT muy suaves o descansa la voz con agua.',
    routinesHeading: 'Rutinas diarias',
    closeRoutine: 'Cerrar rutina',
    chooseRoutineAria: 'Elegir una rutina diaria guiada',
    routineMeta: '{count} ejercicios ({mins} min)',
    routineDoneSuffix: ', {done} hechos',
    routineOrderAria: 'Orden de ejercicios de {title}',
    routineDoneAria: 'Completado hoy',
    routineDoneLabel: 'Hecho',
    launchRoutineInStudio: 'Abrir en Estudio',
    filterAria: 'Filtrar ejercicios por pilar',
    exerciseListAria: 'Lista de ejercicios',
    categories: {
      all: 'Todos',
      warmup: 'Calentamiento y SOVT',
      weight: 'Peso vocal',
      size: 'Tamaño vocal',
      fullness: 'Plenitud',
      prosody: 'Prosodia',
      integration: 'Habla cotidiana',
    },
    levels: {
      Foundation: 'Base',
      Core: 'Núcleo',
      Transfer: 'Transferencia',
    },
    modeLabel: {
      whisper: 'Modo resonancia en susurro',
      voiced: 'Modo voz hablada',
    },
    paceTimerLabel: 'Temporizador guiado',
    startTimer: 'Iniciar',
    resume: 'Reanudar',
    pause: 'Pausar',
    reset: 'Reiniciar',
    openInStudio: 'Abrir en Estudio',
    stepsAria: 'Pasos del ejercicio',
    jumpStepHint: 'Toca cualquier paso para saltar a él',
    practiceCue: 'Frase de práctica',
    whyWorks: 'Por qué funciona',
    strainCheck: 'Control de tensión',
    checkinHeading: '¿Cómo sentiste la garganta tras este ejercicio?',
    relaxed: 'Relajada',
    neutral: 'Neutra',
    feltTension: 'Sentí tensión',
    nextInRoutine: 'Siguiente en la rutina',
    loggedTenseNotice:
      'Registrado. Detén los ejercicios por ahora, bebe agua y haz una risa silenciosa suave antes de volver a hablar.',
    loggedOkNotice: 'Sesión guardada en el historial local de tu dispositivo.',
    logErrorNotice: 'No se pudo guardar esta sesión en el almacenamiento local.',
  },
  journal: {
    heading: 'Diario vocal',
    sub: 'Grabaciones privadas e historial acústico en tu dispositivo. El audio permanece en IndexedDB local y nunca sale de tu teléfono.',
    exportBackup: 'Exportar copia',
    importBackup: 'Importar copia',
    importAria: 'Importar copia de seguridad JSON de Voicee',
    undoRemoved: 'Se eliminó «{title}».',
    undoDelete: 'Deshacer',
    playbackAria: 'Reproducción de grabación activa',
    playingPrefix: 'Reproduciendo: ',
    readyPrefix: 'Lista: ',
    selectedFallback: 'Grabación seleccionada',
    speedAria: 'Velocidad de reproducción',
    loadingAria: 'Cargando diario vocal local',
    loadErrorTitle: 'No se pudieron leer las grabaciones locales',
    retry: 'Reintentar',
    emptyHeading: 'Aún no hay grabaciones guardadas',
    emptyBody:
      'La conducción ósea hace que tu voz suene más grave dentro de tu cabeza que para los demás. Grabar diez segundos en el Estudio es la forma más rápida de oír tu tamaño, peso y progreso real.',
    emptyLogsNoteOne: 'Has completado 1 ejercicio guiado en este dispositivo.',
    emptyLogsNoteMany: 'Has completado {count} ejercicios guiados en este dispositivo.',
    openStudioToRecord: 'Ir al Estudio a grabar',
    progressTitle: 'Resumen de progreso (de tu primera a tu última toma con voz)',
    progressSub: 'Comparando «{first}» con «{latest}» en {count} tomas con voz.',
    progressPitch: 'Cambio de tono',
    progressSize: 'Cambio de tamaño',
    progressWeight: 'Cambio de peso',
    progressFullness: 'Cambio de plenitud',
    trendPitch: 'Tono mediano por toma',
    trendFullness: 'Equilibrio de plenitud por toma',
    trendSize: 'Tamaño vocal por toma',
    trendWeight: 'Peso vocal por toma',
    trendAria: '{title} a lo largo de {count} tomas grabadas.',
    showMoreTrends: 'Ver tendencias de tamaño y peso',
    hideMoreTrends: 'Ocultar tamaño y peso',
    compareHeading: 'Comparación A/B lado a lado',
    clearCompare: 'Limpiar comparación',
    comparePickOneMore:
      'Seleccionaste «{title}» para comparar. Elige una grabación más para ver la diferencia.',
    earlierTakeA: 'Toma anterior (A)',
    newerTakeB: 'Toma más reciente (B)',
    measuredShift: 'Cambio medido (A a B)',
    playSlot: 'Reproducir {slot}',
    pauseSlot: 'Pausar {slot}',
    pitchField: 'Tono: {value}',
    sizeField: 'Tamaño: {value}',
    weightField: 'Peso: {value}',
    fullnessField: 'Plenitud: {value}',
    sizeWeightField: 'Tamaño / Peso: {value}',
    higherBrighter: '{delta} (más alto = más brillante)',
    lowerLighter: '{delta} (más bajo = más ligero)',
    na: 'N/D',
    naWhisper: 'N/D (susurro)',
    naNoSignal: 'N/D (sin señal)',
    whisperTag: 'Susurro',
    whisperResonance: 'Resonancia en susurro',
    noVoiceDetected: 'Sin voz detectada',
    noSignalDetected: 'Sin señal detectada',
    searchPlaceholder: 'Buscar grabaciones o notas…',
    searchAria: 'Buscar grabaciones',
    filterAll: 'Todas',
    filterVoiced: 'Con voz',
    filterWhisper: 'Susurro',
    filterRelaxed: 'Relajadas',
    filterPinned: 'Fijada',
    noFilterMatches: 'Ninguna grabación coincide con tu búsqueda o filtro.',
    clearFilters: 'Limpiar filtros',
    colRecording: 'Grabación',
    colDuration: 'Duración',
    colPitch: 'Tono mediano',
    colSizeWeight: 'Tamaño / Peso',
    colFullness: 'Plenitud',
    colActions: 'Acciones',
    anchorBadge: 'Clip de referencia en Estudio',
    throatRelaxed: 'Garganta: relajada',
    throatNeutral: 'Garganta: neutra',
    throatTense: 'Garganta: tensa',
    notePrefix: 'Nota: {note}',
    editTitleAria: 'Editar título de la grabación',
    editTitlePlaceholder: 'Título de la grabación',
    editNoteAria: 'Editar nota de la grabación',
    editNotePlaceholder: 'Inicio relajado y brillante',
    saveNote: 'Guardar',
    throatFeelLabel: 'Garganta',
    throatComfortForAria: 'Sensación de garganta para {title}',
    editBtn: 'Editar',
    doneBtn: 'Listo',
    playAria: 'Reproducir {title}',
    pauseAria: 'Pausar {title}',
    pinAria: 'Fijar {title} como referencia en Estudio',
    unpinAria: 'Desfijar {title} como referencia en Estudio',
    compareAria: 'Comparar {title}',
    editAria: 'Editar nota y garganta de {title}',
    closeEditAria: 'Cerrar editor de {title}',
    downloadAria: 'Descargar WAV de {title}',
    deleteAria: 'Eliminar {title}',
    eraseHeading: 'Borrar datos locales',
    eraseBody:
      'Todo se guarda solo en este dispositivo. Si prefieres empezar de cero, puedes borrar permanentemente todas las grabaciones y registros.',
    eraseBtn: 'Borrar todos los datos locales',
    eraseConfirmLabel:
      'Escribe {word} para confirmar el borrado de {takes} grabaciones y {logs} registros',
    confirmErase: 'Confirmar borrado',
    cancel: 'Cancelar',
    backupShared:
      'Se abrió la hoja de exportación para {takes} tomas y {logs} registros.',
    backupExported: 'Se exportaron {takes} tomas y {logs} registros de práctica.',
    backupCreateError: 'No se pudo crear el archivo de copia de seguridad.',
    wavShared: 'Se abrió la hoja de exportación para {filename}.',
    wavSaved: 'Se guardó {filename} en tus descargas.',
    wavExportError: 'No se pudo exportar el archivo WAV en este dispositivo.',
    backupImported: 'Se importaron {takes} tomas y {logs} registros de práctica.',
    backupInvalidError:
      'No se pudo leer esa copia. Selecciona un archivo JSON exportado por Voicee.',
    playbackError:
      'No se pudo reproducir esta grabación. Revisa el modo silencio o la salida de audio.',
    saveNoteError: 'No se pudo guardar la nota en el almacenamiento local.',
    updateFeelingError: 'No se pudo actualizar la sensación de garganta.',
    importedFallbackTitle: 'Grabación importada',
    durationSecUnit: '{sec} s',
  },
  guide: {
    heading: 'Guía y ajustes',
    sub: 'Personaliza tus objetivos, elige tu idioma, repasa los fundamentos de entrenamiento vocal y verifica el modo sin conexión.',
    languageHeading: 'Idioma',
    languageIntro:
      'Voicee está traducida a los 12 idiomas más hablados del mundo, incluyendo todos los ejercicios y textos de lectura, 100 % sin conexión.',
    languageGroupAria: 'Elegir idioma de la app',
    languageAutoLabel: 'Automático (idioma del dispositivo)',
    languageAutoDetected: 'Detectado: {lang}',
    targetsHeading: 'Objetivos vocales personales',
    targetsIntro:
      'Ningún tono único define una voz femenina. Elige una banda cómoda para empezar y ajústala a medida que avances.',
    presetsAria: 'Perfiles de objetivo',
    pitchRange: '{min} a {max}\u00A0Hz',
    pitchFloor: 'Tono objetivo mínimo',
    pitchCeiling: 'Tono objetivo máximo',
    pitchBandHelp: 'Se usa para la banda objetivo en los gráficos del Estudio.',
    sizeGoal: 'Meta de tamaño vocal (brillo)',
    sizeGoalUnit: '{val}+ / 100',
    weightCeiling: 'Tope de peso vocal (más bajo = más ligero)',
    weightCeilingUnit: 'Menos de {val} / 100',
    refTone: 'Tono guía de referencia',
    previewTone: 'Escuchar tono guía',
    playingTone: 'Reproduciendo tono…',
    noiseGate: 'Puerta de ruido ambiental',
    noiseGateHelp:
      'Sube hacia -34 dB en salas ruidosas; baja hacia -58 dB para ejercicios suaves de susurro.',
    calibrateNoiseBtn: 'Medir ruido de sala',
    calibrateNoiseWorking: 'Escuchando el ambiente…',
    calibrateNoiseDone:
      'Ambiente medido en {ambient} dBFS. Puerta ajustada a {gate} dBFS.',
    calibrateNoiseError:
      'No se pudo acceder al micrófono para medir el ambiente. Revisa los permisos.',
    resetTargetsBtn: 'Restablecer valores iniciales',
    resetTargetsDone: 'Objetivos restablecidos al perfil Femenina equilibrada.',
    customScriptLabel: 'Texto personalizado para el Estudio',
    customScriptPlaceholder:
      'Escribe una frase que digas a diario, como tu saludo o tu pedido de café.',
    customScriptHelp:
      'Se guarda localmente y aparece primero en los textos del Estudio.',
    appearanceLabel: 'Aspecto del papel',
    appearanceAria: 'Tema visual',
    lightStock: 'Papel algodón claro',
    darkStock: 'Papel tinta oscuro',
    comfortHeading: 'Comodidad y lectura',
    simpleReadoutsLabel: 'Lecturas sencillas en Estudio (ocultar F1/F2/F3 y H1*-H2*)',
    simpleReadoutsHelp:
      'Actívalo para etiquetas más limpias; desactívalo para ver frecuencias de formantes y pendiente armónica.',
    largePromptLabel: 'Texto de lectura más grande en Estudio',
    largePromptHelp:
      'Facilita leer desde la mesa mientras practicas sin sujetar el teléfono.',
    showOnboardingBtn: 'Mostrar guía rápida en Estudio',
    showOnboardingDone: 'Los consejos iniciales volverán a aparecer en Estudio.',
    shortcutsHeading: 'Atajos de teclado en escritorio (Estudio)',
    shortcuts: [
      { key: 'M', action: 'Iniciar o detener el micrófono' },
      { key: 'R', action: 'Iniciar o detener grabación' },
      { key: 'T', action: 'Reproducir o detener el tono guía' },
      { key: '[ / ]', action: 'Texto anterior o siguiente' },
    ],
    primerHeading: 'Ciencia de la feminización vocal',
    primer: [
      {
        term: 'Tamaño vocal (resonancia y longitud del tracto)',
        body: 'La resonancia determina si el tracto vocal suena grande o pequeño al elevar los formantes (F1, F2, F3). Un espacio vocal más compacto y una lengua ligeramente adelantada iluminan cada vocal sin forzar el tono.',
      },
      {
        term: 'Peso vocal (masa de las cuerdas vocales)',
        body: 'El peso refleja cuán grueso es el contacto de las cuerdas vocales en cada vibración. Un peso pesado suena denso y grave; un peso ligero suena ágil y claro. Busca un cierre fino y limpio, sin exceso de aire.',
      },
      {
        term: 'Plenitud (equilibrio entre tamaño y peso)',
        body: 'El oído percibe tamaño y peso juntos. Grande + ligero suena hueco. Pequeño + pesado suena apretado y cansa la garganta. Pequeño + ligero produce una voz femenina natural y equilibrada.',
      },
      {
        term: 'Tono y prosodia',
        body: 'El tono acompaña, pero no lo es todo. Una voz relajada en 175 Hz con tamaño pequeño, peso ligero y entonación expresiva suena mucho más natural que una voz tensa y monótona en 230 Hz.',
      },
    ],
    faqHeading: 'Preguntas frecuentes',
    faq: [
      {
        question: '¿Por qué mi voz suena tan distinta en las grabaciones?',
        answer:
          'Dentro de tu cabeza escuchas vibraciones graves a través de los huesos del cráneo (conducción ósea), lo que hace que tu voz te parezca más oscura de lo que oyen los demás. Grabar tomas cortas te muestra tu sonido real.',
      },
      {
        question: '¿Necesito un tono muy agudo para sonar femenina?',
        answer:
          'No. Muchas voces femeninas naturales rondan entre 165 y 195 Hz. Quienes te escuchan se guían mucho más por el tamaño vocal compacto y el peso ligero.',
      },
      {
        question: 'Siento la garganta cansada o tensa, ¿qué debo hacer?',
        answer:
          'Detén los ejercicios de inmediato, bebe agua y haz unos segundos de respiración de risa silenciosa o vibración labial suave. Entrenar nunca debe doler ni raspar.',
      },
      {
        question: 'Mi micrófono no funciona en iPhone o GrapheneOS',
        answer:
          'Asegúrate de abrir Voicee por HTTPS (o como app instalada), concede permiso de micrófono en ajustes y verifica que el interruptor de micrófono en GrapheneOS esté activado.',
      },
    ],
    safetyHeading: 'Seguridad vocal y descanso',
    safetyP1:
      'Practica en bloques cortos de cinco a quince minutos en vez de maratones largos. Ten agua cerca, calienta con vibraciones labiales o pajita y detente al instante si notas opresión, picor, dolor o ronquera que dure más de una hora.',
    safetyP2:
      'Si las molestias persisten, descansa la voz y considera consultar con un o una logopeda especialista en voz afirmativa de género.',
    privacyHeading: 'Privacidad sin conexión y estado',
    privacyRuntimeKey: 'Plataforma',
    privacyNetworkKey: 'Uso de red',
    privacyNetworkVal: 'Cero peticiones, 100 % sin conexión',
    privacyDspKey: 'Motor DSP',
    privacyDspVal: 'JavaScript puro (sin WASM, compatible sin JIT)',
    privacyFontsKey: 'Fuentes y recursos',
    privacyFontsVal: 'Incluidos en local (sin CDN externos)',
    privacyPlayKey: 'Google Play Services',
    privacyPlayVal: 'No requerido (nativo en GrapheneOS)',
    privacyLocalDataKey: 'Datos locales en el dispositivo',
    privacyLocalDataVal: '{takes} grabaciones, {logs} registros',
    platformLabels: {
      ios: 'iOS',
      android: 'Android / GrapheneOS',
      web: 'Web / PWA',
    },
  },
  presets: {
    'balanced-fem': {
      label: 'Femenina equilibrada',
      description: 'Rango medio-alto cómodo con tamaño brillante y peso ligero.',
    },
    'warm-contralto': {
      label: 'Contralto cálida',
      description: 'Banda femenina más grave apoyada en tamaño pequeño y peso ligero.',
    },
    'bright-fem': {
      label: 'Brillante y aguda',
      description: 'Registro femenino más alto con resonancia oral brillante y peso ágil.',
    },
    androgynous: {
      label: 'Andrógina',
      description: 'Rango neutro con brillo de resonancia moderado y peso equilibrado.',
    },
  },
  prompts: {
    'rainbow-1': {
      label: 'Pasaje del arcoíris (inicio)',
      focus: 'Prueba clínica de habla conectada',
      text: 'Cuando la luz del sol golpea las gotas de lluvia en el aire, actúan como un prisma y forman un arcoíris. El arcoíris es la división de la luz blanca en muchos colores hermosos.',
    },
    'rainbow-2': {
      label: 'Pasaje del arcoíris (parte dos)',
      focus: 'Resonancia sostenida en varias vocales',
      text: 'Estos colores forman un gran arco redondeado con su camino en lo alto y sus extremos más allá del horizonte. Según la leyenda, al final del arcoíris hay una olla de oro.',
    },
    'bright-anchors': {
      label: 'Frase ancla con vocales brillantes',
      focus: 'Mantener tamaño pequeño en vocales anteriores',
      text: 'Sí, el té verde sigue tibio en la cocina. Mira qué brisa ligera entra esta tarde por el balcón.',
    },
    'dark-vowel-bridge': {
      label: 'Control de vocales oscuras',
      focus: 'Sostener tamaño compacto en a, o, u',
      text: 'Paula trajo sopa caliente de otoño al salón y se detuvo junto al balcón ancho para mirar cómo caía la lluvia.',
    },
    'prosody-everyday': {
      label: 'Entonación conversacional',
      focus: 'Acento con tono suave y fluidez',
      text: 'La verdad, pensé que la librería cerraba a las seis, así que salí temprano y aproveché para tomar un café en la esquina.',
    },
    'phone-greeting': {
      label: 'Saludo telefónico en frío',
      focus: 'Inicio claro en la primera palabra',
      text: 'Hola, gracias por atender mi llamada. Quería ver si podíamos cambiar mi cita del jueves para algún día de la próxima semana.',
    },
  },
  routines: {
    'daily-balanced': {
      title: 'Flujo diario equilibrado',
      focus: 'Calentamiento, peso, tamaño, plenitud y habla cotidiana',
    },
    'quick-reset': {
      title: 'Reinicio rápido de resonancia',
      focus: 'Liberación rápida de garganta, tamaño compacto y frase ancla',
    },
    'connected-prosody': {
      title: 'Habla conectada y prosodia',
      focus: 'Preparación SOVT, volumen conversacional, escala vocálica, entonación y lectura',
    },
  },
  exercises: {
    'sovt-lip-trill': {
      title: 'Deslizamientos con vibración labial',
      goal: 'Calentar las cuerdas vocales con flujo de aire estable y baja presión antes de entrenar.',
      science:
        'Los ejercicios de tracto vocal semiocluido (SOVT) generan una suave contrapresión acústica que ayuda a vibrar sin apretar la garganta.',
      watchFor:
        'Si se detiene la vibración, apoya suavemente un dedo en cada mejilla para relajar los labios en lugar de empujar con la garganta.',
      samplePrompt: 'Brrrrr deslizando con suavidad desde una nota cómoda cinco semitonos arriba y abajo.',
      steps: [
        'Toma una respiración baja y relajada, con hombros sueltos y mandíbula blanda.',
        'Sopla aire suave a través de los labios cerrados en un «brrrr» estable en un tono cómodo.',
        'Desliza despacio cinco semitonos hacia arriba y vuelve a bajar manteniendo un volumen ligero.',
        'Descansa diez segundos, bebe agua y siente si tu garganta está abierta.',
      ],
    },
    'sovt-straw-hum': {
      title: 'Zumbidos con pajita',
      goal: 'Equilibrar la presión del aire y aliviar la fatiga vocal entre ejercicios exigentes.',
      science:
        'Tararear por una pajita estrecha (o labios muy cerrados en «u») equilibra la presión en las cuerdas y facilita una vibración fina y limpia.',
      watchFor:
        'Deja salir el aire solo por la pajita o abertura labial, sin fuga por la nariz. Detente si te mareas.',
      samplePrompt: 'Tararea suavemente por una pajita o en una «u» pequeña dibujando colinas lentas de tono.',
      steps: [
        'Sella suavemente los labios alrededor de una pajita (o forma una pequeña «u»).',
        'Tararea bajito en un tono medio cómodo sin forzar volumen.',
        'Dibuja ondas lentas y suaves de tono dentro de tu banda objetivo.',
        'Retira la pajita y di «uno, dos, tres» manteniendo el mismo aire fácil.',
      ],
    },
    'yawn-sigh-fvf': {
      title: 'Risa silenciosa y suspiro de bostezo',
      goal: 'Retraer las falsas cuerdas vocales y soltar cualquier opresión en la garganta.',
      science:
        'Unas falsas cuerdas tensas añaden aspereza y esfuerzo. Una risa silenciosa abre el espacio sobre las cuerdas verdaderas para un sonido limpio.',
      watchFor:
        'No fuerces un estiramiento molesto. Mantenlo suave, como el primer instante de un bostezo tranquilo.',
      samplePrompt: 'Inhala en una risa silenciosa y suelta un suspiro suave en «jaaa» de agudo a cómodo.',
      steps: [
        'Imagina un chiste tranquilo: deja que la garganta se abra suavemente al inhalar en silencio.',
        'Exhala un «jaaa» susurrado muy suave conservando esa amplitud.',
        'Añade una voz muy ligera al suspiro, flotando desde tu tono superior hacia abajo.',
        'Comprueba que mandíbula, lengua y cuello estén completamente relajados.',
      ],
    },
    'weight-thick-thin': {
      title: 'Deslizamiento de grueso a ligero',
      goal: 'Aislar la masa de las cuerdas vocales aligerando el zumbido al subir el tono.',
      science:
        'El peso vocal mide cuán grueso chocan las cuerdas en cada ciclo. Aligerarlo al deslizar hacia arriba entrena la vibración fina sin romper en falsete airoso.',
      watchFor:
        'Vigila el medidor de Peso y el aviso de aire en Estudio: busca Ligero sin caer en un puro susurro.',
      samplePrompt: 'Sostén una «a» grave con zumbido denso y sube hacia tu tono objetivo aligerándola.',
      steps: [
        'Di una «a» corta en un tono grave cómodo con zumbido lleno y pesado.',
        'Desliza hacia arriba hasta tu tono meta adelgazando y aligerando el sonido.',
        'Mantén esa ligereza en la nota alta tres segundos sin dejar escapar demasiado aire.',
        'Ahora di «hola, ¿cómo estás?» arrancando directo desde ese inicio ligero.',
      ],
    },
    'weight-volume-decouple': {
      title: 'Separar volumen de ligereza',
      goal: 'Distinguir el peso vocal del volumen para hablar ligero a volumen normal.',
      science:
        'Muchas personas confunden peso ligero con hablar muy bajito. La claridad real combina cierre fino con resonancia limpia a volumen conversacional.',
      watchFor: 'Mantén la laringe y el cuello relajados al subir el volumen hasta un nivel de sala.',
      samplePrompt: 'Cuenta «uno, dos, tres, cuatro, cinco» bajo y pesado primero, luego a volumen normal y ligero.',
      steps: [
        'Cuenta del 1 al 5 en voz baja, pero conservando un zumbido grave y pesado.',
        'Ahora cuenta del 1 al 5 más brillante y fino a un volumen normal de conversación.',
        'Alterna una frase pesada y una ligera para entrenar tu oído a notar la masa vocal.',
      ],
    },
    'weight-fry-onset': {
      title: 'Inicios suaves y ligeros',
      goal: 'Empezar frases con un cierre ligero y limpio en vez de un golpe glótico o un soplo.',
      science:
        'Los golpes glóticos duros empujan el sonido hacia peso pesado y el exceso de aire fatiga. Un inicio suave fija la vibración ligera desde el primer milisegundo.',
      watchFor: 'Si las palabras comienzan con un clic seco en la garganta, suavízalas deslizando desde «m» o «n».',
      samplePrompt: 'Mmm-sí, mmm-siempre, mmm-esta mañana se siente ligera y clara.',
      steps: [
        'Tararea un «mmm» ligero justo dentro de tu banda de tono objetivo.',
        'Abre suavemente de «mmm» hacia «mi, me, ma, mo» sin caer en peso pesado.',
        'Quita el tarareo y di «sí, siempre, esta mañana» con el mismo inicio limpio.',
      ],
    },
    'size-whisper-siren': {
      title: 'Sirena en susurro (ja a ji)',
      goal: 'Oír y controlar el tamaño del tracto vocal directamente sin que el tono interfiera.',
      science:
        'Susurrar elimina el tono fundamental (F0) y deja solo la resonancia del tracto vocal. Pasar de «ja» oscuro a «ji» brillante reduce el espacio acústico.',
      watchFor:
        'Usa el Estudio en modo Susurro. Mantén un flujo de aire suave para no resecar la garganta y bebe agua después.',
      samplePrompt: 'Susurra suave: «jaaaa» (amplio, oscuro) deslizando a «jiiii» (pequeño, brillante).',
      steps: [
        'Cambia el Estudio a modo Resonancia en susurro para seguir el brillo sin voz.',
        'Susurra un «jaaaa» relajado y oscuro y observa el marcador de Tamaño a la izquierda.',
        'Aclara el susurro poco a poco hacia «jiiii», reduciendo el espacio hasta que Tamaño avance a la derecha.',
        'Sostén la forma brillante dos segundos, descansa y repite con calma tres veces.',
      ],
    },
    'size-big-small-dog': {
      title: 'Jadeo de perro grande a perro pequeño',
      goal: 'Sentir cómo se acorta el tracto vocal sin esfuerzo contrastando dos imágenes claras.',
      science:
        'Jadear sin voz evita los hábitos automáticos del habla. Pasar de un jadeo grande y hueco a uno pequeño y brillante eleva la resonancia de forma natural.',
      watchFor: 'Haz ráfagas cortas (3 a 4 segundos) para no hiperventilar ni secar las cuerdas vocales.',
      samplePrompt: 'Jadeo sin voz: tres respiraciones lentas de perro grande y tres ligeras de perrito.',
      steps: [
        'Jadea suavemente tres segundos como un perro grande (sonido grave y hueco).',
        'Cambia de inmediato a un jadeo diminuto y brillante de perrito durante tres segundos.',
        'Pausa y traga saliva despacio; nota cuán poco esfuerzo requiere la resonancia pequeña.',
        'Desde esa postura pequeña, pronuncia suavemente un «hola» ligero.',
      ],
    },
    'size-vowel-scaling': {
      title: 'Escala de vocales brillantes (i a a)',
      goal: 'Mantener un tamaño brillante y compacto incluso en vocales más oscuras como «a» y «u».',
      science:
        'Las vocales anteriores como /i/ elevan F2 de forma natural. Unir /i/ con /e/, /a/ y /o/ enseña a tu lengua y faringe a sostener la claridad.',
      watchFor:
        'Observa el marcador de Tamaño al pasar de «i» a «a»: si deriva a la izquierda, mantén la lengua ligeramente más alta y adelantada.',
      samplePrompt: 'Sí, sé, sa, so, su, conservando el brillo de «sí» en cada vocal.',
      steps: [
        'Di un «sí» ligero y brillante y observa dónde se sitúa el marcador de Tamaño.',
        'Conecta «sí» suavemente hacia «sé» y «sa» en un solo aire sin oscurecer la resonancia.',
        'Ahora di «mira, mesa, masa, moza, musa» manteniendo Tamaño en el cuadrante superior derecho.',
      ],
    },
    'fullness-four-quadrants': {
      title: 'Recorrido por los cuatro cuadrantes',
      goal: 'Entrenar el oído para reconocer la plenitud equilibrada visitando los cuatro cuadrantes.',
      science:
        'La percepción de género combina tamaño y peso. Probar Grande+Ligero (hueco) y Pequeño+Pesado (comprimido) te permite corregirte al instante hacia Pequeño+Ligero.',
      watchFor:
        'Quédate solo un momento breve en Pequeño+Pesado para identificar la compresión sin tensar la garganta.',
      samplePrompt: 'Lee «El sol sale sobre la bahía tranquila» una vez en cada cuadrante de la matriz.',
      steps: [
        'Abajo izquierda (Grande + pesado): lee la frase en tu voz base relajada.',
        'Arriba izquierda (Grande + ligero): mantén el espacio amplio, pero haz el peso muy ligero y hueco.',
        'Abajo derecha (Pequeño + pesado): aclara el tamaño con peso denso brevemente para reconocer la tensión.',
        'Arriba derecha (Pequeño + ligero): quita el peso manteniendo el tamaño pequeño hasta sentir un equilibrio natural.',
      ],
    },
    'fullness-anchor-phrases': {
      title: 'Frases ancla de resonancia',
      goal: 'Entrar rápido en Pequeño + ligero usando palabras iniciales con vocales brillantes.',
      science:
        'Empezar con consonantes y vocales anteriores («sí», «té», «brisa») coloca la lengua y la laringe antes de llegar a vocales neutras.',
      watchFor:
        'Escucha una grabación al terminar; la conducción ósea hace que tu voz parezca más grave en tu cabeza.',
      samplePrompt: 'Sí, té, brisa ligera. Qué día tan lindo hace hoy.',
      steps: [
        'Reproduce una vez tu tono de referencia para orientar el oído.',
        'Di las palabras ancla «sí, té, brisa ligera» de forma ligera y brillante.',
        'Enlaza directo con «Qué día tan lindo hace hoy» y graba una toma.',
        'Escucha tu toma y compara lo que oías en tu cabeza con la grabación.',
      ],
    },
    'prosody-pitch-emphasis': {
      title: 'Énfasis con elevación de tono',
      goal: 'Destacar palabras usando una suave subida de tono en vez de más volumen o peso.',
      science:
        'La prosodia femenina suele marcar las palabras clave con subidas suaves de tono (+2 a +4 semitonos) y vocales ligeramente más largas en lugar de golpes de volumen.',
      watchFor:
        'Mira el Rango de entonación en Estudio: busca entre 4 y 8 semitonos en la frase manteniendo el peso ligero.',
      samplePrompt: 'Yo no dije que ella tomó mi abrigo. (Cambia la palabra acentuada con tono en cada repetición.)',
      steps: [
        'Lee la frase elevando suavemente el tono en «ella» sin subir el volumen.',
        'Repite subiendo suavemente el tono en «tomó» sin añadir peso de pecho.',
        'Repite elevando el tono en «mi» y dejando un final suave.',
        'Graba una pasada y revisa que el contorno dibuje colinas suaves.',
      ],
    },
    'integration-rainbow': {
      title: 'Lectura del Pasaje del arcoíris',
      goal: 'Sostener tamaño equilibrado, peso ligero y entonación natural en un párrafo completo.',
      science:
        'Este texto reúne una amplia variedad de sonidos y sirve como referencia clínica para observar tu evolución a lo largo de las semanas.',
      watchFor: 'Respira en las comas con naturalidad; quedarte sin aire vuelve pesado el final de las frases.',
      samplePrompt:
        'Cuando la luz del sol golpea las gotas de lluvia en el aire, actúan como un prisma y forman un arcoíris. El arcoíris es la división de la luz blanca en muchos colores hermosos.',
      steps: [
        'Haz dos respiraciones suaves de risa silenciosa y una palabra ancla brillante («sí»).',
        'Pulsa Grabar en Estudio y lee el pasaje a un ritmo conversacional tranquilo.',
        'Detén la grabación, escúchala y registra cómo sentiste la garganta.',
        'Compara tu toma de hoy con una anterior del mismo texto en el Diario.',
      ],
    },
    'integration-daily-scripts': {
      title: 'Frases cotidianas de teléfono y cafetería',
      goal: 'Lograr arranque en frío inmediato en los primeros tres segundos de una charla real.',
      science:
        'Las llamadas y recados rápidos ponen a prueba tu inicio automático. Practicar saludos reales vuelve habitual tu coordinación entrenada.',
      watchFor: 'Empieza cada frase tras diez segundos de silencio completo para entrenar el arranque en frío.',
      samplePrompt:
        'Hola, ¿me pones un café con leche de avena con hielo para llevar, por favor? Muchas gracias, buena tarde.',
      steps: [
        'Quédate en silencio diez segundos con mandíbula y hombros sueltos.',
        'Inicia en frío el saludo: «Hola, ¿me pones un café con leche de avena con hielo, por favor?»',
        'Pausa diez segundos e inicia una llamada: «Hola, llamo para confirmar mi cita de mañana.»',
        'Graba tu favorito y comprueba que la primera palabra suene ligera y brillante.',
      ],
    },
  },
};
