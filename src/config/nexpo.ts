export interface Team {
  id: string;
  name: string;
}

export const TEAMS: Team[] = [
  { id: "team-1", name: "Team 1" },
  { id: "team-2", name: "Team 2" },
  { id: "team-3", name: "Team 3" },
  { id: "team-4", name: "Team 4" },
  { id: "team-5", name: "Team 5" },
  { id: "team-6", name: "Team 6" },
  { id: "team-7", name: "Team 7" },
  { id: "team-8", name: "Team 8" },
  { id: "team-9", name: "Team 9" },
  { id: "team-10", name: "Team 10" },
];

export const VOTING_CATEGORIES = [
  {
    key: "fancy_design",
    title: "Fancy Design",
    description: "Best visual craft, aesthetics, and user experience.",
  },
  {
    key: "clever_engineering",
    title: "Clever Engineering",
    description: "Most impressive technical execution and problem-solving.",
  },
  {
    key: "bold_marketing",
    title: "Bold Marketing",
    description: "Strongest pitch, storytelling, and booth presence.",
  },
] as const;

export type CategoryKey = (typeof VOTING_CATEGORIES)[number]["key"];

export const FEEDBACK_QUESTIONS = {
  rating_q1: {
    label: "How would you rate your overall NEXPO experience today?",
    required: true,
    min: 1,
    max: 5,
  },
  rating_q2: {
    label: "How engaging were the team demos and prototypes? (Optional)",
    required: false,
    min: 1,
    max: 5,
  },
  text_q1: {
    label: "What stood out to you the most at NEXPO?",
    placeholder: "Share a highlight from the event...",
    required: true,
  },
  text_q2: {
    label: "Any ideas or feedback for future NEPPI events? (Optional)",
    placeholder: "Write your thoughts here...",
    required: false,
  },
};