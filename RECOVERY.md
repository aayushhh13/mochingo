# When something goes wrong

Stay calm, find your problem here, and follow the steps. Never paste a password or secret key into chat, code or GitHub.

| What happened | Go to |
| --- | --- |
| A new version of the site is broken, but the data is fine | [A](#a-the-new-version-is-broken) |
| Data was deleted or changed by mistake, but Supabase still works | [B](#b-some-data-is-gone-or-wrong) |
| The whole Supabase project is gone or can't be used | [C](#c-the-supabase-project-is-gone) |
| The code on this PC is gone | [D](#d-the-code-on-this-pc-is-gone) |
| Supabase is down or paused | [E](#e-supabase-is-down-or-paused) |

## A. The new version is broken

The site is built from the last commit on `main`, so undo that commit and push. Learners' data is not touched.

1. Run `git log --oneline -5` and copy the code (like `339c89d`) of the bad commit.
2. Run `git revert --no-edit <code>`. This adds a new commit that undoes the bad one, so nothing is lost.
3. Run `npm test`, then `npm run build`.
4. Run `git push`. The old version is live again after a few minutes (see the Actions tab on GitHub).
5. Open the site and reload it twice, because the app keeps a copy of itself.

**Never go back to before `339c89d` (the ten-stop Roadmap).** The older app can't read the new Roadmap trips and would save them back wrong. Repair the problem in a new commit instead. The same goes for any later change to how progress is saved.

Going back does not undo changes to the database. If you ran an SQL file, that needs its own SQL to undo it.

## B. Some data is gone or wrong

1. Don't delete or "repair" anything yet. Write down the time you noticed it.
2. Double-click `2 Back up now` in `D:\Mochingo backups`. This saves how things are now.
3. Copy the last good backup folder somewhere else, so that it can't be cleaned up.
4. Only the missing rows should go back, not the whole backup, or everyone else loses what they learned since then. Ask Claude to help pick them out, and try it on a practice database first.

A learner's own devices also keep a copy of their progress, and send it back at the next sync.

## C. The Supabase project is gone

You lose what happened after the last backup, so at most about two days. Learners keep their passwords, but have to log in again.

1. Make a new, empty project in Supabase, in the same region. Save its database password in your password manager.
2. Double-click `4 Emergency restore` in `D:\Mochingo backups`. It asks for the backup and the new project, makes the tables, and fills them. It refuses a project that already has accounts.
3. Set these by hand, because no backup holds them:
   - Authentication > URL Configuration: the site address and redirect addresses
   - Authentication > Emails > SMTP: Resend, sending from hello@mochingo.app
   - Authentication > Emails: both templates from `supabase/templates`
   - Authentication > Providers > Email: confirm email on, and the same password and code rules
   - Authentication > Attack Protection: Turnstile, with its secret key from Cloudflare
   - Authentication > Rate Limits: the same limits as before
4. Put the new project's address and publishable key in `.env`. Both are public.
5. Try it with `npm run dev`: sign up, log in, reset a password, and log in with an old account.
6. Commit and push `.env`, and check the live site.
7. Double-click `1 Set up` in `D:\Mochingo backups`, so that the automatic backup uses the new project.

## D. The code on this PC is gone

1. Run `git clone https://github.com/aayushhh13/mochingo.git`
2. In that folder, run `npm install`, then `npm run dev`.

Everything that was pushed is there. Work that was never committed is lost, so commit often.

## E. Supabase is down or paused

1. Look at https://status.supabase.com. If there is a problem, wait. People who are logged in can keep learning, and their progress syncs later.
2. Free projects are paused when hardly anyone uses them. Open the Supabase dashboard and press Restore or Resume.

## The backups

- They are in `D:\Mochingo backups\backups`, one folder per backup, made every 2 days at 20:00 or when the PC is next on. `log.txt` says how each one went, and a message pops up if one fails.
- They hold logins (email and scrambled password), profiles, progress and subscriptions. They are deleted after 30 days, but the newest 7 always stay.
- They hold personal data. Never put them on GitHub, in chat or in an email.
- They are only on this PC. If its drive breaks, the backups are gone too.

**Once a month:** look at the last lines of `log.txt`, and double-click `3 Practise restore`. Also run it after every new SQL file.
