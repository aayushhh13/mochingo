-- Mochingo accounts, part 4: a sensible size limit for each kind of progress.
-- Run once in Supabase, in a new empty query: SQL Editor > + > paste all of this > Run.
-- It either finishes completely or changes nothing.
--
-- Before this, every kind could hold 3 MB, so one fake account could fill 39 MB with junk.
-- These limits leave plenty of room for a learner who has answered every question.

begin;

alter table public.progress add constraint progress_size_check check (
  octet_length(data::text) <= case kind
    when 'answers' then 3000000
    when 'cards' then 2000000
    when 'mock_tests' then 1000000
    when 'days' then 200000
    when 'forms' then 200000
    when 'ranked' then 200000
    when 'kana' then 200000
    when 'known_vocab' then 200000
    when 'known_kanji' then 200000
    else 50000 -- sessions, streak, roadmap, best_scores
  end
);

commit;
