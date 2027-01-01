(function () {
'use strict';
var root=document.getElementById('app'), canvas=document.getElementById('sky'), voice=document.getElementById('voice');
var game=window.StarJourney.create(canvas), chapters=window.SURAHS;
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
function roman(s){return s.id===86?'At-Tariq':s.name;}
function focus(id){var x=root.querySelector('[data-action="'+id+'"]');if(x&&!x.disabled){try{x.focus({preventScroll:true});}catch(e){x.focus();}}}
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

var P=window.StudyPlan, chapter=P.surah, audio=window.createReciter(voice);
var key='little-ayah-star-v2', canSave=true, toastTimer, saved=null, old=null;
try{saved=JSON.parse(localStorage.getItem(key)||'null');old=JSON.parse(localStorage.getItem('little-ayah-star-v1')||'null');}
catch(e){canSave=false;}
var people=['Sun','Moon','Planet','Star'], signs=['☀','☾','◉','★'];
if(!saved||!Array.isArray(saved.people)||saved.people.length!==4||!saved.people[saved.who]){
  saved={who:0,people:[P.profile(old),P.profile(),P.profile(),P.profile()]};
}
var p=saved.people[saved.who],view='',page=0,allReviews=false,partPage=0,reviewPage=0;
var keys=[],L=null,book=null,playing=false,playType='',fromPart=false;
var nextFocus='',lastChoice='',activeKey=-1;
function save(){try{localStorage.setItem(key,JSON.stringify(saved));}catch(e){canSave=false;}}
function count(c){return p.stars.filter(function(k){return k.split(':')[0]===String(c);}).length;}
function nameOf(i){return esc(saved.people[i].name||people[i]);}
function avatar(i){return '<span class="avatar a'+i+'" aria-hidden="true">'+signs[i]+'</span>';}
function num(a,b){return a===b?String(a):a+'–'+b;}
function span(s){return '<span class="arabic" lang="ar" dir="rtl">'+esc(s)+'</span>';}
function name(c){return esc(roman(chapter(c)));}
function activePart(c){return P.locate(c,p.size,p.progress[c]||1);}
function pos(c){return P.parts(c,p.size)[activePart(c)];}
function action(id){return root.querySelector('[data-action="'+id+'"]');}
function focusOn(id){
  focus(id);var b=document.activeElement;
  if(b&&b!==document.body){var rect=b.getBoundingClientRect();
    if(rect.bottom>window.innerHeight-6||rect.top<6)b.scrollIntoView({block:'nearest'});}
}
// Instruction prompts always use local MP3s. The reciter alone supplies every ayah.
// The shared audio element prevents simultaneous speech and keeps TV play permission.
var guideRun=0,guideQueued=false,guiding=false,guideTimer;
function guideKey(){
  if(view==='home')return 'home';
  if(view!=='lesson'||!L)return '';
  if(L.step==='done')return L.review?'review':L.b===chapter(L.c).verses.length?'finish':'done';
  if((L.step==='link'||L.step==='recall')&&L.hint)return 'hint';
  if(L.step==='answer'&&L.usedHint)return 'retry';
  return /^(follow|link|answer|recall|check)$/.test(L.step)?L.step:'';
}
function guideButton(){
  return btn('guide','<span class="lamp">5</span><span class="guide-label" lang="ar" dir="rtl">إِرْشَادٌ</span>','sound','sub guide-btn','aria-label="Hear Arabic guidance" title="Arabic guidance · 5" '+flag(false));
}
function guideState(){
  var b=action('guide');if(!b)return;
  b.setAttribute('aria-pressed',String(guiding||guideQueued));
  b.setAttribute('aria-label',guiding?'Stop Arabic guidance':guideQueued?'Cancel Arabic guidance':'Hear Arabic guidance');
  b.querySelector('.guide-label').textContent=guiding?'إِيقَافٌ':guideQueued?'بَعْدَ التِّلَاوَةِ':'إِرْشَادٌ';
}
function clearGuide(){
  guideRun++;clearTimeout(guideTimer);guideQueued=false;
  if(guiding){guiding=false;audio.stop();}
  guideState();
}
function guideMuted(){return document.hidden||voice.muted||voice.volume===0;}
function speakGuide(){
  var prompt=guideKey();
  if(playing||!prompt||guideMuted())return;
  clearGuide();
  audio.stop();
  var run=guideRun;
  function finish(error){
    if(run!==guideRun||!guiding)return;
    clearGuide();
    if(error)notice('Press 5 to retry Arabic guidance.');
  }
  guiding=true;guideState();
  voice.onended=function(){finish(false);};
  voice.onerror=function(){finish(true);};
  guideTimer=setTimeout(function(){finish(true);},17000);
  try{
    voice.src='./guide/'+prompt+'.mp3?v=2.1.1';
    try{voice.defaultPlaybackRate=1;voice.playbackRate=1;}catch(ignored){}
    var request=voice.play();
    if(request&&request.then)request.then(null,function(){finish(true);});
  }catch(err){finish(true);}
}
function requestGuide(){
  if(!guideKey())return;
  if(guiding||guideQueued){clearGuide();return;}
  if(guideMuted()){notice('Sound is off.');return;}
  if(playing){
    guideQueued=true;guideState();
    notice('Arabic guidance will follow the recitation.');
  }else speakGuide();
}
function stop(){
  clearGuide();audio.stop();playing=false;playType='';
  var highlighted=root.querySelector('.line.lit');if(highlighted)highlighted.classList.remove('lit');
}
function seal(){return '<span class="source">v2.1.1 &nbsp;·&nbsp; Qur’an text by <a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">Tanzil Project</a></span>';}
function logo(){return '<button class="brand" data-action="home" aria-label="Home"><img src="icon.svg" alt="">little ayah</button>';}
function who(){return btn('people',avatar(saved.who)+nameOf(saved.who)+'<span class="switch" aria-hidden="true">⌄</span>','','user','title="Switch reader"');}
function top(content){
  return '<header class="top">'+logo()+'<div class="topright">'+(content===undefined?who()+btn('settings','Grown-ups','tune','sub'):content)+'</div></header>';
}
function lamp(i){return '<span class="lamp k'+i+'" aria-hidden="true">'+(i+1)+'</span>';}
function hot(i,label,cls){
  return btn('key-'+i,lamp(i)+'<span class="key-label">'+label+'</span>','','key '+(cls||'')+' key'+i,'title="'+['Red','Green','Yellow','Blue'][i]+' button or '+(i+1)+'"');
}
function bar(labels){
  return '<nav class="bar" aria-label="Remote shortcuts">'+labels.map(function(t,i){return hot(i,t);}).join('')+'</nav>';
}
function foot(){return '<footer><span>'+(canSave?'Arrows to move &nbsp;·&nbsp; OK to choose &nbsp;·&nbsp; Colours or 1–4':'This browser cannot save changes.')+'</span>'+seal()+'</footer>';}
function show(screen,body,bindings,preferred){
  if(view==='home'&&screen!=='home'&&location.protocol!=='file:'){
    try{if(!history.state||!history.state.inside)history.pushState({inside:true},'',location.href);}catch(e){}
  }
  stop();game.stop();view=screen;keys=bindings;document.body.className=screen;
  clearTimeout(toastTimer);el('note').hidden=true;
  root.innerHTML=body+foot();lastChoice='';window.scrollTo(0,0);
  focusOn(nextFocus||preferred);nextFocus='';
}
function goHome(){
  L=null;book=null;fromPart=false;
  var c=p.c, pair=pos(c), resume=p.resume;
  if(resume&&resume.c===c)pair=[resume.a,resume.b];
  var today=P.day(),due=P.reviews(p).some(function(k){return p.review[k].due<=today;});
  var homeLink=location.protocol==='https:'?hot(0,'My apps','small'):'';
  show('home',top(homeLink+guideButton()+who()+btn('settings','<span>Grown-ups</span>','tune','sub','aria-label="Grown-ups"'))+
    '<main class="welcome"><p class="kicker">'+icon('spark')+' The Star Journey &nbsp; / &nbsp; Juz Amma</p>'+
    '<h1>Let’s recite<span>.</span></h1>'+
    '<section class="today"><div class="overline">'+(p.started?'Pick up where you left off':'Your first part')+'</div>'+
    '<div class="home-title"><h2>'+name(c)+'</h2>'+span(chapter(c).arabic)+'</div>'+
    '<p>Ayahs '+num(pair[0],pair[1])+' of '+chapter(c).verses.length+'</p>'+
    hot(1,(p.started?'Continue':'Start listening')+icon('play'),'hero-btn')+'</section>'+
    '<div class="welcome-actions">'+hot(2,'My review'+(due?' '+icon('star'):''))+hot(3,'All 37 surahs')+'</div>'+
    '<div class="mini">'+(c!==83?btn('quick','Al-Mutaffifin','','link'):'')+
    btn('partsHome','Choose a part','book','link')+btn('wholeHome','Whole surah','sound','link')+'</div></main>',
    ['apps','resume','reviews','library'],'key-1');
  game.idle(c,pair[0]);
}
function subpage(title,detail,inner,labels,extra){
  return top(extra||who())+'<main class="page"><div class="heading"><div><h1>'+title+'</h1><p>'+detail+'</p></div></div>'+inner+'</main>'+bar(labels);
}
function library(n,prefer){
  page=Math.max(0,Math.min(4,n));var i=page*8;
  var cards=chapters.slice(i,i+8).map(function(s){
    var t=count(s.id);
    return btn('choose-'+s.id,'<span class="chapter-no">'+s.id+'</span><strong>'+name(s.id)+'</strong><small>'+(t?t+' of '+s.verses.length+' practised':s.verses.length+' ayahs')+'</small>'+span(s.arabic),'','chapter'+(p.c===s.id?' current':''));
  }).join('');
  show('library',subpage('Choose a surah','Juz Amma &nbsp; · &nbsp; Page '+(page+1)+' of 5','<div class="grid">'+cards+'</div>',
    ['Home','Open',page?'Previous page':'Last page',page===4?'First page':'Next page'],
    btn('quick','Al-Mutaffifin','','sub')+btn('shorts','Last surahs','','sub')),
    ['home','select','prev','next'],prefer||'choose-'+(page===0?83:78+i));
}
function parts(c,n){
  var all=P.parts(c,p.size),current=activePart(c),max=Math.ceil(all.length/8);
  partPage=n==null?Math.floor(current/8):Math.max(0,Math.min(max-1,n));
  var offset=partPage*8;
  var cards=all.slice(offset,offset+8).map(function(pair,i){
    var done=P.range(pair[0],pair[1]).every(function(v){return p.stars.indexOf(c+':'+v)>=0;});
    return btn('part-'+(offset+i),'<span class="partno">Part '+(offset+i+1)+'</span><strong>Ayahs '+num(pair[0],pair[1])+'</strong>'+(done?icon('check'):'')+
      span(P.words(chapter(c).verses[pair[0]-1]).slice(0,2).join(' ')),'','part'+(offset+i===current?' current':''));
  }).join('');
  var first=partPage===Math.floor(current/8)?current:offset;
  show('parts',subpage(name(c),'Choose where to start.'+(max>1?' &nbsp; Page '+(partPage+1)+' of '+max:''),
    '<div class="parts-grid">'+cards+'</div><div class="mini">'+(max>1?btn('whole','Whole surah','book','sub'):'')+btn('through','From the beginning to ayah '+all[current][1],'play','sub')+'</div>',
    ['Back','Open',max>1?'Previous page':'Whole surah',max>1?'Next page':'All surahs'],max>1?btn('library','All surahs','dots','sub'):who()),
    ['back','select',max>1?'prev':'whole',max>1?'next':'library'],'part-'+first);
}
function peoplePage(){
  var tiles=saved.people.map(function(person,i){
    return btn('person-'+i,avatar(i)+'<strong>'+nameOf(i)+'</strong><small>'+(person.started?name(person.c)+' · '+person.stars.length+' stars':'Ready to start')+'</small>','','person'+(i===saved.who?' current':''));
  }).join('');
  show('people',subpage('Who’s reading?','Pick your picture. Your place and practice stay here.','<div class="people">'+tiles+'</div>',
    ['Home','Choose','Previous','Next'],btn('settings','Grown-ups','tune','sub')),
    ['home','select','prev','next'],'person-'+saved.who);
}
function settings(prefer){
  var lines='<div class="prefs"><section><h2>'+avatar(saved.who)+nameOf(saved.who)+'</h2>'+
    '<label>First name or nickname <input id="name" maxlength="20" value="'+esc(p.name)+'" placeholder="'+people[saved.who]+'"></label>'+
    '<div>Ayahs in a part'+btn('size','Up to '+p.size,'','sub')+'</div>'+
    '<div>Listen to a part'+btn('repeat',p.repeat===1?'Once':p.repeat+' times','','sub')+'</div>'+
    '<div>Listening speed'+btn('rate',p.slow?'Slower':'Normal','','sub')+'</div>'+
    '<div>Arabic guidance'+btn('autoGuide',p.autoGuide?'Automatic':'On demand','','sub',flag(p.autoGuide))+'</div>'+
    '<p>Press <b>5</b> for the Arabic guide. Automatic guidance follows the reciter. Names and practice stay in this browser.</p></section>'+
    '<section><h2>Practise together first</h2><p>Follow the reciter, then use <b>Copy me</b> to leave time to repeat. Listen to one ayah and say the next. Wait before asking for its first word.</p>'+
    '<p>Use <b>Check</b> to compare. Come back to <b>My review</b> another day. Stars count practice, not accuracy.</p>'+
    '<p>Al-Husary’s audio needs internet. This app never records or grades your child. Ask a teacher to check pronunciation, stops and tajwīd.</p>'+
    '<p class="fine">The Star Journey · v2.1.1 &nbsp; <a href="./NOTICE.txt" target="_blank" rel="noopener">Text licence</a></p></section></div>';
  show('settings',subpage('Grown-ups','Set up a short, quiet practice.',lines,['Back','Done','Part size','Switch reader'],who()),
    ['home','home','size','people'],prefer||'key-1');
}


function reviews(n){
  var queue=P.reviews(p,allReviews),max=Math.max(1,Math.ceil(queue.length/6));
  reviewPage=Math.max(0,Math.min(max-1,n||0));
  var items=queue.slice(reviewPage*6,reviewPage*6+6).map(function(k){
    var a=k.split(':'),r=p.review[k],when=r.due<=P.day()?'Today':r.due===P.day()+1?'Tomorrow':'Later';
    return btn('review-'+k,'<strong>'+name(a[0])+'</strong><span>'+(+a[1]===1?'First ayah':'Ayah '+(+a[1]-1)+' → '+a[1])+'</span>'+
      '<small>'+(r.weak?'Hint used · ':r.pinned?'Saved · ':'')+when+'</small>','','review-item');
  }).join('');
  var body=items?'<div class="reviews">'+items+'</div>':'<div class="empty">'+icon('star')+'<h2>Nothing due today</h2><p>When you ask for help, that opening will be here to try again.</p>'+btn('resume','Keep learning','play','primary')+'</div>';
  show('reviews',subpage('My review','Try a tricky beginning again.'+(items?' &nbsp; Page '+(reviewPage+1)+' of '+max:''),
    body,['Home',items?'Practise':'Continue',max>1?'Previous page':'All surahs',max>1?'Next page':'Change list'],
    btn('toggleList',allReviews?'Due & saved':'Show everything','bookmark','sub')),
    ['home',items?'select':'resume',max>1?'prev':'library',max>1?'next':'toggleList'],items?'review-'+queue[reviewPage*6]:'resume');
}
function startReview(k){
  var a=k.split(':'),n=+a[1];
  L={c:+a[0],a:Math.max(1,n-1),b:Math.max(2,n),t:n,step:n===1?'recall':'link',hint:0,review:k};
  lesson(true);
}
function start(c,i,resume){
  var pair=P.parts(c,p.size)[i];
  L={c:c,a:pair[0],b:pair[1],t:pair[0]+1,step:'follow',hint:0};
  if(resume&&resume.c===c&&resume.a===L.a&&resume.b===L.b&&resume.t>L.a&&resume.t<=L.b){
    L.t=resume.t;L.step=resume.step;
  }
  p.c=c;p.started=true;p.progress[c]=L.a;
  lesson(true);
}
function remember(){
  if(!L||L.review||L.step==='done')return;
  p.resume={c:L.c,a:L.a,b:L.b,t:L.t,step:L.step};save();
}
function mark(n,kind){P.mark(p,L.c+':'+n,kind);save();}
function complete(){
  if(L.review)mark(L.t,'checked');
  else{
    P.range(L.a,L.b).forEach(function(i){P.mark(p,L.c+':'+i,'checked');});
    p.resume=null;p.progress[L.c]=L.b;save();
  }
  L.step='done';L.hint=0;lesson(false);
}
function goStep(step,hear){
  if(step!=='answer')L.usedHint=false;
  L.step=step;L.hint=0;lesson(hear);
}
function advance(){
  switch(L.step){
  case 'follow':L.t=L.a+1;goStep('link',true);break;
  case 'link':goStep('answer',true);break;
  case 'answer':
    if(L.review)complete();
    else if(L.t<L.b){L.t++;goStep('link',true);}
    else goStep('recall',false);
    break;
  case 'recall':goStep('check',true);break;
  case 'check':complete();break;
  case 'done':
    if(L.review){reviews(reviewPage);return;}
    if(L.b<chapter(L.c).verses.length)start(L.c,activePart(L.c));
    else openBook(L.c,L.b,false);
    break;
  }
}
function retry(){
  if(L.step==='answer'||L.step==='link'){
    mark(L.t,'again');goStep('link',true);
  }else{
    P.range(L.a,L.b).forEach(function(n){mark(n,'again');});
    goStep('recall',false);
  }
}
function hint(){
  if(L.step==='link'){mark(L.t,'hint');}
  else if(L.step==='recall'){
    if(L.review)mark(L.t,'hint');
    else P.range(L.a,L.b).forEach(function(n){mark(n,'hint');});
  }
  L.usedHint=true;L.hint++;nextFocus='key-3';lesson(false);
}
function line(s,n,amount,active,kind){
  var text=s.verses[n-1],tokens=P.words(text),hide=amount!=null&&amount<tokens.length;
  var phrase=hide?tokens.slice(0,amount).join(' '):text;
  return '<div id="v'+n+'" class="line '+(active?'target ':'')+(kind||'')+
    '"><span class="number">'+n+'</span><p class="verse" lang="ar" dir="rtl">'+(phrase?esc(phrase):'')+
    (hide?'<span class="blank" aria-hidden="true"></span>':'')+'</p></div>';
}
function basmala(s){return '<div lang="ar" dir="rtl" class="bism">'+esc(s.opening)+'</div>';}
function isPair(){return L.step==='link'||L.step==='answer';}
function passage(){
  var s=chapter(L.c),pair=isPair(),from=pair?L.t-1:L.a,to=pair?L.t:L.b;
  var total=0,html=from===1?basmala(s):'';
  P.range(from,to).forEach(function(n){
    total+=s.verses[n-1].length;
    var target=L.step==='link'&&n===L.t;
    var hidden=target||L.step==='recall';
    html+=line(s,n,hidden?L.hint:null,target,(pair&&n!==L.t?'lead':''));
  });
  var size=total>210?'dense':total>130||to-from>2?'compact':to-from===1&&total<92?'large':'';
  return '<div class="paper '+size+'">'+html+'</div>';
}
function lesson(autoplay){
  remember();
  var pair=isPair(),s=chapter(L.c),numPart=P.locate(L.c,p.size,L.a)+1;
  var many=P.parts(L.c,p.size).length,done=L.step==='done',first=L.a===1,finalPart=L.b===s.verses.length;
  var title,tip,green,yellow='Listen',blue,blueAction,greenAction='advance';
  var here=num(L.a,L.b);
  var level= L.step==='follow'?0:pair?1:2;
  switch(L.step){
  case 'follow':
    title='Listen and follow';tip='Read along. Choose Copy me to repeat after each ayah.';green='Your turn';blue='Copy me';blueAction='echo';break;
  case 'link':
    title='What comes next?';tip='Hear ayah '+(L.t-1)+'. Say ayah '+L.t+' out loud, then check.';
    green='Check';yellow='Hear '+(L.t-1);blue=L.hint?'Next word':'First word';blueAction='hint';
    if(L.hint>=P.words(s.verses[L.t-1]).length){blue='Hide again';blueAction='hideHint';}
    break;
  case 'answer':
    title='Did it sound the same?';tip=L.usedHint?'Now try again without the hint.':'Listen to both ayahs. Try again if you missed the start.';
    green=L.review?'I remembered':L.t<L.b?'Next pair':'All together';blue='Try again';blueAction='retry';break;
  case 'recall':
    title='Now say it all';tip='Recite ayahs '+here+' from memory. Take your time.';green='Check';yellow='Listen again';blue=L.hint?'More words':'First words';blueAction='hint';
    if(P.range(L.a,L.b).every(function(n){return L.hint>=P.words(s.verses[n-1]).length;})){blue='Hide again';blueAction='hideHint';}
    break;
  case 'check':
    title='Listen and check';tip='Follow the words. Did you get from one ayah to the next?';green='I did it';blue='Try again';blueAction='retry';break;
  case 'done':
    title=L.review?'You practised that opening':finalPart?'You reached the end':'You joined ayahs '+here;
    tip=L.review?'Try again another day.':finalPart?'Try the whole surah with someone who can listen.':'Next time, begin with ayah '+L.b+' again.';
    green=L.review?'My review':finalPart?'Whole surah':'Next part';blue=L.review?'Try again':'From the start';blueAction=L.review?'redoReview':'through';break;
  }
  var saveKey=L.c+':'+(pair?L.t:L.a),pinned=p.review[saveKey]&&p.review[saveKey].pinned;
  var caption=L.review?'My review':'Part '+numPart+' of '+many;
  var label=name(L.c)+' <span>·</span> '+(pair?num(L.t-1,L.t):here);
  var head='<header class="top lesson-top"><div class="lesson-tools">'+btn('home','Home','home','sub')+guideButton()+'</div>'+
    '<div class="lesson-name">'+label+span(s.arabic)+'</div>'+
    '<div class="topright">'+btn('pin',pinned?'Saved':'Save','bookmark','sub pin',flag(pinned))+
    btn(L.review?'reviews':'parts',caption,'dots','sub')+'</div></header>';
  var steps=L.review?'': '<div class="steps">'+['Listen','Link','Recite'].map(function(t,i){
    return '<span class="'+(i===level?'current':i<level?'past':'')+'">'+(i<level?'✓ ':'')+t+'</span>';
  }).join('')+'</div>';
  var body='<main class="practice">'+(done?'<div class="finish">'+icon('star')+'</div>':steps)+
    '<h1>'+title+'</h1><p class="tip">'+tip+'</p>'+
    (done?'<div class="rest">'+btn('repeatPart','Practise this part again','repeat','sub')+btn('home','Finish for today','home','sub')+'</div>':passage())+
    '<p id="status" class="status" aria-live="polite">'+(done?(canSave?'Practice saved for '+nameOf(saved.who):'Well done. This browser cannot save progress.'):'')+'</p></main>';
  var labels=[done?'Home':'Back',green,yellow,blue];
  show('lesson',head+body+bar(labels),[done?'home':'back',greenAction,'sound',blueAction],'key-1');
  L.label=yellow;L.blue=blue;
  if(autoplay&&L.step!=='recall'&&!done)listen(false);
  else if(p.autoGuide&&(L.step==='recall'||done||L.hint))speakGuide();
}


function openBook(c,end,hear){
  book={c:c,end:end,at:1,mode:0,origin:view};
  renderBook();if(hear)listen(false);
}
function renderBook(){
  var s=chapter(book.c),html=basmala(s);
  P.range(1,book.end).forEach(function(n){
    html+=line(s,n,[null,1,0][book.mode],false,'book-line');
  });
  var title=name(book.c)+' · '+num(1,book.end);
  show('book',top(btn('earlier','Page up','','sub')+btn('practiseHere','Practise here','book','sub'))+
    '<main class="reading"><div class="book-title"><h1>'+title+'</h1>'+span(s.arabic)+'</div>'+
    '<div class="scroll" id="scroll" aria-label="Recitation">'+html+'</div>'+
    '<p class="status" id="status" aria-live="polite"></p></main>'+
    bar(['Back',['First words','Hide words','Show words'][book.mode],'Listen','Page down']),
    ['back','veil','sound','later'],'key-2');
  bookFocus(book.at,true);book.label='Listen';
}
function bookFocus(n,manual){
  var row=el('v'+n),box=el('scroll');
  if(!row||!box)return;
  book.at=n;
  if(!playing)updateLabel(2,n===1?'Listen':'Listen from '+n);
  var above=row.getBoundingClientRect().top-box.getBoundingClientRect().top;
  if(n===1)box.scrollTop=0;
  else if(manual||above<0||above+row.offsetHeight>box.clientHeight){
    box.scrollTop+=above-5;
  }
  var oldRow=box.querySelector('.cursor');if(oldRow)oldRow.classList.remove('cursor');
  row.classList.add('cursor');
}
function moveBook(d){
  stop();resetAudio();
  var box=el('scroll'),outer=box.getBoundingClientRect(),n=book.at;
  if(d===1){
    if(box.scrollHeight-box.scrollTop<=box.clientHeight+3){bookFocus(1,true);return;}
    while(n<book.end&&el('v'+(n+1)).getBoundingClientRect().bottom<=outer.bottom)n++;
    bookFocus(Math.min(book.end,n+1),true);
  }else{
    var start=el('v'+n).getBoundingClientRect().top;
    while(n>1&&start-el('v'+(n-1)).getBoundingClientRect().top<box.clientHeight-12)n--;
    bookFocus(Math.min(book.at-1,n)>0?Math.min(book.at-1,n):1,true);
  }
}
function updateLabel(i,label){var b=action('key-'+i);if(b)b.querySelector('.key-label').textContent=label;}
function status(t){if(el('status'))el('status').textContent=t;}
function resetAudio(text){
  playing=false;playType='';
  var prev=root.querySelector('.lit');if(prev)prev.classList.remove('lit');
  if(view==='book')updateLabel(2,book.at===1?'Listen':'Listen from '+book.at);
  if(view==='lesson'){updateLabel(2,L.label);updateLabel(3,L.blue);}
  status(text||'');
}
function listen(echo){
  if(playing&&((echo&&playType==='echo')||!echo)){stop();resetAudio('Stopped.');return;}
  stop();
  var isBook=view==='book',s=chapter(isBook?book.c:L.c),numbers;
  if(isBook)numbers=P.range(book.at,book.end);
  else if(L.step==='link')numbers=[L.t-1];
  else if(L.step==='answer')numbers=[L.t-1,L.t];
  else numbers=P.range(L.a,L.b);
  if(!isBook&&L.step==='recall')P.range(L.a,L.b).forEach(function(n){mark(n,'hint');});
  playing=true;playType=echo?'echo':'normal';
  guideQueued=!!(p.autoGuide&&!isBook&&!echo&&L.step!=='done'&&!guideMuted());
  guideState();
  updateLabel(2,'Stop');
  if(echo)updateLabel(3,'Stop copying');
  audio.play(s,numbers,{rate:p.slow?0.85:1,echo:echo,repeat:!isBook&&L.step==='follow'&&!echo?p.repeat:1,
    onVerse:function(n){
      var prev=root.querySelector('.lit');if(prev)prev.classList.remove('lit');
      var row=el('v'+n);if(row)row.classList.add('lit');
      if(isBook)bookFocus(n,false);
      status('Listening  ·  Ayah '+n);
    },
    onGap:function(n){status('Your turn  ·  Repeat ayah '+n+' aloud.');},
    onEnd:function(){
      var after=guideQueued;
      clearGuide();
      if(isBook)bookFocus(1,true);
      resetAudio(isBook?'End of this reading.':L.step==='link'?'Your turn. Say ayah '+L.t+'.':L.step==='follow'?'Ready? Choose Your turn.':'Compare what you said with the words.');
      if(after)speakGuide();
    },
    onError:function(n,why){
      clearGuide();
      resetAudio(why==='blocked'?'Press Listen to play the recitation.':'Audio could not load. Try again or read the words.');
    }
  });
}
function back(){
  if(view==='home'){if(location.protocol==='https:')act('apps');return;}
  if(view==='book'){
    var prev=book.origin;book=null;
    if(prev==='lesson'&&L)lesson(false);
    else if(prev==='parts')parts(p.c,partPage);
    else goHome();
    return;
  }
  if(view==='parts'&&fromPart&&L){fromPart=false;lesson(false);return;}
  if(view==='lesson'){
    if(L.step==='answer'){goStep('link',false);return;}
    if(L.step==='check'){goStep('recall',false);return;}
    if(L.review){reviews(reviewPage);return;}
    if(L.step==='recall'){goStep('answer',false);return;}
    if(L.step==='link'){
      if(L.t>L.a+1){L.t--;goStep('answer',false);}
      else goStep('follow',false);
      return;
    }
  }
  goHome();
}
function flip(d){
  if(view==='library')library((page+5+d)%5);
  else if(view==='reviews'){var max=Math.ceil(P.reviews(p,allReviews).length/6);reviews((reviewPage+max+d)%max);}
  else if(view==='parts'){var m=Math.ceil(P.parts(p.c,p.size).length/8);parts(p.c,(partPage+m+d)%m);}
  else if(view==='people'){
    var i=lastChoice.indexOf('person-')===0?+lastChoice.slice(7):saved.who;
    focusOn('person-'+((i+4+d)%4));
  }
}
function act(id){
  if(!id)return;
  var op=id.split('-')[0],param=id.slice(op.length+1),n=+param;
  switch(op){
  case 'key':act(keys[n]);break;
  case 'select':
    if(lastChoice&&lastChoice.indexOf('key-')!==0)act(lastChoice);
    break;
  case 'home':goHome();break;
  case 'apps':if(location.protocol!=='file:'){stop();window.location.href='https://kelhaloui.github.io/';}break;
  case 'back':back();break;
  case 'library':library(0);break;
  case 'shorts':library(4);break;
  case 'quick':start(83,activePart(83));break;
  case 'choose':start(n,activePart(n));break;
  case 'parts':fromPart=true;parts(L.c);break;
  case 'partsHome':fromPart=false;parts(p.c);break;
  case 'part':start(p.c,n);break;
  case 'whole':case 'wholeHome':openBook(p.c,chapter(p.c).verses.length,false);break;
  case 'through':openBook(p.c,view==='lesson'?L.b:pos(p.c)[1],true);break;
  case 'practiseHere':start(book.c,P.locate(book.c,p.size,book.at));break;
  case 'veil':book.mode=(book.mode+1)%3;nextFocus='key-1';renderBook();break;
  case 'earlier':moveBook(-1);break;
  case 'later':moveBook(1);break;
  case 'next':flip(1);break;
  case 'prev':flip(-1);break;
  case 'resume':start(p.c,activePart(p.c),p.resume);break;
  case 'people':peoplePage();break;
  case 'person':saved.who=n;p=saved.people[n];save();goHome();break;
  case 'settings':settings();break;
  case 'size':p.size=p.size===4?2:p.size+1;p.resume=null;save();settings('size');break;
  case 'autoGuide':p.autoGuide=!p.autoGuide;save();settings('autoGuide');break;
  case 'guide':requestGuide();break;
  case 'rate':p.slow=!p.slow;save();settings('rate');break;
  case 'repeat':p.repeat=p.repeat===3?1:p.repeat+1;save();settings('repeat');break;
  case 'sound':listen(false);break;
  case 'echo':listen(true);break;
  case 'hint':hint();break;
  case 'hideHint':L.hint=0;lesson(false);break;
  case 'advance':advance();break;
  case 'retry':retry();break;
  case 'repeatPart':if(L.review)startReview(L.review);else start(L.c,P.locate(L.c,p.size,L.a));break;
  case 'pin':
    var a=isPair()?L.t:L.a;mark(a,'pin');var rec=p.review[L.c+':'+a],on=rec&&rec.pinned;
    action('pin').innerHTML=icon('bookmark')+(on?'Saved':'Save');action('pin').setAttribute('aria-pressed',String(!!on));
    notice(on?'Ayah '+a+' saved to My review.':'Removed from saved openings.');break;
  case 'reviews':allReviews=false;reviews(0);break;
  case 'review':case 'redoReview':startReview(op==='review'?param:L.review);break;
  case 'toggleList':allReviews=!allReviews;reviews(0);break;
  }
}
root.addEventListener('focusin',function(e){
  var id=e.target.getAttribute('data-action');
  if(id&&id.indexOf('key-')!==0)lastChoice=id;
});
root.addEventListener('click',function(e){
  var b=e.target.closest('button[data-action]');if(b&&!b.disabled)act(b.getAttribute('data-action'));
});
root.addEventListener('input',function(e){if(e.target.id==='name'){p.name=e.target.value.slice(0,20);save();}});
document.addEventListener('keydown',function(e){
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  var code=e.key,k=e.keyCode||e.which||({ArrowLeft:37,ArrowRight:39,ArrowUp:38,ArrowDown:40,Left:37,Right:39,Up:38,Down:40,Escape:27,Backspace:8,Enter:13,Select:13,OK:13,Return:13})[code];
  if(e.target.tagName==='INPUT'){
    if(k===13||k===27||k===40){e.preventDefault();focusOn('size');}
    return;
  }
  if(!e.shiftKey&&(k===53||k===101||code==='5'||e.code==='Digit5'||e.code==='Numpad5')&&guideKey()){
    e.preventDefault();if(!e.repeat)requestGuide();return;
  }
  var idx=window.remoteColour(e);
  document.documentElement.classList.add('keys');
  if(idx>=0){
    e.preventDefault();if(!e.repeat&&activeKey!==idx){activeKey=idx;act(keys[idx]);}return;
  }
  if(k===27||k===8||k===461||k===10009||code==='Back'||code==='GoBack'||code==='BrowserBack'){
    if(view!=='home'||location.protocol==='https:'){e.preventDefault();if(!e.repeat)back();}
    return;
  }
  if(k>=37&&k<=40){e.preventDefault();move(k===39?1:k===37?-1:0,k===40?1:k===38?-1:0);return;}
  if(k===13||code==='OK'||code==='Select'||code==='Return'){
    if(document.activeElement&&document.activeElement.tagName==='BUTTON'){e.preventDefault();if(!e.repeat)document.activeElement.click();}
  }
},true);
document.addEventListener('keyup',function(e){if(window.remoteColour(e)===activeKey)activeKey=-1;},true);
window.addEventListener('blur',function(){activeKey=-1;});
document.addEventListener('pointerdown',function(){document.documentElement.classList.remove('keys');});
document.addEventListener('visibilitychange',function(){if(document.hidden&&(playing||guiding)){stop();resetAudio();}});
window.addEventListener('pagehide',function(){stop();});
if(location.protocol==='https:'||location.hostname==='127.0.0.1'){
  try{history.replaceState({landing:true},'',location.href);
    window.addEventListener('popstate',function(){
      if(view!=='home'){back();if(view!=='home'&&(!history.state||!history.state.inside))history.pushState({inside:true},'',location.href);}
      else if(history.state&&history.state.landing)history.back();
    });
  }catch(e){}
}
document.documentElement.classList.add('keys');
goHome();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(function(){});
}());

