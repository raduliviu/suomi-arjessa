import type { StepId } from '../content/types.ts'

export const steps: { id: StepId; name: string; about: string }[] = [
  { id: 'listen', name: 'Listen in', about: 'A short café conversation' },
  { id: 'phrases', name: 'Phrases', about: 'What you say, and what they ask you' },
  { id: 'pattern', name: 'One coffee, two coffees', about: 'Spot what changes after a number' },
  { id: 'ear', name: 'Train your ear', about: 'Long and short sounds' },
  { id: 'roleplay', name: 'Order from the barista', about: 'Put it all together' },
  { id: 'quick', name: 'Quick round', about: 'The same phrases, a little faster' },
  { id: 'mission', name: 'Order a real coffee', about: 'Your mission in Finland' },
]
export const after = (id: StepId) => steps[steps.findIndex((s) => s.id === id) + 1]!
