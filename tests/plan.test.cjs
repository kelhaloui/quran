'use strict';
// Run with node --test tests/plan.test.cjs. No network or browser storage.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const crypto = require('node:crypto');
const text = read('verses.js');
const code = read('plan.js');
const copy = x => JSON.parse(JSON.stringify(x));

function load() {
  let now = new Date(2026,11,31,23,58);
  class Calendar extends Date {
    constructor(...args) { super(...(args.length ? args : [now.getTime()])); }
  }
  const sandbox = vm.createContext({window:{}, Date:Calendar});
  vm.runInContext(text,sandbox);
  vm.runInContext(code,sandbox);
  return {
    P:sandbox.window.StudyPlan, chapters:sandbox.window.SURAHS,
    advance(days) { now.setDate(now.getDate()+days); now.setHours(0, 1, 0, 0); }
  };
}

test('Tanzil attribution, verified corpus hash, opening text and exact cue prefixes', () => {
  const {P, chapters} = load();
  assert(text.includes(read('NOTICE.txt')));
  assert.equal(chapters.length,37);
  assert.equal(crypto.createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex'),'369ce06f1bd5bc49e0f26450df825f0be0151b40a51e8ec00ae2e94b7535a3c6');
  let count=0;
  const oneWord=[], stopAfterFirst=[];
  for (const [i,s] of chapters.entries()) {
    assert.equal(s.id,78+i);
    assert.equal(P.surah(s.id),s);
    assert.equal(s.first,5673+count);
    // Use each surah's unnumbered Tanzil opening. 95 and 97 carry a shadda.
    assert(s.opening.length>0);
    for (const [j,v] of s.verses.entries()) {
      const ref=s.id+':'+(j+1);
      const original=v;
      
      assert(P.validRef(ref));
      const cues=Array.from(P.words(v));
      assert.equal(cues.join(' '),original,ref+' reassembly');
      assert.equal(cues[0],original.match(/^\S+(?: [ۖۚۜ۩]+)*/u)[0],ref+' first word');
      assert(cues.every(word=>/\p{Letter}/u.test(word)),ref+' orphan mark');
      if(cues.length===1) oneWord.push(ref);
      if(cues[0].includes(' ')) stopAfterFirst.push(ref);
      for(let k=1;k<=cues.length;k++) {
        assert(original.startsWith(cues.slice(0,k).join(' ')),ref+' hint '+k);
      }
      count++;
    }
  }
  assert.equal(count,564);
  assert.deepEqual(oneWord,['89:1','93:1','101:1','103:1']);
  assert.deepEqual(stopAfterFirst,['83:14','89:17','104:4']);
});

for (const size of [2,3,4]) {
  test('size '+size+' covers each of the 527 adjacent ayah pairs once, with no gaps', () => {
    const {P, chapters} = load();
    let total=0, windows=0;
    for(const s of chapters) {
      const len=s.verses.length;
      const parts=copy(P.parts(s.id,size));
      const pairs=[];
      assert.equal(parts[0][0],1);
      assert.equal(parts.at(-1)[1],len);
      for(const [i,[lo,hi]] of parts.entries()){
        const label=s.id+' part '+(i+1);
        assert(1<=lo && lo<hi && hi<=len,label);
        assert(hi-lo+1<=size,label);
        if(i)assert.equal(lo,parts[i-1][1],label+' review the preceding ending');
        const numbers=Array.from(P.range(lo,hi));
        assert.deepEqual(numbers, Array.from({length:hi-lo+1},(_,k)=>lo+k));
        // Count words without treating independent pause marks as a word.
        const count=n=>s.verses[n-1].split(' ').filter(w=>/\p{Letter}/u.test(w)).length;
        const burden=numbers.reduce((sum,n)=>sum+count(n),0);
        if(numbers.length>2)assert(burden<=27,label+' word limit');
        if(hi<len && numbers.length<size)assert(burden+count(hi+1)>27,label+' early split');
        for(let n=lo;n<hi;n++) {
          pairs.push([n,n+1]);
          assert.equal(P.locate(s.id,size,n),i,label+' resume at '+n);
        }
        windows++;
      }
      assert.deepEqual(pairs,Array.from({length:len-1},(_,k)=>[k+1,k+2]));
      assert.equal(P.locate(s.id,size,len),parts.length-1);
      total+=pairs.length;
    }
    assert.equal(total,527);
    assert.equal(windows,{2:527,3:276,4:198}[size]);
  });
}

test('migration preserves valid history, saved openings and preferences without editing the v1 record', () => {
  const {P}=load();
  const old={c:83,progress:{78:40,83:14,84:28,114:6,77:3},stars:['83:1','78:40','78:40','77:1','83:37','114:0'],
    saved:['83:14','83:14','114:6','bad'],repeat:3,name:'Sara'};
  const before=copy(old), p=P.profile(old);
  assert.equal(p.c,83);
  assert.equal(p.started,true);
  assert.equal(p.name,'Sara');
  assert.equal(p.repeat,3);
  assert.deepEqual(copy(p.progress),{78:40,83:14,114:6});
  assert.deepEqual(copy(p.stars),['83:1','78:40']);
  assert.deepEqual(copy(P.reviews(p)),['83:14','114:6']);
  for(const key of Object.keys(p.review)){
    assert.equal(p.review[key].due,P.day());
    assert(p.review[key].weak && p.review[key].pinned);
  }
  p.progress[83]=3;
  P.mark(p,'83:14','checked');
  assert.deepEqual(old,before);
  const fresh=P.profile({c:115,stars:'broken',saved:{},repeat:0});
  assert.equal(fresh.started,false);
  assert.equal(fresh.c,83);
  assert.equal(fresh.size,3);
  assert.equal(fresh.repeat,1);
  assert.deepEqual(P.parts(83,99),P.parts(83,3));
  for(const key of ['83:0','83:37','82:1:1','115:1','bad','83:2.1']){
    assert.equal(P.validRef(key),false);
    P.mark(fresh,key,'checked');
  }
  assert.deepEqual(copy(fresh.stars),[]);
  assert.deepEqual(copy(fresh.review),{});
});

test('independent recalls use calendar days and 1, 3, 7, 14 day spacing, with a ceiling', () => {
  const {P,advance}=load();
  const p=P.profile(), key='83:14';
  const start=P.day();
  for(const [i,days] of [1,3,7,14,14].entries()){
    const today=P.day();
    P.mark(p,key,'checked');
    const r=p.review[key];
    assert.equal(r.due,today+days);
    assert.equal(r.level,Math.min(i+1,4));
    assert.equal(r.weak,false);
    assert.deepEqual(copy(P.reviews(p)),[]);
    assert.deepEqual(copy(P.reviews(p,true)),[key]);
    advance(days-1);
    P.mark(p,key,'checked');
    assert.equal(r.due,today+days);
    assert.equal(r.level,Math.min(i+1,4));
    advance(1);
    assert.deepEqual(copy(P.reviews(p)),[key]);
  }
  assert.equal(P.day(),start+39);
  assert.deepEqual(copy(p.stars),[key]);
});

test('a hint or retry marks a weak opening and repeated same-day checks cannot clear it', () => {
  const {P,advance}=load();
  const p=P.profile();
  for(const [key,kind] of [['83:2','hint'],['83:3','again']]){
    P.mark(p,key,'checked');
    P.mark(p,key,kind);
    const r=p.review[key];
    assert.equal(r.level,0);
    assert(r.weak);
    assert.equal(r.due,P.day());
    P.mark(p,key,'checked');
    P.mark(p,key,'checked');
    assert.equal(r.level,0);
    assert.equal(r.due,P.day()+1);
    assert(r.weak);
    assert(P.reviews(p).includes(key));
    advance(1);
    P.mark(p,key,'checked');
    assert.equal(r.level,1);
    assert.equal(r.weak,false);
    assert(!P.reviews(p).includes(key));
  }
});

test('pins keep upcoming review visible and unpin respects an existing schedule', () => {
  const {P,advance}=load();
  const p=P.profile();
  P.mark(p,'83:2','checked');
  P.mark(p,'83:2','pin');
  assert.deepEqual(copy(P.reviews(p)),['83:2']);
  const due=p.review['83:2'].due;
  P.mark(p,'83:2','pin');
  assert.equal(p.review['83:2'].due,due);
  assert.deepEqual(copy(P.reviews(p)),[]);
  advance(1);
  assert.deepEqual(copy(P.reviews(p)),['83:2']);
  P.mark(p,'83:10','pin');
  P.mark(p,'83:9','hint');
  P.mark(p,'83:3','again');
  P.mark(p,'78:40','again');
  assert.deepEqual(copy(P.reviews(p)),['78:40','83:3','83:9','83:10','83:2']);
});

test('Removing a manual bookmark leaves no extra review',()=>{const {P}=load(),p=P.profile(); P.mark(p,'83:8','pin');P.mark(p,'83:8','pin');assert.equal(P.reviews(p,true).length,0);});
