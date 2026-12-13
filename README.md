# The Star Journey

[Play The Star Journey](https://kelhaloui.github.io/quran/) · [Open the Arabic flashcards](https://kelhaloui.github.io/ayah/)

Choose a surah from Juz Amma, listen to an ayah, then try it from memory. Tap **Next word** to get a hint. After reading aloud to a grown-up, choose **I’ve read it!** for an animated discovery. Each ayah can earn one star. The game never records or grades speech.

There are 37 surahs, 564 ayahs and 24 animated adventures. Skies vary by surah and the scenery changes from verse to verse. These imaginary rewards are separate from the meaning of the text.

## Practice

- Select any group of ayahs and read them in order or save them to **My practice**. Asking for a hint saves that ayah too.
- Select **Link with previous** to see and hear two consecutive ayahs together.
- Open **Grown-ups** to repeat each recording three times, set a local nickname or start with the words hidden.
- On a TV, bookmark [My apps](https://kelhaloui.github.io/) in the browser. Use the arrows and OK, or select **Check remote** to test which colour keys reach the page. On some TVs the browser reserves these buttons. The number keys 1 to 4 provide the same shortcuts in colour order.
- From the game’s start screen, red returns to My apps, green opens the focused choice, yellow opens Al-Mutaffifin and blue opens all 37 surahs. In the surah list, use yellow and blue to turn pages. While reading, yellow plays or stops the audio, green finishes the ayah, red goes back and blue opens the list. Follow the labels at the bottom of each screen.
- Progress and preferences stay in the current browser. Names and progress are never sent to the server. Browsers with service worker support can cache the game after the first visit. Listening needs internet access.

## Sources and credits

The Arabic text comes from the [Tanzil Project](https://tanzil.net/), Uthmani 1.1. The unnumbered opening is stored separately for each surah. Chapter names and metadata come from [Tanzil metadata](https://tanzil.net/docs/Quran_Metadata). See [NOTICE.txt](NOTICE.txt) for the copyright and usage terms. The text was cross-checked against Quran.ai’s Uthmani Hafs edition for all 564 verses.

Recorded recitation by Sheikh Mahmoud Khalil Al-Husary streams from [EveryAyah](https://everyayah.com/data/Husary_128kbps/) or [Al Quran Cloud](https://alquran.cloud/). Audio stays on the providers’ servers. Selecting Listen contacts a provider for the chosen verse.

Amiri Quran and Nunito are distributed under the SIL Open Font License. See [Amiri](OFL-Amiri.txt) and [Nunito](OFL-Nunito.txt).

## Hosting

The app consists of static files and uses no package manager. Serve this directory over HTTP for development. Use HTTPS for the offline cache. Change the cache version in `sw.js` with each release so existing browsers pick up the new files.
