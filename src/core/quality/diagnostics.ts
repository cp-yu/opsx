export const clarificationDiagnostics = {
  review: {
    code: 'CLARIFICATION_FULL_CHANGE_REQUIRED',
    message: 'Clarification must reference the latest passing full-change Review with a QUESTION finding.',
    condition: 'basedOn must equal the commit of the latest full-change Review. That Review itself must be PASS and contain a finding starting with QUESTION [; an older PASS does not qualify.',
  },
  sequence: { code: 'CLARIFICATION_COMMIT_SEQUENCE_INVALID', message: 'Use a distinct committed descendant of basedOn.' },
  diff: { code: 'CLARIFICATION_PATH_CHECK_FAILED', message: 'Unable to read the committed clarification diff. Check repository access and both Git objects before retrying.' },
  paths: {
    code: 'CLARIFICATION_PATH_SCOPE_INVALID',
    message: 'Clarification may only change this Change directory or add or update its bound Design Records.',
    condition: 'The committed diff may change paths within this Change directory or add or modify a Design Record. A Record must be a valid regular file bound to this Change in the new commit and, for a modification, also in the base commit.',
  },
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
  condition: 'The latest full-change Review must be PASS before recording either Opt disposition; an older PASS does not qualify.',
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
  POST_OPT_REVIEW_REQUIRED: 'A later full-change or incremental PASS on the delivered result or its Git descendant is required.',
  SEAL_REVIEW_COMMIT_MISMATCH: 'Seal must bind the post-Opt reviewed commit.',
} as const;
export const conflictingInputSources = {
  code: 'INVALID_INPUT_SOURCE',
  message: '--input and --from are mutually exclusive.',
  condition: 'Do not supply non-empty values for both --input and --from. A non-empty --from must name a readable file; --from= is ignored.',
} as const;
export const invalidQualityChange = {
  code: 'INVALID_CHANGE',
  message: '<change-name> must be a valid kebab-case directory name under .xirang/changes in the current project.',
} as const;
export const invalidRevision = {
  code: 'INVALID_QUALITY_REVISION',
  message: 'A non-negative --version revision is required.',
  condition: '--version requires a non-negative integer written with decimal digits only (for example, 0).',
} as const;
export const missingQualityPayload = {
  code: 'INVALID_INPUT',
  message: 'A JSON payload is required.',
  condition: 'Provide valid JSON matching the input schema; string values subject to a minimum length must not be blank after trimming. The source is a non-empty --from, otherwise --input if supplied (an empty value is not JSON), otherwise non-interactive stdin. With terminal stdin, supply an explicit payload.',
} as const;

export const qualityStorageDiagnostics = {
  unsafeDirectory: { code: 'UNSAFE_CHANGE_DIR', message: 'Quality storage requires a .xirang/changes/<change> directory.' },
  symlink: { code: 'UNSAFE_SYMLINK', message: 'Quality storage paths must not traverse symlinks.' },
  unsafeRecord: { code: 'UNSAFE_PATH', message: 'Quality record must be a regular file.' },
  malformed: { code: 'MALFORMED_QUALITY_RECORD', message: 'An existing .quality.json must contain valid JSON.' },
  version: { code: 'UNSUPPORTED_QUALITY_VERSION', message: 'An existing Quality record must use schemaVersion 5.' },
  invalid: { code: 'INVALID_QUALITY_RECORD', message: 'A Quality record must conform to the v5 record schema.' },
  mismatch: { code: 'QUALITY_CHANGE_MISMATCH', message: 'Quality record Change identity does not match its directory.' },
  locked: { code: 'QUALITY_RECORD_LOCKED', message: 'A Quality record write is already in progress.' },
} as const;

export const qualityGitDiagnostics = {
  invalid: { code: 'INVALID_GIT_COMMIT', message: 'Commit must be a full Git object ID.' },
  missing: { code: 'GIT_COMMIT_NOT_FOUND', message: 'Referenced Git commits must exist.' },
  ancestry: { code: 'GIT_ANCESTRY_CHECK_FAILED', message: 'Unable to determine Git commit ancestry.' },
} as const;

export const qualityOperationFailed = { code: 'QUALITY_OPERATION_FAILED', message: 'An unexpected operation error occurred, such as a filesystem I/O failure.' } as const;

const { locked, ...readStorageDiagnostics } = qualityStorageDiagnostics;
const qualityRecordDiagnostics = [invalidQualityChange, ...Object.values(readStorageDiagnostics), qualityOperationFailed];

