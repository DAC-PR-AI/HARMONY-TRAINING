import { RATING_SCALE } from '../config/event';
import type { FeedbackFormData, FeedbackFormErrors } from '../types/feedback';

export const INITIAL_FORM_DATA: FeedbackFormData = {
  employeeName: '',
  employeeId: '',
  department: '',
  trainingUsefulness: '',
  pitchConfidence: '',
  mostUsefulTakeaway: '',
  topicNeedingClarity: '',
  customerObjections: '',
  queries: '',
};

export function validateFeedbackForm(
  data: FeedbackFormData,
  departmentOptions: readonly string[],
): FeedbackFormErrors {
  const errors: FeedbackFormErrors = {};

  if (!data.employeeName.trim()) {
    errors.employeeName = 'Please enter your full name.';
  } else if (data.employeeName.trim().length < 2) {
    errors.employeeName = 'Employee name must be at least 2 characters.';
  }

  if (!data.employeeId.trim()) {
    errors.employeeId = 'Please enter your Employee ID.';
  }

  if (!data.department.trim()) {
    errors.department = 'Please select your department.';
  } else if (
    departmentOptions.length > 0 &&
    !departmentOptions.includes(data.department)
  ) {
    errors.department = 'Please select a valid department from the list.';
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
