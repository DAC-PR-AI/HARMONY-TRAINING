export interface FeedbackFormData {
  employeeName: string;
  employeeId: string;
  department: string;
  usefulnessRating: string;
  overallEventRating: string;
  understandingOfVendataa: string;
  recommendation: string;
  keyTakeaway: string;
  suggestionsFeedback: string;
}

export type FeedbackFieldKey = keyof FeedbackFormData;

export type FeedbackFormErrors = Partial<Record<FeedbackFieldKey, string>>;

export interface FeedbackSubmissionPayload extends FeedbackFormData {
  idempotencyKey: string;
}

export interface FeedbackSubmissionReceipt {
  submissionId: string;
  submissionTimestamp: string;
  formattedTimestamp: string;
  employeeName: string;
  employeeId: string;
  department: string;
}

export interface SubmitFeedbackSuccessResponse {
  success: true;
  message: string;
  data: FeedbackSubmissionReceipt;
}

export interface SubmitFeedbackErrorResponse {
  success: false;
  error: string;
  fieldErrors?: FeedbackFormErrors;
}

export type SubmitFeedbackApiResponse =
  | SubmitFeedbackSuccessResponse
  | SubmitFeedbackErrorResponse;
