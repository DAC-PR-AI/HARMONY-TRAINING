import { RATING_SCALE } from '../config/event';
import type { FeedbackFormData, FeedbackFormErrors } from '../types/feedback';

export const INITIAL_FORM_DATA: FeedbackFormData = {
  name: '',
  team: '',
  trainingUsefulness: '',
  pitchConfidence: '',
  mostUsefulTakeaway: '',
  topicNeedingClarity: '',
  customerObjections: '',
  queries: '',
};

export function validateFeedbackForm(
  data: FeedbackFormData,
  teamOptions: readonly string[],
): FeedbackFormErrors {
  const errors: FeedbackFormErrors = {};

  if (!data.name.trim()) {
    errors.name = 'Please enter your name.';
  } else if (data.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }

  if (!data.team.trim()) {
    errors.team = 'Please select your team.';
  } else if (teamOptions.length > 0 && !teamOptions.includes(data.team)) {
    errors.team = 'Please select a valid team from the list.';
  }

  if (
    !RATING_SCALE.includes(
      data.trainingUsefulness as (typeof RATING_SCALE)[number],
    )
  ) {
    errors.trainingUsefulness = 'Please select a rating from 1 to 5.';
  }

  if (
    !RATING_SCALE.includes(
      data.pitchConfidence as (typeof RATING_SCALE)[number],
    )
  ) {
    errors.pitchConfidence = 'Please select a rating from 1 to 5.';
  }

  return errors;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
