// Data for the "How AgentIQ answers a question" diagram. No DOM here.

export type StepId = 'question' | 'context' | 'plan' | 'tool' | 'check' | 'reply';

export interface Step {
  id: StepId;
  name: string;
  /** What Arnav built at this step, if anything. */
  mine?: string;
}

export const STEPS: Step[] = [
  { id: 'question', name: 'Question', mine: 'Frontend lead: the screens, in three languages' },
  { id: 'context', name: 'Find context' },
  { id: 'plan', name: 'Plan' },
  { id: 'tool', name: 'Use a tool', mine: 'Keeping imports from blocking the connection' },
  { id: 'check', name: 'Check the answer' },
  { id: 'reply', name: 'Reply', mine: 'Frontend lead: the screens, in three languages' },
];

export interface Beat {
  step: StepId;
  text: string;
}

/** One pass for the sample question. The tool step runs twice: GitHub, then Jira. */
export const BEATS: Beat[] = [
  { step: 'question', text: 'You ask: which pull requests have waited longest for review?' },
  { step: 'context', text: 'The agent looks up what it already knows about your team and the question.' },
  { step: 'plan', text: 'It decides which tools it needs: GitHub first, then Jira.' },
  { step: 'tool', text: 'It asks GitHub for open pull requests and how long each has waited.' },
  { step: 'tool', text: 'It asks Jira which tickets those pull requests belong to.' },
  { step: 'check', text: 'It checks that the answer matches the data it found.' },
  { step: 'reply', text: 'It replies in plain words, in the language you use.' },
];

export const BEAT_MS = 700;
