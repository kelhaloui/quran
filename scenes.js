/* The Star Journey | Canvas picture theatre. All dimensions are in stage units. */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = PI*2, sin=Math.sin, cos=Math.cos, abs=Math.abs;
  var names = ['Ready for lift-off','Moon trampolines','Racing a comet','Crystal cavern','Cloud gardens',
    'Through the rings','The singing starwhale','Starlight observatory','Treasure on the moon',
    'Sunflower satellites','The northern lights','Spiral express','Asteroid hopscotch','Jellyfish lagoon',
    'The midnight train','Spacewalk pals','Balloon parade','The golden gates','Stardust orchard',
    'Clockwork cosmos','Bubble reef','The comet kite','A new sunrise','Dancing satellites'];
  // Zenith, horizon, starlight, neighbouring planet, and planetary belts.
  var skies = [
    '101334 333699 67e6fb f8a170 d95c75','0b173c 164f86 77f3d2 bb9bff 5d55cc',
    '131139 51327e f2a8f9 65cdec 4480c1','0b1532 214e77 70dfe7 fed669 ec8b54',
    '16153e 533685 febd9d 8de6d4 337dbd','0b1c3e 22408e 62baff ffc575 c86483',
    '121438 453688 b1a4ff 75eef2 21899f','161432 6b3774 f69ac4 f8cf7b cd776e',
    '0c1e35 164e68 78e3c3 84bafa 4968c1','181739 383681 a4b9fe ffaf9a bd5173',
    '141531 524187 b1a2f8 bded85 419c95','0a1936 215c87 72f3ef ee93b1 974c94',
    '161338 684398 ffa97c 69c9f8 4365a5','0d1c39 23446d 58dae7 ffda96 eb8b61',
    '111335 303886 92bcff e4b6ff 9f59ba','18143b 54337b fc97d2 f79a77 b1596e',
    '0c1932 175077 6ee7db b5afff 6157b7','171234 4147a7 ffbbac 72e1e0 5292ce',
    '101234 4b3788 c8a1ff fbbb6d ec7854','111d3f 3659a0 a4e6f7 a2ebc9 4493a7',
    '1c1137 693562 ef94dd 7ed9ff 536dc9','0b1833 265780 a7cafa fcc8ba c4678e',
    '14163a 384094 a1aff7 8be4fd 4571c1','181335 533171 dba1fe ffdf92 c87854',
    '10193a 19466d a2f8e3 f6968d b85d83','14183d 3b589c 6ccaf0 dec7ff 895ecd',
    '191336 56439c f3bd8d 8cf5da 3b86ad','0a1c36 245c77 85f2d6 fbbb79 d16e7e',
    '131339 422f7d a4bcff f798c3 b262b5','14163b 2c4e91 94e5ff 9cddf8 5384c4',
    '15123a 632f82 ff9bda 9fecc1 599fc4','0c203b 1f4e7c 95f8f9 ffc885 d98061',
    '131539 4a4691 d499ff a2baff 556bcc','151433 513971 fcacbc 77e5de 528cb9',
    '0b1634 30458d 7fceff ffbd91 df655d','0e1b39 295078 7cf0e9 f1aafb 9950a4',
    '141535 433898 a38cff ffe098 e98665'
  ];
  function mod(v,n){return ((v%n)+n)%n;}
  // Every block uses each setting once. Neighbouring blocks have different
  // rhythms. An even starting index and an odd stride keep boundaries distinct.
  var first=[0,40,86,128,157,176,212,237,259,276,295,321,351,371,386,407,418,426,434,
    453,458,466,474,485,496,504,507,516,521,525,532,535,541,544,549,553,558];
  function pick(c,v){
    var start=first[mod(Math.floor(+c||78)-78,first.length)];
    var n=start+Math.floor(+v||1)-1, block=Math.floor(n/names.length);
    var stride=[1,7,19,5,13,23,11,17][mod(block,8)];
    return mod(block*10+n*stride,names.length);
  }
  function rng(seed){return function(){seed = (seed*1664525+1013904223)>>>0;return seed/4294967296;};}
  function clamp(a){return Math.max(0,Math.min(1,a));}
  function ease(a){a=clamp(a);return a*a*(3-2*a);}
  function create(canvas) {
    var ctx=canvas.getContext('2d'), g=ctx, sky=document.createElement('canvas'), parent=canvas.parentElement||canvas;
    var w=0,h=0,unit=1,pixels=1,palette,id=0,key=0,index=0,stars=[],dust=[],bodies=[],particles=[];
    var mode=0,chapter=78,verse=1,elapsed=0,t=0,last=0,raf=0,finish=null,dead=false,revealed=false;
    var slow=root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)');
    var ink='#102647', white='#fffdf3', mint='#6ff5e3', honey='#ffdc74', hot='#fe7356';
    function begin(x,y,r,s,sy){g.save();g.translate(x,y);if(r)g.rotate(r);if(s!=null)g.scale(s,sy==null?s:sy);}
    function end(){g.restore();}
    function fill(c,l,d){if(c){g.fillStyle=c;g.fill();}if(l){g.strokeStyle=l;g.lineWidth=d||2;g.stroke();}}
    function oval(x,y,a,b,c,l,d){g.beginPath();g.ellipse(x,y,Math.max(.001,a),Math.max(.001,b),0,0,TAU);fill(c,l,d);}
    function dot(x,y,r,c,l,d){oval(x,y,r,r,c,l,d);}
    function rect(x,y,a,b,c){g.fillStyle=c;g.fillRect(x,y,a,b);}
    function box(x,y,a,b,r,c,l,d){
      r=Math.min(a/2,b/2,r);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+a,y,x+a,y+b,r);
      g.arcTo(x+a,y+b,x,y+b,r);g.arcTo(x,y+b,x,y,r);g.arcTo(x,y,x+a,y,r);g.closePath();fill(c,l,d);
    }
    function curve(coords,c,l,d,open){
      g.beginPath();g.moveTo(coords[0],coords[1]);
      for(var j=2;j<coords.length;){var a=coords[j++];
        if(a.length===2)g.lineTo(a[0],a[1]);
        else if(a.length===4)g.quadraticCurveTo(a[0],a[1],a[2],a[3]);
        else g.bezierCurveTo(a[0],a[1],a[2],a[3],a[4],a[5]);}
      if(!open)g.closePath();fill(c,l,d);
    }
    function line(a,b,c,d,col,th){curve([a,b,[c,d]],null,col,th,true);}
    function grad(x,y,X,Y,cols){var q=g.createLinearGradient(x,y,X,Y);for(var j=0;j<cols.length;j++)q.addColorStop(j/(cols.length-1),cols[j]);return q;}
    function glow(x,y,r,col,opacity){
      if(r<.1)return;
      var a=g.globalAlpha,q=g.createRadialGradient(x,y,0,x,y,r);
      q.addColorStop(0,col);q.addColorStop(1,col+'00');g.globalAlpha=a*opacity;rect(x-r,y-r,2*r,2*r,q);g.globalAlpha=a;
    }
    function arc(x,y,rx,ry,a,b,c,d){g.beginPath();g.ellipse(x,y,rx,ry,0,a,b);fill(null,c,d);}
    function shine(x,y,r,col,rot){
      begin(x,y,rot,r);curve([0,-1.25,[.12,-.15,.93,0],[.12,.12,0,1.25],[-.12,.13,-.93,0],[-.12,-.13,0,-1.25]],col);end();
    }
    function star(x,y,r,col,rot){
      begin(x,y,rot,r);g.beginPath();
      for(var j=0;j<10;j++){var a=j*PI/5-PI/2,f=j%2? .52:1;g.lineTo(f*cos(a),f*sin(a));}
      g.closePath();fill(col, '#fff4b2',.07);oval(-.16,-.27,.1,.15,'#ffffffa6');end();
    }
    function world(x,y,r,rotation,a,b,style,front) {
      begin(x,y,rotation,r);
      if(front){arc(0,0,1.57,.36,0,PI,'#fcdda7',.103);arc(0,0,1.74,.407,0,PI,'#ffffff73',.025);end();return;}
      glow(0,0,1.55,a,.18);
      if(style===0){arc(0,0,1.57,.36,PI,TAU,'#b5898c',.09);arc(0,0,1.74,.407,PI,TAU,'#ffffff60',.024);}
      dot(0,0,1,grad(-.2,-1,.2,1,[a,b,'#24265d']),'#f8ffff66',.02);
      g.save();g.clip();
      if(style<2){
        for(var i=-3;i<4;i++)curve([-1.2,i*.24,[0,i*.24+.33,1.2,i*.24-.12]],null,(i%2?'#ffffff26':'#341b5820'),.05+.05*cos(i*2),true);
        oval(.41,-.21,.24,.06,'#ffffff3d');
      }else{
        for(var j=0;j<11;j++){var X=.73*sin(4*j),Y=.72*cos(1.7*j),R=.101+.06*sin(j*1.2);
          oval(X,Y+.025,R,R*.75,'#fcf7da40');oval(X,Y,R,R*.74,'#161f592e');}
      }
      curve([-.78,.7,[.3,.88,1,-.17,.46,-1.2],[1.65,-1.2],[1.35,1.3],[-.78,1.4]],'#19184942');end();
      arc(0,0,.971,.971,3.33,4.96,'#fffecd78',.033);end();
      if(style===0)world(x,y,r,rotation,a,b,style,true);
    }
    function drawSky(){
      var rnd=rng(key),i,k,x,y,s,tilt=(index%3-1)*.25;
      sky.width=canvas.width;sky.height=canvas.height;g=sky.getContext('2d');g.setTransform(pixels,0,0,pixels,0,0);
      rect(0,0,w,h,grad(0,0,w*.3,h,[palette[0],'#191f54',palette[1]]));
      glow(w*.62,h*.44,520,palette[2],.17);glow(w*.23,h*.81,420,palette[4],.16);
      begin(w*.5,h*.46,tilt,1,.29);
      for(i=0;i<12;i++){x=w*(rnd()-.5); y=(rnd()-.5)*420;glow(x,y,100+rnd()*240,i%2?palette[2]:palette[4],.085);}
      end();
      stars=[];dust=[];bodies=[];
      for(i=0;i<Math.min(960,w*h/1320);i++){
        x=w*rnd();y=h*rnd();s=.35+1.48*Math.pow(rnd(),4);
        g.globalAlpha=.25+.65*rnd();dot(x,y,s,i%4?'#edf4ff':palette[2]);
      }
      g.globalAlpha=1;
      for(i=0;i<35;i++){x=rnd()*w;y=rnd()*h;s=1.6+rnd()*4.5;stars.push([x,y,s,TAU*rnd()]);if(i%3===0)glow(x,y,25,white,.16);}
      for(i=0;i<75;i++)dust.push([rnd(),rnd(),rnd(),rnd()]);
      for(i=0;i<18;i++)bodies.push([rnd(),rnd(),rnd(),rnd()]);
      var px=(.13+rnd()*.09)*w,py=(.16+rnd()*.16)*h;
      world(px,py,48+22*rnd(),-.49+tilt,palette[3],palette[4],index%3,false);
      world(w*(.84+.085*rnd()),h*(.6+.22*rnd()),20+36*rnd(),.27,palette[2],palette[1],(index+1)%3,false);
      if(index%4===1)world(px+93,py-58,14,-.31,palette[2],palette[1],2,false);
      if(index%4===2)world(w*.86,h*.14,26,.25,palette[3],palette[1],2,false);
      if(index%4===3){begin(.18*w,h*.78,-.45);for(k=0;k<16;k++)dot(k*11,-k*k*.03,1+k%4,palette[2]+'77');end();}
      // Fine orbital lines are part of the distant sky, so they never cross the pilot.
      begin(.5*w,.58*h,-.42);oval(0,0,.66*w,154,null,'#c3e3ff23',1.5);oval(0,0,.69*w,174,null,'#c3e3ff12',1);end();
      g=ctx;
    }
    function resize(){
      if(dead)return;
      var a=parent.clientWidth||canvas.clientWidth||640,b=parent.clientHeight||canvas.clientHeight||420;
      var scale=Math.min(2,root.devicePixelRatio||1,Math.sqrt(3500000/(a*b)));
      unit=Math.min(a,b)/600;w=a/unit;h=b/unit;pixels=scale*unit;
      canvas.width=Math.round(a*scale);canvas.height=Math.round(b*scale);
      if(palette){drawSky();draw();}
    }
    function skyLayer(){
      g.setTransform(1,0,0,1,0,0);g.drawImage(sky,0,0);g.setTransform(pixels,0,0,pixels,0,0);
      g.lineJoin='round';g.lineCap='round';
      for(var j=0;j<stars.length;j++){var v=stars[j];g.globalAlpha=.66+.28*sin(2*t+v[3]);shine(v[0],v[1],v[2]*(1+.2*sin(t*2+v[3])),j%3?white:honey,.1);}
      g.globalAlpha=1;
    }
    // Small metal companion with a glass face, articulated limbs and sprung antenna.
    function bot(x,y,s,r,pose){
      begin(x,y,r,s);
      var wave=sin(t*4),j,bob=cos(t*1.6);
      if(pose){
        box(-36,-2,72,68,13,'#447daf',ink,3);
        for(j=-1;j<=1;j+=2){
          begin(j*14,49,-j*(.22+.15*bob));box(-8,0,16,25,7,'#96becb',ink,3);box(-13,17,26,15,7,hot,ink,3);end();
          begin(23*j,17,-j*(1.35+.4*wave+(j>0? .82:.05)));
          box(-8,0,16,32,8,'#b0dce6',ink,3);box(-12,23,24,9,4,honey,ink,2);dot(0,39,11,'#38beb8',ink,3);dot(-8*j,34,5,mint);end();
        }
        box(-26,3,52,55,15,grad(0,7,0,55,[white,'#a8d4de']),ink,3);
        box(-16,22,32,18,5,ink);dot(-9,31,3,honey);line(-2,31,9,31,mint,3);line(-13,48,13,48,'#418a9b',4);
      }
      line(0,-44,8+wave*2,-68,ink,6);line(0,-44,8+wave*2,-68,'#f4efbe',3);
      glow(8+wave*2,-68,20,honey,.5);dot(8+wave*2,-68,7,hot,ink,2);dot(6+wave*2,-70,2.7,white);
      box(-55,-33,110,31,10,'#3abbbd',ink,4);
      box(-46,-51,92,71,32,grad(-16,-49,10,18,[white,'#e3faf4','#90bfcf']),ink,4);
      box(-38,-41,76,52,23,grad(0,-40,5,10,['#285377','#10233f','#174465']),ink,2.7);
      curve([-32,-20,[-32,-35,-17,-38,14,-36],[1,-28,-3,-24,-32,-20]],'#ffffff2e');
      var blink=mod(t+1.15,3.8)<.12? .17:1;
      for(j=-1;j<=1;j+=2){glow(j*15,-15,14,mint,.26);box(j*15-4,-15-7*blink,8,14*blink,4,mint);}
      curve([-6,-4,[0,1.5,6,-4]],null,mint,2.7,true);
      arc(-20,-27,20,15,3.56,4.52,'#fff',2.6);
      end();
    }
    function engine(x,y,scale,r,boost){
      begin(x,y,r,scale);
      var fire=38+boost*67+sin(t*18)*5,j;
      glow(0,100,96,'#ff9350',.65);
      curve([-24,87,[-34,116,-5,130,0,97+fire],[10,123,35,125,24,87]],grad(0,88,0,98+fire,[white,'#ffd762','#ff773b','#ea3f59']));
      curve([-13,88,[-22,114,-1,116,0,92+fire*.6],[8,118,20,108,13,88]],'#fff6c1');
      box(-30,65,60,31,8,grad(-26,0,28,0,['#426689','#a7c7d2','#234668']),ink,3);
      line(-25,89,25,89,'#ffbd56',5);
      for(j=-1;j<=1;j+=2){
        begin(0,0,0,j,1);curve([40,6,[80,27,88,60,83,99],[82,106,74,101],[59,80,38,71],[26,62]],grad(46,10,75,85,['#ffb158','#f36244','#bf334c']),ink,3);
        curve([57,27,[74,48,79,65,78,80]],null,'#ffb788',3,true);end();
      }
      var hull=[0,-132,[-24,-113,-58,-50,-58,11],[-58,36,-46,63,-32,76],[-16,84,19,84,32,76],[46,63,58,36,58,11],[58,-50,24,-113,0,-132]];
      curve(hull,grad(-59,0,59,0,['#258798','#85f6e6','#51ded1','#13bab9','#10758e']),ink,4);
      g.save();g.clip();
      curve([-64,-65,[0,-46,64,-65],[64,-164],[-64,-164]],grad(-35,-80,39,-88,['#ffa367','#ff6948','#cb344d']),ink,3);
      curve([-51,-62,[0,-45,51,-62]],null,'#ffe9aa',9,true);
      curve([-56,53,[0,70,56,53]],null,'#1b7483',13,true);
      curve([-56,51,[0,68,56,51]],null,'#fff0b2',9,true);
      curve([-18,-100,[-30,-78,-43,-43,-46,-19]],null,'#ffffff91',5,true);
      curve([28,-88,[65,-8,45,37,13,80],[73,82],[70,-66]],'#15355025');
      end();
      dot(0,-3,44,'#1c6a7b',ink,3);dot(0,-5,42,grad(0,-46,0,42,[white,'#ffd478','#d68442']),ink,2);
      for(j=0;j<8;j++)dot(cos(j*PI/4)*38,-5+sin(j*PI/4)*38,1.65,'#9a7554');
      dot(0,-5,34,grad(0,-39,0,29,['#256987',ink,'#3288a2']),ink,2.5);
      g.save();g.clip();bot(0,7,.58,-r*.75,false);arc(-2,-4,29,29,3.6,4.48,'#fffefaab',3);end();
      curve([0,52,[-10,63,-9,96,0,109],[10,96,10,64,0,52]],grad(-8,0,8,0,[hot,'#ffb260','#d44748']),ink,2.5);
      end();
    }

    function trail(x,y,s,a,amount){
      begin(x,y,a,s);
      for(var j=0;j<28;j++){var v=dust[j],u=mod(t*(.57+v[0]*.46)+v[1],1);
        var xx=(v[2]-.5)*(32+u*95)+14*u*sin(7*u+t*3),yy=118+u*(180+amount*170);
        g.globalAlpha=(1-u)*.95;
        if(j%5)dot(xx,yy,(1-u)*5+1,j%3?'#ffbd5c':white);
        else shine(xx,yy,(1-u)*9,honey,t+j);
      }end();
    }
    function island(x,y,s,n){
      begin(x,y,0,s);
      curve([-78,0,[0,94],[19,51],[32,49],[82,0]],grad(0,-5,0,80,['#795698','#402c6b',ink]),ink,3);
      curve([-49,0,[-4,69],[12,0]],'#a980c855');oval(0,0,84,23,'#32948f',ink,3);oval(0,-5,81,19,'#80dfb6');
      for(var j=0;j<4;j++){var k=-45+31*j,z=-31-24*abs(sin(j+n));
        line(k,-6,k,z,'#245574',5);dot(k,z,17,j%2?palette[2]:mint,ink,2);dot(k-6,z-6,5,'#ffffff58');}
      end();
    }
    function rock(x,y,s,n){
      begin(x,y,t*.24+n,s);
      curve([-43,-24,[-8,-48],[25,-41],[51,-9],[32,40],[-12,47],[-52,15]],grad(-33,-43,12,41,['#b4abbc','#776a92','#3f4264']),ink,3);
      for(var j=0;j<4;j++){var a=j*2+.5;dot(25*cos(a),24*sin(a),8+3*sin(j),'#4d466a','#ab99b6',1.5);}end();
    }
    function whale(x,y,s){
      begin(x,y,-.09,s);
      var tail=sin(t*2.1)*17;
      curve([-91,29,[-164,25,-193,3+tail,-184,-52+tail],[-143,-49+tail,-122,-39+tail,-117,-10+tail],
        [-100,-44+tail,-65,-47+tail,-51,-41+tail],[-57,-3+tail,-77,10+tail,-91,29]],'#54bcce',ink,3);
      curve([-139,4,[-51,43,-73,-58,54,-64],[193,-68,192,75,56,78],[-64,82,-119,57,-139,4]],
        grad(7,-60,-9,78,['#9aeeeb','#418dc3','#565cbc']),ink,3);
      curve([-103,38,[-6,62,92,58,152,12],[147,70,36,110,-103,38]],'#b3f1ec');
      curve([11,23,[-28,47,-48,39,-67,75+tail],[-29,100,16,66,30,38]],'#4785bb',ink,2);
      dot(98,-6,9,ink);dot(101,-9,3,white);oval(83,10,13,6,'#ff9da7');curve([116,11,[140,29,157,10]],null,ink,3,true);
      for(var j=0;j<6;j++)shine(-51+21*j,-6-21*sin(j*.6),j%2?5:9,'#b8faf9',.15);
      for(j=0;j<18;j++){var u=mod(t*.42+dust[j][0],1);
        shine(47+(dust[j][1]-.5)*155*u,-64-302*u+250*u*u,9*(1-u),j%3?white:honey,t+j);}
      end();
    }
    function crystal(x,y,r,s,col){
      begin(x,y,r,s);curve([0,-90,[20,-60],[19,10],[-21,10],[-20,-60]],grad(-20,0,18,0,[white,col,'#6456c9']),ink,2);
      curve([0,-90,[20,-60],[1,-44],[-20,-60]],'#ffffff55');line(1,-44,0,2,'#fff7d9a8',2);shine(-6,-69,7*(1+.5*sin(t*4+x)),white);end();
    }
    function jelly(x,y,s,n){
      begin(x,y,sin(t+n)*.18,s);var col=n%2?palette[2]:'#ffafd9';
      glow(0,0,103,col,.4);
      for(var i=-2;i<=2;i++){var f=sin(3*t+i+n)*15;
        curve([i*15,0,[i*16+f,43,i*21-f,61,i*17+f,95-abs(i)*13]],null,col,5,true);}
      curve([-57,1,[-54,-93,54,-93,57,1],[39,19,21,2],[0,17,-21,2],[-44,17,-57,1]],grad(0,-69,0,9,[white,col,'#8851b7']),ink,2);
      arc(0,-8,42,47,3.55,4.47,'#ffffff94',5);dot(-14,-19,4,ink);dot(14,-19,4,ink);
      curve([-5,-11,[0,-5,5,-11]],null,ink,3,true);end();
    }
    function bloom(x,y,s,n,fruit){
      begin(x,y,0,s);var z=sin(t+n)*9;
      curve([0,157,[z,81,0,0]],null,'#64ceb3',11,true);
      for(var j=-1;j<=1;j+=2){begin(0,103+j*22,j*.7,1);oval(0,-30,12,40,'#77dfaf',ink,2);end();}
      begin(0,0,z*.03);
      if(fruit){dot(0,0,46,'#ce6d78',ink,3);star(0,0,35,honey,t*.32+n);}
      else{for(j=0;j<9;j++){begin(0,0,TAU*j/9);oval(0,-43,16,31,j%2?'#ffad65':honey,ink,2);end();}
        dot(0,0,31,'#e77350',ink,3);shine(0,0,18,'#ffed9f');}
      end();end();
    }
    function ground(y,col,base){
      oval(w*.5,y+136,w*.82,136,grad(0,y,0,h+10,[col,base]),'#fff7d58a',3);
      for(var j=0;j<14;j++){var b=bodies[j];oval(w*b[1],y+51+b[2]*130,12+29*b[0],3+6*b[0],'#1c245831');}
    }
    function satellite(x,y,s,r,n){
      begin(x,y,r,s);
      line(-106,0,106,0,'#80bcd4',8);
      for(var j=-1;j<=1;j+=2){
        begin(59*j,0);box(-28,-23,56,46,3,'#315490','#89d8ed',3);
        for(var k=-1;k<2;k++)line(13*k,-21,13*k,21,'#8ac8ed',1);line(-25,0,25,0,'#8ac8ed',1);end();
      }
      box(-23,-25,46,53,9,honey,ink,3);dot(0,0,15,ink,white,3);dot(3,-3,7,n%2?mint:hot);
      line(0,-26,0,-46,white,3);arc(0,-48,22,17,0,PI,'#fff9df',6);dot(0,-52,5,hot);end();
    }
    function comet(x,y,s,r){
      begin(x,y,r,s);
      var cols=['#ed6a83','#ffa955','#ffdf76','#76f0c9','#6eacff'];
      for(var j=0;j<5;j++)curve([0,(j-2)*10,[-112,(j-2)*17,-192,(j-2)*5-61,-332,(j-2)*4-14]],null,
        grad(0,0,-335,0,[cols[j],cols[j]+'00']),11,true);
      glow(0,0,66,honey,.6);star(0,0,36,honey,t*.69);end();
    }
    function gear(x,y,s,r,n){
      begin(x,y,r,s);var color=n%2?honey:'#70dedb';
      for(var j=0;j<12;j++){begin(0,0,j*PI/6);box(-10,-98,20,24,4,color);line(0,0,0,-76,color,9);end();}
      dot(0,0,76,null,color,18);dot(0,0,24,color,ink,3);dot(0,0,14,ink);shine(0,0,9,white);end();
    }
    function train(x,y,s){
      begin(x,y,0,s);
      for(var i=0;i<4;i++){
        begin(-138*i,sin(t*4+i)*2);
        if(!i){box(0,-41,78,56,19,'#25bab6',ink,3);box(35,-72,22,36,5,hot,ink,3);
          box(29,-78,34,13,6,honey,ink,3);dot(72,-19,13,honey,ink,3);
          for(var j=0;j<12;j++){var u=mod(t*.58+dust[j][1],1);g.globalAlpha=1-u;shine(44-u*177,-85-u*86+12*sin(j),7+u*6,honey,t*u);}g.globalAlpha=1;}
        box(-94,-77,i?119:94,94,12,i%2?hot:'#2aabae',ink,3);
        box(-103,-86,i?137:112,16,8,honey,ink,3);box(-81,-64,i?93:67,58,8,ink);
        bot(i?-36:-48,-26,.48,0,false);box(-105,4,i?143:184,17,5,honey,ink,3);
        for(j=0;j<2;j++){dot(j*79-73,20,20,'#46517f',ink,3);dot(j*79-73,20,11,hot,white,2);}
        end();
      }end();
    }
    function effect(i,p,X,Y,layer){
      var j,k,a,b,u,v,x,y,z,r,l,C=w*.5,H=h*.5,L=h*.76,open=ease((p-.32)*4),
          drift=sin(t*.8), col=palette[2],col2=palette[3];
      if(layer){
        if(i===5){begin(C,H,-.25);arc(0,0,249,70,0,PI,'#ffe89d',9);arc(0,0,267,78,0,PI,'#ffdca25e',3);end();}
        if(i===3)for(j=0;j<11;j++)crystal(j*w/10,h+15,sin(j*4)*.36,1.1+.8*cos(j*8),j%2?mint:col);
        if(i===17)for(j=0;j<4;j++){
          u=mod(t*.37+j*.25,1);g.globalAlpha=sin(u*PI);arc(C,H,80+405*u,80+405*u,.08,1.31,honey,5);g.globalAlpha=1;}
        return;
      }
      switch(i){
        case 0: // launch pad
          ground(h*.85+230*open,'#606cbc',ink);
          begin(C,h*.83+230*open);
          box(-162,-17,324,33,9,'#49658b',ink,3);box(-135,-22,270,12,4,honey);
          for(j=-1;j<=1;j+=2){begin(140*j,-14);
            for(k=0;k<4;k++){box(-19,-56-k*55,38,56,1,null,'#7e98bd',5);line(-19,-56-k*55,19,-k*55,'#7e98bd',5);}
            dot(0,-224,7,hot);end();}
          for(j=0;j<44;j++){b=dust[j];u=mod(t*.72+b[0],1);g.globalAlpha=(1-u)*.78;
            dot((b[1]-.5)*(90+410*u),-18-u*72*b[2],10+u*59,'#edf4ff');}
          g.globalAlpha=1;end();break;
        case 1:
          ground(L,'#b3c1e0','#474879');
          for(j=-1;j<=1;j+=2){world(C+j*218,L+15,56,.18,'#d0ccdf','#71769a',2);star(C+j*218,L-70,16,honey,t*.51);}
          oval(X,L+9,36+13*cos(t*4),8,'#1818476b');break;
        case 2:
          for(j=0;j<8;j++){b=bodies[j];comet(mod(b[0]*w+t*(100+70*b[2]),w+300)-90,b[1]*h,.27+b[3]*.37,-.25);}
          comet(X+4,Y+60,1.13,-.18);break;
        case 3:
          for(j=0;j<20;j++){b=dust[j];crystal(b[0]*w,j%2?-5:h+5,(j%2?PI:0)+b[2]-.5,1+b[1]*1.4+.08*sin(t*4+j),j%3?col:col2);}break;
        case 4:
          for(j=0;j<7;j++){b=bodies[j];island(mod(j*(w+300)/7-t*60,w+300)-140,(j%2? .77:.24)*h+17*sin(t+j),.65+.56*b[1],j);}break;
        case 5:
          world(C,H,145,-.25,col2,palette[4],1);begin(C,H,-.25);
          arc(0,0,249,70,PI,TAU,'#ffdea4',10);arc(0,0,267,78,PI,TAU,'#f7d9987a',3);end();
          for(j=0;j<9;j++){a=j*.69+t*.6;dot(C+240*cos(a),H+77*sin(a)-58*cos(a),5+j%4,col);}break;
        case 6:
          whale(C+69*sin(t*.65),H+99+14*sin(t*2),1.24);
          whale(C-160+46*cos(t),H+184+15*sin(t*3),.49);break;
        case 7:
          ground(h*.82,'#5273b7',ink);begin(C,h*.82);
          dot(0,0,87,'#546695',ink,4);box(-103,0,206,91,8,'#6887ab',ink,4);
          begin(-10,-57,.57*sin(t*.9));curve([-30,-63,[-160,-h],[160,-h],[30,-63]],grad(0,-50,0,-h*.48,['#ffe99d59','#fff3b000']));
          box(-20,-75,40,114,6,'#f1ae61',ink,4);box(-33,-89,66,28,7,'#9edce4',ink,4);dot(0,0,15,honey,ink,3);end();end();
          for(j=0;j<9;j++){x=C-221+j*55;y=h*.22+46*sin(j*2+key);if(j)line(r,l,x,y,'#ffd77975',2);
            star(x,y,6+6*ease((p-.06*j)*10),honey,j);r=x;l=y;}break;
        case 8:
          ground(L+65,'#b38da0','#483879');begin(C,L);
          begin(0,-32,0,1,1-.9*open);box(-93,-87,186,70,24,'#be5553',ink,4);box(-95,-44,190,20,4,honey,ink,2);end();
          glow(0,-33,210,honey,.7*open);
          for(j=0;j<34;j++){b=dust[j];u=mod(t*.59+b[0],1)*open;
            star((b[2]-.5)*470*u,-29-u*780*(.83+.15*b[1])+u*u*665,open*(8+14*b[3]),honey,j+t*2);}
          box(-96,-33,192,93,11,'#b25e48',ink,3);box(-99,-36,198,18,3,honey,ink,3);box(-91,42,182,15,4,honey);
          box(-17,-33,34,42,8,honey,ink,3);dot(0,-13,6,ink);end();break;
        case 9:case 18:
          ground(h*.88,'#52a49a',ink);
          for(j=0;j<8;j++){u=mod(j/8-t*.055,1);b=bodies[j];bloom((w+145)*u-74,h*.89-115*b[1]-24,.59+b[3]*.55,j,i===18);}break;
        case 10:
          for(j=0;j<52;j++){x=j*w/51;y=h*.24+41*sin(j*.22+t)+20*cos(j*.38-t);
            line(x,y,x+48,y+202,grad(x,y,x+48,y+194,[j<25?'#63fbe860':'#ba89fa60','#67dcd300']),w/47);}
          for(j=0;j<11;j++){x=w*j/10;curve([x-152,h,[x,h*.58+88*sin(j*3.7)],[x+141,h]],j%2?'#364780':'#525e90');
            y=h*.58+88*sin(j*3.7);curve([x-31,y+53,[x,y],[x+34,y+59],[x,y+40]],'#d8f5ff');}
          for(j=0;j<64;j++){b=dust[j];dot(b[2]*w+16*sin(t+j),mod(b[0]*h+t*(21+b[1]*54),h),1+b[3]*3,white);}break;
        case 11:case 17:
          for(j=0;j<11;j++){u=mod(t*.26-j/11,1);r=10+u*u*730;g.globalAlpha=sin(u*PI);
            begin(C,H,t*.22+j);if(i===11){for(k=0;k<14;k++)dot(r*cos(k*.45+u),r*sin(k*.45+u),1+u*11,k%2?col:honey);}
            else{dot(0,0,r,null,honey,2+u*5);for(k=0;k<6;k++)star(r*cos(k*PI/3),r*sin(k*PI/3),u*24,honey);}
            end();}g.globalAlpha=1;break;
        case 12:
          for(j=0;j<15;j++){b=bodies[j];x=mod(b[0]*w-t*(47+66*b[1]),w+130)-65;y=h*(j%2? .14:.85)+65*sin(t+j);
            rock(x,y,.41+b[2]*.78,j);if(j%3===0)star(x,y-60,13,honey,t);}break;
        case 13:case 20:
          for(j=0;j<12;j++){b=bodies[j];x=b[0]*w+32*sin(t+j);y=mod(b[1]*h-t*(27+40*b[2]),h+245)-122;
            if(i===13)jelly(x,y,.31+b[2]*.58,j);else{r=19+b[2]*35;dot(x,y,r,'#63e8f21f','#a9fff8',2);arc(x,y,.87*r,.87*r,3.54,4.65,white,3);star(x,y,r*.46,col2,t+j);}}
          if(i===20)for(j=0;j<13;j++)crystal(w*j/12,h,.55*sin(j),.5+.5*bodies[j][2],hot);break;
        case 14:
          line(0,L+42,w,L+42,honey,7);for(j=0;j<w/40;j++)line(j*40,L+47,j*40-11,L+63,'#9688bf',9);
          train(w*1.23*p+30,L,1);break;
        case 15:
          curve([C-187,H+54,[C,H+246,C+186,H+8]],null,'#c2deff',4,true);
          bot(C-178,H+46*sin(t*1.5),.9,-.29,true);bot(C+178,H+44*cos(t*1.7),.8,.26,true);
          star(C,H-97,22+6*sin(t*2),honey,t*.55);break;
        case 16:
          for(j=0;j<10;j++){b=bodies[j];x=b[0]*w+19*sin(t+j);y=mod(b[1]*h-t*(43+b[2]*54),h+269)-140;
            begin(x,y,.12*sin(t+j),.6+.41*b[1]);line(-26,27,-14,79,white,2);line(26,27,14,79,white,2);
            oval(0,-7,47,61,j%2?hot:col,ink,3);oval(0,-7,23,60,honey);box(-23,70,46,28,6,'#be7048',ink,2);star(0,-7,14,white);end();}break;
        case 19:
          for(j=0;j<6;j++){a=j*PI/3;gear(C+210*cos(a),H+202*sin(a),1.04,t*(j%2?1:-1)+j*.26,j);}break;
        case 21:
          begin(X-168,Y-108+20*sin(t*2),-.35);
          curve([0,-61,[49,-10],[0,67],[-51,-10]],hot,ink,3);curve([0,-61,[0,66],[-49,-10]],honey);star(0,-7,20,white);
          for(j=0;j<12;j++){x=22*sin(j*.7+t*3);y=66+12*j;if(j)line(r,l,x,y,mint,2);if(j%3===1)star(x,y,8,honey,t);r=x;l=y;}end();
          curve([X-145,Y-48+20*sin(t*2),[X-118,Y+85,X,Y+17]],null,'#c3e6ef',2,true);break;
        case 22:
          y=h*(.9-.54*ease(p*1.43));glow(C,y,411,'#ffbe68',.65);begin(C,y,t*.14);
          for(j=0;j<16;j++){begin(0,0,j*PI/8);curve([-9,108,[0,147+14*sin(j+t*3)],[9,108]],honey);end();}
          dot(0,0,98,grad(0,-90,0,85,['#fff5bb',honey,'#fe805a']));end();ground(h*.63,'#5595b4','#243a77');
          for(j=0;j<8;j++){x=42+18*sin(j+t*3);line(C-x,h*.67+j*17,C+x,h*.67+j*17,'#ffdea77a',4);}break;
        case 23:
          for(j=0;j<6;j++){a=j*PI/3+t*.72;satellite(C+212*cos(a),H+192*sin(a),.55+.15*cos(a),a*.7,j);}break;
      }
    }

    function burst(x,y){
      if(dead||!mode)return;
      var xx=clamp(+x||0)*w,yy=clamp(+y||0)*h,colors=[honey,mint,white,hot,palette[2]];
      var quiet=slow&&slow.matches,N=quiet?7:26;
      for(var j=0;j<N;j++){
        var a=TAU*(j+Math.random()*.65)/N,sp=55+Math.random()*164;
        particles.push({x:xx+(quiet?cos(a)*36:0),y:yy+(quiet?sin(a)*36:0),vx:quiet?0:sp*cos(a),
          vy:quiet?0:sp*sin(a)-47,size:4+Math.random()*10,spin:a,ttl:quiet? .58:.72+Math.random()*.67,
          born:elapsed,color:colors[j%5],type:j%3,still:quiet});
      }
      if(particles.length>144)particles.splice(0,particles.length-144);
      if(!raf){if(quiet)last=0;queue();}
    }
    function sparks(){
      for(var j=particles.length-1;j>=0;j--){var b=particles[j],u=elapsed-b.born;
        if(u>=b.ttl){particles.splice(j,1);continue;}
        var x=b.x+b.vx*u,y=b.y+b.vy*u+(b.still?0:88*u*u),z=b.size*(1-.72*u/b.ttl);
        g.globalAlpha=clamp(2-2*u/b.ttl);
        if(b.type===0)star(x,y,z,b.color,b.spin+(b.still?0:2*u));
        else if(b.type===1)shine(x,y,z,b.color,b.spin);else dot(x,y,z*.4,b.color);
      }
      g.globalAlpha=1;
    }
    function draw(){
      if(!mode||dead)return;
      var quiet=slow&&slow.matches,p=quiet? .65:clamp(elapsed/8.4),C=w*.5,H=h*.5;
      // Keep a gentle live tableau after completion. Particle physics stays
      // on real time so another tap still has a full burst, even much later.
      t=quiet?5.46:mode===3?8.4+(elapsed-8.4)*.18:elapsed;
      skyLayer();
      var wave=sin(t*1.72+key%13),x=C,y=H,r=.55,s=1,body=false,boost=.53,j,a;
      if(mode===1){
        x=w*.54+sin(t*.89)*6;y=h*.49+sin(t*1.18)*11;r=.62+.045*sin(t*.93);s=1.5;
        glow(x,y,262,palette[2],.21);
        for(j=0;j<4;j++){a=TAU*j/4+t*.11;var xx=x+cos(a)*202,yy=y+sin(a)*172;
          glow(xx,yy,40,honey,.16);star(xx,yy,10+5*sin(j*2+t),honey,a*.67);}
        trail(x,y,s,r,.5);engine(x,y,s,r,.55);sparks();return;
      }
      // Wide swoops, vertical climbs, or a soft land-and-bounce. Each encounter
      // has an approach, a held interaction and a short celebration.
      var enter=ease(p/.19),salute=ease((p-.74)/.16),travel=.5-.5*cos(PI*p);
      x=C+w*.19*sin(p*TAU-.97);y=H+52*wave;r=.67+.23*cos(t*1.72+key%13);
      s=.88;boost=.78;
      switch(id){
        case 0:x=C+142*ease((p-.38)*3);y=h*.83-125-(h*.83-125-H*.7)*ease((p-.19)*3.8)+wave*8;
          r=.59*ease((p-.35)*3);boost=1.28*ease(p*4);s=1.12;break;
        case 1:body=true;s=1.09;x=C+129*sin(t*.77);a=mod(t*.66,1);y=h*.76-84-535*a*(1-a);
          r=.26*sin(t*4);break;
        case 2:body=true;r=.21*wave;y=H+50*sin(t*1.56);x=C+58*sin(t*.86);s=.83;break;
        case 4:case 12:case 16:r=1.09+.38*cos(t*1.72);y=H+49*sin(t*1.72);s=.78;break;
        case 5:a=p*TAU*1.34+.1;x=C+214*cos(a);y=H+109*sin(a)-57*cos(a);r=a+PI;s=.67+.13*sin(a);break;
        case 6:x=C+73*sin(t*.65);y=H-45+14*sin(t*2);body=true;r=.2*wave;s=.84;break;
        case 7:x=C+176*sin(t*.77);y=H-5+36*wave;r=.84*cos(t*.77);s=.71;break;
        case 8:body=true;x=C-110+openMove(p)*87;y=H-29+29*wave;r=-.23+.22*wave;break;
        case 9:case 18:y=H-47+51*wave;r=1.03+.31*cos(t*1.72);s=.78;break;
        case 11:case 17:a=t*1.62;x=C+cos(a)*65;y=H+sin(a)*66;r=.46+.47*sin(a);s=.51+enter*.3+salute*.4;break;
        case 13:case 20:x=C+89*sin(t*.87);y=h*(.64-.25*travel)+39*wave;r=.46*cos(t*.87);s=.85;break;
        case 14:x=w*(.27+.48*travel);y=H-80+wave*32;r=1.05;s=.75;break;
        case 15:x=C;y=H+23*wave;body=true;r=-.2*wave;s=1.07;break;
        case 19:case 23:x=C+21*sin(t*1.21);y=H+28*wave;r=.56+.42*sin(t*.93);s=.83;break;
        case 21:body=true;x=C+85+39*sin(t);y=H+19+33*wave;r=.1*wave;break;
        case 22:x=C+176*cos(t*.71);y=H-51+wave*39;r=-.75*sin(t*.71);s=.74;break;
      }
      if(id!==0&&id!==1&&id!==2&&id!==5&&id!==6&&id!==21){x-=(1-enter)*w*.35;y+=(1-enter)*h*.28;}
      x+=(C-x)*salute*.72;y+=(H-y)*salute*.76;
      s*=.84+.16*enter+.3*salute;r+=(body?0:.39-r)*salute;
      effect(id,p,x,y,false);
      glow(x,y,142,mint,.13);
      if(body)bot(x,y,s,r,true);else{trail(x,y,s,r,boost);engine(x,y,s,r,boost);}
      effect(id,p,x,y,true);
      if(p>.72){
        var progress=ease((p-.72)*6);
        for(j=0;j<7;j++){a=j*TAU/7-PI/2+t*.38;
          var xx2=x+cos(a)*(113+56*progress),yy2=y+sin(a)*(119+48*progress);
          glow(xx2,yy2,38,honey,.25*progress);star(xx2,yy2,(10+5*sin(t*3+j))*progress,honey,j*.3+t*.26);}
      }
      if(p>=.827&&!revealed&&!quiet){revealed=true;burst(x/w-.11,y/h-.14);burst(x/w+.12,y/h-.12);}
      sparks();
    }
    function openMove(p){return ease((p-.24)*3.6);}
    function queue(){if(!raf&&!dead&&mode)raf=root.requestAnimationFrame(frame);}
    function frame(now){
      raf=0;if(!mode||dead)return;
      var dt=last?Math.max(0,(now-last)/1000):0,quiet=slow&&slow.matches;
      if(last&&dt<(quiet? .067:1/45)){queue();return;}
      last=now;
      elapsed+=Math.min(dt,.45);
      if(!quiet||particles.length||!elapsed)draw();
      if(mode===2&&elapsed>=(quiet?3:8.4)){
        var cb=finish;finish=null;mode=3;if(cb)cb();
      }
      if(!quiet||particles.length||mode===2)queue();
    }
    function stop(){if(raf)root.cancelAnimationFrame(raf);raf=0;mode=0;finish=null;particles.length=0;}
    function run(c,v,cb,how){
      if(dead)return;
      stop();mode=how;chapter=Math.floor(+c||78);verse=Math.floor(+v||1);
      index=mod(chapter-78,skies.length);id=pick(chapter,verse);
      palette=skies[index].split(' ').map(function(s){return '#'+s;});
      key=(chapter*1627+verse*12347)>>>0;elapsed=t=last=0;revealed=false;finish=typeof cb==='function'?cb:null;
      resize();queue();
    }
    function motion(){if(mode){draw();queue();}}
    var ro=root.ResizeObserver?new root.ResizeObserver(resize):null;
    if(ro)ro.observe(parent);else root.addEventListener('resize',resize);
    if(slow&&slow.addListener)slow.addListener(motion);
    return {
      idle:function(c,v){run(c,v,null,1);},
      play:function(c,v,cb){run(c,v,cb,2);},
      stop:stop,burst:burst,
      destroy:function(){stop();dead=true;if(ro)ro.disconnect();else root.removeEventListener('resize',resize);
        if(slow&&slow.removeListener)slow.removeListener(motion);sky.width=sky.height=1;}
    };
  }
  root.StarJourney={create:create,title:function(c,v){return names[pick(c,v)];}};
}(window));
