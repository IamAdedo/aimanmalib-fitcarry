# Security

## Reporting a vulnerability

Please report security problems privately through the repository's **Security** tab ("Report a vulnerability"), not in a public issue. Include what you found, how to reproduce it, and what it lets someone do. You will get an answer within seven days.

## What is in scope

- The live site at https://fitcarry.sasateguh.com and the code in this repository.
- The quote upload (`/api/extract`), Ask FitCarry (`/api/ask`) and share links (`/api/share`).

Please do not run load tests or automated scanners against the live site, and do not upload real quotes with other people's details on them. The quote reader has a daily spend cap, so testing it heavily stops it for everyone.

## How the site handles your data

- Uploaded files are read once and not kept. The reading (the quote lines, with runs of 7 or more digits masked) is cached for 30 days under a hash of the file, so the same file is not sent to the model twice.
- Share links keep the confirmed lines and the result for 30 days, then they are deleted.
- Rate limits use a hash of the visitor's IP address with a salt that changes every day.
- The red-team run and its results are in [`docs/eval/`](docs/eval/).
