'use strict';
// Run from any directory with node --test tests/journey.test.cjs.
// The application, planner, remote decoder and player run in a fresh VM per
// browser visit. Only browser layout, storage, media transport and timers are fakes.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8');
const modules = ['verses','plan','colours','recite'].map(read);
const app = read('app');
const latest = 'little-ayah-star-v2', legacy = 'little-ayah-star-v1';
const plain = obj => JSON.parse(JSON.stringify(obj));

function browser(store = {}) {
  const req = [], jobs = new Map(), animations = [];
  let serial = 0;
  function fireable(node) {
    const listeners = {};
    return Object.assign(node, {
      addEventListener(k,f){ (listeners[k] ||= []).push(f); },
      emit(k,event) { for(const f of listeners[k] || []) f(event); }
    });
  }
  function matches(x, sel) {
    if(sel.includes(':not([disabled])') && x.disabled) return false;
    sel=sel.replace(':not([disabled])','');
    const tag=sel.match(/^([a-z0-9]+)/i);
    if(tag && x.tagName!==tag[1].toUpperCase()) return false;
    for(const m of sel.matchAll(/\.([\w-]+)/g)) if(!x.classList.contains(m[1]))return false;
    for(const m of sel.matchAll(/#([\w-]+)/g)) if(m[1]!==x.id)return false;
    for(const [,key,value] of sel.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
      if(x.getAttribute(key)===null || (value!==undefined && x.getAttribute(key)!==value))return false;
    }
    return true;
  }
  const rect={top:20,left:20,right:120,bottom:70,width:100,height:50};
  function element(tag,attrs={},parent=null){
    const node=fireable({
      children:[], parentElement:parent, tagName:tag.toUpperCase(), attrs,
      id:attrs.id||'', value:attrs.value||'', className:attrs.class||'', style:{},
      hidden:'hidden' in attrs,disabled:'disabled' in attrs,
      getAttribute(k){return this.attrs[k]??null;},
      setAttribute(k,v){this.attrs[k]=String(v);},
      removeAttribute(k){delete this.attrs[k];delete this[k];},
      clientHeight:200,offsetHeight:50,
      get scrollTop(){return this.top||0;},
      set scrollTop(v){this.top=Math.max(0,Math.min(this.scrollHeight-this.clientHeight,v));},
      get scrollHeight(){return this.querySelectorAll('.line').length*50;},
      getBoundingClientRect(){
        if(this.id==='scroll')return {...rect,bottom:220};
        if(this.classList.contains('book-line')){
          const top=20+(+this.id.slice(1)-1)*50-this.parentElement.scrollTop;
          return {...rect,top,bottom:top+50};
        }
        return rect;
      },getClientRects(){return [rect];},scrollIntoView(){},
      focus(){
        document.activeElement=this;
        const e={target:this};
        root.emit('focusin',e);document.emit('focusin',e);
      },
      click(){
        if(this.disabled)return;
        this.focus();
        root.emit('click',{target:this,preventDefault(){}});
      },
      closest(selector){
        for(let e=this;e;e=e.parentElement) if(matches(e,selector))return e;
        return null;
      },
      querySelectorAll(query){
        const all=[];
        function visit(e) {for(const child of e.children)if(typeof child!=='string'){all.push(child);visit(child);}}
        visit(this);
        return all.filter(x=>query.split(',').some(sel=>{
          const parts=sel.trim().split(' ');
          if(!matches(x,parts.pop()))return false;
          let parent=x.parentElement;
          while(parts.length){
            const p=parts.pop();
            while(parent && !matches(parent,p))parent=parent.parentElement;
            if(!parent)return false;
            parent=parent.parentElement;
          }
          return true;
        }));
      },
      querySelector(query){return this.querySelectorAll(query)[0]||null;}
    });
    node.classList={
      contains(n){return node.className.split(' ').includes(n);},
      add(n){if(!this.contains(n))node.className+=' '+n;},
      remove(n){node.className=node.className.split(' ').filter(x=>x!==n).join(' ');},
      toggle(n,on){if(on??!this.contains(n))this.add(n);else this.remove(n);}
    };
    let raw='';
    Object.defineProperties(node,{
      textContent:{
        get(){return this.children.map(x=>typeof x==='string'?x:x.textContent).join('');},
        set(v){raw=String(v);this.children=[raw];}
      },
      innerHTML:{
        get(){return raw;},
        set(html){
          raw=String(html);
          node.children=[];
          if(node===root) document.activeElement=document.body;
          let cursor=node;
          for(const token of raw.match(/<[^>]*>|[^<]+/g)||[]){
            if(token[0]!=='<'){cursor.children.push(token);continue;}
            if(token[1]==='/'){cursor=cursor.parentElement;continue;}
            const name=token.match(/^<([\w-]+)/)[1];
            const attrs={};
            for(const [,key,value] of token.matchAll(/\s([\w-]+)(?:="([^"]*)")?/g))attrs[key]=value||'';
            const child=element(name,attrs,cursor);
            cursor.children.push(child);
            if(!/^(img|input|br|hr|meta|link)$/.test(name)&&!token.endsWith('/>'))cursor=child;
          }
          assert.equal(cursor,node,'unclosed markup');
        }
      }
    });
    return node;
  }
  const root=element('div',{id:'app'});
  const voice=Object.assign(element('audio'),{
    duration:6,currentTime:0,pause(){},load(){},
    play(){req.push(this.src);this.onplaying?.();}
  });
  const nodes={app:root,voice,sky:element('canvas'),note:element('div'),universe:element('div')};
  const document=fireable({
    body:element('body'),documentElement:element('html'),hidden:false,
    getElementById(id){return nodes[id]||root.querySelector('#'+id);},
    querySelector(s){return root.querySelector(s);},querySelectorAll(s){return root.querySelectorAll(s);}
  });
  document.activeElement=document.body;
  const game={idle(){},stop(){},burst(){},play(){animations.push('play');}};
  const w=fireable({
    document,location:{protocol:'https:',hostname:'kelhaloui.github.io',href:'https://kelhaloui.github.io/quran/'},
    innerHeight:720,innerWidth:1280,scrollY:0,scrollTo(){},navigator:{},StarJourney:{create(){return game;}},
    localStorage:{getItem(k){return store[k]??null;},setItem(k,v){store[k]=v;}},
    history:{pushState(s){this.state=s;},replaceState(s){this.state=s;},back(){}},
    setTimeout(fn,ms){const k=++serial;jobs.set(k,{fn,ms});return k;},clearTimeout(k){jobs.delete(k);}
  });
  w.window=w;
  vm.createContext(w);
  for (const module of modules)vm.runInContext(module,w);
  const marker=app.match(/\}\s*\(\s*\)\s*\)\s*;?\s*$|\}\s*\)\s*\(\s*\)\s*;?\s*$/);
  assert(marker,'app IIFE must be complete');
  const expose='\nwindow.snapshot=function(){return {view:view,lesson:L,book:book,keys:keys,playing:playing,who:saved.who,profile:p};};\n';
  vm.runInContext(app.slice(0,marker.index)+expose+marker[0],w,{filename:'app.js'});
  const action=id=>root.querySelector('[data-action="'+id+'"]');
  const g={
    root,document,store,voice,req,animations,jobs,action,
    get state(){return plain(w.snapshot());},get profile(){return this.state.profile;},
    get text(){return root.textContent;},get lesson(){return this.state.lesson;},
    get focus(){return document.activeElement.getAttribute('data-action');},
    get ids(){return root.querySelectorAll('button').map(x=>x.getAttribute('data-action'));},
    get lines(){return root.querySelectorAll('.line').map(x=>[+x.id.slice(1),x.querySelector('.verse').textContent]);},
    verse(n,c=83){return w.SURAHS[c-78].verses[n-1];},
    press(id) {
      const b=action(id);
      assert(b && !b.disabled,'missing '+id+' in '+this.ids.join(','));
      b.click();
    },
    key(colour) {
      const index=['red','green','yellow','blue'].indexOf(colour);
      assert(index>=0);
      const e={keyCode:403+index,key:'Unidentified',target:document.activeElement,
        preventDefault(){this.prevented=true;},stopImmediatePropagation(){},stopPropagation(){}};
      document.emit('keydown',e);document.emit('keyup',e);
      assert(e.prevented,colour+' key was ignored');
    },
    green(){this.key('green');},blue(){this.key('blue');},red(){this.key('red');},yellow(){this.key('yellow');},
    finishAudio(){
      for(let i=0;i<300 && this.state.playing;i++){
        if(voice.onended)voice.onended();
        else {
          const [id,job]=[...jobs].at(-1)||[];
          assert(job,'stuck audio');
          jobs.delete(id);job.fn();
        }
      }
      assert.equal(this.state.playing,false,'audio did not finish');
    },
    part(step,a,b,t) {
      assert.equal(this.state.view,'lesson');
      assert.deepEqual([this.lesson.step,this.lesson.a,this.lesson.b],[step,a,b]);
      if(t!=null)assert.equal(this.lesson.t,t);
    }
  };
  return g;
}

