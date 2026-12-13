'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const here = require('node:path').join(__dirname, '..');
const read = name => fs.readFileSync(here + '/' + name, 'utf8');
const source = read('recite.js');
const data = { window: {} };
vm.runInNewContext(read('verses.js'), data);
const surahs = data.window.SURAHS;
const chapter = surahs[5];
assert.equal(chapter.id, 83);

function setup() {
  const timers = new Map();
  const requests = [], events = [], rejects = [];
  let serial = 0;
  const context = {
    window: {},
    setTimeout(fn, ms) { const id = ++serial; timers.set(id, {fn, ms}); return id; },
    clearTimeout(id) { timers.delete(id); }
  };
  vm.runInNewContext(source, context);
  const audio = {
    duration: 5, currentTime: 0,
    pause() { this.paused = true; },
    load() {},
    removeAttribute(name) { delete this[name]; },
    play() {
      this.paused = false;
      requests.push(this.src);
      return {then: (fn, reject) => rejects.push(reject)};
    }
  };
  const reciter = context.window.createReciter(audio);
  function play(numbers, options, s = chapter) {
    reciter.play(s, numbers, {
      onVerse: n => events.push('v' + n),
      onGap: (n, seconds) => events.push('g' + n + '/' + seconds),
      onEnd: () => events.push('end'),
      onError: (n, reason) => events.push(n + '/' + reason),
      ...options
    });
  }
  function tick(delay) {
    assert.equal(timers.size, 1);
    const [id, job] = [...timers][0];
    if (delay) assert.equal(job.ms, delay);
    timers.delete(id);
    job.fn();
  }
  return { reciter, play, audio, requests, events, timers, tick, rejects };
}

test('all 564 ayahs in order and both providers use correct surah and global indices', () => {
  const {play, timers, requests, events, audio} = setup();
  let global = 5673;
  for (const s of surahs) {
    assert.equal(s.first, global);
    const numbers = Array.from(s.verses, (_, i) => i + 1);
    play(numbers, {}, s);
    for (const n of numbers) {
      assert.equal(requests.at(-1), 'https://everyayah.com/data/Husary_128kbps/' + String(s.id).padStart(3,'0') + String(n).padStart(3,'0') + '.mp3');
      audio.onerror();
      assert.equal(requests.at(-1), 'https://cdn.islamic.network/quran/audio/128/ar.husary/' + global++ + '.mp3');
      audio.onended();
    }
    assert.equal(timers.size, 0);
    assert.equal(events.at(-1), 'end');
  }
  assert.equal(global, 6237);
  assert.equal(requests.length, 1128);
  assert.equal(events.length, 564 + 37);
});
test('a repeat covers the full ordered group, including its links', () => {
  const {play, events, timers, audio} = setup();
  const numbers = [4,5,6];
  play(numbers,{repeat:2});
  numbers.length = 0;
  for(let i=0;i<6;++i) audio.onended();
  assert.deepEqual(events, ['v4','v5','v6','v4','v5','v6','end']);
  assert.equal(timers.size, 0);
  assert.equal(audio.src, undefined);
});
test('echo uses actual duration and rate, bounded waits and a final turn', () => {
  const {play, events, timers, tick, audio} = setup();
  play([2,3,4,5,6], {echo:true, rate:0.8});
  assert.equal(audio.playbackRate,0.8);
  audio.onended();
  assert.deepEqual(events,['v2','g2/8']);
  tick(8000);
  audio.duration = 0.5;
  audio.onended();
  tick(3000);
  audio.duration = NaN;
  audio.currentTime = 8;
  audio.onended();
  tick(11000);
  audio.duration = 9000;
  audio.onended();
  tick(90000);
  audio.duration = Infinity;
  audio.currentTime = 0;
  audio.onended();
  assert.equal(events.at(-1),'g6/6');
  tick(6000);
  assert.equal(events.at(-1),'end');
  assert.equal(timers.size,0);
  play([1]);
  assert.equal(audio.playbackRate,1);
});
test('stop cancels media and timers, including queued callbacks from a previous drill', () => {
  const {reciter, play, events, timers, audio, requests, rejects} = setup();
  play([2,3], {echo:true});
  const {onerror, onplaying, onended} = audio;
  const watchdog = [...timers.values()][0].fn;
  onended();
  const gap = [...timers.values()][0].fn;
  reciter.stop();
  assert.equal(timers.size,0);
  assert(audio.paused);
  play([9]);
  for(const stale of [onerror,onended,onplaying,watchdog,gap,rejects[0]]) stale();
  assert.equal(requests.length,2);
  audio.onended();
  assert.deepEqual(events,['v2','g2/6','v9','end']);
  assert.equal(timers.size,0);
});
test('a stalled file tries the backup once and stops at the missing ayah', () => {
  const {play, events, timers, audio, requests, tick, rejects} = setup();
  play([27,28]);
  const first = audio.onerror;
  audio.onplaying();
  audio.currentTime = 1;
  audio.ontimeupdate();
  tick(12500);
  first();
  rejects[0]();
  assert.equal(requests.length,2);
  tick(12500);
  rejects[1]();
  assert.equal(timers.size,0);
  assert.deepEqual(events,['v27','27/unavailable']);
});
test('gesture errors do not start a second request', () => {
  const {play, events, timers, requests, rejects} = setup();
  play([1,2]);
  rejects[0]({name:'NotAllowedError'});
  assert.equal(requests.length,1);
  assert.equal(timers.size,0);
  assert.deepEqual(events,['v1','1/blocked']);
});
test('old browsers with no play() promise, unsupported rate and thrown errors', () => {
  const {play, audio, events} = setup();
  Object.defineProperty(audio,'playbackRate',{set(){throw Error('unsupported');}});
  audio.play = () => {};
  play([7],{rate:0.8});
  audio.onended();
  audio.play = () => {throw Error('network');};
  play([8]);
  assert.deepEqual(events,['v7','end','v8','8/unavailable']);
});
test('invalid selection is never requested, and callbacks can stop playback immediately', () => {
  const {reciter, play, audio, requests, events, timers} = setup();
  play([1,37]);
  play([]);
  play([1], {onVerse:reciter.stop});
  assert.equal(requests.length,0);
  assert.deepEqual(events,['37/invalid','undefined/invalid']);
  play([8,9],{echo:true,onGap:reciter.stop});
  audio.onended();
  assert.equal(timers.size,0);
  assert.equal(requests.length,1);
});