function gitChecks(requiredCommits: string) {
  return [qualityGitDiagnostics.invalid, { code: qualityGitDiagnostics.missing.code, message: requiredCommits }, qualityGitDiagnostics.ancestry];
}

const postOptAncestry = 'If Opt changed the commit, candidates are the latest opinion of each of the full-change and incremental kinds, provided it is PASS and was recorded after the latest commit-changing delivery. Ancestry checks stop at the first candidate on the delivery result or its descendant that also matches the Seal commit, if one is supplied or recorded. Only the commits actually compared must exist.';

export const qualityReadDiagnostics = [
  ...qualityRecordDiagnostics,
  ...gitChecks(`If the record contains a Seal, its commit must exist. ${postOptAncestry} Status does not revalidate every historical opinion commit.`),
];

export const qualityStatusDescriptions = {
  needs_review: 'No passing latest full-change Review, a latest Review of any kind is FAIL, or a required post-Opt Review or Seal association is missing.',
  needs_optimize: 'Review gates are satisfied but the Opt disposition or Seal is missing.',
  all_done: 'Review gates are satisfied, Opt and Seal are present, and the Seal commit and any required post-Opt association are valid.',
} as const;

export const qualityStatusGapDescriptions = {
  FULL_CHANGE_REVIEW_REQUIRED: 'No full-change Review is recorded, or its latest opinion is FAIL.',
  INCREMENTAL_REVIEW_REQUIRED: 'The latest incremental Review is FAIL.',
  SUPPLEMENTAL_REVIEW_REQUIRED: 'The latest supplemental Review is FAIL.',
  POST_OPT_REVIEW_REQUIRED: sealReviewDiagnostics.POST_OPT_REVIEW_REQUIRED,
  SEAL_REVIEW_COMMIT_MISMATCH: sealReviewDiagnostics.SEAL_REVIEW_COMMIT_MISMATCH,
  [sealOptRequired.code]: 'No Opt disposition is recorded.',
  SEAL_REQUIRED: 'No Seal is recorded.',
} as const;

export const qualityInputDiagnostics = {
  common: [
    ...qualityRecordDiagnostics,
    locked,
    { code: conflictingInputSources.code, message: conflictingInputSources.condition },
    { code: invalidRevision.code, message: invalidRevision.condition },
    { code: staleQualityRevision, message: '--version must match the current record revision.' },
    { code: missingQualityPayload.code, message: missingQualityPayload.condition },
  ],
  review: [
    ...gitChecks('The submitted Review commit must exist. A clarification also checks its basedOn commit when validating ancestry.'),
    { code: reviewCommitNotAdvanced.code, message: reviewCommitNotAdvanced.condition },
    { code: clarificationDiagnostics.review.code, message: clarificationDiagnostics.review.condition },
    clarificationDiagnostics.sequence,
    { code: clarificationDiagnostics.paths.code, message: clarificationDiagnostics.paths.condition },
    { code: clarificationDiagnostics.opt.code, message: 'A clarification requires no recorded Opt disposition.' },
    { code: clarificationDiagnostics.diff.code, message: 'Both Git objects and the committed clarification diff must be readable.' },
  ],
  opt: [
    ...gitChecks('For delivered Opt, each submitted baseCommit and resultCommit must exist. When resolving a later reviewed baseline, ancestry checks also validate the prior resultCommit and the candidate PASS commits they compare. not_performed performs no Git commit check.'),
    { code: optReviewRequired.code, message: optReviewRequired.condition },
    optAlreadyDelivered,
    duplicateOptId,
    { code: optSequenceDiagnostic.code, message: optSequenceDiagnostic.condition },
  ],
  seal: [
    ...gitChecks(`The submitted Seal commit must exist. ${postOptAncestry}`),
    sealReviewRequired, sealOptRequired, { code: sealAssertionRequired, message: 'canRun and testsExpectedToPass must both be true.' },
    { code: 'POST_OPT_REVIEW_REQUIRED' satisfies keyof typeof sealReviewDiagnostics, message: 'After the latest delivery that changed the commit, the latest full-change or latest incremental Review must be a PASS recorded after that delivery and bound to its result or a Git descendant.' },
    { code: 'SEAL_REVIEW_COMMIT_MISMATCH' satisfies keyof typeof sealReviewDiagnostics, message: 'If Opt changed the commit, Seal.commit must match a qualifying post-Opt Review commit. Otherwise it may be any existing commit; it need not equal the Review commit.' }],
} as const;

export function qualityDiagnosticExitCode(code: string): 1 | 2 {
  return /^(?:INVALID_|UNSAFE_|MALFORMED_)/.test(code) ? 2 : 1;
}
