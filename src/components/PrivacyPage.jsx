import React, { useRef } from 'react';
import { useInert } from '../hooks/useInert.js';
import { BackButton } from './Buttons.jsx';
import { AppHeader } from './SharedControls.jsx';

const CONTACT = 'aayushhsharma13@gmail.com';

export function PrivacyPage({ active, onBack, backLabel = 'Back to Profile' }) {
  const ref = useRef(null);
  useInert(ref, !active);

  return (
    <main className="app legal" id="pvapp" ref={ref} hidden={!active}>
      <AppHeader logo="守" sub="Privacy policy" />
      <BackButton onClick={onBack}>{backLabel}</BackButton>

      <section className="panel ab-card">
        <h1>Privacy policy</h1>
        <p>
          Mochingo keeps only what it needs to save your progress. There are no ads, we don’t sell your data, and
          we don’t follow what you do on other sites. Last updated 26 December 2026.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="pvGuest">
        <h2 id="pvGuest">On your device</h2>
        <p>
          Your browser keeps your login, a copy of your progress and your settings, so that Mochingo works offline.
          Logging out removes your login and progress from it.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="pvAccount">
        <h2 id="pvAccount">In your account</h2>
        <p>We save this so that you can log in and use your progress on any device:</p>
        <ul>
          <li>
            <b>Your login:</b> email address, name, and a scrambled form of your password that nobody can read.
          </li>
          <li>
            <b>Your learning:</b> answers, known cards, scores, streak, Roadmap place, level and daily goal.
          </li>
          <li>
            <b>Your age check:</b> when you confirmed that you are 18 or over, or when a parent or guardian gave
            permission, and when the Terms were accepted. We don’t save your birth date.
          </li>
          <li>
            <b>Login records:</b> the login service notes things like the time and IP address, to keep accounts secure.
          </li>
        </ul>
        <p>We email you codes for signing up and for a new password. We don’t send advertising.</p>
      </section>

      <section className="panel ab-card" aria-labelledby="pvReports">
        <h2 id="pvReports">Crash reports and counts</h2>
        <p>When something breaks, Mochingo sends us a report so that we can fix it. It also counts what is used.</p>
        <ul>
          <li>
            <b>What is sent:</b> what broke and where in the app, which page was opened, which Roadmap lesson was finished
            and how many answers were right, when an account is made, and your type of browser and device.
          </li>
          <li>
            <b>What is never sent:</b> your name, email address, password, or anything you type. We don’t record your
            screen.
          </li>
          <li>
            <b>Not linked to you:</b> reports are not connected to your account, and nothing extra is saved on your device
            for them.
          </li>
          <li>
            <b>To turn it off:</b> switch on “Do Not Track” or “Global Privacy Control” in your browser. Mochingo then
            sends none of this.
          </li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="pvWho">
        <h2 id="pvWho">Who handles it</h2>
        <ul>
          <li>
            <b>Supabase</b> stores accounts and progress for us. Its rules let you read and change only your own.
          </li>
          <li>
            <b>Resend</b> is our email provider. It delivers the codes, so it sees your email address.
          </li>
          <li>
            <b>Cloudflare Turnstile</b> checks that a person, not a robot, is signing up or logging in. For that, it sees
            things like your IP address and details about your browser.
          </li>
          <li>
            <b>PostHog</b> receives the crash reports and counts, and keeps them in the EU. It sees your IP address when a
            report arrives, but is set not to save it.
          </li>
          <li>
            <b>GitHub Pages</b> delivers the app, and can see the IP address that asks for it.
          </li>
        </ul>
        <p>These companies may process data outside your country.</p>
      </section>

      <section className="panel ab-card" aria-labelledby="pvYou">
        <h2 id="pvYou">Your choices</h2>
        <ul>
          <li>
            <b>Get a copy:</b> Profile, then “Download my data”.
          </li>
          <li>
            <b>Correct it:</b> change your name, level and goal in Profile, or write to us.
          </li>
          <li>
            <b>Delete it:</b> Profile, then “Delete account”. Your login and progress are deleted at once. Copies in
            backups and security records disappear when those expire.
          </li>
          <li>
            <b>Take back your consent:</b> delete your account. Without one, you can only take the short tour.
          </li>
        </ul>
        <p>We keep your account until you delete it.</p>
      </section>

      <section className="panel ab-card" aria-labelledby="pvAge">
        <h2 id="pvAge">Learners under 18</h2>
        <ul>
          <li>
            <b>Under 13:</b> no account. If you think a child under 13 has one, tell us and we will delete it.
          </li>
          <li>
            <b>13 to 17:</b> a parent or legal guardian has to agree first. They can write to us to see or delete their
            child’s data, or to take back their permission.
          </li>
          <li>
            <b>For everyone:</b> no ads, and no tracking of what you do outside Mochingo. We use your answers to run
            your practice, and anonymous lesson scores to make lessons better.
          </li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="pvContact">
        <h2 id="pvContact">Questions and complaints</h2>
        <p>
          Mochingo is made by Aayush Sharma. Write to us about anything on this page. If we don’t solve it, you can also
          complain to the data protection authority where you live.
        </p>
        <p className="ab-links">
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>
      </section>
    </main>
  );
}
