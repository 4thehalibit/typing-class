# Typing Class

A self-paced touch typing course for beginners, from "where do my fingers go?" to fluent typing.
Static site: no build, no dependencies, works offline.

- 41 lessons in 8 units: home row, top row, bottom row, capitals and punctuation, numbers, symbols, building speed, fluency
- On-screen keyboard colored by finger, with the next key (and the right Shift) highlighted
- A building grows as you type: 4 correct keys in a row adds a floor, a mistake knocks the top one off
- 92% accuracy unlocks the next lesson; speed targets only appear in the later units
- Tracks your weak keys and builds practice for them; your finished buildings form a city
- Ends with a graduation test and pointers to other sites (Monkeytype, Keybr, ...)
- Themes (Auto, Light, Dark, High contrast, Comfort), text size and a reduce-motion switch; follows your system light/dark and reduced-motion settings
- Progress is saved only in your browser; damaged saved data is detected and reset with a notice, and Settings has a reset button
- No network requests and no tracking; the only links are the graduation pointers

Files: `index.html`, `style.css`, `app.js` (UI), `core.js` (lessons + logic).
Checks: `node test.js` (engine), `npm i jsdom@22 && node test-ui.js` (whole app).