function audio(g,numbers,c=83) {
  assert(g.state.playing);
  const offset=g.req.length-1;
  g.finishAudio();
  assert.deepEqual(g.req.slice(offset),numbers.map(n=>'https://everyayah.com/data/Husary_128kbps/'+
    String(c).padStart(3,'0')+String(n).padStart(3,'0')+'.mp3'));
}
function inclusive(a,b){return Array.from({length:b-a+1},(_,i)=>a+i);}

test('green alone joins the first three ayahs, then carries the end into the next part',()=>{
  const g=browser();
  assert.equal(g.state.view,'home');
  assert.equal(g.focus,'key-1');
  assert.match(g.text,/Al-Mutaffifin/);
  assert.match(g.text,/v2\.1\.1/);
  assert.equal(g.state.keys[1],'resume');
  g.green();g.part('follow',1,3);
  assert.equal(g.lesson.c,83);
  assert.deepEqual(g.lines,[1,2,3].map(n=>[n,g.verse(n)]));
  audio(g,[1,2,3]);
  for(const n of [2,3]){
    g.green();g.part('link',1,3,n);
    assert.deepEqual(g.lines,[[n-1,g.verse(n-1)],[n,'']]);
    assert(!g.root.innerHTML.includes(g.verse(n)));
    audio(g,[n-1]);
    g.green();g.part('answer',1,3,n);
    assert.deepEqual(g.lines,[[n-1,g.verse(n-1)],[n,g.verse(n)]]);
    audio(g,[n-1,n]);
  }
  g.green();g.part('recall',1,3);
  assert.deepEqual(g.lines,[[1,''],[2,''],[3,'']]);
  assert(!g.state.playing);
  g.green();g.part('check',1,3);
  assert.deepEqual(g.lines,[1,2,3].map(n=>[n,g.verse(n)]));
  audio(g,[1,2,3]);
  assert.deepEqual(g.profile.stars,[]);
  g.green();g.part('done',1,3);
  assert.deepEqual(g.profile.stars,['83:1','83:2','83:3']);
  assert.equal(g.profile.progress[83],3);
  assert(!g.state.playing);
  assert.equal(g.profile.resume,null);
  g.green();g.part('follow',3,5);
  assert.equal(g.lines[0][1],g.verse(3));
  audio(g,[3,4,5]);
  assert.deepEqual(g.animations,[]);
});

