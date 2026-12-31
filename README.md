# Little Ayah · The Star Journey 2.1

[Open the Qur’an app](https://kelhaloui.github.io/quran/) · [My apps](https://kelhaloui.github.io/) · [Guide for families and sources](LEARNING.md) · [Release notes](CHANGELOG.md)

Practise all 37 surahs of Juz Amma in short, connected passages. The first screen opens Al-Mutaffifin for a new reader. Choose the picture at the top to switch between four readers on the same TV. **Grown-ups** sets the nickname, listening speed, repetitions, maximum part size and Arabic guidance for the current reader.

## A child’s first turn

1. Choose **Start listening**. Read along as each ayah lights up. **Copy me** leaves a pause after each recording so you can repeat it aloud.
2. Choose **Your turn**. Hear the earlier ayah, then try to say what comes next. If you need help, choose **First word**. You can ask for the next word as well.
3. Choose **Check** to see and hear both ayahs. Choose **Try again** to hide the answer, or go on to the next pair.
4. Recite the whole part from memory and check it. Choose **Next part**, **From the start** or **Finish for today**. The end of one part begins the next.

## TV controls

The coloured dots on each screen match the remote. The arrows and OK always work. Numbers 1 to 4 are alternatives if the browser reserves colour keys. Use **Check remote** on [My apps](https://kelhaloui.github.io/) to check the TV.

| Button | Home | During practice |
| --- | --- | --- |
| 🔴 Red or 1 | My apps | Back |
| 🟢 Green or 2 | Start or continue | Check or move on |
| 🟡 Yellow or 3 | My review | Listen or stop |
| 🔵 Blue or 4 | All 37 surahs | Copy, reveal a clue or retry |
| 5 or إِرْشَادٌ | Hear how to begin | Hear the Arabic question or instruction |

### Arabic guidance

Press **5** on the home screen or in a lesson. If a recitation is playing, the guide waits until the end. Press **5** again to cancel or stop the guide. To hear lesson prompts automatically, open **Grown-ups → Arabic guidance** and choose **Automatic**. Each reader starts with **On demand**. Copy me pauses stay quiet.

The 11 [spoken prompts](guide/prompts.json) use the Hamed Arabic voice (ar-SA-HamedNeural) generated with edge-tts. The app plays these MP3s directly from this site. No personal information goes to a speech generator. Only Sheikh Mahmoud Khalil Al-Husary’s recordings are used for the Qur’an.

**Whole surah** has three views. Use green to switch between the full text, opening words and hidden words. Yellow plays from the highlighted ayah. **Practise here** opens the short part containing it. In **My review**, try an opening with the preceding ayah as a cue. **Save** adds a bookmark. A star beside **My review** means something is due today.

## Progress and privacy

The first reader inherits the previous edition’s last place, saved ayahs, reading stars, nickname and repeat preference in the same browser. The original data stays intact. Keep the same address and browser storage. Profiles are local and do not sync. The app never asks for a microphone. The child checks their own recitation and stars count practice. Ask a knowledgeable teacher to listen regularly.

The text can be cached after a successful online visit in browsers that support service workers. Listening requires an internet connection. Recitation files are requested from the audio providers as needed.

## Sources

- The verbatim Arabic text is from the [Tanzil Project](https://tanzil.net/), Uthmani 1.1. Each surah has a separate unnumbered opening. All 564 ayahs were cross-checked with the Quran.ai Uthmani Hafs edition. See [NOTICE.txt](NOTICE.txt) and [Tanzil metadata](https://tanzil.net/docs/Quran_Metadata).
- Sheikh Mahmoud Khalil Al-Husary’s recordings stream from [EveryAyah](https://everyayah.com/data/Husary_128kbps/) with [Al Quran Cloud](https://alquran.cloud/) as backup. Verse boundaries and recorded pauses are preserved.
- Amiri Quran and Nunito use the SIL Open Font License. See [Amiri](OFL-Amiri.txt) and [Nunito](OFL-Nunito.txt).

## Testing

Serve this folder as a static site. No dependencies or login are required. With Node.js 22 or later, run `node --test tests/*.test.cjs`. The tests cover the text hash and cue prefixes, all 527 neighbouring pairs, remote navigation, separate readers, saved progress, calendar reviews, guidance controls, MP3 headers and audio behaviour using mock media. Change the service worker cache identifier whenever the published files change.
