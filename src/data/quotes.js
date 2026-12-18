// Quote of the day. Add more entries here and the home screen will rotate
// through them automatically, one per calendar day.
export const QUOTES = [
  {
    jp: 'あなたが信じるものが、あなたの現実になる。',
    en: 'What you believe becomes your reality.',
  },
];

export function quoteOfTheDay(date = new Date()) {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  return QUOTES[dayNumber % QUOTES.length];
}
