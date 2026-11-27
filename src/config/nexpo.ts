export interface Team {
  id: string;
  name: string;
}

export const TEAMS: Team[] = [
  { id: "team-1", name: "Love Light" },
  { id: "team-2", name: "Hellow Fellow" },
  { id: "team-3", name: "Little Post" },
  { id: "team-4", name: "Echo" },
  { id: "team-5", name: "Cool Loop" },
  { id: "team-6", name: "Slowboard" },
  { id: "team-7", name: "Suspy" },
  { id: "team-8", name: "Annikki" },
  { id: "team-9", name: "Grammofax" },
  { id: "team-10", name: "Biocular" },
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

export interface RatingQuestion {
  id: string;
  label: string;
  required: boolean;
}

export interface TextQuestion {
  id: string;
  label: string;
  placeholder: string;
  required: boolean;
}

export interface FeedbackConfig {
  ratingScale: 5 | 10;
  ratingQuestions: RatingQuestion[];
  textQuestions: TextQuestion[];
}

export const DEFAULT_FEEDBACK_CONFIG: FeedbackConfig = {
  ratingScale: 5,
  ratingQuestions: [
    {
      id: "rating-1",
      label: "How would you rate your overall NEXPO experience today?",
      required: true,
    },
    {
      id: "rating-2",
      label: "How engaging were the team demos and prototypes?",
      required: false,
    },
  ],
  textQuestions: [
    {
      id: "text-1",
      label: "What stood out to you the most at NEXPO?",
      placeholder: "Share a highlight from the event...",
      required: true,
    },
    {
      id: "text-2",
      label: "Any ideas or feedback for future NEPPI events?",
      placeholder: "Write your thoughts here...",
      required: false,
    },
  ],
};

export function resolveFeedbackConfig(raw: unknown): FeedbackConfig {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_FEEDBACK_CONFIG;
  }

  const data = raw as Record<string, unknown>;
  const ratingScale: 5 | 10 = data.ratingScale === 10 ? 10 : 5;

  // Backward compatibility if an older object format was previously saved
  if (!Array.isArray(data.ratingQuestions) && data.rating_q1) {
    const r1 = data.rating_q1 as { label?: string; required?: boolean };
    const r2 = data.rating_q2 as { label?: string; required?: boolean } | undefined;
    const t1 = data.text_q1 as { label?: string; placeholder?: string; required?: boolean } | undefined;
    const t2 = data.text_q2 as { label?: string; placeholder?: string; required?: boolean } | undefined;

    return {
      ratingScale,
      ratingQuestions: [
        {
          id: "rating-1",
          label: r1.label || DEFAULT_FEEDBACK_CONFIG.ratingQuestions[0].label,
          required: r1.required ?? true,
        },
        ...(r2
          ? [
              {
                id: "rating-2",
                label: r2.label || DEFAULT_FEEDBACK_CONFIG.ratingQuestions[1].label,
                required: r2.required ?? false,
              },
            ]
          : []),
      ],
      textQuestions: [
        ...(t1
          ? [
              {
                id: "text-1",
                label: t1.label || DEFAULT_FEEDBACK_CONFIG.textQuestions[0].label,
                placeholder: t1.placeholder || "",
                required: t1.required ?? true,
              },
            ]
          : []),
        ...(t2
          ? [
              {
                id: "text-2",
                label: t2.label || DEFAULT_FEEDBACK_CONFIG.textQuestions[1].label,
                placeholder: t2.placeholder || "",
                required: t2.required ?? false,
              },
            ]
          : []),
      ],
    };
  }

  const ratingQuestions: RatingQuestion[] = Array.isArray(data.ratingQuestions)
    ? data.ratingQuestions
        .filter((q): q is RatingQuestion => Boolean(q && typeof q === "object" && typeof q.id === "string"))
        .map((q, idx) => ({
          id: q.id,
          label:
            typeof q.label === "string" && q.label.trim()
              ? q.label
              : `Rating Question ${idx + 1}`,
          required: Boolean(q.required),
        }))
    : DEFAULT_FEEDBACK_CONFIG.ratingQuestions;

  const textQuestions: TextQuestion[] = Array.isArray(data.textQuestions)
    ? data.textQuestions
        .filter((q): q is TextQuestion => Boolean(q && typeof q === "object" && typeof q.id === "string"))
        .map((q, idx) => ({
          id: q.id,
          label:
            typeof q.label === "string" && q.label.trim()
              ? q.label
              : `Feedback Question ${idx + 1}`,
          placeholder: typeof q.placeholder === "string" ? q.placeholder : "",
          required: Boolean(q.required),
        }))
    : DEFAULT_FEEDBACK_CONFIG.textQuestions;

  return {
    ratingScale,
    ratingQuestions,
    textQuestions,
  };
}