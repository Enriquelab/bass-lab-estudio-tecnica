import { getNoteDisplay, NoteNotation } from './musicTheory';
import { BassPattern } from './patterns';

export interface BassLegendDef {
  id: string;
  name: string;
  eraTag: string;
  specialty: string;
  keyContribution: string;
  listeningFocus: string;
  rightHandPlacement: string;
  chordQuality: {
    latinSuffix: string;
    angloSuffix: string;
  };
  patternTitle: string;
  pattern: BassPattern;
}

export function formatLegendChordContext(
  legend: BassLegendDef,
  rootPitchClass: number,
  notation: NoteNotation
): string {
  const rootDisp = getNoteDisplay(rootPitchClass, notation);
  const suffix =
    notation === 'latin'
      ? legend.chordQuality.latinSuffix
      : legend.chordQuality.angloSuffix;
  return `${rootDisp.label}${suffix}`;
}

export function formatLegendDegreeText(
  text: string,
  notation: NoteNotation
): string {
  if (notation === 'latin') return text;
  return text
    .replace(/\b9M\b/g, '9')
    .replace(/\b8va\b/g, '8ve')
    .replace(/\b7M\b/g, 'maj7')
    .replace(/\b7m\b/g, 'b7')
    .replace(/\b6M\b/g, '6')
    .replace(/\b5J\b/g, '5')
    .replace(/\b4J\b/g, '4')
    .replace(/\b3M\b/g, '3');
}

export function getLegendListeningFocus(
  legend: BassLegendDef,
  notation: NoteNotation
): string {
  return formatLegendDegreeText(legend.listeningFocus, notation);
}

export function getLegendPatternDescription(
  legend: BassLegendDef,
  notation: NoteNotation
): string {
  return formatLegendDegreeText(legend.pattern.description, notation);
}

