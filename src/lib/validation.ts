import {
  OVERALL_RATING_OPTIONS,
  RECOMMENDATION_OPTIONS,
  UNDERSTANDING_OPTIONS,
  USEFULNESS_OPTIONS,
} from '../config/event';
import type { FeedbackFormData, FeedbackFormErrors } from '../types/feedback';

export const INITIAL_FORM_DATA: FeedbackFormData = {
  employeeName: '',
  employeeId: '',
  department: '',
  usefulnessRating: '',
  overallEventRating: '',
  understandingOfVendataa: '',
  recommendation: '',
  keyTakeaway: '',
  suggestionsFeedback: '',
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
    errors.department =
      departmentOptions.length === 0
        ? 'Department options have not been configured yet.'
        : 'Please select your department.';
  } else if (
    departmentOptions.length > 0 &&
    !departmentOptions.includes(data.department)
  ) {
    errors.department = 'Please select a valid department from the list.';
  }

  if (
    !USEFULNESS_OPTIONS.includes(
      data.usefulnessRating as (typeof USEFULNESS_OPTIONS)[number],
    )
  ) {
    errors.usefulnessRating = 'Please select how useful the event was for you.';
  }

  if (
    !OVERALL_RATING_OPTIONS.includes(
      data.overallEventRating as (typeof OVERALL_RATING_OPTIONS)[number],
    )
  ) {
    errors.overallEventRating = 'Please rate the overall event.';
  }

  if (
    !UNDERSTANDING_OPTIONS.includes(
      data.understandingOfVendataa as (typeof UNDERSTANDING_OPTIONS)[number],
    )
  ) {
    errors.understandingOfVendataa =
      'Please indicate whether the event improved your understanding.';
  }

  if (
    !RECOMMENDATION_OPTIONS.includes(
      data.recommendation as (typeof RECOMMENDATION_OPTIONS)[number],
    )
  ) {
    errors.recommendation =
      'Please indicate whether you would recommend similar future events.';
  }

  return errors;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