test('first word, incremental hints, hide, retry and a targeted transition review',()=>{
  const g=browser();
  g.green();g.green();
  g.part('link',1,3,2);
  const words=g.verse(2).split(' ');
  for(let k=1;k<=words.length;k++){
    g.blue();
    assert.equal(g.lines[1][1],words.slice(0,k).join(' '));
    assert(!g.state.playing);
    assert.equal(g.focus,'key-3');
  }
  g.blue();
  assert.equal(g.lines[1][1],'');
  g.green();g.part('answer',1,3,2);
  g.blue();g.part('link',1,3,2);
  audio(g,[1]);
  assert.deepEqual(Object.keys(g.profile.review),['83:2']);
  assert(g.profile.review['83:2'].weak);
  g.green();g.green();g.part('link',1,3,3);
  const resume=g.profile.resume;
  g.press('home');g.yellow();
  assert.equal(g.state.view,'reviews');
  assert.equal(g.focus,'review-83:2');
  assert.match(g.text,/1 → 2/);
  g.green();g.part('link',1,2,2);audio(g,[1]);
  assert.equal(g.lines[1][1],'');
  g.green();g.part('answer',1,2,2);audio(g,[1,2]);
  g.green();g.part('done',1,2);
  assert.deepEqual(g.profile.stars,['83:2']);
  assert.deepEqual(g.profile.resume,resume);
  g.green();assert.equal(g.state.view,'reviews');
  g.red();g.green();g.part('link',1,3,3);
});

