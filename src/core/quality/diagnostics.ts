export const clarificationDiagnostics = {
  review: { code: 'CLARIFICATION_FULL_CHANGE_REQUIRED', message: 'Clarification must reference the latest passing full-change Review with a QUESTION finding.' },
  sequence: { code: 'CLARIFICATION_COMMIT_SEQUENCE_INVALID', message: 'Use a distinct committed descendant of basedOn.' },
  diff: { code: 'CLARIFICATION_PATH_CHECK_FAILED', message: 'Unable to read the committed clarification diff. Check repository access and both Git objects before retrying.' },
  paths: { code: 'CLARIFICATION_PATH_SCOPE_INVALID', message: 'Clarification may only change this Change directory or add or update its bound Design Records.' },
  opt: { code: 'CLARIFICATION_OPT_ALREADY_RECORDED', message: 'Clarification cannot be recorded after an Opt disposition. Do not reset Opt history; return to the applicable Review path.' },
} as const;

export const optSequenceDiagnostic = {
  code: 'OPT_COMMIT_SEQUENCE_INVALID',
  message: 'Each Opt baseCommit must match the reviewed, clarified or delivered baseline commit.',
} as const;

export const optReviewRequired = {
  code: 'FULL_CHANGE_REVIEW_REQUIRED',
  message: 'A passing full-change Review is required before recording Opt disposition.',
} as const;

export const optAlreadyDelivered = {
  code: 'OPT_ALREADY_DELIVERED',
  message: 'Delivered Opt history cannot be replaced by not_performed.',
} as const;

export const sealAssertionRequired = 'SEAL_ASSERTION_REQUIRED';
export const staleQualityRevision = 'STALE_QUALITY_REVISION';

export function qualityDiagnosticExitCode(code: string): 1 | 2 {
  return /^(?:INVALID_|UNSAFE_|MALFORMED_)/.test(code) ? 2 : 1;
}
