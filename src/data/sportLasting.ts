/**
 * Sport performance topic 4: lasting longer.
 * Maintainer note: official facts follow HPHS4059 Lecture 2 (Fitness Components)
 * and Lecture 3 (Introduction to Exercise Physiology). Learners never see course codes.
 * No mesh. The book-read flag hides the stage for the whole Learn and Quiz.
 * No prose muscle reminder. VO2max is an alias only, never a displayed official.
 * Bare "endurance" is rejected. Cardiorespiratory endurance stays tap-only.
 * Do not official the Energy Systems table line about unlimited substrates,
 * 220-age, training-zone tables, or the 25-to-75 decline.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch.ts'

export type LastingLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

export type LastingTypeStep = {
  kind: 'type'
  id: string
  region: string
  prompt: string
  official: string
  aliases: readonly string[]
  hint: string
  reveal: string
  choices?: readonly string[]
  rejects?: readonly { aliases: readonly string[]; message: string }[]
}

export type LastingQuizStep = LastingTypeStep

export const LASTING_SOURCES =
  'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.'

export const LASTING_LEARN: readonly LastingLearnCard[] = [
  {
    id: 'after-stronger',
    kicker: 'Sport · performance',
    title: 'After getting stronger',
    paragraphs: [
      'Every sport asks something different of the body. The demands of the sport already covered how to read that: which fitness components the activity needs, which energy systems the efforts use, and which major muscles and joints do the work. Getting faster covered speed and a short all-out effort. Getting stronger and more powerful covered muscular strength and power.',
      'This lesson is about lasting longer. Health-related fitness already named two kinds of endurance: cardiorespiratory endurance and muscular endurance. The three energy systems were already named: the ATP-PC system, the glycolytic system, and the oxidative system. This lesson goes deeper on what those endurance qualities are, how maximal oxygen uptake is defined and measured, and the training figures already given for aerobic and anaerobic work.',
      'This lesson does not reteach the full demand profile, and it does not reteach how a named muscle pulls on a bone — that stays in Anatomy of movement. It is not a programming course: it does not give a weekly plan, a periodization calendar, or a set of invented training zones. Later lessons cover changing direction and recovering well.',
    ],
  },
  {
    id: 'cardio',
    kicker: 'Endurance',
    title: 'Cardiorespiratory endurance',
    paragraphs: [
      'Cardiorespiratory endurance is a condition in which the body’s cardiovascular and respiratory systems function together, especially during exercise or work, to ensure that adequate oxygen is supplied to the working muscles to produce energy. It was already named in The demands of the sport as one of the health-related components. This lesson stays with that definition and goes deeper on how it is measured.',
      'Maximal oxygen uptake — also called maximal oxygen consumption — is a widely accepted standard measure for reflecting cardiorespiratory fitness, and a usual indicator for measuring oxygen intake. A common measuring unit is millilitres per kilogram per minute. It refers to the maximum oxygen, in millilitres, that one can consume in one minute per kilogram of body weight. The official name is maximal oxygen uptake, not the short abbreviation.',
      'Measurement examples include a distance run or walk for a fixed period of time, such as 9 minutes or 12 minutes, or over a fixed distance, such as 1 mile or 1.5 miles; a step test that measures the number of heart beats during the first minute of recovery after a 3-minute stepping exercise; a PACER test; and the Ruffier functional test. Those are examples, not a required testing battery and not a second official name for the component.',
      'The kind of exercise that focuses on cardiorespiratory endurance is running for 30 minutes, not a 100 metre sprint. A 100 metre sprint is a short all-out effort, already treated in Getting faster. The 30-minute example is an illustration, not a second official training dose; the target heart rate and duration come on a later page.',
    ],
  },
  {
    id: 'vo2',
    kicker: 'Oxygen uptake',
    title: 'Higher uptake, better fitness',
    paragraphs: [
      'Higher maximal oxygen uptake means better cardiorespiratory fitness. The maximal oxygen uptake of non-athletes is 30 to 40 millilitres per kilogram per minute, and 50 to 60 millilitres per kilogram per minute for athletes. The maximal oxygen uptake of elite marathon runners may be higher than 70 millilitres per kilogram per minute.',
      'Improved oxygen intake ability helps performance in aerobic exercises. That ability is determined by the tidal volume of the lungs, the blood oxygen capacity of the blood, cardiac output, and the metabolic rate of the skeletal muscles.',
      'Aerobic training refers to participation in prolonged periods of sub-maximal exercises such as swimming, running, and cycling. The energy for aerobic exercises comes mainly from the oxidation of glycogen, fat, and protein. When the muscles are supplied with enough oxygen, plenty of ATP is resynthesised and a little lactic acid is generated.',
      'This page does not turn those comparison figures into a ranked standard you have to hit, and it does not invent contribution percentages for a marathon or any other event.',
    ],
  },
  {
    id: 'aerobic-dose',
    kicker: 'Aerobic training',
    title: 'Target heart rate and duration',
    paragraphs: [
      'To improve the oxygen uptake, the target heart rate for training should be 60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes.',
      'That is the aerobic figure this lesson is here to teach. It is not an invented set of training zones, not a weekly plan, and not a sport-specific programme. The official wording is 60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes. Short abbreviations for heart rate are not the official name.',
      'This lesson does not teach a formula for estimating maximum heart rate, and it does not teach what happens to maximal oxygen uptake with age or when training stops. Those are later or different questions.',
    ],
  },
  {
    id: 'muscular-endurance',
    kicker: 'Endurance',
    title: 'Muscular endurance',
    paragraphs: [
      'Muscular endurance is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance. It was already named in The demands of the sport. This lesson treats it in its own right, not as a side note to strength.',
      'It is not muscular strength. Muscular strength is the maximal force a muscle or muscle group is able to generate in one trial, already named in Getting stronger and more powerful. Chinning and push-ups were already used there as mixed strength-and-endurance examples; this lesson does not make that pair a new official.',
      'Measurements named for muscular endurance are a 1-minute sit-up test, which counts the number of repetitions in 1 minute and tests the abdominal muscles’ endurance, and a flexed-arm hang, which counts seconds. Those tests are ways of measuring the component, not a second official name, and not a prescribed number of repetitions you should train.',
      'A 400 metre sprint and boxing are named as examples of work that can tax muscular endurance. This lesson does not make either one the unique official exercise, and it does not re-ask a 400 or 800 metre run as the official example of anaerobic activity lasting longer than 30 seconds — that official stays with The demands of the sport.',
    ],
  },
  {
    id: 'anaerobic-dose',
    kicker: 'Anaerobic training',
    title: 'Work to rest',
    paragraphs: [
      'Anaerobic training involves short all-out exercise efforts. If the exercise duration is less than 10 seconds, the body uses the ATP-PC system and does not generate a large amount of lactic acid. If the duration is longer than 30 seconds, the body generates a large amount of lactic acid; a 400 or 800 metre run is the typical example already taught in The demands of the sport. This page does not re-ask those officials. The ATP-PC system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise; that duration official also stays with the earlier lesson.',
      'Getting faster already taught that, to improve the ATP-PC system, the duration of exercise should be short, the rest should be long, and the training intensity must be high. This lesson attaches the figure: the minimum work-to-rest ratio is 1:3 or above.',
      'To improve the anaerobic glycolysis system, the duration of exercise should be relatively longer — about 1 to 2 minutes — and the rest is about 2 times the exercise time, a work-to-rest ratio of about 1:2. This aims to generate a large amount of lactic acid and helps muscles get accustomed to a high concentration of lactic acid during exercise. The training intensity is high.',
      'Anaerobic capacity is determined by the anaerobic glycolysis ability of the muscle groups and the body’s ability to buffer and tolerate lactic acid accumulation in the blood stream. This lesson does not give a weekly interval plan, and it does not invent sport-specific shift lengths or training zones.',
    ],
  },
  {
    id: 'later',
    kicker: 'Sport · performance',
    title: 'What this lesson does not teach',
    paragraphs: [
      'This lesson has given the training figures already printed for lasting longer: 60 to 85 percent of the maximum heart rate for at least 30 minutes, a minimum work-to-rest ratio of 1:3 or above for the ATP-PC system, and about 1 to 2 minutes of work with a work-to-rest ratio of about 1:2 for the anaerobic glycolysis system. It is not a periodization or programming course, and it does not invent training zones or a weekly plan.',
      'Later Sport performance topics, each as its own Learn and Quiz, are: changing direction (agility and movement quality); and recovering well (rest, load, staying ready).',
    ],
  },
]

const BARE_ENDURANCE =
  'The word endurance could mean cardiorespiratory endurance or muscular endurance. This blank is muscular endurance.'
const CARDIO_NOT_MUSCULAR =
  'Cardiorespiratory endurance is the cardiovascular and respiratory systems working together to supply oxygen. This blank is muscular endurance.'
const STRENGTH_NOT_MUSCULAR =
  'Muscular strength is maximal force in one trial, already named in Getting stronger and more powerful. This blank is muscular endurance.'
const POWER_NOT_MUSCULAR =
  'Power is maximum force in the shortest time, already named in Getting stronger and more powerful. This blank is muscular endurance.'
const EXAMPLE_NOT_MUSCULAR =
  'Those are examples or measurements, not the official name of the component. This blank is muscular endurance.'
const CARDIO_NOT_MEASURE =
  'Cardiorespiratory endurance is the component, not the standard measure. This blank is maximal oxygen uptake.'
const UNIT_NOT_MEASURE =
  'Millilitres per kilogram per minute is a common measuring unit, not the name of the measure. This blank is maximal oxygen uptake.'
const HEART_NOT_MEASURE =
  'Maximum heart rate is used in the aerobic training target, not as the name of this measure. This blank is maximal oxygen uptake.'
const OXYGEN_NOT_MEASURE =
  'Oxygen is what the measure tracks, not the name of the measure. This blank is maximal oxygen uptake.'
const AEROBIC_NOT_MEASURE =
  'Aerobic training is prolonged sub-maximal exercise, not the name of this measure. This blank is maximal oxygen uptake.'

export const LASTING_QUIZ: readonly LastingQuizStep[] = [
  {
    kind: 'type',
    id: 'type-muscular-endurance',
    region: 'NAME IT',
    prompt:
      'Type the health-related component that is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance.',
    official: 'muscular endurance',
    aliases: ['muscular endurance', 'muscle endurance'],
    hint: 'It is repeated contractions against resistance, not maximal force in one trial, and not the oxygen-supply component.',
    reveal:
      'Muscular endurance is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance. A 1-minute sit-up test and a flexed-arm hang are measurements, not second official names. Chinning and push-ups were already used as mixed strength-and-endurance examples, and they are not this blank. Cardiorespiratory endurance is a different quality: the cardiovascular and respiratory systems working together to supply oxygen. Muscular strength is maximal force in one trial. This blank is the component’s name, muscular endurance.',
    rejects: [
      { aliases: ['endurance'], message: BARE_ENDURANCE },
      { aliases: ['cardiorespiratory endurance'], message: CARDIO_NOT_MUSCULAR },
      { aliases: ['muscular strength', 'muscle strength', 'strength'], message: STRENGTH_NOT_MUSCULAR },
      { aliases: ['power', 'muscular power'], message: POWER_NOT_MUSCULAR },
      {
        aliases: [
          'chinning',
          'push-ups',
          'push ups',
          'pushups',
          'a 1-minute sit-up test',
          '1-minute sit-up test',
          '1 minute sit-up test',
          'flexed-arm hang',
          'flexed arm hang',
        ],
        message: EXAMPLE_NOT_MUSCULAR,
      },
    ],
  },
  {
    kind: 'type',
    id: 'type-oxygen-uptake',
    region: 'NAME IT',
    prompt:
      'Type the mid-length name of the widely accepted standard measure for reflecting cardiorespiratory fitness, also used as the indicator for measuring oxygen intake.',
    official: 'maximal oxygen uptake',
    aliases: [
      'maximal oxygen uptake',
      'maximal oxygen consumption',
      'maximum oxygen uptake',
      'maximum oxygen consumption',
      'VO2max',
      'VO2 max',
      'VO₂max',
      'vo2max',
    ],
    hint: 'The official name is mid-length. The short abbreviation is not what should be displayed.',
    reveal:
      'Maximal oxygen uptake, also called maximal oxygen consumption, is a widely accepted standard measure for reflecting cardiorespiratory fitness, and a usual indicator for measuring oxygen intake. A common unit is millilitres per kilogram per minute: the maximum oxygen, in millilitres, that one can consume in one minute per kilogram of body weight. The official displayed name is maximal oxygen uptake, not the short abbreviation, and not the component cardiorespiratory endurance.',
    rejects: [
      { aliases: ['cardiorespiratory endurance'], message: CARDIO_NOT_MEASURE },
      { aliases: ['millilitres per kilogram per minute'], message: UNIT_NOT_MEASURE },
      { aliases: ['maximum heart rate', 'maximal heart rate'], message: HEART_NOT_MEASURE },
      { aliases: ['oxygen'], message: OXYGEN_NOT_MEASURE },
      { aliases: ['aerobic training'], message: AEROBIC_NOT_MEASURE },
    ],
  },
  {
    kind: 'type',
    id: 'type-cardio',
    region: 'ENDURANCE',
    prompt:
      'Which health-related component is the cardiovascular and respiratory systems functioning together, especially during exercise or work, so that adequate oxygen is supplied to the working muscles to produce energy?',
    official: 'cardiorespiratory endurance',
    aliases: ['cardiorespiratory endurance'],
    choices: ['cardiorespiratory endurance', 'muscular endurance', 'muscular strength'],
    hint: 'This is the oxygen-supply component, not repeated contractions, and not force in one trial.',
    reveal:
      'Cardiorespiratory endurance is a condition in which the body’s cardiovascular and respiratory systems function together, especially during exercise or work, to ensure that adequate oxygen is supplied to the working muscles to produce energy. Muscular endurance is repeated contractions against resistance. Muscular strength is maximal force in one trial, already named in Getting stronger and more powerful. Maximal oxygen uptake is the standard measure of cardiorespiratory fitness, not the name of the component.',
  },
  {
    kind: 'type',
    id: 'type-unit',
    region: 'OXYGEN',
    prompt: 'What is a common measuring unit of maximal oxygen uptake?',
    official: 'millilitres per kilogram per minute',
    aliases: ['millilitres per kilogram per minute'],
    choices: ['millilitres per kilogram per minute', 'percent of maximum heart rate', 'repetitions in one minute'],
    hint: 'It is the maximum oxygen, in millilitres, that one can consume in one minute per kilogram of body weight.',
    reveal:
      'A common measuring unit of maximal oxygen uptake is millilitres per kilogram per minute. It refers to the maximum oxygen, in millilitres, that one can consume in one minute per kilogram of body weight. Percent of maximum heart rate is used in the aerobic training target, not as this unit. Repetitions in one minute belong to the 1-minute sit-up test for muscular endurance. Short forms such as ml/kg/min may be recognised as the same unit, but they are not the displayed official.',
  },
  {
    kind: 'type',
    id: 'type-comparison',
    region: 'OXYGEN',
    prompt: 'Which comparison figures are given for maximal oxygen uptake?',
    official:
      '30 to 40 millilitres per kilogram per minute for non-athletes, 50 to 60 for athletes, and maybe higher than 70 for elite marathon runners',
    aliases: [
      '30 to 40 millilitres per kilogram per minute for non-athletes, 50 to 60 for athletes, and maybe higher than 70 for elite marathon runners',
    ],
    choices: [
      '30 to 40 millilitres per kilogram per minute for non-athletes, 50 to 60 for athletes, and maybe higher than 70 for elite marathon runners',
      '50 to 60 millilitres per kilogram per minute for non-athletes, 30 to 40 for athletes, and maybe higher than 70 for elite marathon runners',
      '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
    ],
    hint: 'Non-athletes are given the lower range, athletes the middle range, and elite marathon runners may be higher than 70. The unit is millilitres per kilogram per minute.',
    reveal:
      'Higher maximal oxygen uptake means better cardiorespiratory fitness. The figures given are 30 to 40 millilitres per kilogram per minute for non-athletes, 50 to 60 for athletes, and maybe higher than 70 for elite marathon runners. Swapping the non-athlete and athlete ranges is not the official. The 60 to 85 percent figure is the aerobic training target, not a comparison of maximal oxygen uptake.',
  },
  {
    kind: 'type',
    id: 'type-aerobic',
    region: 'AEROBIC',
    prompt: 'What is aerobic training?',
    official: 'participation in prolonged periods of sub-maximal exercises',
    aliases: ['participation in prolonged periods of sub-maximal exercises'],
    choices: [
      'participation in prolonged periods of sub-maximal exercises',
      'short all-out exercise efforts',
      'the maximal force a muscle or muscle group is able to generate in one trial',
    ],
    hint: 'Think of prolonged sub-maximal work such as swimming, running, or cycling, not a short all-out effort.',
    reveal:
      'Aerobic training refers to participation in prolonged periods of sub-maximal exercises such as swimming, running, and cycling. The energy comes mainly from the oxidation of glycogen, fat, and protein, and when enough oxygen is supplied, plenty of ATP is resynthesised and a little lactic acid is generated. Short all-out efforts are anaerobic training. Maximal force in one trial is muscular strength, not this definition.',
  },
  {
    kind: 'type',
    id: 'type-aerobic-dose',
    region: 'AEROBIC',
    prompt: 'To improve oxygen uptake, what should the target heart rate and duration be?',
    official: '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
    aliases: ['60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes'],
    choices: [
      '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
      'a minimum work-to-rest ratio of 1:3 or above',
      'about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2',
    ],
    hint: 'The target is a percentage of maximum heart rate, and the duration is at least half an hour.',
    reveal:
      'To improve the oxygen uptake, the target heart rate for training should be 60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes. That is not an invented set of training zones. The 1:3 and 1:2 figures are anaerobic work-to-rest guidance, taught on a later card, not this aerobic target. Short abbreviations such as HR are not the displayed official.',
  },
  {
    kind: 'type',
    id: 'type-atp-pc-ratio',
    region: 'ANAEROBIC',
    prompt: 'To improve the ATP-PC system, what is the minimum work-to-rest ratio?',
    official: 'a minimum work-to-rest ratio of 1:3 or above',
    aliases: ['a minimum work-to-rest ratio of 1:3 or above'],
    choices: [
      'a minimum work-to-rest ratio of 1:3 or above',
      'a work-to-rest ratio of about 1:2',
      '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
    ],
    hint: 'Getting faster already taught short work, long rest, and high intensity. This question asks for the minimum ratio that goes with that guidance.',
    reveal:
      'To improve the ATP-PC system, the duration of exercise should be short, the rest should be long, and the training intensity must be high — already taught in Getting faster. This lesson attaches the figure: the minimum work-to-rest ratio is 1:3 or above. About 1:2, with about 1 to 2 minutes of work, is the guidance for the anaerobic glycolysis system, not for the ATP-PC system. The 60 to 85 percent figure is the aerobic target, not this ratio.',
  },
  {
    kind: 'type',
    id: 'type-glycolysis-dose',
    region: 'ANAEROBIC',
    prompt: 'To improve the anaerobic glycolysis system, how long should the work last, and what is the work-to-rest ratio?',
    official: 'about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2',
    aliases: ['about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2'],
    choices: [
      'about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2',
      'a minimum work-to-rest ratio of 1:3 or above, with work as short as 3 to 15 seconds',
      '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
    ],
    hint: 'The work is relatively longer than an ATP-PC effort, about one to two minutes, and the rest is about twice the exercise time.',
    reveal:
      'To improve the anaerobic glycolysis system, the duration of exercise should be relatively longer — about 1 to 2 minutes — and the rest is about 2 times the exercise time, a work-to-rest ratio of about 1:2. The aim is to generate a large amount of lactic acid and help muscles get accustomed to a high concentration of it, and the training intensity is high. The 1:3 or above figure is the minimum work-to-rest ratio for the ATP-PC system. The 3 to 15 seconds duration official stays with The demands of the sport; it is not this training figure. The 60 to 85 percent figure is the aerobic target.',
  },
  {
    kind: 'type',
    id: 'type-endurance-measures',
    region: 'ENDURANCE',
    prompt: 'Which measurements are named for muscular endurance?',
    official: 'a 1-minute sit-up test and a flexed-arm hang',
    aliases: ['a 1-minute sit-up test and a flexed-arm hang'],
    choices: ['a 1-minute sit-up test and a flexed-arm hang', 'a one-repetition maximum and a handgrip test', 'a 50 metre sprint'],
    hint: 'One test counts repetitions in a minute, and the other counts seconds. They are not the one-trial strength tests.',
    reveal:
      'Muscular endurance is measured, in this lesson, by a 1-minute sit-up test, which counts the number of repetitions in 1 minute and tests the abdominal muscles’ endurance, and by a flexed-arm hang, which counts seconds. Those tests are not a prescribed training number, and not a second official name for the component. A one-repetition maximum and a handgrip test are measurements of muscular strength, already taught in Getting stronger and more powerful. A 50 metre sprint is a measurement example for speed, already taught in Getting faster. Chinning and push-ups are not this official; they were already used as mixed strength-and-endurance examples.',
  },
]

function compactNorm(raw: string): string {
  return normalizeAnswerText(raw).replace(/\s+/g, '')
}

function isProperPrefixOfAlias(typed: string, aliases: readonly string[]): boolean {
  const compact = compactNorm(typed)
  if (!compact) return false
  return aliases.some((alias) => {
    const other = compactNorm(alias)
    return other.length > compact.length && other.startsWith(compact)
  })
}

export function lastingTypeMatch(
  step: LastingTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function lastingTypeReject(
  step: LastingTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'confirm',
): string | null {
  if (!step.rejects) return null
  for (const reject of step.rejects) {
    if (!matchAliases(typed, reject.aliases, 'confirm', reject.aliases[0] ?? '')) continue
    if (mode === 'live' && isProperPrefixOfAlias(typed, step.aliases)) continue
    return reject.message
  }
  return null
}