test('recall mode first words, comparison and retry restart without answers',()=>{
  const g=browser();
  for(let i=0;i<6;i++)g.green();
  g.part('recall',1,3);
  g.blue();
  assert.deepEqual(g.lines,[1,2,3].map(n=>[n,g.verse(n).split(' ')[0]]));
  g.green();g.part('check',1,3);
  g.blue();g.part('recall',1,3);
  assert(g.lines.every(([,text])=>!text));
  assert(!g.state.playing);
  assert(!g.profile.stars.length);
  g.yellow();audio(g,[1,2,3]);
  assert([1,2,3].every(n=>g.profile.review['83:'+n].weak));
  g.green();g.green();g.part('done',1,3);
  g.blue();assert.equal(g.state.view,'book');
  assert.equal(g.state.book.end,3);
  audio(g,[1,2,3]);
  g.red();g.part('done',1,3);
});

test('reader selection, settings and unfinished transitions survive reopening separately',()=>{
  const store={};
  let g=browser(store);
  g.green();g.green();g.blue();g.press('home');
  const sun=g.profile;
  g.press('people');
  g.blue();assert.equal(g.focus,'person-1');g.green();
  assert.equal(g.state.who,1);
  assert.equal(g.profile.started,false);
  assert.deepEqual(g.profile.review,{});
  g.press('settings');g.press('rate');g.press('repeat');g.yellow();g.yellow();
  assert.equal(g.profile.size,2);
  const input=g.document.getElementById('name');
  input.value='Moon <3';g.root.emit('input',{target:input});
  g.green();g.blue();g.press('choose-78');
  g.part('follow',1,2);assert.equal(g.lesson.c,78);
  assert.equal(g.voice.playbackRate,0.85);
  audio(g,[1,2,1,2],78);
  const moon=g.profile;
  assert.equal(moon.name,'Moon <3');
  g=browser(store);
  assert.equal(g.state.who,1);
  assert.deepEqual(g.profile,moon);
  assert(g.root.innerHTML.includes('Moon &lt;3'));
  g.press('people');g.press('person-0');
  assert.deepEqual(g.profile,sun);
  g=browser(store);
  assert.equal(g.state.who,0);
  g.green();g.part('link',1,3,2);
  assert.equal(g.lines[1][1],'');
  audio(g,[1]);
  assert.equal(g.voice.playbackRate,1);
  assert.deepEqual(JSON.parse(store[latest]).people[1],moon);
});

test('whole surah text, opening-only and hidden views, uninterrupted playback and practise here',()=>{
  const g=browser();
  g.press('wholeHome');
  assert.equal(g.state.view,'book');
  const verses=inclusive(1,36);
  assert.deepEqual(g.lines,verses.map(n=>[n,g.verse(n)]));
  g.green();
  assert.deepEqual(g.lines,verses.map(n=>[n,g.verse(n).match(/^\S+(?: [ۖۚۜ۩]+)*/u)[0]]));
  g.green();assert(g.lines.every(([,s])=>!s));
  g.green();assert.deepEqual(g.lines,verses.map(n=>[n,g.verse(n)]));
  g.yellow();audio(g,verses);
  assert.deepEqual(g.animations,[]);
  assert.deepEqual(g.profile.stars,[]);
  g.red();g.press('wholeHome');g.blue();
  const at=g.state.book.at;
  assert(at>1&&at<36);
  g.yellow();
  assert(g.req.at(-1).endsWith('083'+String(at).padStart(3,'0')+'.mp3'));
  g.press('practiseHere');
  assert.equal(g.state.view,'lesson');
  assert(g.lesson.a<=at&&g.lesson.b>=at);
});

