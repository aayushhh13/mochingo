# Mochingo To-Do List

## Before launch

- [ ] Commit and push the latest data and the legal page
- [ ] Make the GitHub repo private
- [ ] Add a privacy page (Profile still shows it as "Soon")
- [ ] Have a lawyer read the legal page before charging money

## Monthly Check-ups

- [ ] **Compare our data with EDRDG's latest files.** Their licence requires the data to stay up to date.
  1. Download [kanjidic2.xml.gz](https://www.edrdg.org/kanjidic/kanjidic2.xml.gz) and [JMdict_e.gz](http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz) into one folder outside the project.
  2. Run `node scripts/check-edrdg.mjs <folder>`.
  3. Fix any real differences, then update the comparison date in `src/components/LegalPage.jsx` and `README.md`.
- [ ] **Check whether Jonathan Waller's site is back:** [tanos.co.uk/jlpt](https://www.tanos.co.uk/jlpt/). If it is, read his licence terms and make sure our credit follows them.

| Check-up | Last done | Result |
| --- | --- | --- |
| EDRDG comparison | 23 December 2026 | Data is current |
| Jonathan Waller's site | 23 December 2026 | Still offline |
