/* Keep this logic independent of the screen and the audio player. */
(function (w) {
  'use strict';
  var chapters=w.SURAHS;
  function surah(c){return chapters[Number(c)-78];}
  function valid(c,n){return !!(surah(c) && Number(n)===Math.floor(n) && n>=1 && n<=surah(c).verses.length);}
  function validRef(r){var a=String(r).split(':');return a.length===2&&valid(a[0],a[1]);}
  function range(a,b){var out=[];for(var i=a;i<=b;i++)out.push(i);return out;}
  function words(t){
    var a=[];
    t.split(' ').forEach(function(word){
      if(a.length&&/^[ۖۚۜ۩]+$/.test(word))a[a.length-1]+=' '+word;
      else a.push(word);
    });
    return a;
  }
  // A part is a practice window, not a suggested place to pause in salah.
  // Its last ayah becomes the starting point for the next window.
  function parts(c,size){
    var s=surah(c),lo=1,N=s.verses.length,out=[];
    size=[2,3,4].indexOf(size)>-1?size:3;
    while(lo<N){
      var hi=lo+1, count=words(s.verses[lo-1]).length+words(s.verses[lo]).length;
      while(hi<N&&hi-lo+1<size && count+words(s.verses[hi]).length<=27){
        count+=words(s.verses[hi]).length;hi++;
      }
      out.push([lo,hi]);lo=hi;
    }
    return out;
  }
  function locate(c,size,n){
    var all=parts(c,size),i=0;
    while(i<all.length-1&&all[i][1]<=n)i++;
    return i;
  }
  function day(){
    var date=new Date();
    return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
  }
  function profile(old){
    old=old||{};
    var p={c:surah(+old.c)?+old.c:83,progress:{},stars:[],review:{},size:3,repeat:old.repeat===3?3:1,slow:false,
           name:typeof old.name==='string'?old.name.slice(0,20):'',resume:null,started:false};
    chapters.forEach(function(s){
      var n=Number(old.progress&&old.progress[s.id]);
      if(valid(s.id,n)){p.progress[s.id]=n;p.started=true;}
    });
    if(Array.isArray(old.stars))old.stars.forEach(function(key){if(validRef(key)&&p.stars.indexOf(key)<0)p.stars.push(key);});
    if(Array.isArray(old.saved))old.saved.forEach(function(key){
      if(validRef(key))p.review[key]={due:day(),level:0,weak:true,pinned:true};
    });
    if(p.stars.length)p.started=true;
    return p;
  }
  function mark(p,key,kind){
    if(!validRef(key))return;
    var rec=p.review[key]||{level:0},today=day();
    if(kind==='pin') {rec.pinned=!rec.pinned;
      if(!rec.pinned&&!rec.level&&!rec.weak){delete p.review[key];return;}
      if(rec.due==null)rec.due=today;}
    if(kind==='hint'||kind==='again'){
      rec.weak=true;rec.level=0;rec.due=today;rec.help=today;
    }
    if(kind==='checked'){
      if(p.stars.indexOf(key)<0)p.stars.push(key);
      // Multiple checks today do not count as multiple days of practice.
      if(rec.help===today){rec.due=today+1;rec.level=0;}
      else if(!rec.due||rec.due<=today){
        rec.level=Math.min(4,(rec.level||0)+1);rec.weak=false;
        rec.due=today+[0,1,3,7,14][rec.level];
      }
    }
    p.review[key]=rec;
  }
  function reviews(p,showAll){
    var today=day(),map=p.review;
    return Object.keys(map).filter(function(k){
      return validRef(k)&&(showAll||map[k].due<=today||map[k].weak||map[k].pinned);
    }).sort(function(a,b){
      function priority(r){return (r.due<=today?0:4)+(r.weak?0:r.pinned?1:2);}
      return priority(map[a])-priority(map[b])||map[a].due-map[b].due||surah(a.split(':')[0]).first+Number(a.split(':')[1])-surah(b.split(':')[0]).first-Number(b.split(':')[1]);
    });
  }
  w.StudyPlan={surah:surah,valid:valid,validRef:validRef,range:range,words:words,parts:parts,locate:locate,
    day:day,profile:profile,mark:mark,reviews:reviews};
}(window));