test('v1 bookmarks and progress migrate once without replacing the legacy data',()=>{
  const old={c:83,name:'Sam',progress:{83:14},stars:['83:11','83:12'],saved:['83:14','83:1']};
  const store={[legacy]:JSON.stringify(old)};
  let g=browser(store);
  assert.deepEqual(g.profile.stars,old.stars);
  g.yellow();g.press('review-83:14');g.part('link',13,14,14);
  g.blue();
  assert.equal(g.lines[1][1],g.verse(14).split(' ').slice(0,2).join(' '));
  g.red();g.press('review-83:1');g.part('recall',1,2,1);
  assert(!g.state.playing);
  g.green();audio(g,[1,2]);g.green();
  assert.deepEqual(g.profile.stars,[...old.stars,'83:1']);
  assert.equal(g.profile.progress[83],14);
  assert.equal(store[legacy],JSON.stringify(old));
  g=browser(store);g.green();
  assert(g.lesson.a<=14&&g.lesson.b>=14);
  assert(g.profile.stars.includes('83:1'));
});

test('all 37 choices are reachable by colour and the last surah opens as a connected part',()=>{
  const g=browser();
  g.blue();assert.equal(g.focus,'choose-83');
  const numbers=[];
  for(let page=0;page<5;page++){
    numbers.push(...g.ids.filter(id=>/^choose-/.test(id)).map(id=>+id.slice(7)));
    if(page<4)g.blue();
  }
  assert.deepEqual(numbers,inclusive(78,114));
  g.action('choose-114').focus();g.green();
  assert.equal(g.lesson.c,114);
  assert.equal(g.lines[0][1],g.verse(1,114));
  g.press('parts');
  const last=g.ids.filter(id=>/^part-/.test(id)).at(-1);
  g.press(last);
  assert.equal(g.lesson.b,6);
  for(let i=0;i<12&&g.lesson.step!=='done';i++)g.green();
  assert.equal(g.lesson.step,'done');g.green();
  assert.equal(g.state.view,'book');assert.equal(g.lines.length,6);
});

test('copy me, media errors, visibility loss and cancellation never block a child',()=>{
  const g=browser();
  g.green();
  const stale=g.voice.onended;
  g.blue();g.voice.onended();
  assert.match(g.text,/Repeat ayah 1/);
  assert(g.state.playing);
  g.yellow();assert(!g.state.playing);
  assert.equal(g.jobs.size,0);
  stale();assert(!g.state.playing);
  g.yellow();g.voice.onerror();g.voice.onerror();
  assert.match(g.text,/Audio could not load/);
  assert(!g.state.playing);
  g.green();g.part('link',1,3,2);
  g.document.hidden=true;g.document.emit('visibilitychange',{});
  assert(!g.state.playing);assert.equal(g.jobs.size,0);
  g.document.hidden=false;
  g.press('key-1');g.part('answer',1,3,2);
  g.red();g.part('link',1,3,2);
  assert.equal(g.lines[1][1],'');
});

test('each of the 37 surahs can be completed with green, with all 527 links and no per-ayah reward',()=>{
  let pairs=0,stars=0;
  for(let c=78;c<=114;c++){
    const g=browser();
    g.blue();
    for(let i=0;i<Math.floor((c-78)/8);i++)g.blue();
    g.action('choose-'+c).focus();g.green();
    let last=1,target=2;
    for(let i=0;i<300&&g.state.view==='lesson';i++){
      const l=g.lesson;
      assert.equal(l.c,c);
      if(l.step==='follow')assert.equal(l.a,last);
      if(l.step==='link'){
        assert.equal(l.t,target++);
        assert.deepEqual(g.lines,[[l.t-1,g.verse(l.t-1,c)],[l.t,'']]);
        pairs++;
      }
      if(l.step==='done')last=l.b;
      g.green();
    }
    assert.equal(g.state.view,'book','must reach whole surah for '+c);
    assert.equal(g.lines.length,last);
    assert.deepEqual(g.profile.stars,inclusive(1,last).map(n=>c+':'+n));
    assert.deepEqual(g.animations,[]);
    stars+=last;
  }
  assert.equal(pairs,527);
  assert.equal(stars,564);
});

