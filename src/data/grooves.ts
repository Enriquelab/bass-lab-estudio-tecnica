import { BassPattern } from './patterns';
import {
  SLAP_GROOVE_PATTERNS,
  WALKING_BASS_PATTERNS,
} from './walkingAndSlap';

export const GROOVE_PATTERNS: BassPattern[] = [
  // ==================== CORITOS / JÚBILO (ACOMPAÑAMIENTO PENTECOSTAL) ====================
  {
    id: 'groove-corito-jubilo',
    latinName: 'Corito de Júbilo / Marcha (estilo "Alabaré")',
    angloName: 'Joyful March Corito ("Alabaré" style)',
    category: 'grooves',
    subGroup: 'coritos-jubilo',
    genreLabel: 'Coritos / Júbilo',
    recommendedSubdivision: 'eighths',
    description:
      'Alternancia clásica de fundamental y quinta (usando quinta justa aguda y quinta grave en la cuerda superior) con subida escalonada T · 3M · 4J · 5J para enlazar cambios I – V7.',
    formulaSemitones: [0, 4, 5, 7],
    intervals: [0, 4, 5, 7],
    recommendedFingering: '2-1-2-4',
    bassTip: {
      latin:
        'Amarre de pulso y limpieza: alterna T y 5J con duración controlada (sin dejar resonar cuerdas abiertas) y usa el dedo 2 en la cuerda superior para la 5J grave manteniendo el pulso firme con el bombo.',
      anglo:
        'Pulse lock & string muting: alternate R and 5 with controlled note length (muting adjacent strings cleanly) and roll finger 2 to the lower string for the low 5th right on the kick.',
    },
    defaultBpm: 124,
    defaultRoot: 0, // Do / C (clásico en 3.ª cuerda traste 3 con 5J grave en 4.ª cuerda traste 3)
    drumStyle: 'latino',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: T (1) · 5J aguda (2) · T (3) · 5J grave en cuerda superior (4)
      { step: 0, semitone: 0, durationSteps: 2.6, velocity: 0.96 },
      { step: 4, semitone: 7, durationSteps: 2.4, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 2.6, velocity: 0.94 },
      { step: 12, semitone: -5, durationSteps: 2.4, velocity: 0.9 },
      // Compás 2: T (1) · 5J aguda (2) · Subida escalonada T · 3M · 4J · 5J (tiempos 3 y 4)
      { step: 16, semitone: 0, durationSteps: 2.6, velocity: 0.96 },
      { step: 20, semitone: 7, durationSteps: 2.4, velocity: 0.88 },
      { step: 24, semitone: 0, durationSteps: 1.8, velocity: 0.9 },
      { step: 26, semitone: 4, durationSteps: 1.8, velocity: 0.86 },
      { step: 28, semitone: 5, durationSteps: 1.8, velocity: 0.88 },
      { step: 30, semitone: 7, durationSteps: 1.8, velocity: 0.92 },
    ],
  },
  {
    id: 'groove-corito-cumbia',
    latinName: 'Corito Cumbia / Congregacional (estilo "Pon aceite en mi lámpara")',
    angloName: 'Congregational Cumbia Corito ("Pon aceite" style)',
    category: 'grooves',
    subGroup: 'coritos-jubilo',
    genreLabel: 'Coritos / Júbilo',
    recommendedSubdivision: 'eighths',
    description:
      'Patrón rítmico tumbado sobre la tríada (T · 3M · 5J · 8va y T · 3M · 5J · 3M) con síncopa característica en el contratiempo del tiempo 2 y cierre firme en los tiempos 3 y 4.',
    formulaSemitones: [0, 4, 7, 12],
    intervals: [0, 4, 7],
    recommendedFingering: '2-1-4-4',
    bassTip: {
      latin:
        'Acentúa el ataque en la Tónica del tiempo 1, deja respirar antes de la síncopa en el "y" del 2 (3M) y aterriza con peso en la 5J del tiempo 3 para dar el empuje bailable de cumbia.',
      anglo:
        'Anchor beat 1 cleanly on R, leave space into the "& of 2" syncopation (3), and land firmly on beat 3 (5) and beat 4 to lock the congregational cumbia bounce.',
    },
    defaultBpm: 112,
    defaultRoot: 0,
    drumStyle: 'latino',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: T (1) · síncopa 3M (2-y) · 5J (3) · 8va (4) · 5J (4-y)
      { step: 0, semitone: 0, durationSteps: 3.2, velocity: 0.96 },
      { step: 6, semitone: 4, durationSteps: 1.8, velocity: 0.88 },
      { step: 8, semitone: 7, durationSteps: 3.0, velocity: 0.93 },
      { step: 12, semitone: 12, durationSteps: 1.8, velocity: 0.9 },
      { step: 14, semitone: 7, durationSteps: 1.8, velocity: 0.85 },
      // Compás 2: T (1) · síncopa 3M (2-y) · 5J (3) · 3M (4) · 5J (4-y)
      { step: 16, semitone: 0, durationSteps: 3.2, velocity: 0.96 },
      { step: 22, semitone: 4, durationSteps: 1.8, velocity: 0.88 },
      { step: 24, semitone: 7, durationSteps: 3.0, velocity: 0.93 },
      { step: 28, semitone: 4, durationSteps: 1.8, velocity: 0.88 },
      { step: 30, semitone: 7, durationSteps: 1.8, velocity: 0.9 },
    ],
  },
  {
    id: 'groove-corito-fuego',
    latinName: 'Corito Menor de Fuego / Aviva (estilo "Cuando el pueblo del Señor")',
    angloName: 'Minor Revival Corito ("Cuando el pueblo del Señor" style)',
    category: 'grooves',
    subGroup: 'coritos-jubilo',
    genreLabel: 'Coritos / Júbilo',
    recommendedSubdivision: 'eighths',
    description:
      'Groove menor enérgico (T · 3m · 5J · 8va) con subida escalonada (T · 2M · 3m · 4J · 5J) y movimiento directo hacia la quinta (V7) para coros menores pentecostales.',
    formulaSemitones: [0, 2, 3, 5, 7, 12],
    intervals: [0, 2, 3, 5, 7],
    recommendedFingering: '1-3-4-1-3-4',
    bassTip: {
      latin:
        'Mantén la mano derecha ágil en corcheas parejitas con ataque medio-fuerte; la subida T · 2M · 3m · 4J · 5J crea tensión directa hacia el acorde dominante V7.',
      anglo:
        'Keep steady right-hand alternate plucking in crisp eighths; the R · 2 · b3 · 4 · 5 climb drives straight into the V7 turnaround with revival energy.',
    },
    defaultBpm: 128,
    defaultRoot: 9, // La menor / A minor
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: Groove menor enérgico T · 3m · 5J · 8va
      { step: 0, semitone: 0, durationSteps: 1.8, velocity: 0.96 },
      { step: 2, semitone: 0, durationSteps: 1.8, velocity: 0.84 },
      { step: 4, semitone: 3, durationSteps: 1.8, velocity: 0.88 },
      { step: 6, semitone: 7, durationSteps: 1.8, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 1.8, velocity: 0.94 },
      { step: 10, semitone: 7, durationSteps: 1.8, velocity: 0.86 },
      { step: 12, semitone: 3, durationSteps: 1.8, velocity: 0.88 },
      { step: 14, semitone: 7, durationSteps: 1.8, velocity: 0.9 },
      // Compás 2: Subida escalonada T · 2M · 3m · 4J · 5J hacia V7
      { step: 16, semitone: 0, durationSteps: 1.8, velocity: 0.96 },
      { step: 18, semitone: 2, durationSteps: 1.8, velocity: 0.85 },
      { step: 20, semitone: 3, durationSteps: 1.8, velocity: 0.88 },
      { step: 22, semitone: 5, durationSteps: 1.8, velocity: 0.9 },
      { step: 24, semitone: 7, durationSteps: 2.6, velocity: 0.95 },
      { step: 28, semitone: 7, durationSteps: 1.8, velocity: 0.92 },
      { step: 30, semitone: 5, durationSteps: 1.8, velocity: 0.88 },
    ],
  },

  // ==================== GOSPEL (CROMÁTICO) — GOSPEL AFROAMERICANO ====================
  {
    id: 'groove-gospel-shout',
    latinName: 'Gospel Shout / Praise Break (Caminado Cromático Rápido)',
    angloName: 'Gospel Shout / Praise Break (Fast Chromatic Walk)',
    category: 'grooves',
    subGroup: 'gospel-cromatico',
    genreLabel: 'Gospel (Cromático)',
    recommendedSubdivision: 'sixteenths',
    description:
      'Línea cromática ascendente y descendente en corcheas/semicorcheas (T · 2m · 2M · 3m · 3M · 4J · 4a · 5J y descenso 8va · 7M · 7m · 6M · 5J) para el clímax de praise break.',
    formulaSemitones: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12],
    intervals: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11],
    degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
    recommendedFingering: '1-2-3-4',
    bassTip: {
      latin:
        'Mantén un dedo por traste (1-2-3-4) dentro del bloque de 4 trastes para encadenar cada semitono con ataque parejo, sin tensión y con empuje directo hacia la 5J y la 8va.',
      anglo:
        'Keep strict one-finger-per-fret alignment (1-2-3-4) across the 4-fret box so every chromatic half-step fires evenly into the 5th and octave shout peak.',
    },
    defaultBpm: 136,
    defaultRoot: 0, // Do / C
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 32,
    sequence: [
      // Compás 1: Caminado cromático ascendente T · 2m · 2M · 3m · 3M · 4J · 4a · 5J
      { step: 0, semitone: 0, durationSteps: 1.7, velocity: 0.98 },
      { step: 2, semitone: 1, durationSteps: 1.7, velocity: 0.86 },
      { step: 4, semitone: 2, durationSteps: 1.7, velocity: 0.88 },
      { step: 6, semitone: 3, durationSteps: 1.7, velocity: 0.88 },
      { step: 8, semitone: 4, durationSteps: 1.7, velocity: 0.92 },
      { step: 10, semitone: 5, durationSteps: 1.7, velocity: 0.9 },
      { step: 12, semitone: 6, durationSteps: 1.7, velocity: 0.94 },
      { step: 14, semitone: 7, durationSteps: 1.8, velocity: 0.96 },
      // Compás 2: Clímax y descenso cromático 8va · 7M · 7m · 6M · 5J + impulso cromático de retorno
      { step: 16, semitone: 12, durationSteps: 1.8, velocity: 0.98 },
      { step: 18, semitone: 11, durationSteps: 1.7, velocity: 0.88 },
      { step: 20, semitone: 10, durationSteps: 1.7, velocity: 0.9 },
      { step: 22, semitone: 9, durationSteps: 1.7, velocity: 0.88 },
      { step: 24, semitone: 7, durationSteps: 1.8, velocity: 0.95 },
      { step: 26, semitone: 5, durationSteps: 1.7, velocity: 0.88 },
      { step: 28, semitone: 6, durationSteps: 1.7, velocity: 0.92 },
      { step: 30, semitone: 7, durationSteps: 1.7, velocity: 0.94 },
    ],
  },
  {
    id: 'groove-gospel-walkup',
    latinName: 'Gospel Walk-Up & Turnaround Cromático (I - IV - #IVdim - V)',
    angloName: 'Gospel Chromatic Walk-Up & Turnaround (I - IV - #IVdim - V)',
    category: 'grooves',
    subGroup: 'gospel-cromatico',
    genreLabel: 'Gospel (Cromático)',
    recommendedSubdivision: 'eighths',
    description:
      'Caminado cromático clásico que enlaza la tónica hacia el IV y V grado mediante aproximaciones de semitono (T · 2M · 3m · 3M · 4J · 4a · 5J · 6M · 7m · 7M · 8va).',
    formulaSemitones: [0, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12],
    intervals: [0, 2, 3, 4, 5, 6, 7, 9, 10, 11],
    degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
    recommendedFingering: '1-2-3-4',
    bassTip: {
      latin:
        'Acentúa los semitonos de paso (3m → 3M y 4J → 4a → 5J): esa tensión cromática es el motor armónico que empuja con autoridad los cambios I - IV - #IVdim - V.',
      anglo:
        'Lean into the chromatic passing steps (b3 → 3 and 4 → #4 → 5): those half-step approaches create the signature harmonic pull through I - IV - #IVdim - V.',
    },
    defaultBpm: 104,
    defaultRoot: 5, // Fa / F (registro gospel súper cálido)
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 32,
    sequence: [
      // Compás 1: I -> walk-up cromático -> IV -> #IVdim -> V
      { step: 0, semitone: 0, durationSteps: 3.0, velocity: 0.96 },
      { step: 4, semitone: 2, durationSteps: 1.8, velocity: 0.86 },
      { step: 6, semitone: 3, durationSteps: 1.8, velocity: 0.88 },
      { step: 8, semitone: 4, durationSteps: 1.8, velocity: 0.92 },
      { step: 10, semitone: 5, durationSteps: 1.8, velocity: 0.94 },
      { step: 12, semitone: 6, durationSteps: 1.8, velocity: 0.95 },
      { step: 14, semitone: 7, durationSteps: 2.0, velocity: 0.96 },
      // Compás 2: Turnaround cromático V · 6M · 7m · 7M · 8va y resolución
      { step: 16, semitone: 7, durationSteps: 2.8, velocity: 0.94 },
      { step: 20, semitone: 9, durationSteps: 1.8, velocity: 0.88 },
      { step: 22, semitone: 10, durationSteps: 1.8, velocity: 0.9 },
      { step: 24, semitone: 11, durationSteps: 1.8, velocity: 0.94 },
      { step: 26, semitone: 12, durationSteps: 2.0, velocity: 0.96 },
      { step: 28, semitone: 10, durationSteps: 1.8, velocity: 0.88 },
      { step: 30, semitone: 7, durationSteps: 1.8, velocity: 0.92 },
    ],
  },
  {
    id: 'groove-gospel-worship',
    latinName: 'Gospel Worship / Ballad Cromático',
    angloName: 'Gospel Worship / Chromatic Ballad',
    category: 'grooves',
    subGroup: 'gospel-cromatico',
    genreLabel: 'Gospel (Cromático)',
    recommendedSubdivision: 'triplets',
    description:
      'Groove lento y profundo con bordados cromáticos expresivos (T · 3M · 4J · 4a · 5J y resolución descendente 8va · 7M · 7m · 6M), ideal para lucir el registro grave y la 5.ª cuerda.',
    formulaSemitones: [0, 4, 5, 6, 7, 9, 10, 11, 12],
    intervals: [0, 4, 5, 6, 7, 9, 10, 11],
    degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
    recommendedFingering: '2-1-2-3-4',
    bassTip: {
      latin:
        'Deja sostener cada nota grave con legato redondo (especialmente en la 5.ª cuerda si está activa) y desliza con suavidad el paso 4J → 4a → 5J y la bajada 8va → 7M → 7m → 6M.',
      anglo:
        'Sustain every deep low note with warm legato (especially on the low B string when 5-string mode is active) and glide smoothly through 4 → #4 → 5 and 8va → 7 → b7 → 6.',
    },
    defaultBpm: 72,
    defaultRoot: 0, // Do / C (aprovecha 5.ª cuerda Si traste 1 en modo 5 cuerdas)
    drumStyle: 'motown',
    recommendedTone: 'precision',
    swingAmount: 0.16,
    totalSteps: 32,
    sequence: [
      // Compás 1: Base profunda + bordado cromático T · 3M · 4J · 4a · 5J
      { step: 0, semitone: 0, durationSteps: 4.8, velocity: 0.98 },
      { step: 6, semitone: 4, durationSteps: 1.9, velocity: 0.86 },
      { step: 8, semitone: 5, durationSteps: 3.4, velocity: 0.92 },
      { step: 12, semitone: 6, durationSteps: 1.9, velocity: 0.9 },
      { step: 14, semitone: 7, durationSteps: 2.0, velocity: 0.95 },
      // Compás 2: Resolución descendente expresiva 8va · 7M · 7m · 6M · 5J
      { step: 16, semitone: 12, durationSteps: 3.4, velocity: 0.95 },
      { step: 20, semitone: 11, durationSteps: 3.4, velocity: 0.9 },
      { step: 24, semitone: 10, durationSteps: 3.4, velocity: 0.92 },
      { step: 28, semitone: 9, durationSteps: 2.0, velocity: 0.88 },
      { step: 30, semitone: 7, durationSteps: 1.9, velocity: 0.92 },
    ],
  },

  // ==================== WORSHIP MODERNO / ARENA ====================
  {
    id: 'groove-worship-driving',
    latinName: 'Worship Driving (Corcheas de Adoración Épica — estilo "Digno" / "Hermoso Momento")',
    angloName: 'Modern Arena Worship Driving ("Digno" / "Hermoso Momento" style)',
    category: 'grooves',
    subGroup: 'worship-moderno',
    genreLabel: 'Worship Moderno / Arena',
    recommendedSubdivision: 'eighths',
    description:
      'Construcción dinámica de adoración moderna: notas de sostén profundo en el registro grave seguidas de corcheas constantes y firmes sobre pedal de T con paso por 5J, 7m, 3M y 8va.',
    formulaSemitones: [0, 4, 7, 10, 12],
    intervals: [0, 4, 7, 10],
    recommendedFingering: '2-1-4-3',
    bassTip: {
      latin:
        'Sostén el primer compás con sonido ancho y redondo (aprovecha la 5.ª cuerda si está activa) y entra al segundo compás con corcheas firmes, parejas y amarradas al bombo para elevar la dinámica.',
      anglo:
        'Let bar 1 bloom with deep low-end sustain (especially on the low B string in 5-string mode), then lock into even, driving 8th-note pedal pulses in bar 2 right with the kick drum.',
    },
    defaultBpm: 74,
    defaultRoot: 0, // Do / C (aprovecha 5.ª cuerda traste 1 en modo 5 cuerdas)
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: Sostén profundo de adoración + empuje armónico hacia el coro (T -> 5J -> 7m)
      { step: 0, semitone: 0, durationSteps: 7.4, velocity: 0.96 },
      { step: 8, semitone: 0, durationSteps: 3.6, velocity: 0.92 },
      { step: 12, semitone: 7, durationSteps: 1.9, velocity: 0.88 },
      { step: 14, semitone: 10, durationSteps: 1.9, velocity: 0.91 },
      // Compás 2: Corcheas constantes de worship arena sobre pedal T con 5J · 8va · 3M
      { step: 16, semitone: 0, durationSteps: 1.85, velocity: 0.96 },
      { step: 18, semitone: 0, durationSteps: 1.85, velocity: 0.86 },
      { step: 20, semitone: 0, durationSteps: 1.85, velocity: 0.9 },
      { step: 22, semitone: 7, durationSteps: 1.85, velocity: 0.9 },
      { step: 24, semitone: 12, durationSteps: 1.85, velocity: 0.94 },
      { step: 26, semitone: 7, durationSteps: 1.85, velocity: 0.88 },
      { step: 28, semitone: 4, durationSteps: 1.85, velocity: 0.9 },
      { step: 30, semitone: 7, durationSteps: 1.85, velocity: 0.93 },
    ],
  },
  {
    id: 'groove-alabanza-festiva',
    latinName: 'Alabanza Festiva Moderna (estilo "Danzando" / "Fiesta en el Desierto")',
    angloName: 'Modern Festive Praise ("Danzando" / "Fiesta en el Desierto" style)',
    category: 'grooves',
    subGroup: 'worship-moderno',
    genreLabel: 'Worship Moderno / Arena',
    recommendedSubdivision: 'eighths',
    description:
      'Groove enérgico de pop-rock congregacional con octavas marcadas (T · 8va · 5J · 4J), cortes rítmicos limpios y empuje constante hacia el tiempo fuerte.',
    formulaSemitones: [0, 5, 7, 12],
    intervals: [0, 5, 7],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Mantén las octavas T · 8va cortas y definidas con dedos 1 y 3, respeta el corte limpio en el contratiempo del 4 del primer compás y empuja con fuerza las dos corcheas finales de 5J hacia el tiempo 1.',
      anglo:
        'Keep the R · 8va octaves punchy and tight with fingers 1 and 3, nail the clean rhythmic break on the "& of 4" in bar 1, and drive the closing 5th eighths straight into beat 1.',
    },
    defaultBpm: 126,
    defaultRoot: 2, // Re / D
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: Octavas marcadas T · 8va + descenso 5J · 4J · 5J con corte limpio en 4-y
      { step: 0, semitone: 0, durationSteps: 1.6, velocity: 0.98 },
      { step: 2, semitone: 12, durationSteps: 1.4, velocity: 0.92 },
      { step: 4, semitone: 0, durationSteps: 1.6, velocity: 0.9 },
      { step: 6, semitone: 12, durationSteps: 1.4, velocity: 0.93 },
      { step: 8, semitone: 7, durationSteps: 1.6, velocity: 0.94 },
      { step: 10, semitone: 5, durationSteps: 1.5, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 1.4, velocity: 0.92 },
      // Compás 2: Empuje constante de alabanza festiva hacia el tiempo fuerte
      { step: 16, semitone: 0, durationSteps: 1.6, velocity: 0.98 },
      { step: 18, semitone: 12, durationSteps: 1.4, velocity: 0.92 },
      { step: 20, semitone: 7, durationSteps: 1.5, velocity: 0.9 },
      { step: 22, semitone: 12, durationSteps: 1.4, velocity: 0.94 },
      { step: 24, semitone: 5, durationSteps: 1.6, velocity: 0.92 },
      { step: 26, semitone: 5, durationSteps: 1.5, velocity: 0.86 },
      { step: 28, semitone: 7, durationSteps: 1.6, velocity: 0.94 },
      { step: 30, semitone: 7, durationSteps: 1.6, velocity: 0.96 },
    ],
  },

  // ==================== AFROBEAT & BACHATA WORSHIP ====================
  {
    id: 'groove-afrobeat-worship',
    latinName: 'Afrobeat Worship (Adoración Global Sincopada)',
    angloName: 'Afrobeat Worship (Syncopated Global Groove)',
    category: 'grooves',
    subGroup: 'afrobeat-bachata',
    genreLabel: 'Afrobeat & Bachata Worship',
    recommendedSubdivision: 'sixteenths',
    description:
      'Línea moderna con síncopa afro-contemporánea sobre T · 5J · 7m · 8va, combinando silencios intencionales y notas cortas bien articuladas para dejar aire a la percusión.',
    formulaSemitones: [0, 7, 10, 12],
    intervals: [0, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'En el Afrobeat el silencio es parte del groove: apaga cada nota corta con la mano izquierda (especialmente antes del tiempo 3) para que el rebote de T · 5J · 7m · 8va respire con la percusión.',
      anglo:
        'In Afrobeat, space creates the pocket: mute every short note cleanly with your fretting hand (especially across beat 3) so the R · 5 · b7 · 8va syncopations bounce around the percussion.',
    },
    defaultBpm: 106,
    defaultRoot: 9, // La / A
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 32,
    sequence: [
      // Compás 1: Síncopa afro 3-3-2 con silencio intencional en tiempo 3
      { step: 0, semitone: 0, durationSteps: 1.5, velocity: 0.96 },
      { step: 3, semitone: 7, durationSteps: 1.2, velocity: 0.88 },
      { step: 6, semitone: 10, durationSteps: 1.3, velocity: 0.9 },
      { step: 10, semitone: 12, durationSteps: 1.2, velocity: 0.93 },
      { step: 12, semitone: 7, durationSteps: 1.3, velocity: 0.88 },
      { step: 14, semitone: 10, durationSteps: 1.1, velocity: 0.86 },
      // Compás 2: Respuesta sincopada con octava y retorno corto por 7m · 5J
      { step: 16, semitone: 0, durationSteps: 1.5, velocity: 0.96 },
      { step: 19, semitone: 0, durationSteps: 1.2, velocity: 0.86 },
      { step: 22, semitone: 12, durationSteps: 1.3, velocity: 0.94 },
      { step: 26, semitone: 10, durationSteps: 1.2, velocity: 0.9 },
      { step: 29, semitone: 7, durationSteps: 1.1, velocity: 0.88 },
      { step: 30, semitone: 10, durationSteps: 1.1, velocity: 0.91 },
    ],
  },
  {
    id: 'groove-bachata-worship',
    latinName: 'Bachata Worship (Adoración Latina Moderna)',
    angloName: 'Bachata Worship (Modern Latin Adoration)',
    category: 'grooves',
    subGroup: 'afrobeat-bachata',
    genreLabel: 'Afrobeat & Bachata Worship',
    recommendedSubdivision: 'eighths',
    description:
      'Patrón característico de bachata contemporánea sobre T · 3M · 5J · 8va con síncopa en el contratiempo del tiempo 2 y acento marcado en el tiempo 4 para dominar duración y muteo.',
    formulaSemitones: [0, 4, 7, 12],
    intervals: [0, 4, 7],
    recommendedFingering: '2-1-4-4',
    bassTip: {
      latin:
        'Controla el muteo entre el tiempo 1 y el contratiempo del 2 (3M), apoya el tiempo 3 en la 5J y remata con el acento seco característico de bachata en el tiempo 4 (8va / 5J) cortando enseguida.',
      anglo:
        'Control note length between beat 1 and the "& of 2" syncopation (3), anchor beat 3 on 5, and punch the signature bachata accent on beat 4 (8va / 5) with an immediate clean mute.',
    },
    defaultBpm: 122,
    defaultRoot: 0, // Do / C
    drumStyle: 'latino',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: T (1) · síncopa 3M (2-y) · 5J (3) · acento marcado 8va (4) + muteo limpio
      { step: 0, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
      { step: 6, semitone: 4, durationSteps: 1.6, velocity: 0.88 },
      { step: 8, semitone: 7, durationSteps: 2.6, velocity: 0.92 },
      { step: 12, semitone: 12, durationSteps: 1.5, velocity: 0.98 },
      // Compás 2: T (1) · síncopa 5J (2-y) · 3M (3) · acento marcado 5J (4) + giro corto 3M (4-y)
      { step: 16, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
      { step: 22, semitone: 7, durationSteps: 1.6, velocity: 0.88 },
      { step: 24, semitone: 4, durationSteps: 2.6, velocity: 0.9 },
      { step: 28, semitone: 7, durationSteps: 1.5, velocity: 0.98 },
      { step: 30, semitone: 4, durationSteps: 1.1, velocity: 0.84 },
    ],
  },

  // ==================== JAZZ / WALKING BASS (BOB MAGNUSSON) ====================
  ...WALKING_BASS_PATTERNS,

  // ==================== FUNK / SLAP ====================
  {
    id: 'groove-funk-octavas',
    latinName: 'Síncopa con Octavas (Slap Funk)',
    angloName: 'Syncopated Octaves Funk (Slap)',
    category: 'grooves',
    subGroup: 'funk',
    genreLabel: 'Funk / Slap',
    recommendedSubdivision: 'sixteenths',
    hasSlapArticulations: true,
    description:
      'Línea funk de alto impacto sobre T · 5J · 7m · 8va combinando golpes de pulgar (T), jalones de octava (P) y retorno articulado por la séptima menor y la quinta.',
    formulaSemitones: [0, 7, 10, 12],
    intervals: [0, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Asegura la Tónica en el tiempo 1 ("The One") con pulgar (T) y corta las octavas jaladas (P) con un lift-off limpio (L) para lograr ese rebote elástico clásico del funk.',
      anglo:
        'Lock "The One" hard with a thumb slap (T) and release left-hand pressure (L) right after each octave pop (P) for crisp funk bounce.',
    },
    defaultBpm: 104,
    defaultRoot: 4,
    drumStyle: 'funk',
    recommendedTone: 'slap',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.8, velocity: 0.98, articulation: 'slap', slapCode: 'T' },
      { step: 2, semitone: 0, durationSteps: 0.8, velocity: 0.56, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
      { step: 3, semitone: 12, durationSteps: 1.3, velocity: 0.92, articulation: 'pop', slapCode: 'P' },
      { step: 5, semitone: 0, durationSteps: 1.2, velocity: 0.86, articulation: 'slap', slapCode: 'T' },
      { step: 6, semitone: 12, durationSteps: 1.5, velocity: 0.94, articulation: 'pop', slapCode: 'P' },
      { step: 8, semitone: 10, durationSteps: 1.6, velocity: 0.88, articulation: 'finger', slapCode: 'H' },
      { step: 10, semitone: 7, durationSteps: 1.4, velocity: 0.9, articulation: 'finger', slapCode: 'L' },
      { step: 11, semitone: 12, durationSteps: 0.8, velocity: 0.58, articulation: 'ghost', slapCode: 'X', ghostAttack: 'P', ghostStringOffset: 2 },
      { step: 12, semitone: 0, durationSteps: 1.5, velocity: 0.92, articulation: 'slap', slapCode: 'T' },
      { step: 14, semitone: 10, durationSteps: 1.5, velocity: 0.86, articulation: 'pop', slapCode: 'P' },
    ],
  },
  ...SLAP_GROOVE_PATTERNS,
  {
    id: 'groove-funk-percusivo',
    latinName: 'Groove Percusivo en Semicorcheas',
    angloName: 'Percussive 16th-Note Funk',
    category: 'grooves',
    subGroup: 'funk',
    genreLabel: 'Funk / Slap',
    recommendedSubdivision: 'sixteenths',
    description:
      'Patrón funk de precisión en semicorcheas intercalando notas fantasma (X / dead notes) y acentos cortos sobre la pentatónica menor (T · 3m · 4J · 5J · 7m).',
    formulaSemitones: [0, 3, 5, 7, 10],
    intervals: [0, 3, 5, 7, 10],
    recommendedFingering: '1-4-1-3-1',
    bassTip: {
      latin:
        'Mantén el pulso interno en semicorcheas (1-e-y-a): las notas fantasma (X) amortiguadas con la mano izquierda dan la sensación de batería sin saturar la armonía.',
      anglo:
        'Feel the continuous 16th grid (1-e-&-a): muted ghost notes (X) create crisp percussive momentum between short pentatonic stabs.',
    },
    defaultBpm: 98,
    defaultRoot: 9,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.6, velocity: 0.98, articulation: 'finger' },
      { step: 2, semitone: 0, durationSteps: 0.9, velocity: 0.56, articulation: 'ghost', slapCode: 'X', ghostAttack: 'F', ghostStringOffset: 0 },
      { step: 3, semitone: 10, durationSteps: 1.3, velocity: 0.9, articulation: 'finger' },
      { step: 4, semitone: 0, durationSteps: 1.5, velocity: 0.92, articulation: 'finger' },
      { step: 6, semitone: 3, durationSteps: 1.3, velocity: 0.88, articulation: 'finger' },
      { step: 7, semitone: 5, durationSteps: 1.2, velocity: 0.86, articulation: 'finger' },
      { step: 8, semitone: 7, durationSteps: 1.8, velocity: 0.94, articulation: 'finger' },
      { step: 11, semitone: 5, durationSteps: 0.9, velocity: 0.54, articulation: 'ghost', slapCode: 'X', ghostAttack: 'F', ghostStringOffset: 1 },
      { step: 12, semitone: 5, durationSteps: 1.4, velocity: 0.88, articulation: 'finger' },
      { step: 13, semitone: 0, durationSteps: 0.8, velocity: 0.52, articulation: 'ghost', slapCode: 'X', ghostAttack: 'F', ghostStringOffset: 0 },
      { step: 14, semitone: 3, durationSteps: 1.5, velocity: 0.9, articulation: 'finger' },
    ],
  },

  // ==================== ROCK / POP ====================
  {
    id: 'groove-rock-driving',
    latinName: 'Driving Constante en Corcheas',
    angloName: 'Driving 8th-Note Rock',
    category: 'grooves',
    subGroup: 'rock-pop',
    genreLabel: 'Rock / Pop',
    recommendedSubdivision: 'eighths',
    description:
      'Motor constante de corcheas parejas (T · 5J · 8va) diseñado para empujar guitarras y batería con consistencia dinámica y acentos definidos.',
    formulaSemitones: [0, 7, 12],
    intervals: [0, 7],
    recommendedFingering: '1-3-4',
    bassTip: {
      latin:
        'Busca volumen idéntico entre dedo índice y medio en cada corchea, marcando ligeramente los tiempos 1 y 3 junto al bombo.',
      anglo:
        'Aim for even tone between index and middle fingers on every eighth note, leaning slightly into beats 1 and 3 with the kick.',
    },
    defaultBpm: 126,
    defaultRoot: 4,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.8, velocity: 0.98 },
      { step: 2, semitone: 0, durationSteps: 1.8, velocity: 0.84 },
      { step: 4, semitone: 0, durationSteps: 1.8, velocity: 0.88 },
      { step: 6, semitone: 7, durationSteps: 1.8, velocity: 0.86 },
      { step: 8, semitone: 0, durationSteps: 1.8, velocity: 0.96 },
      { step: 10, semitone: 0, durationSteps: 1.8, velocity: 0.84 },
      { step: 12, semitone: 12, durationSteps: 1.8, velocity: 0.92 },
      { step: 14, semitone: 7, durationSteps: 1.8, velocity: 0.88 },
    ],
  },
  {
    id: 'groove-pop-melodico',
    latinName: 'Línea Melódica con Notas de Paso',
    angloName: 'Melodic Pop Passing Line',
    category: 'grooves',
    subGroup: 'rock-pop',
    genreLabel: 'Rock / Pop',
    recommendedSubdivision: 'eighths',
    description:
      'Groove pop/rock cantable que combina la base T · 5J · 8va con notas de paso diatónicas (2M, 3M, 6M) para dar movimiento armónico moderno.',
    formulaSemitones: [0, 2, 4, 7, 9, 12],
    intervals: [0, 2, 4, 7, 9],
    recommendedFingering: '2-4-1-4-1-4',
    bassTip: {
      latin:
        'Conecta las notas de paso en legato suave y aterriza firme en la Tónica y 5J para que la línea cante sin perder peso grave.',
      anglo:
        'Connect passing tones with smooth legato while landing solidly on R and 5 so the line sings without losing low-end anchor.',
    },
    defaultBpm: 114,
    defaultRoot: 7,
    drumStyle: 'rock',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
      { step: 3, semitone: 2, durationSteps: 1.2, velocity: 0.82 },
      { step: 4, semitone: 4, durationSteps: 2.0, velocity: 0.88 },
      { step: 6, semitone: 7, durationSteps: 2.0, velocity: 0.9 },
      { step: 8, semitone: 9, durationSteps: 2.0, velocity: 0.88 },
      { step: 10, semitone: 12, durationSteps: 2.0, velocity: 0.92 },
      { step: 12, semitone: 7, durationSteps: 2.0, velocity: 0.88 },
      { step: 14, semitone: 4, durationSteps: 2.0, velocity: 0.85 },
    ],
  },

  // ==================== BLUES ====================
  {
    id: 'groove-blues-shuffle',
    latinName: 'Shuffle Atresillado Clásico',
    angloName: 'Classic Triplet Blues Shuffle',
    category: 'grooves',
    subGroup: 'blues',
    genreLabel: 'Blues',
    recommendedSubdivision: 'triplets',
    description:
      'Patrón box shuffle tradicional en tresillos (T · 3M · 5J · 6M · 7m) ideal para acompañar progresiones de blues de 12 compases con balanceo natural.',
    formulaSemitones: [0, 4, 7, 9, 10],
    intervals: [0, 4, 7, 9, 10],
    recommendedFingering: '2-1-4-1-2',
    bassTip: {
      latin:
        'Siente el rebote de tresillos (1 · · 3) en cada tiempo y usa el dedo 2 en la Tónica para alcanzar la 3M atrás con el índice sin desplazar la mano.',
      anglo:
        'Feel the triplet lilt (1 · · 3) on every beat and anchor finger 2 on R so finger 1 grabs the major 3rd effortlessly.',
    },
    defaultBpm: 106,
    defaultRoot: 9,
    drumStyle: 'blues',
    recommendedTone: 'precision',
    swingAmount: 0.34,
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.86 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.9 },
      { step: 6, semitone: 9, durationSteps: 2, velocity: 0.88 },
      { step: 8, semitone: 10, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 9, durationSteps: 2, velocity: 0.86 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.9 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'groove-blues-slow',
    latinName: 'Slow Blues con Aproximación Cromática',
    angloName: 'Slow Blues Chromatic Approach',
    category: 'grooves',
    subGroup: 'blues',
    genreLabel: 'Blues',
    recommendedSubdivision: 'triplets',
    description:
      'Línea profunda de slow blues en compás ternario que utiliza aproximaciones cromáticas (3m → 3M y 6M → 7m) para dar carácter expresivo y peso.',
    formulaSemitones: [0, 3, 4, 7, 9, 10],
    intervals: [0, 3, 4, 7, 9, 10],
    recommendedFingering: '2-1-2-4-1-2',
    bassTip: {
      latin:
        'Deja respirar cada nota larga en tempo lento y resuelve la 3m hacia la 3M con ligera acentuación para capturar el fraseo clásico de Chicago blues.',
      anglo:
        'Let each beat breathe at slow tempo and lean smoothly from b3 into natural 3 for authentic Chicago slow-blues phrasing.',
    },
    defaultBpm: 68,
    defaultRoot: 4,
    drumStyle: 'blues',
    recommendedTone: 'precision',
    swingAmount: 0.32,
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.4, velocity: 0.98 },
      { step: 4, semitone: 3, durationSteps: 1.8, velocity: 0.84 },
      { step: 6, semitone: 4, durationSteps: 2.0, velocity: 0.9 },
      { step: 8, semitone: 7, durationSteps: 3.2, velocity: 0.94 },
      { step: 12, semitone: 9, durationSteps: 1.8, velocity: 0.86 },
      { step: 14, semitone: 10, durationSteps: 1.8, velocity: 0.92 },
    ],
  },

  // ==================== SOUL / R&B ====================
  {
    id: 'groove-soul-pocket',
    latinName: 'Pocket Cálido con Notas de Paso',
    angloName: 'Warm Motown Soul Pocket',
    category: 'grooves',
    subGroup: 'soul-rnb',
    genreLabel: 'Soul / R&B',
    recommendedSubdivision: 'eighths',
    description:
      'Groove clásico estilo Motown sobre T · 3M · 5J · 6M · 8va con anticipación suave y notas de paso que amarran el bombo y la tarola.',
    formulaSemitones: [0, 4, 7, 9, 12],
    intervals: [0, 4, 7, 9],
    recommendedFingering: '2-1-4-1-4',
    bassTip: {
      latin:
        'Toca cerca del mástil para un sonido redondo y cálido; la anticipación en el contratiempo del 2 genera el balanceo clásico del soul.',
      anglo:
        'Pluck slightly closer to the neck for warm round low-mids; anticipating the "& of 2" gives that timeless Motown sway.',
    },
    defaultBpm: 92,
    defaultRoot: 5,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.0, velocity: 0.96 },
      { step: 3, semitone: 4, durationSteps: 1.4, velocity: 0.84 },
      { step: 6, semitone: 7, durationSteps: 2.2, velocity: 0.92 },
      { step: 8, semitone: 9, durationSteps: 2.0, velocity: 0.88 },
      { step: 10, semitone: 12, durationSteps: 1.8, velocity: 0.9 },
      { step: 12, semitone: 7, durationSteps: 2.0, velocity: 0.88 },
      { step: 14, semitone: 4, durationSteps: 1.8, velocity: 0.84 },
    ],
  },
  {
    id: 'groove-rnb-duracion',
    latinName: 'Neo-Soul y Control de Duración',
    angloName: 'Neo-Soul Note-Length Control',
    category: 'grooves',
    subGroup: 'soul-rnb',
    genreLabel: 'Soul / R&B',
    recommendedSubdivision: 'sixteenths',
    description:
      'Patrón R&B moderno (T · 3m · 4J · 5J · 7m) centrado en contrastar notas largas profundas con silencios exactos y cortes cortos en semicorcheas.',
    formulaSemitones: [0, 3, 5, 7, 10],
    intervals: [0, 3, 5, 7, 10],
    recommendedFingering: '1-4-1-3-1',
    bassTip: {
      latin:
        'En R&B importa tanto cuándo apagas la nota como cuándo la tocas: usa silencios limpios antes de la caja (tiempos 2 y 4) para abrir el pocket.',
      anglo:
        'In R&B, where you end each note matters as much as the attack: crisp rests right into the snare pocket make the groove feel huge.',
    },
    defaultBpm: 82,
    defaultRoot: 2,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
      { step: 5, semitone: 3, durationSteps: 1.1, velocity: 0.82 },
      { step: 6, semitone: 5, durationSteps: 1.6, velocity: 0.88 },
      { step: 8, semitone: 7, durationSteps: 1.3, velocity: 0.92 },
      { step: 10, semitone: 10, durationSteps: 2.4, velocity: 0.9 },
      { step: 14, semitone: 7, durationSteps: 1.2, velocity: 0.84 },
      { step: 15, semitone: 5, durationSteps: 1.0, velocity: 0.8 },
    ],
  },

  // ==================== REGGAE / DUB ====================
  {
    id: 'groove-reggae-onedrop',
    latinName: 'Reggae One Drop Espacioso',
    angloName: 'Spacious One Drop Reggae',
    category: 'grooves',
    subGroup: 'reggae-dub',
    genreLabel: 'Reggae / Dub',
    recommendedSubdivision: 'eighths',
    description:
      'Patrón reggae clásico con amplio espacio rítmico y énfasis profundo en T, 5J y 8va, cayendo con peso sobre el tiempo 3 (One Drop).',
    formulaSemitones: [0, 3, 7, 12],
    intervals: [0, 3, 7],
    recommendedFingering: '1-4-3-4',
    bassTip: {
      latin:
        'Respeta los silencios: el aire entre frases es la firma del reggae. Mantén el tono grueso y redondo apoyando el tiempo 3 con el bombo.',
      anglo:
        'Honor the rests: open space between phrases defines reggae. Keep a deep round tone and drop heavily into beat 3 with the kick.',
    },
    defaultBpm: 76,
    defaultRoot: 9,
    drumStyle: 'reggae',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.2, velocity: 0.95 },
      { step: 6, semitone: 7, durationSteps: 1.6, velocity: 0.86 },
      { step: 8, semitone: 12, durationSteps: 2.4, velocity: 0.96 },
      { step: 11, semitone: 7, durationSteps: 1.4, velocity: 0.86 },
      { step: 12, semitone: 3, durationSteps: 1.8, velocity: 0.88 },
      { step: 14, semitone: 0, durationSteps: 1.8, velocity: 0.92 },
    ],
  },
  {
    id: 'groove-dub-steppers',
    latinName: 'Dub Steppers Profundo',
    angloName: 'Deep Dub Steppers',
    category: 'grooves',
    subGroup: 'reggae-dub',
    genreLabel: 'Reggae / Dub',
    recommendedSubdivision: 'eighths',
    description:
      'Línea hipnótica de dub/steppers apoyada en el registro grave (T · 5J · 7m · 8va) con pulsos profundos y síncopas limpias.',
    formulaSemitones: [0, 7, 10, 12],
    intervals: [0, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Usa ataques suaves con toda la yema del dedo para maximizar el sub-grave en la Tónica y 5J sin clics metálicos.',
      anglo:
        'Pluck smoothly with the meat of your fingers to maximize warm sub-bass weight on R and 5 with zero fret buzz.',
    },
    defaultBpm: 118,
    defaultRoot: 7,
    drumStyle: 'reggae',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.4, velocity: 0.98 },
      { step: 6, semitone: 7, durationSteps: 1.8, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 2.2, velocity: 0.95 },
      { step: 12, semitone: 12, durationSteps: 1.6, velocity: 0.9 },
      { step: 14, semitone: 10, durationSteps: 1.8, velocity: 0.88 },
    ],
  },

  // ==================== LATINO / TUMBADO ====================
  {
    id: 'groove-latino-tumbao',
    latinName: 'Tumbao Clásico Anticipado',
    angloName: 'Classic Anticipated Tumbao',
    category: 'grooves',
    subGroup: 'latino-tumbado',
    genreLabel: 'Latino / Tumbado',
    recommendedSubdivision: 'eighths',
    description:
      'Base afrocaribeña emblemática sobre T · 5J · 8va con anticipación en el contratiempo del tiempo 2 y cierre en el tiempo 4, liberando el tiempo 1 del segundo compás.',
    formulaSemitones: [0, 7, 12],
    intervals: [0, 7],
    recommendedFingering: '1-3-4',
    bassTip: {
      latin:
        'Aterriza con peso en la 5J del contratiempo del 2 (el "bombo" de la clave) y deja ligada la nota del tiempo 4 hacia el siguiente compás.',
      anglo:
        'Lean warmly into the 5th on the "& of 2" and tie beat 4 across the barline for authentic Afro-Cuban tumbao momentum.',
    },
    defaultBpm: 96,
    defaultRoot: 0,
    drumStyle: 'latino',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: entra en T (1) -> 5J anticipada (2-y) -> 8va (4) ligada
      { step: 0, semitone: 0, durationSteps: 3.2, velocity: 0.94 },
      { step: 6, semitone: 7, durationSteps: 3.6, velocity: 0.92 },
      { step: 12, semitone: 12, durationSteps: 4.0, velocity: 0.96 },
      // Compás 2: tiempo 1 libre (respiración del tumbao) -> 5J (2-y) -> T (4)
      { step: 22, semitone: 7, durationSteps: 3.6, velocity: 0.92 },
      { step: 28, semitone: 0, durationSteps: 3.8, velocity: 0.96 },
    ],
  },
  {
    id: 'groove-latino-moderno',
    latinName: 'Groove Tumbado Moderno',
    angloName: 'Modern Latin Tumbado Groove',
    category: 'grooves',
    subGroup: 'latino-tumbado',
    genreLabel: 'Latino / Tumbado',
    recommendedSubdivision: 'sixteenths',
    description:
      'Fusión latina contemporánea que mezcla el tumbao clásico con semicorcheas sincopadas y color menor-dórico (T · 3m · 4J · 5J · 7m · 8va).',
    formulaSemitones: [0, 3, 5, 7, 10, 12],
    intervals: [0, 3, 5, 7, 10],
    recommendedFingering: '1-4-1-3-1-3',
    bassTip: {
      latin:
        'Combina el empuje anticipado del tumbao con articulación corta en semicorcheas para dialogar con las congas y el timbal.',
      anglo:
        'Blend classic tumbao anticipations with crisp 16th-note phrasing to lock tightly with percussion and modern Latin grooves.',
    },
    defaultBpm: 102,
    defaultRoot: 2,
    drumStyle: 'latino',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.2, velocity: 0.96 },
      { step: 3, semitone: 3, durationSteps: 1.4, velocity: 0.86 },
      { step: 6, semitone: 7, durationSteps: 2.2, velocity: 0.94 },
      { step: 9, semitone: 10, durationSteps: 1.5, velocity: 0.88 },
      { step: 11, semitone: 12, durationSteps: 1.5, velocity: 0.92 },
      { step: 12, semitone: 7, durationSteps: 1.8, velocity: 0.9 },
      { step: 14, semitone: 5, durationSteps: 1.8, velocity: 0.86 },
    ],
  },

  // ==================== REGIONAL MEXICANO / TUMBADO ====================
  {
    id: 'groove-corrido-tumbado',
    latinName: 'Corrido Tumbado / Bajeo Moderno (estilo Tololoche / Bajo Eléctrico)',
    angloName: 'Corrido Tumbado / Modern Bajeo (Tololoche & Electric Bass)',
    category: 'grooves',
    subGroup: 'regional-tumbado',
    genreLabel: 'Regional Mexicano / Tumbado',
    recommendedSubdivision: 'triplets',
    description:
      'Bajeo alternado característico (T · 5J en registro medio y quinta grave en la cuerda superior) con adorno escalonado T · 2M · 3M · 5J para enlazar cambios armónicos, ideal también en 5 cuerdas.',
    formulaSemitones: [0, 2, 4, 7],
    intervals: [0, 2, 4, 7],
    recommendedFingering: '2-4-1-4',
    bassTip: {
      latin:
        'Alterna T con la 5J grave rodando el dedo 2 a la cuerda superior (aprovecha la 5.ª cuerda si está activa) y articula el adorno T · 2M · 3M · 5J con peso y sabor de tololoche.',
      anglo:
        'Alternate R with the low 5th by rolling finger 2 to the thicker string (using the low B string when 5-string mode is active) and phrase the R · 2 · 3 · 5 walk-up with warm tololoche weight.',
    },
    defaultBpm: 116,
    defaultRoot: 0, // Do / C
    drumStyle: 'latino',
    recommendedTone: 'precision',
    swingAmount: 0.14,
    totalSteps: 32,
    sequence: [
      // Compás 1: Bajeo alternado T · 5J grave (cuerda superior) · T · 5J registro medio
      { step: 0, semitone: 0, durationSteps: 2.5, velocity: 0.98 },
      { step: 4, semitone: -5, durationSteps: 2.4, velocity: 0.92 },
      { step: 8, semitone: 0, durationSteps: 2.5, velocity: 0.96 },
      { step: 12, semitone: 7, durationSteps: 2.4, velocity: 0.9 },
      // Compás 2: Bajeo base + adorno escalonado T · 2M · 3M · 5J hacia el cambio armónico
      { step: 16, semitone: 0, durationSteps: 2.5, velocity: 0.98 },
      { step: 20, semitone: -5, durationSteps: 2.4, velocity: 0.92 },
      { step: 24, semitone: 0, durationSteps: 1.7, velocity: 0.92 },
      { step: 26, semitone: 2, durationSteps: 1.7, velocity: 0.88 },
      { step: 28, semitone: 4, durationSteps: 1.7, velocity: 0.92 },
      { step: 30, semitone: 7, durationSteps: 1.7, velocity: 0.95 },
    ],
  },
  {
    id: 'groove-cumbia-nortena',
    latinName: 'Cumbia Norteña / Sonidera Moderna',
    angloName: 'Modern Norteño / Sonidera Cumbia',
    category: 'grooves',
    subGroup: 'regional-tumbado',
    genreLabel: 'Regional Mexicano / Tumbado',
    recommendedSubdivision: 'eighths',
    description:
      'Línea bailable con rebote sobre la tríada y sexta (T · 3M · 5J · 6M · 5J), diseñada para pulir el control de duración de nota y cortes rítmicos limpios.',
    formulaSemitones: [0, 4, 7, 9],
    intervals: [0, 4, 7, 9],
    recommendedFingering: '2-1-4-1',
    bassTip: {
      latin:
        'Mantén la duración exacta en cada tiempo apagando con la mano izquierda antes del contratiempo del 2 y destaca el color bailable de la 6M en el tiempo 4 regresando limpio a la 5J.',
      anglo:
        'Keep crisp note-length control with left-hand muting before the "& of 2" syncopation, and highlight the playful 6th on beat 4 bouncing cleanly back to the 5th.',
    },
    defaultBpm: 104,
    defaultRoot: 7, // Sol / G
    drumStyle: 'latino',
    recommendedTone: 'precision',
    totalSteps: 32,
    sequence: [
      // Compás 1: T (1) · rebote 3M (2-y) · 5J (3) · 6M (4) · 5J (4-y)
      { step: 0, semitone: 0, durationSteps: 2.4, velocity: 0.96 },
      { step: 6, semitone: 4, durationSteps: 1.5, velocity: 0.88 },
      { step: 8, semitone: 7, durationSteps: 2.2, velocity: 0.94 },
      { step: 12, semitone: 9, durationSteps: 1.6, velocity: 0.92 },
      { step: 14, semitone: 7, durationSteps: 1.4, velocity: 0.88 },
      // Compás 2: Corte rítmico limpio en el 3 y cierre con rebote 6M · 5J
      { step: 16, semitone: 0, durationSteps: 2.4, velocity: 0.96 },
      { step: 22, semitone: 4, durationSteps: 1.5, velocity: 0.88 },
      { step: 24, semitone: 7, durationSteps: 1.6, velocity: 0.94 },
      { step: 28, semitone: 9, durationSteps: 1.5, velocity: 0.93 },
      { step: 30, semitone: 7, durationSteps: 1.4, velocity: 0.9 },
    ],
  },

  // ==================== NU-DISCO / HOUSE LATINO ====================
  {
    id: 'groove-nudisco-citypop',
    latinName: 'Nu-Disco / City Pop (Octavas Melódicas)',
    angloName: 'Nu-Disco / City Pop (Melodic Octaves)',
    category: 'grooves',
    subGroup: 'nu-disco-house',
    genreLabel: 'Nu-Disco / House Latino',
    recommendedSubdivision: 'sixteenths',
    description:
      'Groove bailable en octavas (T · 8va) con notas de paso en 7m y 5J, ideal para practicar limpieza, fluidez y muteo preciso en saltos de cuerda.',
    formulaSemitones: [0, 7, 10, 12],
    intervals: [0, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Usa dedos 1 y 3 en forma fija de octava y relaja ligeramente el dedo 1 al saltar a la 8va para silenciar la cuerda grave; enlaza con soltura los pasos por 7m y 5J.',
      anglo:
        'Keep fingers 1 and 3 locked in an octave shape, releasing pressure on finger 1 as you strike the octave for clean string-skip muting, then glide through the b7 and 5 passing notes.',
    },
    defaultBpm: 120,
    defaultRoot: 9, // La / A
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 32,
    sequence: [
      // Compás 1: Octavas melódicas T · 8va con paso por 7m y 5J
      { step: 0, semitone: 0, durationSteps: 1.4, velocity: 0.96 },
      { step: 2, semitone: 12, durationSteps: 1.4, velocity: 0.92 },
      { step: 4, semitone: 0, durationSteps: 1.4, velocity: 0.9 },
      { step: 6, semitone: 12, durationSteps: 1.4, velocity: 0.94 },
      { step: 8, semitone: 0, durationSteps: 1.3, velocity: 0.92 },
      { step: 10, semitone: 10, durationSteps: 1.4, velocity: 0.88 },
      { step: 12, semitone: 12, durationSteps: 1.5, velocity: 0.94 },
      { step: 14, semitone: 7, durationSteps: 1.4, velocity: 0.88 },
      // Compás 2: Doble empuje en semicorchea + frase melódica 7m · 5J · 7m · 8va
      { step: 16, semitone: 0, durationSteps: 1.4, velocity: 0.96 },
      { step: 18, semitone: 12, durationSteps: 1.3, velocity: 0.92 },
      { step: 20, semitone: 0, durationSteps: 1.3, velocity: 0.88 },
      { step: 21, semitone: 0, durationSteps: 1.0, velocity: 0.84 },
      { step: 22, semitone: 12, durationSteps: 1.5, velocity: 0.94 },
      { step: 24, semitone: 10, durationSteps: 1.4, velocity: 0.9 },
      { step: 26, semitone: 7, durationSteps: 1.4, velocity: 0.88 },
      { step: 28, semitone: 10, durationSteps: 1.4, velocity: 0.91 },
      { step: 30, semitone: 12, durationSteps: 1.4, velocity: 0.95 },
    ],
  },
  {
    id: 'groove-house-latino',
    latinName: 'House Latino / Pop Electrónico',
    angloName: 'Latin House / Electronic Pop',
    category: 'grooves',
    subGroup: 'nu-disco-house',
    genreLabel: 'Nu-Disco / House Latino',
    recommendedSubdivision: 'sixteenths',
    description:
      'Línea sincopada sobre pulso de pista, entrando con fuerza en los contratiempos (T · 5J · 7m · 8va) con articulación corta, seca y precisa.',
    formulaSemitones: [0, 7, 10, 12],
    intervals: [0, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Acentúa los contratiempos entre los bombos (el "y" de cada pulso) con notas cortas y ataque firme cerca del puente para lograr el empuje electrónico de pista.',
      anglo:
        'Punch every upbeat between the four-on-the-floor kicks with tight staccato articulation near the bridge pickup for crisp modern club energy.',
    },
    defaultBpm: 126,
    defaultRoot: 4, // Mi / E
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 32,
    sequence: [
      // Compás 1: Pulso de pista + contratiempos fuertes en T · 8va · 7m · 5J
      { step: 0, semitone: 0, durationSteps: 1.2, velocity: 0.96 },
      { step: 2, semitone: 0, durationSteps: 1.3, velocity: 0.92 },
      { step: 6, semitone: 12, durationSteps: 1.3, velocity: 0.95 },
      { step: 10, semitone: 10, durationSteps: 1.2, velocity: 0.9 },
      { step: 11, semitone: 7, durationSteps: 1.0, velocity: 0.88 },
      { step: 14, semitone: 10, durationSteps: 1.3, velocity: 0.93 },
      // Compás 2: Respuesta sincopada en semicorcheas con remate de octava
      { step: 16, semitone: 0, durationSteps: 1.2, velocity: 0.96 },
      { step: 18, semitone: 7, durationSteps: 1.3, velocity: 0.9 },
      { step: 22, semitone: 12, durationSteps: 1.3, velocity: 0.96 },
      { step: 25, semitone: 10, durationSteps: 1.1, velocity: 0.88 },
      { step: 26, semitone: 7, durationSteps: 1.2, velocity: 0.92 },
      { step: 29, semitone: 10, durationSteps: 1.1, velocity: 0.9 },
      { step: 30, semitone: 12, durationSteps: 1.2, velocity: 0.95 },
    ],
  },
];
