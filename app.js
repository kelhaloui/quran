(function () {
'use strict';
var root=document.getElementById('app'), canvas=document.getElementById('sky'), voice=document.getElementById('voice');
var game=window.StarJourney.create(canvas), chapters=window.SURAHS;
var key='little-ayah-star-v1', stored={}, canSave=true;
try{stored=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch(e){canSave=false;}
function chapter(c){return chapters[c-78];}
function valid(ref){var a=String(ref).split(':'),s=chapter(+a[0]);return a.length===2 && s && typeof s.verses[+a[1]-1]==='string';}
function refs(items){return Array.isArray(items)?items.filter(valid):[];}
var state={c:chapter(+stored.c)?+stored.c:86,progress:stored.progress||{},stars:refs(stored.stars),saved:refs(stored.saved),memory:!!stored.memory,repeat:stored.repeat===3?3:1,name:typeof stored.name==='string'?stored.name.slice(0,20):''};
var view='home', page=0, picker=state.c, from='home', returnFromSettings='home', returnFromLibrary='home';
var reviewing=false;var selection=[],series=[],step=0,hints=0,memory=false,linked=false,reads=0,finished=false,oldFocus='',toastTimer,playToken=0,playing=false,audioTimer;
var icons={
 star:'M12 2l3 6.5 7 .9-5.2 5 1.3 7.1-6.1-3.5-6.1 3.5 1.3-7.1L2 9.4l7-.9z',
 spark:'M10 3c0 6-3 9-8 9 5 0 8 3 8 9 0-6 3-9 8-9-5 0-8-3-8-9z M19 2v6m-3-3h6M20 17v4m-2-2h4',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 play:'M6 3l14 9-14 9z',stop:'M5 5h14v14H5z',
 tune:'M3 7h9m5 0h4M3 17h3m5 0h10M12 7a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0M6 17a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0',
 heart:'M12 21C-4 11 3-2 12 6 21-2 28 11 12 21z',
 check:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18L18 6',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',
 moon:'M20 15A9 9 0 019 3a9.2 9.2 0 1011 12z',
 bookmark:'M6 3h12v18l-6-4-6 4z',
 home:'M3 10l9-8 9 8v11h-6v-7H9v7H3z',
 dots:'M4 5h3v3H4zM11 5h9M4 11h3v3H4zM11 11h9M4 17h3v3H4zM11 17h9',
 repeat:'M4 12a8 8 0 118 8M4 5v7h6'
};
function icon(n){return n?'<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="'+(/^(star|play|stop)$/.test(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[n]+'"/></svg>':'';}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function btn(id,label,i,cls,extra){return '<button data-action="'+id+'" class="'+(cls||'')+'" '+(extra||'')+'>'+icon(i)+label+'</button>';}
function flag(v){return 'aria-pressed="'+String(!!v)+'"';}
function el(id){return document.getElementById(id);}
function notice(msg){clearTimeout(toastTimer);el('note').textContent=msg;el('note').hidden=false;toastTimer=setTimeout(function(){el('note').hidden=true;},3300);}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch(e){if(canSave)notice('Stars will stay for this visit only.');canSave=false;}}
function current(){return chapter(state.c);}
function pos(c){var i=+state.progress[c];return valid(c+':'+i)?i:1;}
function ayah(){return pos(state.c);}
function ref(){return state.c+':'+ayah();}
function tally(c){return state.stars.filter(function(r){return r.split(':')[0]===String(c);}).length;}
function roman(s){return s.id===86?'At-Tariq':s.name;}
function focus(id){var x=root.querySelector('[data-action="'+id+'"]');if(x&&!x.disabled){try{x.focus({preventScroll:true});}catch(e){x.focus();}}}
function head(back){
 return '<header class="head">'+(back?btn('back','Back','close','compact'):'<button class="brand" data-action="home" aria-label="Little Ayah home"><img src="icon.svg" alt="">little ayah</button>')+
 '<div class="row">'+(view==='saved'?'':btn('saved','My practice'+(state.saved.length?' ('+state.saved.length+')':''),'bookmark'))+
 (view==='settings'?btn('home','Home','home'):btn('settings','<span class="label">Grown-ups</span>','tune','icon-only','aria-label="Grown-ups"'))+'</div></header>';
}
function shortcuts(){
 // Entries are shared by the physical keys and visible touch targets.
 var red=['back','Back'],green=['active','Open'],yellow=['saved','My practice'],blue=['library','All surahs'];
 switch(view){
 case 'home':red=['apps','My apps'];yellow=['quick-83','Al-Mutaffifin'];break;
 case 'library':yellow=[page===0?'last':'prevPage',page===0?'Last page':'Previous page'];blue=[page===4?'first':'nextPage',page===4?'First page':'Next page'];break;
 case 'pick':green=selection.length?['runSelected','Read selected']:['run','Start reading'];yellow=selection.length?['saveSelected','Save selection']:['begin','From ayah 1'];break;
 case 'read':green=['read','I’ve read it!'];yellow=['listen',playing?'Stop':'Listen'];break;
 case 'reward':green=['next',nextRef()?'Next ayah':reviewing?'My practice':series.length?'Choose ayahs':'Choose surah'];yellow=['replay','Replay'];break;
 case 'settings':green=['back','Done'];yellow=['repeat',state.repeat===3?'Listen once':'Repeat 3 times'];break;
 case 'saved':yellow=state.saved.length?['reviewAll','Read all']:['quick-83','Al-Mutaffifin'];break;
 }
 return [red,green,yellow,blue];
}
var currentChoice='';
function bar(){
 var names=['Red','Green','Yellow','Blue'];
 return '<nav aria-label="Remote shortcuts" class="shortcuts">'+shortcuts().map(function(item,i){
  return btn('remote-'+i,'<span class="lamp" aria-hidden="true"></span><span class="sr-only">'+names[i]+' · </span><span class="keyname">'+item[1]+'</span>','','remote-key key-'+i,'title="'+names[i]+' button or '+(i+1)+'"');
 }).join('')+'</nav>';
}
function remoteAction(i){
 var item=shortcuts()[i];
 if(!item)return;
 if(item[0]==='active'){
  var choice=document.activeElement;
  if(!choice || !choice.getAttribute || !choice.getAttribute('data-action') || choice.classList.contains('remote-key'))choice=root.querySelector('[data-action="'+currentChoice+'"]');
  if(choice&&!choice.disabled && !choice.classList.contains('remote-key'))choice.click();
  return;
 }
 act(item[0]);
}
function remoteListen(on){
 var label=root.querySelector('.key-2 .keyname');if(label)label.textContent=on?'Stop':'Listen';
}
function foot(){return '<footer class="foot">'+bar()+'<span>Qur’an text by <a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">Tanzil Project</a></span></footer>';}

function display(screen,html,id,keep){
 var y=window.scrollY;
 if(view==='home'&&screen!=='home'&&location.protocol!=='file:'){
   try{if(!history.state||!history.state.screen)history.pushState({screen:true},'',location.href);}catch(e){}
 }
 stopSound();game.stop();view=screen;document.body.className=(screen==='reward'||screen==='home')?screen:'screen-'+screen;
 currentChoice=id||'';
 root.innerHTML=screen==='reward'?html.replace(/<\/div>$/,function(){return bar()+'</div>'; }):head(screen!=='home')+html+foot();
 el('note').hidden=true;
 if(id)focus(id);
 window.scrollTo(0,keep?y:0);
 if(document.documentElement.classList.contains('keys') && document.activeElement!==document.body){var r=document.activeElement.getBoundingClientRect();if(r.top<4||r.bottom>innerHeight-4)document.activeElement.scrollIntoView({block:'nearest'});}
}
function home(){
 series=[];step=0;reads=0;reviewing=false;var s=current();
 var recent=state.stars.length>0||ayah()>1||state.c!==86;
 display('home','<main class="hero"><div class="eyebrow">'+icon('spark')+' Juz Amma · 37 surahs</div>'+
 '<h1>The Star<br><em>Journey</em></h1><h2 class="pick-label">Choose a surah</h2>'+
 '<div class="actions featured">'+btn('quick-83','Al-Mutaffifin','','main')+btn('quick-86','At-Tariq')+btn('library','All 37 surahs','book')+'</div>'+
 (recent?btn('start','Continue '+esc(roman(s))+' · Ayah '+ayah(),'play','resume'):'')+
 '<div class="stats">'+icon('star')+' <b>'+state.stars.length+' / 564</b> reading stars</div></main>',recent?'start':'quick-83');
 game.idle(s.id,ayah());
}

function showLibrary(p,which){
 page=Math.max(0,Math.min(4,p));var html=chapters.slice(page*8,page*8+8).map(function(s){
 var count=tally(s.id);
 return btn('choose-'+s.id,'<span class="ord">'+s.id+'</span><strong>'+esc(roman(s))+'</strong><small>'+(count?count+' / '+s.verses.length+' stars':s.verses.length+' ayahs')+'</small><span class="ar" lang="ar" dir="rtl">'+s.arabic+'</span>','','chapter'+(s.id===state.c?' now':''),'aria-label="'+esc(roman(s))+', surah '+s.id+', '+s.verses.length+' ayahs"');
 }).join('');
 display('library','<main class="page"><div class="title-row"><div><h1>Choose a surah</h1><p>Juz Amma &nbsp;·&nbsp; 37 surahs</p></div><div class="row">'+btn('first','First surahs','','compact')+btn('last','Last surahs','','compact')+'</div></div><div class="library">'+html+'</div><div class="pagebar">'+btn('prevPage','Previous','','compact',page===0?'disabled':'')+'<span>'+(page+1)+' of 5</span>'+btn('nextPage','Next','','compact',page===4?'disabled':'')+'</div></main>',which||'choose-'+(78+8*page));
}
function choose(c,back,select){
 picker=c;from=back;selection=select?select.slice():[];drawPicker();
}
function drawPicker(focusId){
 var s=chapter(picker),n=pos(picker);
 var items=s.verses.map(function(_,j){var i=j+1,r=picker+':'+i;return btn('pick-'+i,String(i),'',(state.stars.indexOf(r)>-1?'read ':'')+(selection.indexOf(i)>-1?'saved':''),flag(selection.indexOf(i)>-1)+' aria-label="Ayah '+i+'"');}).join('');
 display('pick','<main class="page"><div class="title-row"><div><h1>'+esc(roman(s))+'</h1><p>Choose ayahs to practise, or read in order.</p></div>'+btn('library','All surahs','book','compact')+'</div>'+
 '<div class="sheet"><div class="title-row"><span class="eyebrow">Surah '+s.id+' · '+s.verses.length+' ayahs</span><span class="ar" dir="rtl" lang="ar">'+s.arabic+'</span></div><div class="pick">'+items+'</div><div class="actions">'+
 (selection.length?btn('runSelected','Read selected ('+selection.length+')','play','main')+btn('saveSelected','Save to practice','bookmark')+btn('clear','Clear'):btn('run','Read from ayah '+n,'play','main')+(n>1?btn('begin','Start at 1','repeat'):''))+'</div></div></main>',focusId||(selection.length?'runSelected':'run'),!!focusId);
}
function record(c,n){state.c=c;state.progress[c]=n;save();}
function beginAt(c,n,queue){
 if(returnFromLibrary==='read')returnFromLibrary='home';
 reviewing=view==='saved';series=queue||[];step=0;reads=0;record(c,n);reading();
}
function saved(){
 var cards=state.saved.map(function(r,i){var a=r.split(':'),s=chapter(+a[0]);return '<div class="savedrow">'+btn('review-'+i,esc(roman(s))+' · '+a[1],'play')+btn('remove-'+i,'','close','','aria-label="Remove '+esc(roman(s))+' ayah '+a[1]+'"')+'</div>';}).join('');
 display('saved','<main class="page">'+(cards?'<div class="title-row"><div><h1>My practice</h1><p>Choose one ayah or practise them all.</p></div>'+btn('reviewAll','Read all ('+state.saved.length+')','play','main')+'</div><div class="list">'+cards+'</div><div class="actions rewards">'+btn('library','Add ayahs','book')+'</div>':'<div class="empty">'+icon('bookmark')+'<h1>My practice</h1><p>Choose a surah and save the ayahs you want to practise. Asking for a word hint also saves that ayah here.</p>'+btn('library','Choose a surah','book','main')+'</div>')+'</main>',cards?'reviewAll':'library');
}
function settings(focusId){
 display('settings','<main class="page"><div class="sheet"><h1>Grown-ups</h1><p>Listen together. Choose “I’ve read it!” after your child recites. The app does not record or grade them.</p>'+
 '<label class="row">Pilot name · optional<input id="pilot" autocomplete="off" maxlength="20" placeholder="Your little reader" value="'+esc(state.name)+'"></label>'+
 '<div class="row">Listen to each ayah'+btn('repeat',state.repeat===3?'Three times':'Once','repeat','',flag(state.repeat===3))+'</div><div class="row">Begin with words hidden'+btn('memory',state.memory?'On':'Off','moon','',flag(state.memory))+'</div>'+
 '<p class="sources">Names, stars and practice lists stay in this browser. Recorded recitation by Mahmoud Khalil Al-Husary streams on request from <a href="https://everyayah.com/data/Husary_128kbps/" target="_blank" rel="noreferrer">EveryAyah</a> or <a href="https://alquran.cloud/" target="_blank" rel="noreferrer">Al Quran Cloud</a>. Space adventures are rewards for reading. They do not illustrate the meaning of the verses.</p>'+
 '<p class="sources">Uthmani text and chapter names from the <a href="https://tanzil.net/" target="_blank" rel="noreferrer">Tanzil Project</a> · <a href="./NOTICE.txt" target="_blank" rel="noreferrer">Text licence</a></p><div class="actions">'+btn('back','Done','check','main')+'</div></div></main>',focusId||'repeat',!!focusId);
}
function units(text){
 var arr=[];text.split(' ').forEach(function(w){if(arr.length&&/^[ۖۚۜ۩]+$/.test(w))arr[arr.length-1]+=' '+w;else arr.push(w);});return arr;
}
function reading(){hints=0;memory=state.memory;linked=false;drawReader();}
function drawReader(prefer){
 var s=current(),i=ayah(),v=s.verses[i-1],parts=units(v),prev=linked&&i>1?s.verses[i-2]:'',has=state.saved.indexOf(ref())!==-1;
 var shown=memory?parts.slice(0,hints).join(' '):v,scale=v.length>=118?'xlong':v.length>=70?'long':v.length>=40?'medium':'';
 var card=(prev?'<p lang="ar" dir="rtl" class="ar prior">'+prev+'</p>':'')+
 (i===1&&!memory?'<p lang="ar" dir="rtl" class="ar opening">'+s.opening+'</p>':'')+
 (shown?'<p class="ar verse '+scale+'" lang="ar" dir="rtl" id="ayah">'+shown+'</p>':'<p class="prompt">Try it from memory<small>Listen or reveal a word if you need a clue.</small></p>')+
 (memory&&hints?'<p class="hint-count">'+hints+' of '+parts.length+' words</p>':'');
 display('read','<main class="page reading"><div class="title-row"><h1><span class="ord">'+s.id+'</span>'+esc(roman(s))+' <span class="ar" dir="rtl" lang="ar">'+s.arabic+'</span></h1>'+
 btn('jump','Ayah '+i+' of '+s.verses.length,'dots','compact')+'</div><div class="track"><span style="width:'+100*i/s.verses.length+'%"></span></div>'+
 '<div class="book"><div id="verseText" aria-live="polite">'+card+'</div><div class="row">'+btn('listen',state.repeat===3?'Listen 3 times':'Listen','sound','listen')+
 btn('hide',memory?'Show ayah':'Try from memory',memory?'book':'moon')+
 (memory?btn('hint','Next word','spark','',hints===parts.length?'disabled':''):'')+
 (i>1?btn('link','Link with previous','repeat','',flag(linked)):'')+'</div></div>'+
 '<div class="actions">'+btn('previous','Previous','','',!series.length?i===1?'disabled':'':step===0?'disabled':'')+btn('read','I’ve read it!','star','main')+btn('save',has?'Saved for practice':'Practise again','bookmark','',flag(has))+'</div>'+
 '<p class="under">'+(series.length?'Practice '+(step+1)+' of '+series.length+' &nbsp;·&nbsp; ':'')+'Next discovery &nbsp;·&nbsp; '+esc(StarJourney.title(s.id,i))+'</p></main>',prefer||'listen',!!prefer);
}
function addSaved(r){if(state.saved.indexOf(r)<0)state.saved.push(r);save();}
function stopSound(){
 if(playing)remoteListen(false);playing=false;playToken++;clearTimeout(audioTimer);voice.onended=voice.onerror=voice.onplaying=null;
 voice.pause();voice.removeAttribute('src');voice.load();
 var b=root.querySelector('[data-action="listen"]');if(b)b.innerHTML=icon('sound')+(state.repeat===3?'Listen 3 times':'Listen');
}
function pad(n){return ('00'+n).slice(-3);}
function listen(){
 if(playing){stopSound();return;}
 var s=current(),i=ayah(),queue=[],token=++playToken,idx=0,b=root.querySelector('[data-action="listen"]');
 for(var k=0;k<state.repeat;k++){if(linked&&i>1)queue.push(i-1);queue.push(i);}
 playing=true;remoteListen(true);
 function start(second){
   if(token!==playToken)return;
   var n=queue[idx],ended=false;
   b.innerHTML=icon('stop')+'Stop'+(queue.length>1?' · '+(idx+1)+'/'+queue.length:'');
   function fail(){if(ended||token!==playToken)return;ended=true;clearTimeout(audioTimer);
     if(!second)start(true);else{stopSound();notice('Recitation could not load. Check your connection and try Listen again.');}}
   voice.onended=function(){if(ended||token!==playToken)return;ended=true;if(++idx>=queue.length)stopSound();else start(false);};
   voice.onerror=fail;voice.onplaying=function(){clearTimeout(audioTimer);};
   voice.src=second?'https://cdn.islamic.network/quran/audio/128/ar.husary/'+(s.first+n-1)+'.mp3':'https://everyayah.com/data/Husary_128kbps/'+pad(s.id)+pad(n)+'.mp3';
   audioTimer=setTimeout(fail,12500);
   try{var promise=voice.play();if(promise&&promise.catch)promise.catch(fail);}catch(e){fail();}
 }
 start(false);
}
function nextRef(){
 if(series.length)return series[step+1]||null;
 return ayah()<current().verses.length?state.c+':'+(ayah()+1):null;
}
function reward(replay){
 if(!replay){if(state.stars.indexOf(ref())<0)state.stars.push(ref());reads++;save();}
 finished=false;
 var n=nextRef(),next=n&&n.split(':'),s=current(),i=ayah(),done=series.length?'Practice complete':(tally(s.id)===s.verses.length?'Surah complete':'Last ayah reached');
 var nextText=n?'Next ayah':reviewing?'My practice':series.length?'Choose ayahs':'Choose surah';
 var summary=n?(reads%3===0?'Three readings! Take a break or keep flying.':'Coming up · '+StarJourney.title(+next[0],+next[1])):done+' · '+tally(s.id)+' of '+s.verses.length+' stars in '+roman(s);
 display('reward','<header class="head"><div><div class="eyebrow">'+icon('star')+esc(roman(s))+' · Ayah '+i+'</div><h1>'+esc(StarJourney.title(s.id,i))+'</h1></div>'+btn('home','Home','home','compact')+'</header>'+
 '<div class="reward-end"><p id="cheer" aria-live="polite">'+(state.name?'Well done, '+esc(state.name)+'!':'Well done!')+' &nbsp;·&nbsp; '+state.stars.length+' '+(state.stars.length===1?'star':'stars')+'</p>'+
 '<div class="actions">'+btn('dust','Make stardust','spark')+btn('replay','Replay','repeat')+btn('next',nextText,n?'book':'check','main')+'</div></div>','dust');
 game.play(s.id,i,function(){finished=true;if(view==='reward'){el('cheer').textContent=summary;if(document.activeElement===root.querySelector('[data-action="dust"]'))focus('next');}});
}
function act(id){
 var arg=+id.split('-')[1],cmd=id.split('-')[0],n,a;
 switch(cmd){
 case 'home':home();break;
 case 'back':back();break;
 case 'start':beginAt(state.c,ayah());break;
 case 'library':returnFromLibrary=view==='saved'?'saved':view==='read'?'read':'home';showLibrary(0,'choose-83');break;
 case 'quick':page=Math.floor((arg-78)/8);choose(arg,'home');break;
 case 'remote':remoteAction(arg);break;
 case 'apps':window.location.href='https://kelhaloui.github.io/';break;
 case 'saved':saved();break;
 case 'settings':returnFromSettings=view;settings();break;
 case 'repeat':state.repeat=state.repeat===1?3:1;save();settings('repeat');break;
 case 'memory':state.memory=!state.memory;save();settings('memory');break;
 case 'prevPage':showLibrary(page-1);break;
 case 'nextPage':showLibrary(page+1);break;
 case 'first':showLibrary(0);break;
 case 'last':showLibrary(4);break;
 case 'choose':choose(arg,'library');break;
 case 'jump':choose(state.c,'read');break;
 case 'pick':n=selection.indexOf(arg);if(n===-1)selection.push(arg);else selection.splice(n,1);selection.sort(function(a,b){return a-b;});drawPicker(id);break;
 case 'saveSelected':selection.forEach(function(i){addSaved(picker+':'+i);});saved();notice('Added to My practice.');break;
 case 'clear':selection=[];drawPicker();break;
 case 'runSelected':beginAt(picker,selection[0],selection.map(function(i){return picker+':'+i;}));break;
 case 'run':case 'begin':beginAt(picker,cmd==='run'?pos(picker):1);break;
 case 'review':case 'reviewAll':a=state.saved[cmd==='review'?arg:0].split(':');beginAt(+a[0],+a[1],cmd==='review'?[state.saved[arg]]:state.saved.slice());break;
 case 'remove':state.saved.splice(arg,1);save();saved();break;
 case 'listen':listen();break;
 case 'hide':memory=!memory;hints=0;drawReader(memory?'hint':'hide');break;
 case 'hint':hints++;addSaved(ref());drawReader(hints>=units(current().verses[ayah()-1]).length?'hide':'hint');if(hints===1)notice('Saved to My practice.');break;
 case 'link':linked=!linked;drawReader('listen');break;
 case 'save':n=state.saved.indexOf(ref());if(n===-1)addSaved(ref());else state.saved.splice(n,1);save();drawReader('save');break;
 case 'read':reward(false);break;
 case 'dust':game.burst(.2+Math.random()*.6,.25+Math.random()*.36);break;
 case 'replay':reward(true);break;
 case 'next':n=nextRef();if(n){if(series.length)step++;a=n.split(':');record(+a[0],+a[1]);reading();}else if(reviewing)saved();else if(series.length)choose(state.c,'library');else{ returnFromLibrary='home';showLibrary(Math.floor((state.c-78)/8),'choose-'+state.c);}break;
 case 'previous':if(series.length&&step>0){a=series[--step].split(':');record(+a[0],+a[1]);}else record(state.c,Math.max(1,ayah()-1));reading();break;
 }
}
function restore(last){
 if(last==='library')showLibrary(page);
 else if(last==='saved')saved();
 else if(last==='read')reading();
 else if(last==='pick')drawPicker();
 else home();
}
function back(){
 switch(view){
 case 'reward':reading();break;
 case 'settings':restore(returnFromSettings);break;
 case 'pick':if(from==='library')showLibrary(page,'choose-'+picker);else restore(from);break;
 case 'library':restore(returnFromLibrary);break;
 case 'read':if(reviewing)saved();else if(series.length)choose(state.c,'library');else home();break;
 default:home();
 }
}
root.addEventListener('click',function(e){
 var b=e.target.closest('button[data-action]');if(!b||b.disabled)return;
 act(b.getAttribute('data-action'));
});
root.addEventListener('input',function(e){if(e.target.id==='pilot'){state.name=e.target.value.slice(0,20);save();}});
canvas.addEventListener('click',function(e){var r=canvas.getBoundingClientRect();game.burst((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);});
function targets(){return Array.prototype.slice.call(root.querySelectorAll('button:not([disabled]),input,a[href]')).filter(function(b){return b.getClientRects().length;});}
function move(dx,dy){
 var list=targets(),cur=document.activeElement;
 if(list.indexOf(cur)===-1){if(list[0])list[0].focus();return;}
 var p=cur.getBoundingClientRect(),cx=p.left+p.width/2,cy=p.top+p.height/2,best=null,min=Infinity;
 list.forEach(function(b){
  if(b===cur)return;
  var r=b.getBoundingClientRect(),x=r.left+r.width/2-cx,y=r.top+r.height/2-cy;
  var forward=dx*x+dy*y,cross=Math.abs(dx?y:x);
  if(forward<=3)return;
  var overlap=dx?Math.min(p.bottom,r.bottom)-Math.max(p.top,r.top):Math.min(p.right,r.right)-Math.max(p.left,r.left);
  if(overlap<=0&&cross>forward*2.5)return;
  var primaryGap=Math.max(0,dx?(dx>0?r.left-p.right:p.left-r.right):(dy>0?r.top-p.bottom:p.top-r.bottom));
  var score=primaryGap+.2*forward+.62*cross+Math.max(0,-overlap)*3+(overlap<=0?100:0);
  if(score<min){best=b;min=score;}
 });
 if(best){best.focus();var rect=best.getBoundingClientRect();if(rect.top<12||rect.bottom>innerHeight-12)best.scrollIntoView({block:'center'});}
}
root.addEventListener('focusin',function(e){
 var target=e.target, id=target.getAttribute && target.getAttribute('data-action');
 if(id && id.indexOf('remote-')!==0)currentChoice=id;
});
document.addEventListener('keydown',function(e){
 if(e.target && (e.target.tagName==='INPUT' || e.target.tagName==='TEXTAREA'))return;
 var idx=window.remoteColour(e);
 if(idx===-1)return;
 document.documentElement.classList.add('keys');
 e.preventDefault();e.stopImmediatePropagation();
 if(!e.repeat)remoteAction(idx);
},true);
document.addEventListener('keydown',function(e){
 var code=e.key,k=e.keyCode||e.which||({Left:37,ArrowLeft:37,Right:39,ArrowRight:39,Up:38,ArrowUp:38,Down:40,ArrowDown:40,Esc:27,Escape:27,Backspace:8,Return:13,OK:13})[code],field=e.target.tagName==='INPUT';
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(field && (k===37||k===39||k===8))return;
 if(k===27||k===8||code==='GoBack'||code==='Back'||code==='BrowserBack'||k===10009||k===461){
  if(view!=='home'){e.preventDefault();if(!e.repeat)back();}else if(location.protocol==='https:'){e.preventDefault();if(!e.repeat)act('apps');}return;
 }
 if(k>=37&&k<=40){document.documentElement.classList.add('keys');e.preventDefault();move(k===39?1:k===37?-1:0,k===40?1:k===38?-1:0);}
 if(k===13||code==='Return'||code==='Enter'||code==='Select'||code==='OK'){
  document.documentElement.classList.add('keys');
  if(field){e.preventDefault();focus('repeat');return;}
  if(document.activeElement && document.activeElement.tagName==='BUTTON'){e.preventDefault();if(!e.repeat)document.activeElement.click();}
 }
});
document.addEventListener('pointerdown',function(){document.documentElement.classList.remove('keys');});
document.addEventListener('visibilitychange',function(){if(document.hidden&&playing)stopSound();});
if(location.protocol==='https:'||location.hostname==='127.0.0.1'){
 try{history.replaceState({landing:true},'',location.href);
 window.addEventListener('popstate',function(){if(view!=='home'){back();if(view!=='home' && (!history.state||!history.state.screen))history.pushState({screen:true},'',location.href);}else if(history.state&&history.state.landing){history.back();}});}catch(e){}
}
document.documentElement.classList.add('keys');
home();
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(function(){});
}());