test('5 requests instructions without interrupting recitation, exposing a word or changing stars',()=>{
  const g=browser(), five=()=>g.document.emit('keydown',{key:'5',target:g.document.activeElement,preventDefault(){}});
  five(); assert.equal(g.voice.src,'./guide/home.mp3?v=2.1.1');
  const stale=g.voice.onended;
  g.green();g.part('follow',1,3);stale();
  assert.match(g.voice.src,/083001\.mp3$/);
  five(); assert.equal(g.action('guide').getAttribute('aria-pressed'),'true');
  g.finishAudio();
  assert.deepEqual(g.req.slice(-4),[1,2,3].map(n=>'https://everyayah.com/data/Husary_128kbps/08300'+n+'.mp3').concat('./guide/follow.mp3?v=2.1.1'));
  assert.equal(g.voice.src,'./guide/follow.mp3?v=2.1.1');
  assert.equal(g.state.playing,false);
  g.green();five();g.finishAudio();assert.deepEqual(g.req.slice(-2),['https://everyayah.com/data/Husary_128kbps/083001.mp3','./guide/link.mp3?v=2.1.1']);
  assert.equal(g.voice.src,'./guide/link.mp3?v=2.1.1');assert.equal(g.lines[1][1],'');
  g.voice.onended();assert.equal(g.action('guide').getAttribute('aria-pressed'),'false');
  g.blue();g.press('guide');assert.equal(g.voice.src,'./guide/hint.mp3?v=2.1.1');
  assert.deepEqual(g.profile.stars,[]);
  g.green();g.finishAudio();g.press('guide');assert.equal(g.voice.src,'./guide/retry.mp3?v=2.1.1');
  g.press('guide');assert(!g.voice.src);
});
test('Arabic help stays off by default. Automatic questions follow the reciter and respect mute, profile and navigation',()=>{
  const g=browser();g.green();g.finishAudio();assert(!g.voice.src);g.press('home');
  g.press('settings');g.press('autoGuide');g.green();g.green();
  g.finishAudio();assert.equal(g.voice.src,'./guide/follow.mp3?v=2.1.1');
  g.green();g.finishAudio();assert.equal(g.voice.src,'./guide/link.mp3?v=2.1.1');
  g.green();g.finishAudio();assert.equal(g.voice.src,'./guide/answer.mp3?v=2.1.1');
  g.green();g.press('guide');g.finishAudio();assert(!g.voice.src);
  g.voice.muted=true;g.green();g.finishAudio();assert(!g.voice.src);
  g.press('guide');assert(!g.voice.src);
  g.voice.muted=false;g.green();g.part('recall',1,3);assert.equal(g.voice.src,'./guide/recall.mp3?v=2.1.1');
  g.green();g.finishAudio();assert.equal(g.voice.src,'./guide/check.mp3?v=2.1.1');
  g.green();assert.equal(g.voice.src,'./guide/done.mp3?v=2.1.1');
  g.press('home');assert(!g.voice.src);g.press('people');g.press('person-1');assert(!g.profile.autoGuide);
});
test('copy pauses stay quiet, failed guidance is recoverable, only valid clips ship',()=>{
  const g=browser();g.green();g.blue();g.press('guide');g.voice.onended();
  assert(g.state.playing);assert(!String(g.voice.src).includes('guide/'));
  g.yellow();g.press('guide');g.voice.onerror();assert(!g.voice.src);
  g.press('guide');assert.equal(g.voice.src,'./guide/follow.mp3?v=2.1.1');
  g.document.hidden=true;g.document.emit('visibilitychange');assert(!g.voice.src);
  for(const k of ['home','follow','link','hint','answer','retry','recall','check','done','review','finish']){
    const bytes=fs.readFileSync(path.join(__dirname,'..','guide',k+'.mp3'));
    assert(bytes.length>1000 && bytes[0]===255 && (bytes[1]&224)===224,k);
  }
});