export const BASS_LEGENDS: BassLegendDef[] = [
  {
    id: 'legend-jamerson',
    name: 'James Jamerson',
    eraTag: 'Motown · 1960s–70s',
    specialty: 'Soul · Motown & R&B Clásico',
    keyContribution:
      'Líneas melódicas cantables, cromatismos de aproximación y notas de paso en síncopa con un solo dedo ("The Hook"), convirtiendo el bajo en contramelodía protagonista.',
    listeningFocus:
      'Siente cómo la nota de paso cromática (#4 → 5J) y la anticipación al tiempo 3 impulsan el groove sin perder el centro armónico.',
    rightHandPlacement:
      'Zona del mástil con el índice ("The Hook") y apoyo suave de palma/espuma cerca del puente para un ataque redondo y profundo.',
    chordQuality: {
      latinSuffix: ' Mayor (I–IV–V Motown)',
      angloSuffix: ' Maj (I–IV–V Motown)',
    },
    patternTitle: 'Línea Melódica Motown con Cromatismo',
    pattern: {
      id: 'legend-pat-jamerson',
      latinName: 'James Jamerson · Línea Motown',
      angloName: 'James Jamerson · Motown Line',
      category: 'grooves',
      description:
        'Contramelodía sincopada estilo Motown combinando tríada mayor, cromatismo ascendente hacia la quinta y cierre melódico con sexta mayor y octava.',
      formulaSemitones: [0, 4, 5, 6, 7, 9, 12],
      intervals: [0, 4, 5, 6, 7, 9],
      degreeLabels: {
        6: { latin: '#4', anglo: '#4' },
      },
      recommendedFingering: '2-1-2-3-4',
      defaultBpm: 108,
      defaultRoot: 2, // Re / D
      drumStyle: 'motown',
      recommendedTone: 'precision',
      recommendedSubdivision: 'eighths',
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
        { step: 3, semitone: 4, durationSteps: 1.4, velocity: 0.88 },
        { step: 4, semitone: 5, durationSteps: 1.8, velocity: 0.86 },
        { step: 6, semitone: 6, durationSteps: 1.8, velocity: 0.84 },
        { step: 8, semitone: 7, durationSteps: 2.4, velocity: 0.94 },
        { step: 11, semitone: 9, durationSteps: 1.4, velocity: 0.88 },
        { step: 12, semitone: 12, durationSteps: 1.8, velocity: 0.92 },
        { step: 14, semitone: 9, durationSteps: 1.6, velocity: 0.85 },
      ],
    },
  },
  {
    id: 'legend-jaco',
    name: 'Jaco Pastorius',
    eraTag: 'Weather Report · 1970s–80s',
    specialty: 'Jazz Fusion · Fretless y Armónicos',
    keyContribution:
      'Redefinió el bajo fretless con semicorcheas precisas sobre la pastilla del puente, armónicos naturales, melodismo lírico y dominio magistral del espacio rítmico.',
    listeningFocus:
      'Alterna semicorcheas articuladas cerca del puente con silencios breves y fantasmas sutiles (X) para lograr ese empuje vocal y elástico.',
    rightHandPlacement:
      'Muy cerca de la pastilla del puente con dedos i–m firmes para ese tono nasal, definido y articulado característico del fretless.',
    chordQuality: {
      latinSuffix: '7 (Mixolidio Fusion)',
      angloSuffix: '7 (Mixolydian Fusion)',
    },
    patternTitle: 'Groove Fretless en Semicorcheas y Espacio',
    pattern: {
      id: 'legend-pat-jaco',
      latinName: 'Jaco Pastorius · Groove Fretless',
      angloName: 'Jaco Pastorius · Fretless Groove',
      category: 'grooves',
      description:
        'Idea en semicorcheas estilo fusion sobre acorde dominante (7m y 6M) con notas fantasmas percusivas y respiros rítmicos claros.',
      formulaSemitones: [0, 4, 7, 9, 10, 12],
      intervals: [0, 4, 7, 9, 10],
      recommendedFingering: '1-2-4',
      defaultBpm: 102,
      defaultRoot: 9, // La / A
      drumStyle: 'fusion',
      recommendedTone: 'fretless',
      recommendedSubdivision: 'sixteenths',
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 1.8, velocity: 0.96, articulation: 'fretless' },
        { step: 2, semitone: 0, durationSteps: 0.7, velocity: 0.6, articulation: 'ghost', ghostAttack: 'F', ghostStringOffset: 0 },
        { step: 3, semitone: 7, durationSteps: 1.4, velocity: 0.9, articulation: 'fretless' },
        { step: 6, semitone: 10, durationSteps: 1.2, velocity: 0.92, articulation: 'fretless' },
        { step: 7, semitone: 12, durationSteps: 1.8, velocity: 0.94, articulation: 'fretless' },
        { step: 10, semitone: 9, durationSteps: 1.4, velocity: 0.88, articulation: 'fretless' },
        { step: 12, semitone: 7, durationSteps: 1.4, velocity: 0.9, articulation: 'fretless' },
        { step: 14, semitone: 4, durationSteps: 1.5, velocity: 0.88, articulation: 'fretless' },
      ],
    },
  },
  {
    id: 'legend-marcus',
    name: 'Marcus Miller',
    eraTag: 'Modern Funk & Jazz · 1980s–Hoy',
    specialty: 'Slap Moderno · Funk & Dinámica',
    keyContribution:
      'Referente absoluto del slap moderno con dinámica quirúrgica, notas fantasmas (X) impecables, hammer-ons limpios y octavas con pegada cristalina.',
    listeningFocus:
      'Cuida el contraste entre el pulgar firme (T), las fantasmas muteadas (X) y el pop limpio (P) en la octava sin perder el groove.',
    rightHandPlacement:
      'Pulgar paralelo al final del diapasón para T, índice listo bajo la cuerda aguda para P y muteo limpio con mano izquierda en cada X.',
    chordQuality: {
      latinSuffix: 'm7 (Dórico Funk)',
      angloSuffix: 'm7 (Dorian Funk)',
    },
    patternTitle: 'Slap Dinámico con Hammer-On y Fantasmas (X)',
    pattern: {
      id: 'legend-pat-marcus',
      latinName: 'Marcus Miller · Slap Dinámico',
      angloName: 'Marcus Miller · Dynamic Slap',
      category: 'grooves',
      description:
        'Patrón de funk-slap con pulgar sobre tónica, dead notes (X), hammer-on de 7m a octava y pops nítidos que definen el lenguaje moderno del slap.',
      formulaSemitones: [0, 3, 5, 7, 10, 12],
      intervals: [0, 3, 5, 7, 10],
      recommendedFingering: '1-3-4',
      defaultBpm: 102,
      defaultRoot: 4, // Mi / E
      drumStyle: 'funk',
      recommendedTone: 'slap',
      recommendedSubdivision: 'sixteenths',
      hasSlapArticulations: true,
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 1.6, velocity: 0.98, articulation: 'slap', slapCode: 'T' },
        { step: 2, semitone: 0, durationSteps: 0.65, velocity: 0.64, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
        { step: 3, semitone: 12, durationSteps: 1.2, velocity: 0.94, articulation: 'pop', slapCode: 'P' },
        { step: 5, semitone: 0, durationSteps: 0.65, velocity: 0.62, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
        { step: 6, semitone: 10, durationSteps: 1.0, velocity: 0.9, articulation: 'slap', slapCode: 'T' },
        { step: 7, semitone: 12, durationSteps: 1.6, velocity: 0.92, articulation: 'finger', slapCode: 'H' },
        { step: 10, semitone: 7, durationSteps: 1.4, velocity: 0.92, articulation: 'slap', slapCode: 'T' },
        { step: 12, semitone: 0, durationSteps: 0.65, velocity: 0.62, articulation: 'ghost', slapCode: 'X', ghostAttack: 'P', ghostStringOffset: 2 },
        { step: 13, semitone: 10, durationSteps: 1.2, velocity: 0.94, articulation: 'pop', slapCode: 'P' },
        { step: 15, semitone: 0, durationSteps: 0.9, velocity: 0.88, articulation: 'slap', slapCode: 'T' },
      ],
    },
  },
  {
    id: 'legend-wooten',
    name: 'Victor Wooten',
    eraTag: 'Flecktones & Solo · 1990s–Hoy',
    specialty: 'Double Thumb · Técnica Percusiva',
    keyContribution:
      'Pionero del double thumb (pulgar abajo Tb↓ y arriba Tb↑ como púa), percusión sincronizada con ambas manos y virtuosismo siempre al servicio del groove.',
    listeningFocus:
      'Enfócate en igualar el golpe descendente (Tb↓) y ascendente (Tb↑) del pulgar antes de añadir el pop (P) y el ligado (H).',
    rightHandPlacement:
      'Pulgar inclinado al borde del diapasón para atravesar la cuerda abajo/arriba (Tb↓/Tb↑), muteando las cuerdas vecinas con palma e izquierda.',
    chordQuality: {
      latinSuffix: 'm7 (Pentatónica Percusiva)',
      angloSuffix: 'm7 (Percussive Pentatonic)',
    },
    patternTitle: 'Groove Percusivo con Double Thumb (Tb↓ / Tb↑)',
    pattern: {
      id: 'legend-pat-wooten',
      latinName: 'Victor Wooten · Double Thumb',
      angloName: 'Victor Wooten · Double Thumb',
      category: 'grooves',
      description:
        'Patrón de semicorcheas combinando doble ataque de pulgar (Tb↓ y Tb↑), dead notes (X), hammer-on en quinta y pop brillante en octava.',
      formulaSemitones: [0, 3, 5, 7, 10, 12],
      intervals: [0, 3, 5, 7, 10],
      recommendedFingering: '1-3-4',
      defaultBpm: 104,
      defaultRoot: 9, // La / A
      drumStyle: 'funk',
      recommendedTone: 'slap',
      recommendedSubdivision: 'sixteenths',
      hasSlapArticulations: true,
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 0.95, velocity: 0.98, articulation: 'slap', slapCode: 'Tb↓' },
        { step: 1, semitone: 0, durationSteps: 0.95, velocity: 0.88, articulation: 'slap', slapCode: 'Tb↑' },
        { step: 2, semitone: 12, durationSteps: 1.2, velocity: 0.95, articulation: 'pop', slapCode: 'P' },
        { step: 4, semitone: 0, durationSteps: 0.65, velocity: 0.62, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
        { step: 5, semitone: 5, durationSteps: 0.95, velocity: 0.9, articulation: 'slap', slapCode: 'Tb↓' },
        { step: 6, semitone: 7, durationSteps: 1.4, velocity: 0.92, articulation: 'finger', slapCode: 'H' },
        { step: 8, semitone: 0, durationSteps: 0.95, velocity: 0.96, articulation: 'slap', slapCode: 'Tb↓' },
        { step: 9, semitone: 0, durationSteps: 0.95, velocity: 0.86, articulation: 'slap', slapCode: 'Tb↑' },
        { step: 10, semitone: 10, durationSteps: 1.2, velocity: 0.94, articulation: 'pop', slapCode: 'P' },
        { step: 12, semitone: 0, durationSteps: 0.65, velocity: 0.62, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
        { step: 13, semitone: 3, durationSteps: 1.2, velocity: 0.9, articulation: 'slap', slapCode: 'T' },
        { step: 14, semitone: 12, durationSteps: 1.4, velocity: 0.95, articulation: 'pop', slapCode: 'P' },
      ],
    },
  },
  {
    id: 'legend-patitucci',
    name: 'John Patitucci',
    eraTag: 'Chick Corea · Jazz Moderno',
    specialty: 'Precisión Técnica · Registro Extendido',
    keyContribution:
      'Precisión técnica de referencia, articulación homogénea en bajos de 5 y 6 cuerdas, independencia de mano izquierda y fraseo melódico con extensiones de jazz.',
    listeningFocus:
      'Busca articulación fluida y volumen parejo al cruzar cuerdas hacia la 7M y la 9M manteniendo la postura compacta.',
    rightHandPlacement:
      'Zona intermedia entre pastillas con pulgar flotante (floating thumb) para silenciar cuerdas graves y mantener timbre parejo.',
    chordQuality: {
      latinSuffix: 'Maj9 (Jazz Extendido)',
      angloSuffix: 'Maj9 (Extended Jazz)',
    },
    patternTitle: 'Fraseo Melódico Maj9 en Registro Extendido',
    pattern: {
      id: 'legend-pat-patitucci',
      latinName: 'John Patitucci · Fraseo Maj9',
      angloName: 'John Patitucci · Maj9 Phrasing',
      category: 'arpegios',
      description:
        'Línea melódica de jazz contemporáneo conectando fundamental, 3M, 5J, 7M y 9M con cruces de cuerda limpios y fraseo equilibrado.',
      formulaSemitones: [0, 4, 7, 11, 12, 14],
      intervals: [0, 2, 4, 7, 11],
      degreeLabels: {
        14: { latin: '9M', anglo: '9' },
      },
      recommendedFingering: '2-1-4-3-1',
      defaultBpm: 112,
      defaultRoot: 0, // Do / C
      drumStyle: 'fusion',
      recommendedTone: 'jazz',
      recommendedSubdivision: 'eighths',
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 2.0, velocity: 0.96 },
        { step: 2, semitone: 4, durationSteps: 1.8, velocity: 0.88 },
        { step: 4, semitone: 7, durationSteps: 1.8, velocity: 0.9 },
        { step: 6, semitone: 11, durationSteps: 1.8, velocity: 0.9 },
        { step: 8, semitone: 14, durationSteps: 2.4, velocity: 0.95 },
        { step: 11, semitone: 12, durationSteps: 1.4, velocity: 0.88 },
        { step: 12, semitone: 11, durationSteps: 1.8, velocity: 0.86 },
        { step: 14, semitone: 7, durationSteps: 1.8, velocity: 0.9 },
      ],
    },
  },
  {
    id: 'legend-laboriel',
    name: 'Abraham Laboriel',
    eraTag: 'Sesionista Legendario · +4,000 Discos',
    specialty: 'Sesión · Gospel, Latin Jazz & Pop-Funk',
    keyContribution:
      'Solidez armónica incomparable en estudio, alegría rítmica, síncopa latina/gospel y dominio total del acompañamiento que hace crecer a toda la banda.',
    listeningFocus:
      'Mantén el empuje constante hacia el tiempo fuerte usando la anticipación sincopada en la quinta y la octava.',
    rightHandPlacement:
      'Zona media-cálida entre mástil y pastilla central, acercándote al puente en pasajes sincopados para mayor definición rítmica.',
    chordQuality: {
      latinSuffix: 'm7 (Groove Sesión Latin-Gospel)',
      angloSuffix: 'm7 (Latin-Gospel Session)',
    },
    patternTitle: 'Groove de Sesión con Empuje Sincopado',
    pattern: {
      id: 'legend-pat-laboriel',
      latinName: 'Abraham Laboriel · Groove de Sesión',
      angloName: 'Abraham Laboriel · Session Groove',
      category: 'grooves',
      description:
        'Acompañamiento sólido y energético con síncopa latina-gospel, enlace melódico 4J → 5J y remate firme en 7m → 8va.',
      formulaSemitones: [0, 3, 5, 7, 10, 12],
      intervals: [0, 3, 5, 7, 10],
      recommendedFingering: '1-3-4',
      defaultBpm: 114,
      defaultRoot: 2, // Re / D
      drumStyle: 'latino',
      recommendedTone: 'jazz',
      recommendedSubdivision: 'eighths',
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 2.4, velocity: 0.98 },
        { step: 3, semitone: 5, durationSteps: 1.2, velocity: 0.88 },
        { step: 4, semitone: 7, durationSteps: 2.0, velocity: 0.94 },
        { step: 6, semitone: 0, durationSteps: 0.7, velocity: 0.62, articulation: 'ghost', ghostAttack: 'F', ghostStringOffset: 0 },
        { step: 7, semitone: 10, durationSteps: 1.8, velocity: 0.92 },
        { step: 10, semitone: 12, durationSteps: 1.6, velocity: 0.94 },
        { step: 12, semitone: 7, durationSteps: 1.6, velocity: 0.9 },
        { step: 14, semitone: 3, durationSteps: 1.6, velocity: 0.88 },
      ],
    },
  },
  {
    id: 'legend-palladino',
    name: 'Pino Palladino',
    eraTag: 'D’Angelo · John Mayer · The Who',
    specialty: 'Neo-Soul · Pocket y Uso del Espacio',
    keyContribution:
      'Maestro del pocket profundo (ligeramente relajado atrás del pulso), economía de notas, tono cálido y silencios estratégicos que hacen respirar la canción.',
    listeningFocus:
      'Deja que cada silencio sea parte del groove: toca menos notas, más redondas y profundamente asentadas con el bombo.',
    rightHandPlacement:
      'Sobre la pastilla del mástil con toque relajado, cortando la duración con mano izquierda/derecha para dejar respirar el pocket.',
    chordQuality: {
      latinSuffix: 'm7 (Neo-Soul Pocket)',
      angloSuffix: 'm7 (Neo-Soul Pocket)',
    },
    patternTitle: 'Pocket Neo-Soul con Espacio y Respiración',
    pattern: {
      id: 'legend-pat-palladino',
      latinName: 'Pino Palladino · Pocket Neo-Soul',
      angloName: 'Pino Palladino · Neo-Soul Pocket',
      category: 'grooves',
      description:
        'Línea minimalista con gran peso rítmico, silencios expresivos, fantasma suave antes del tiempo 3 y bordado melódico 7m → 8va.',
      formulaSemitones: [0, 3, 5, 7, 10, 12],
      intervals: [0, 3, 5, 7, 10],
      recommendedFingering: '1-3-4',
      defaultBpm: 82,
      defaultRoot: 6, // Fa# / F#
      drumStyle: 'motown',
      recommendedTone: 'precision',
      recommendedSubdivision: 'sixteenths',
      swingAmount: 0.22,
      totalSteps: 16,
      sequence: [
        { step: 0, semitone: 0, durationSteps: 4.2, velocity: 0.96 },
        { step: 6, semitone: 0, durationSteps: 0.7, velocity: 0.58, articulation: 'ghost', ghostAttack: 'F', ghostStringOffset: 0 },
        { step: 7, semitone: 7, durationSteps: 2.6, velocity: 0.9 },
        { step: 10, semitone: 10, durationSteps: 1.4, velocity: 0.86 },
        { step: 12, semitone: 12, durationSteps: 1.8, velocity: 0.92 },
        { step: 14, semitone: 10, durationSteps: 1.5, velocity: 0.84 },
      ],
    },
  },
];
