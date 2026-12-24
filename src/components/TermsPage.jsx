import React, { useRef } from 'react';
import { useInert } from '../hooks/useInert.js';
import { AppHeader } from './SharedControls.jsx';

const CONTACT = 'aayushhsharma13@gmail.com';

export function TermsPage({ active, onBack, backLabel = 'Back to Profile' }) {
  const ref = useRef(null);
  useInert(ref, !active);

  return (
    <main className="app legal" id="tmapp" ref={ref} hidden={!active}>
      <AppHeader logo="約" sub="Terms of use" />
      <div>
        <button className="b-btn" onClick={onBack}>
          {backLabel}
        </button>
      </div>

      <section className="panel ab-card">
        <h1>Terms of use</h1>
        <p>
          These are the rules for using Mochingo, which is made by Aayush Sharma. By creating an account, you agree to
          them. Last updated 24 December 2026.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="tmAge">
        <h2 id="tmAge">Who can use Mochingo</h2>
        <ul>
          <li>
            <b>You must be at least 13 years old</b> to create an account.
          </li>
          <li>
            <b>If you are under 18,</b> a parent or legal guardian must read and agree to these terms and the
            Privacy policy, allow you to use Mochingo, and supervise your use. They must also authorize any subscription payment.
          </li>
          <li>
            <b>If the law where you live sets a higher age</b> or asks for more than this, that law applies.
          </li>
          <li>
            <b>Parents and guardians</b> can ask us at any time to show or delete their child’s data, or to close the
            account.
          </li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="tmAccount">
        <h2 id="tmAccount">Your account</h2>
        <ul>
          <li>Give a true age and an email address that you can open.</li>
          <li>Keep your password to yourself, and tell us if you think someone else is using your account.</li>
          <li>You can delete your account in Profile whenever you like.</li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="tmPay">
        <h2 id="tmPay">Paid plans</h2>
        <p>
          Mochingo is free today, and we take no payments. If we add a paid plan, you will see its price, renewal and
          refund rules before you buy, and nothing will be charged unless you choose it.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="tmUse">
        <h2 id="tmUse">Fair use</h2>
        <p>Please don’t:</p>
        <ul>
          <li>break the law, or try to get into other people’s accounts or data</li>
          <li>attack or overload the app</li>
          <li>
            copy or sell our content without permission. The <a href="#legal">copyright page</a> says what you may
            reuse.
          </li>
        </ul>
        <p>We may close an account that does these things. If we can, we will write to you first.</p>
      </section>

      <section className="panel ab-card" aria-labelledby="tmPromise">
        <h2 id="tmPromise">What we can’t promise</h2>
        <ul>
          <li>Mochingo is a study aid. It is not an official JLPT product and can’t guarantee that you pass.</li>
          <li>Lessons may contain mistakes, and the app may sometimes be unavailable. Keep a copy of data you need.</li>
          <li>
            As far as the law allows, we are not responsible for losses we could not reasonably have expected. Nothing
            here takes away rights that the law gives you as a consumer.
          </li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="tmChange">
        <h2 id="tmChange">Changes and law</h2>
        <p>
          If we change something important, we will tell you in the app or by email before it applies. The laws of India
          apply to these terms, together with any consumer protection you have where you live.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="tmContact">
        <h2 id="tmContact">Questions</h2>
        <p className="ab-links">
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>
      </section>
    </main>
  );
}
