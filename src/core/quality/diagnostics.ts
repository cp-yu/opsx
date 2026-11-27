export const clarificationDiagnostics = {
  review: {
    code: 'CLARIFICATION_FULL_CHANGE_REQUIRED',
    message: 'Clarification must reference the latest passing full-change Review with a QUESTION finding.',
    condition: 'basedOn must equal the commit of the latest full-change Review. That Review itself must be PASS and contain a finding starting with QUESTION [; an older PASS does not qualify.',
  },
  sequence: { code: 'CLARIFICATION_COMMIT_SEQUENCE_INVALID', message: 'Use a distinct committed descendant of basedOn.' },
  diff: { code: 'CLARIFICATION_PATH_CHECK_FAILED', message: 'Unable to read the committed clarification diff. Check repository access and both Git objects before retrying.' },
  paths: { code: 'CLARIFICATION_PATH_SCOPE_INVALID', message: 'Clarification may only change this Change directory or add or update its bound Design Records.' },
  opt: { code: 'CLARIFICATION_OPT_ALREADY_RECORDED', message: 'Clarification cannot be recorded after an Opt disposition. Do not reset Opt history; return to the applicable Review path.' },
} as const;

export const optSequenceDiagnostic = {
  code: 'OPT_COMMIT_SEQUENCE_INVALID',
  message: 'Each Opt baseCommit must match the reviewed, clarified or delivered baseline commit.',
  condition: 'Within a batch, baseCommit must equal the preceding opinion’s resultCommit. For the first opinion, use the last delivery’s resultCommit, superseded by the latest non-clarification PASS recorded after that delivery on its result or a Git descendant. Before any delivery, use the effective clarification if present, otherwise the passing full-change Review commit.',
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

export const reviewCommitNotAdvanced = {
  code: 'REVIEW_COMMIT_NOT_ADVANCED',
  message: 'A passing re-review after failure must bind a different Git commit.',
  condition: 'For the same non-clarification Review kind, a PASS after a FAIL must use a different Git commit.',
} as const;

export const duplicateOptId = { code: 'DUPLICATE_OPT_ID', message: 'Opt opinion identity already exists.' } as const;
export const sealReviewRequired = {
  code: 'FULL_CHANGE_REVIEW_REQUIRED',
  message: 'A passing full-change Review and passing latest opinion for each reviewed kind are required before Seal.',
} as const;
export const sealOptRequired = { code: 'OPT_DISPOSITION_REQUIRED', message: 'Record delivered Opt or not_performed before Seal.' } as const;
export const sealReviewDiagnostics = {
  POST_OPT_REVIEW_REQUIRED: 'After the latest delivery that changed the commit, the latest full-change or latest incremental Review must be a PASS recorded after that delivery and bound to its result or a Git descendant.',
  SEAL_REVIEW_COMMIT_MISMATCH: 'Seal must bind the post-Opt reviewed commit.',
} as const;
export const conflictingInputSources = { code: 'INVALID_INPUT_SOURCE', message: '--input and --from are mutually exclusive.' } as const;
export const invalidRevision = { code: 'INVALID_QUALITY_REVISION', message: '--version requires a non-negative integer written with decimal digits only (for example, 0).' } as const;
export const missingQualityPayload = {
  code: 'INVALID_INPUT',
  message: 'Provide a JSON payload with --input, --from, or non-interactive stdin. With terminal stdin, --input or --from is required.',
} as const;

export const qualityInputDiagnostics = {
  common: [
    conflictingInputSources,
    invalidRevision,
    { code: staleQualityRevision, message: '--version must match the current record revision.' },
    missingQualityPayload,
    { code: 'INVALID_GIT_COMMIT', message: 'Commit must be a full Git object ID.' },
    { code: 'GIT_COMMIT_NOT_FOUND', message: 'Referenced Git commits must exist.' },
  ],
  review: [
    { code: reviewCommitNotAdvanced.code, message: reviewCommitNotAdvanced.condition },
    { code: clarificationDiagnostics.review.code, message: clarificationDiagnostics.review.condition },
    clarificationDiagnostics.sequence, clarificationDiagnostics.paths,
    { code: clarificationDiagnostics.opt.code, message: 'A clarification requires no recorded Opt disposition.' },
    { code: clarificationDiagnostics.diff.code, message: 'Both Git objects and the committed clarification diff must be readable.' },
  ],
  opt: [optReviewRequired, optAlreadyDelivered, duplicateOptId, { code: optSequenceDiagnostic.code, message: optSequenceDiagnostic.condition }],
  seal: [sealReviewRequired, sealOptRequired, { code: sealAssertionRequired, message: 'canRun and testsExpectedToPass must both be true.' },
    ...Object.entries(sealReviewDiagnostics).map(([code, message]) => ({ code, message }))],
} as const;

export function qualityDiagnosticExitCode(code: string): 1 | 2 {
  return /^(?:INVALID_|UNSAFE_|MALFORMED_)/.test(code) ? 2 : 1;
}
