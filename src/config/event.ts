export const EVENT_CONFIG = {
  companyName: 'DAC DEVELOPERS',
  formTitle: 'Vendataa Senior Living – Event Feedback Form',
  eventName: 'Vendataa Senior Living Event',
  location: 'Harrmony Site',
  description:
    'Thank you for attending the session at Harrmony Site. Please share your feedback and any queries below so we can support you effectively.',
  thankYouMessage:
    'Thank you for sharing your feedback! Your response has been successfully recorded.',
} as const;

export const RATING_SCALE = ['1', '2', '3', '4', '5'] as const;

export type RatingValue = (typeof RATING_SCALE)[number];
