# 0066. Release tags carry a `v` name as well

Status: accepted (2026-12-20)

## Context

Releases were tagged with bare numbers (`0.1.0`, `0.2.0`, `0.2.1`). The release plan and the pre-submission check
name the first release `v0.1.0`, the form most GitHub projects and tools expect.

## Decision

- Each release keeps its bare tag and gains an annotated `v` tag on the same commit: `v0.1.0` (e196a8e), `v0.2.0`
  (a0e6367), `v0.2.1` (27af240). No tag moves.
- Releases from here on get both names on the same commit. CHANGELOG headings stay as they are (`[0.2.1]`).

## Undo

Delete the `v` tags locally and on the remote (`git push origin :refs/tags/v0.1.0` and so on); the bare tags are
untouched.
