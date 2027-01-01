/** Words from the landings that need explaining. Written exactly as in the transcript. */
export const GLOSSARY: Record<string, string> = {
  '1201': 'The same kind of alarm as 1202: the computer has too much to do',
  '1202': 'The computer has too much to do, so it drops the less important work. Safe to go on',
  ACA: 'Attitude controller assembly: the stick that turns the lander',
  AELD: 'Ascent engine latching device: part of the switch for the engine that flies back up',
  AGS: 'Abort guidance system: the backup computer',
  'ATT hold': 'Attitude hold: the lander keeps pointing the same way until the commander moves the stick',
  'Contact light': 'A probe below the landing gear has touched the Moon',
  DECA: 'Descent engine control assembly: the electronics of the landing engine',
  'Delta-H': 'The difference between the height from the radar and from the computer',
  DPS: 'Descent propulsion system: the landing engine (say "dips")',
  DSKY: 'Display and keyboard: how the crew talks to the computer (say "diskey")',
  ECS: 'Environmental control system: air, water and temperature',
  'ED BATs': 'Explosive device batteries: they fire the small charges that open valves and separate the stages',
  FIDO: 'Flight dynamics officer: watches the path of the lander from Houston',
  GO: 'Everything is fine: continue',
  'H-dot': 'How fast the height changes: the speed up or down',
  'high gain': 'A strong antenna that has to point at the Earth',
  IFR: 'Instrument flight rules: flying by the instruments, because the dust hid the ground',
  LLTV: 'Lunar landing training vehicle: a strange flying machine on Earth to practise with',
  LPD: 'Landing point designator: marks on the window that show where the computer will land',
  MSFN: 'Manned Space Flight Network: the tracking stations on Earth (say "misfin")',
  NOUN: 'A number that tells the computer which data to use',
  OMNI: 'A weaker antenna that works in every direction',
  OX: 'Oxidizer: it makes the fuel burn where there is no air',
  P64: 'Program 64 of the computer: the approach, when the crew can see the landing place',
  P66: 'Program 66 of the computer: the commander steers, the computer holds the speed of the fall',
  PDI: 'Powered descent initiation: starting the engine for the landing',
  PGNS: 'Primary guidance and navigation system: the main computer (say "pings")',
  pitchover: 'The lander tips forward, and the crew sees the landing place for the first time',
  PRO: 'The Proceed key: tells the computer to go on',
  'Quantity light': 'A warning light: little fuel is left',
  RCS: 'Reaction control system: the small engines that turn the lander',
  SLEW: 'Pointing the antenna by hand',
  T1: 'The first check after landing: is it safe to stay?',
  TTCA: 'Thrust and translation controller assembly: the handle for the engine power',
  ullage: 'A short push from the small engines, so the fuel settles at the bottom of the tank',
  VERB: 'A number that tells the computer what to do',
  VOX: 'The microphone switches itself on when someone speaks',
}

const TERMS = new RegExp(`\\b(${Object.keys(GLOSSARY).join('|')})\\b`)

/** Cuts a line into parts. Every second part is a word from the glossary. */
export const splitTerms = (text: string) => text.split(TERMS)

/** The words that are explained and really said in these lines. */
export function termsSaid(lines: { text: string }[]): [term: string, meaning: string][] {
  const said = new Set(lines.flatMap(({ text }) => splitTerms(text)))
  return Object.entries(GLOSSARY).filter(([term]) => said.has(term))
}
