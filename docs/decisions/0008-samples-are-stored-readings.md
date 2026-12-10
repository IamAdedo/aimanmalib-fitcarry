# 0008. Samples are stored real readings

- Status: accepted
- Date: 2026-12-10

## Context
A judge or first-time visitor should reach a verdict in three taps, even if the AI is down or the cost cap is reached.

## Decision
Three fictional installer quotes are generated as documents and read once by the model during the build. The resulting JSON, the
model id and the date are stored in `data/samples/`. Sample buttons use the stored reading with no API call and are labelled as a
sample quote from a fictional installer.

## Consequences
- The sample path is instant, free and cannot fail.
- The stored JSON shows exactly what the model returned, so the demo is honest.

## Rollback
Re-read the sample documents and replace the files.
