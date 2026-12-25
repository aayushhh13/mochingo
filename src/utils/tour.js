/* The tour a visitor takes before signing up. The first five stops only show a page.
   At the last three the visitor plays, and the roadmap itself says which one it is at.
   Nothing about the tour is saved, so opening Mochingo again starts it from the beginning. */
export const TOUR = [
  { id: 'trip', page: 'roadmap', title: 'This is your roadmap', text: 'Travel through 24 cities in Japan. Every stop on the way holds four or five short lessons.' },
  { id: 'jlpt', page: 'jlpt', title: 'Practise for the JLPT', text: 'Flashcards, Mochi Bash, quizzes and mock tests for N5 to N2 are all here.' },
  { id: 'kana', page: 'kana', title: 'New to Japanese?', text: 'Learn to read hiragana and katakana in Learn Kana.' },
  { id: 'profile', page: 'profile', title: 'Make it yours', text: 'Set your level and daily goal here, or switch to dark mode.' },
  { id: 'ready', page: 'roadmap', title: 'Ready for your first lesson?', text: 'Your trip begins in the far north of Japan, in Wakkanai.' },
  { id: 'ticket', page: 'roadmap', play: true, title: 'Here’s your first ticket', text: 'It shows what you’ll learn there. Press “Start Wakkanai” to go.' },
  { id: 'city', page: 'roadmap', play: true, title: 'Welcome to Wakkanai!', text: 'You’re at the first stop. Press “Start lesson 1”.' },
  { id: 'lesson', page: 'roadmap', play: true },
];
export const FIRST_PLAY = TOUR.findIndex((s) => s.play);
export const READY = FIRST_PLAY - 1;

/* The stop to show: from the first ticket on, it follows where the visitor is on the roadmap */
export const stopAt = (index, place) =>
  index < FIRST_PLAY ? index : FIRST_PLAY + Math.max(0, ['map', 'city', 'lesson'].indexOf(place));
