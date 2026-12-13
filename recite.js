/* Al-Husary recitation for the TV browser. Keep one media element so the
   first play() runs synchronously in the child's button press. */
(function (root) {
  'use strict';
  function pad(n) { return ('00' + n).slice(-3); }
  function integer(n) { return typeof n === 'number' && isFinite(n) && n === Math.floor(n); }
  function source(chapter, n, backup) {
    // The recording for ayah 1 is played as supplied, without a separate opening.
    return backup
      ? 'https://cdn.islamic.network/quran/audio/128/ar.husary/' + (chapter.first + n - 1) + '.mp3'
      : 'https://everyayah.com/data/Husary_128kbps/' + pad(chapter.id) + pad(n) + '.mp3';
  }

  root.createReciter = function (audio) {
    var session = 0, attempt = 0, timer = null;
    function clearTimer() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    }
    function detach() {
      attempt++;
      clearTimer();
      audio.onended = audio.onerror = audio.onplaying = audio.ontimeupdate = null;
    }
    function stop() {
      session++;
      detach();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }

    function play(chapter, numbers, opts) {
      stop();
      opts = opts || {};
      var token = session, index = 0, pass = 1, i;
      var list = Array.isArray(numbers) ? numbers.slice() : [];
      var repeat = integer(opts.repeat) && opts.repeat > 0 ? opts.repeat : 1;
      var rate = typeof opts.rate === 'number' && opts.rate >= 0.5 && opts.rate <= 1.5 ? opts.rate : 1;
      var echo = !!opts.echo;
      function error(n, reason) {
        if (token !== session) return;
        stop();
        if (opts.onError) opts.onError(n, reason);
      }
      if (!chapter || !integer(chapter.id) || !integer(chapter.first) ||
          !Array.isArray(chapter.verses) || !list.length) {
        error(list[0], 'invalid'); return;
      }
      for (i = 0; i < list.length; i++) {
        if (!integer(list[i]) || list[i] < 1 || list[i] > chapter.verses.length) {
          error(list[i], 'invalid'); return;
        }
      }
      function next() {
        if (session !== token) return;
        if (++index === list.length) {
          if (pass === repeat) {
            stop();
            if (opts.onEnd) opts.onEnd();
            return;
          }
          pass++;
          index = 0;
        }
        start(false);
      }
      function start(backup) {
        if (session !== token) return;
        var n = list[index], current = ++attempt, lastTime = -1;
        function active() { return session === token && current === attempt; }
        function fail(problem) {
          if (!active()) return;
          detach();
          // Retrying on a timer cannot restore a blocked user gesture.
          if (problem && problem.name === 'NotAllowedError') error(n, 'blocked');
          else if (backup) error(n, 'unavailable');
          else start(true);
        }
        function watchdog() {
          if (!active()) return;
          clearTimer();
          timer = setTimeout(fail, 12500);
        }
        if (!backup && opts.onVerse) opts.onVerse(n);
        if (!active()) return;
        audio.onerror = fail;
        audio.onplaying = watchdog;
        audio.ontimeupdate = function () {
          if (!active() || !(audio.currentTime > lastTime)) return;
          lastTime = audio.currentTime;
          watchdog();
        };
        audio.onended = function () {
          if (!active()) return;
          detach();
          if (!echo) { next(); return; }
          // Leave a little more time than the model took, even on the last ayah.
          var seconds = audio.duration;
          if (!isFinite(seconds) || !(seconds > 0)) seconds = audio.currentTime;
          if (!isFinite(seconds) || !(seconds > 0)) seconds = 4;
          var speed = audio.playbackRate > 0 ? audio.playbackRate : 1;
          var gap = Math.max(3, Math.min(90, Math.ceil(seconds / speed + 1)));
          timer = setTimeout(next, gap * 1000);
          if (opts.onGap) opts.onGap(n, gap);
        };
        watchdog();
        try {
          audio.src = source(chapter, n, backup);
          // Some TV engines only support normal speed.
          try { audio.defaultPlaybackRate = rate; audio.playbackRate = rate; } catch (ignored) {}
          var promise = audio.play();
          if (promise && typeof promise.then === 'function') promise.then(null, fail);
        } catch (problem) { fail(problem); }
      }
      start(false);
    }
    return { play: play, stop: stop };
  };
}(window));
