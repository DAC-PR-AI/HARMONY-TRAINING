export const EVENT_CONFIG = {
  companyName: 'DAC DEVELOPERS',
  formTitle: 'Vendataa Senior Living – Event Feedback Form',
  eventName: 'Vendataa Senior Living Event',
  location: 'Harmony Site',
  description:
    'Thank you for attending the Vendataa Senior Living event at Harmony Site. Please share your feedback to help us understand the effectiveness of the event and identify areas for improvement.',
  thankYouMessage:
    'Thank you for sharing your feedback! Your response has been successfully recorded.',
  /**
   * Place the official DAC Developers logo in the `public/` folder as
   * `dac-logo.png` (or `.svg`, `.webp`, `.jpg`). The header automatically
   * detects and displays the uploaded file without substituting any other logo.
   */
  logoCandidates: [
    '/dac-logo.png',
    '/dac-logo.svg',
    '/dac-logo.webp',
    '/dac-logo.jpg',
  ],
} as const;

export const USEFULNESS_OPTIONS = [
  'Extremely Useful',
  'Very Useful',
  'Moderately Useful',
  'Slightly Useful',
  'Not Useful',
] as const;

export const OVERALL_RATING_OPTIONS = [
  'Excellent',
  'Very Good',
  'Good',
  'Average',
  'Needs Improvement',
] as const;

export const UNDERSTANDING_OPTIONS = [
  'Yes, significantly',
  'Yes, to some extent',
  'No, not much',
  'Not at all',
] as const;

export const RECOMMENDATION_OPTIONS = [
  'Definitely Yes',
  'Yes',
  'Maybe',
  'No',
] as const;

export type UsefulnessOption = (typeof USEFULNESS_OPTIONS)[number];
export type OverallRatingOption = (typeof OVERALL_RATING_OPTIONS)[number];
export type UnderstandingOption = (typeof UNDERSTANDING_OPTIONS)[number];
export type RecommendationOption = (typeof RECOMMENDATION_OPTIONS)[number];
