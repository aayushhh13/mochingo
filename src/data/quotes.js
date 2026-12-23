// Quote of the day. Add more entries here and the home screen will rotate
// through them automatically, one per calendar day.
export const QUOTES = [
  {
    jp: '今日の小さな一歩が、明日の自信になる。',
    en: 'Today’s small step becomes tomorrow’s confidence.',
  },
];

export function quoteOfTheDay(date = new Date()) {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  return QUOTES[dayNumber % QUOTES.length];
}
