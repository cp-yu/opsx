# Quality CLI

Quality stores commit-bound Review opinions and wording clarification records by reviewKind, an explicit Opt disposition and a main-agent Seal in one .quality.json record (schemaVersion 5).
The CLI assigns each opinion recordedRevision from its atomic CAS write revision. Multiple Opt opinions in one transaction share that revision and retain array order. It validates structure, write ordering, Git commits and post-Opt Review ancestry. Callers do not supply opinion revisions. It does not run tests, compare HEAD/workspace freshness, edit tasks.md or choose whether Opt is needed.
Subcommands: xirang quality review, xirang quality opt, xirang quality seal, xirang quality status
--version <number>: expected record revision
--input <json>: JSON payload
--from <file>: JSON file
--json: Output JSON
Exit 0: the opinion was recorded or status was read successfully
Exit 1: a workflow prerequisite or referenced Git commit is missing
Exit 2: the payload, revision, path or stored format was rejected

xirang quality review <change-name> --version <number> --input <json>|--from <file>

Record one commit-bound Reviewer opinion or a main-Agent clarification. A clarification must reference the latest full-change PASS with a QUESTION, bind its distinct Git descendant, and precede any Opt disposition. The commit diff may only touch this Change directory or add or update Design Records bound to it in the commits. Clarification is not an independent Review. Revisions are compare-and-swap tokens.

Example Reviewer and main-Agent payloads (replace sample Git IDs with real full commit IDs):

```json
{
  "reviewKind": "full-change",
  "commit": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "result": "PASS",
  "summary": "Reviewed required inputs.",
  "findings": [
    "QUESTION [design D1: supported inputs] Are optional inputs included?"
  ]
}
```

```json
{
  "reviewKind": "clarification",
  "commit": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "basedOn": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "result": "PASS",
  "summary": "Clarified the reviewed input scope.",
  "findings": []
}
```

CLARIFICATION_FULL_CHANGE_REQUIRED: Clarification must reference the latest passing full-change Review with a QUESTION finding.

CLARIFICATION_COMMIT_SEQUENCE_INVALID: Use a distinct committed descendant of basedOn.

CLARIFICATION_PATH_CHECK_FAILED: Unable to read the committed clarification diff. Check repository access and both Git objects before retrying.

CLARIFICATION_PATH_SCOPE_INVALID: Clarification may only change this Change directory or add or update its bound Design Records.

CLARIFICATION_OPT_ALREADY_RECORDED: Clarification cannot be recorded after an Opt disposition. Do not reset Opt history; return to the applicable Review path.

**review**

```json
{"$schema":"https://json-schema.org/draft/2020-12/schema","anyOf":[{"type":"object","properties":{"reviewKind":{"type":"string","enum":["full-change","incremental","supplemental"]},"commit":{"type":"string","minLength":1},"result":{"type":"string","enum":["PASS","FAIL"]},"summary":{"type":"string","minLength":1},"findings":{"type":"array","items":{"type":"string","minLength":1}}},"required":["reviewKind","commit","result","summary","findings"],"additionalProperties":false},{"type":"object","properties":{"reviewKind":{"type":"string","const":"clarification"},"commit":{"type":"string","minLength":1},"basedOn":{"type":"string","minLength":1},"result":{"type":"string","const":"PASS"},"summary":{"type":"string","minLength":1},"findings":{"type":"array","items":{"type":"string","minLength":1}}},"required":["reviewKind","commit","basedOn","result","summary","findings"],"additionalProperties":false}]}
```

xirang quality opt <change-name> --version <number> --input <json>|--from <file>

Record actual delivered Opt opinions bound to baseCommit/resultCommit, including inspections with equal commits; not_performed means Opt did not run and cannot replace delivered history. The first base is the latest effective clarification commit, or the latest full-change PASS commit if none. Each subsequent base follows the prior delivery or a later passing Review on its result or descendant; within a batch, follow the preceding result. The coordinator commits retained changes first. The CLI does not select the disposition or run tests.

Example no-change inspection and not-run payloads (replace sample Git IDs with real full commit IDs):

```json
{
  "disposition": "delivered",
  "opinions": [
    {
      "opinionId": "inspection-1",
      "baseCommit": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      "resultCommit": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      "summary": "No changes retained.",
      "findings": []
    }
  ]
}
```

```json
{
  "disposition": "not_performed",
  "reason": "No further efficiency work was warranted."
}
```

OPT_COMMIT_SEQUENCE_INVALID: Each Opt baseCommit must match the reviewed, clarified or delivered baseline commit.

**opt**

```json
{"$schema":"https://json-schema.org/draft/2020-12/schema","anyOf":[{"type":"object","properties":{"disposition":{"type":"string","const":"not_performed"},"reason":{"type":"string","minLength":1}},"required":["disposition","reason"],"additionalProperties":false},{"type":"object","properties":{"disposition":{"type":"string","const":"delivered"},"opinions":{"minItems":1,"type":"array","items":{"type":"object","properties":{"opinionId":{"type":"string","minLength":1},"baseCommit":{"type":"string","minLength":1},"resultCommit":{"type":"string","minLength":1},"summary":{"type":"string","minLength":1},"findings":{"type":"array","items":{"type":"string","minLength":1}}},"required":["opinionId","baseCommit","resultCommit","summary","findings"],"additionalProperties":false}}},"required":["disposition","opinions"],"additionalProperties":false}]}
```

xirang quality seal <change-name> --version <number> --input <json>|--from <file>

The main Agent declares canRun, testsExpectedToPass, testScope and assessment for an existing commit. After the last changed Opt delivery, require a later full-change/incremental PASS on its result or Git descendant and bind Seal to that reviewed commit. A later no-change Opt does not clear the obligation; neither supplemental nor clarification satisfies it. Unresolved failures still block Seal. POST_OPT_REVIEW_REQUIRED means obtain the missing independent Review; SEAL_REVIEW_COMMIT_MISMATCH means use the reviewed commit. Seal does not compare that commit to HEAD or the workspace.

Example Seal payload (replace sample Git IDs with real full commit IDs):

```json
{
  "commit": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "canRun": true,
  "testsExpectedToPass": true,
  "testScope": "Required input cases",
  "assessment": "Verified the committed state."
}
```

**seal**

```json
{"$schema":"https://json-schema.org/draft/2020-12/schema","type":"object","properties":{"commit":{"type":"string","minLength":1},"canRun":{"type":"boolean"},"testsExpectedToPass":{"type":"boolean"},"testScope":{"type":"string","minLength":1},"assessment":{"type":"string","minLength":1}},"required":["commit","canRun","testsExpectedToPass","testScope","assessment"],"additionalProperties":false}
```

Read the reported revision and diagnostic. Reconcile concurrent changes before retrying. A .quality.json with schemaVersion 4 or older is unsupported: preserve its bytes and ask the user how to proceed. Preserve other unsupported legacy files unchanged; the new protocol never imports their contents.