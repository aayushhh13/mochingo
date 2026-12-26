# Watching over Mochingo

Do this once a month, or when someone says that something is slow or broken.

## 1. Crashes (PostHog)

1. Open https://eu.posthog.com and choose **Error tracking**. Start with the crash that hits the most visits.
2. `where` says what noticed it: `app` (the whole app broke), `screen` (one page broke), `page` or `promise` (something else).
3. Under **Activity**, look for these two:
   - `save failed`: progress could not be saved to the account
   - `account problem`: signing up or logging in failed for a reason Mochingo doesn't know
4. A few are normal. Many in one day means that something is wrong. Give Claude the message and the code.

## 2. Use (PostHog)

- `page opened`: which pages are used
- `lesson finished`: `city`, `stop`, `lesson`, and `right` of `asked`. A lesson with few right answers may be too hard.
- `account made`: new accounts

These counts are not linked to anyone, so you can't look up one learner. Keep it that way.

## 3. Database (Supabase)

1. **Advisors:** open the security and performance advice, and fix the red ones.
2. **Query performance:** look for a query that is slow and runs often.
3. **Reports and usage:** database size, requests and data sent, against the limits of the plan.
4. **Logs:** look for many red errors at the same time.

Mochingo loads all changed progress in one request and saves it in one request. Keep it so: never send one request for each word or lesson.

## 4. Packages

1. Run `npm audit`. It should say `found 0 vulnerabilities`.
2. If not, run `npm audit fix`, then `npm test`, `npm run lint` and `npm run build`. Don't use `--force` without checking what it changes.

`package.json` has an `overrides` part that gives `workbox-build` a repaired `glob`. Remove it once `workbox-build` uses `glob` 14 or newer by itself.

## Rules for reports

- `src/utils/report.js` has the list of what may be sent. Never add names, emails or typed text.
- Keep session replay and autocapture off, in the code and in PostHog.
- If what is sent changes, change the Privacy page first.
