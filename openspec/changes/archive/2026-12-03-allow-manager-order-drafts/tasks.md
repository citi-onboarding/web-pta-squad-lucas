## 1. SDD

- [x] 1.1 Record the approved manager workflow and the nullable seller response contract.
- [x] 1.2 Review the spec and design and validate the change strictly before starting Red.

## 2. Red

- [x] 2.1 Add router tests for manager creation and retry, resuming a seller's draft, editing and reopening a draft with no seller, and handling a change of authenticated actor.
- [x] 2.2 Preserve finance and admin denials and add a Chromium and axe scenario for the manager workflow at 390 px. Run the focused tests and record expected failures.

## 3. Green

- [x] 3.1 Admit managers at the existing routes, accept a nullable seller ID, and scope draft data and saves to the authenticated actor.
- [x] 3.2 Rerun the focused tests and report the observed results.

## 4. Refactor

- [x] 4.1 Review route and query composition. João waived a separate refactor after Green.

## 5. Consolidation

- [x] 5.1 Run formatting, verify, coverage, build, Chromium and strict OpenSpec gates.
- [x] 5.2 Verify manager creation and reopening against the updated backend and write the change summary.
