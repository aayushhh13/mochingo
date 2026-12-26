/* Crash reports and anonymous counts, sent to PostHog in the EU. The Privacy page describes this,
   so change that page too when something here changes.

   - Nothing is stored on the device, and nothing links a report to an account.
   - Only the fields in KEEP and FIELDS leave the device. Everything else is thrown away in clean().
   - Never pass names, emails or typed text to count() or problem().
   - Browsers that ask not to be tracked send nothing. */
import { isLoadError } from './loadError.js';

const KEY = import.meta.env.VITE_POSTHOG_KEY;
const TEST_HOST = import.meta.env.VITE_REPORTS_TEST_HOST; // only for trying it out on this PC
const HOST = TEST_HOST || 'https://eu.i.posthog.com';
const MOST = 10; // crash reports from one visit

/* What PostHog needs for counting without cookies, plus the kind of browser and device */
const KEEP = [
  'token', 'distinct_id', '$cookieless_mode', '$insert_id', '$time', '$lib', '$lib_version', '$host', '$raw_user_agent',
  '$browser', '$browser_version', '$os', '$os_version', '$device_type', '$exception_list', '$exception_level',
];
/* Our own fields. A text has to look like a short code, so a sentence or an email can't slip through. */
const FIELDS = ['version', 'page', 'city', 'stop', 'lesson', 'right', 'asked', 'visitor', 'where', 'code', 'status'];
const isPlain = (v) => typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && /^[\w.-]{1,40}$/.test(v));

/* Error messages can quote what someone typed or saved, so quotes, emails, addresses and keys are cut out */
export const scrub = (text) =>
  String(text ?? '')
    .replace(/(["'`“‘])[^]*(["'`”’])/g, '$1…$2')
    .replace(/https?:\/\/\S+/g, '[address]')
    .replace(/\S+@\S+/g, '[email]')
    .replace(/[\w-]{25,}(\.[\w-]+)*/g, '[key]')
    .replace(/[^\x20-\x7e…“”‘’]+/g, '?') // Japanese or other text from a lesson or a name
    .slice(0, 200);

const file = (name) => String(name ?? '').replace(/[?#].*$/, '');

const cleanFrame = (f) => ({
  platform: f.platform,
  filename: file(f.filename),
  function: f.function,
  lineno: f.lineno,
  colno: f.colno,
  in_app: f.in_app,
});

const cleanError = (e) => ({
  type: scrub(e.type),
  value: scrub(e.value),
  mechanism: e.mechanism && { handled: e.mechanism.handled, synthetic: e.mechanism.synthetic },
  ...(e.stacktrace && { stacktrace: { type: e.stacktrace.type, frames: (e.stacktrace.frames || []).map(cleanFrame) } }),
});

/* The last thing every report goes through */
export function clean(event) {
  if (!event) return null;
  const from = event.properties || {};
  const properties = { $geoip_disable: true, $process_person_profile: false };
  for (const k of KEEP) if (from[k] !== undefined) properties[k] = from[k];
  for (const k of FIELDS) if (isPlain(from[k])) properties[k] = from[k];
  if (properties.$exception_list) properties.$exception_list = properties.$exception_list.map(cleanError);
  return { uuid: event.uuid, event: event.event, timestamp: event.timestamp, properties };
}

/* Not our bug: no connection, a browser extension, or a warning that breaks nothing */
export function isNoise(error, source = '') {
  const text = `${error?.name} ${error?.message ?? error}`;
  return (
    isLoadError(error) ||
    /ResizeObserver loop|^\w+ Script error|AbortError|NetworkError|network error/i.test(text) ||
    /(chrome|moz|safari-web)-extension:/.test(`${source} ${error?.stack || ''}`)
  );
}

const wantsQuiet = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
const onThisPC = () => /^(localhost|127\.|\[::1\])/.test(window.location.hostname);
const on = () => Boolean(KEY) && typeof window !== 'undefined' && !wantsQuiet() && (Boolean(TEST_HOST) || (import.meta.env.PROD && !onThisPC()));

let running = false;
let tool = null; // PostHog, once it has been downloaded
let queue = [];
const seen = new Set();
const version = import.meta.env.VITE_APP_VERSION;

const send = (job) => {
  if (!running) return;
  if (tool) job(tool);
  else if (queue.length < 50) queue.push(job);
};

/* Something worth counting, such as a finished lesson */
export const count = (name, fields = {}) => send((ph) => ph.capture(name, { version, ...fields }));

/* Something that failed without a crash, such as saving to the account. Each kind once per visit. */
export function problem(name, error) {
  const fields = { code: error?.code || error?.name || 'unknown', status: error?.status };
  const id = `${name} ${fields.code}`;
  if (!running || seen.has(id) || isNoise(error)) return;
  seen.add(id);
  count(name, fields);
}

/* A crash. The same one is sent once per visit. */
export function crash(error, where = 'page', source = '') {
  if (!running || isNoise(error, source)) return;
  const e = error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'Not an error object');
  const id = `${e.name} ${e.message} ${e.stack?.split('\n')[1]}`;
  if (seen.has(id) || seen.size >= MOST) return;
  seen.add(id);
  send((ph) => ph.captureException(e, { version, where }));
}

async function load() {
  try {
    // this build has no screen recorder in it, and can't download one
    const { default: ph } = await import('posthog-js/dist/module.no-external');
    ph.init(KEY, {
      api_host: HOST,
      cookieless_mode: 'always',
      person_profiles: 'never',
      disable_session_recording: true,
      disable_external_dependency_loading: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      autocapture: false,
      rageclick: false,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      capture_performance: false,
      capture_exceptions: false, // crash() does this, with fewer details
      capture_pageview: false,
      capture_pageleave: false,
      before_send: clean,
    });
    tool = ph;
    queue.forEach((job) => job(ph));
  } catch {
    running = false; // offline or blocked: Mochingo works without it
  }
  queue = [];
}

export function startReports() {
  if (running || !on()) return;
  running = true;
  window.addEventListener('error', (e) => e.error && crash(e.error, 'page', e.filename));
  window.addEventListener('unhandledrejection', (e) => crash(e.reason, 'promise'));
  // after the first screen, so it never slows down the start
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 2000));
  if (document.readyState === 'complete') later(load);
  else window.addEventListener('load', () => later(load), { once: true });
}
