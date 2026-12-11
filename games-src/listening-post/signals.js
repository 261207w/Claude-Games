/* Listening Post: the signal catalogue. Each picture is drawn on a 128x64 canvas (top = high pitch, left = start).
   White = loud. The decoder plays the picture as sound and a real spectrum analyser draws it back. */
var LP_SIGNALS=(function(){
  function rng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
  function text(x,s,y,fs,w){fs=fs||40;x.font=(w||900)+" "+fs+"px system-ui,sans-serif";while(x.measureText(s).width>120&&fs>10){fs-=2;x.font=(w||900)+" "+fs+"px system-ui,sans-serif"}x.textAlign="center";x.textBaseline="middle";x.fillText(s,64,y||33)}
  function figure(x,cx,wave,sc){sc=sc||1;x.lineWidth=3*sc;x.lineCap="round";x.beginPath();x.arc(cx,16,6*sc,0,7);x.stroke();x.beginPath();x.moveTo(cx,22);x.lineTo(cx,42);x.moveTo(cx,42);x.lineTo(cx-8,58);x.moveTo(cx,42);x.lineTo(cx+8,58);x.moveTo(cx,28);x.lineTo(cx-10,36);x.moveTo(cx,28);x.lineTo(cx+10,wave?14:36);x.stroke()}
  var L=[
  /* ---- nature ---- */
  {id:"pulsar",name:"Pulsar",cat:"nature",kind:"star",base:10,
   blurb:"A dead star the size of a city, spinning so fast its radio beam sweeps past Earth like a lighthouse. Jocelyn Bell Burnell spotted the first one in 1967 as a strange tick on a paper chart. Her team half-jokingly labelled it LGM-1: Little Green Men.",
   draw:function(x){for(var i=0;i<10;i++){x.globalAlpha=.75+.25*(i%3===0);x.fillRect(5+i*12.6,3,3,58)}x.globalAlpha=1}},
  {id:"hydrogen",name:"The hydrogen line",cat:"nature",kind:"star",base:10,
   blurb:"Cold hydrogen gas between the stars hums at 1420 MHz, the most common note in the universe. Astronomers map the whole galaxy with it. It's so famous that the Pioneer plaques used it as the unit of length and time.",
   draw:function(x){x.lineWidth=4;x.beginPath();for(var i=0;i<=128;i+=2)x.lineTo(i,32+Math.sin(i/14)*3);x.stroke();x.globalAlpha=.35;x.lineWidth=2;x.beginPath();for(i=0;i<=128;i+=2)x.lineTo(i,40+Math.sin(i/14)*3);x.stroke();x.globalAlpha=1}},
  {id:"whistler",name:"Whistlers",cat:"nature",kind:"earth",base:10,
   blurb:"A lightning flash on the other side of the world sends a crack of radio up along Earth's magnetic field and back down again. The high notes arrive first, so it falls like a slide whistle. Telephone engineers heard them on long lines in the 1880s.",
   draw:function(x){x.lineWidth=2.6;[6,40,78].forEach(function(x0){x.beginPath();for(var t=0;t<44;t+=1){var y=4+56*(1-Math.exp(-t/9));x.lineTo(x0+t,y)}x.stroke()})}},
  {id:"chorus",name:"Dawn chorus",cat:"nature",kind:"earth",base:12,
   blurb:"Electrons trapped in Earth's radiation belts sing in rising chirps, most often around sunrise, which is how it got the same name as birdsong. Radio listeners with a long wire and a quiet field can hear it on a good morning.",
   draw:function(x){var r=rng(7);x.lineWidth=2.2;for(var i=0;i<16;i++){var x0=r()*112,y0=40+r()*18,h=10+r()*16;x.beginPath();x.moveTo(x0,y0);x.quadraticCurveTo(x0+6,y0-2,x0+10,y0-h);x.stroke()}}},
  {id:"sferics",name:"Sferics",cat:"nature",kind:"earth",base:8,
   blurb:"Every lightning strike is a radio transmitter for a split second. Thousands of them crackle across the planet at once, so a radio tuned low sounds like bacon frying. Each click here is a storm somewhere far away.",
   draw:function(x){var r=rng(3);for(var i=0;i<34;i++){var xx=r()*126,a=.35+r()*.65;x.globalAlpha=a;x.fillRect(xx,2+r()*8,1.6,46+r()*14)}x.globalAlpha=1}},
  {id:"jupiter",name:"Jupiter's storms",cat:"nature",kind:"star",base:14,
   blurb:"Jupiter's moon Io drags through the planet's magnetic field and sets off radio storms that amateurs can hear with a simple wire antenna. The fast bursts sound like popcorn or waves on a pebble beach.",
   draw:function(x){var r=rng(11);x.lineWidth=1.8;for(var i=0;i<26;i++){var x0=10+r()*100,y0=4+r()*30;x.beginPath();x.moveTo(x0,y0);x.lineTo(x0+5,y0+18+r()*10);x.stroke()}}},
  {id:"solar",name:"Solar burst",cat:"nature",kind:"star",base:12,
   blurb:"When the Sun flings out a jet of fast electrons, it sweeps down the radio dial in about a second: a Type III burst. Radio telescopes catch hundreds a day when the Sun is busy.",
   draw:function(x){for(var k=0;k<3;k++){var x0=14+k*38;var gr=x.createLinearGradient(x0,0,x0+22,64);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(1,"rgba(255,255,255,.15)");x.fillStyle=gr;x.beginPath();x.moveTo(x0,2);x.lineTo(x0+8,2);x.lineTo(x0+24,62);x.lineTo(x0+12,62);x.fill()}x.fillStyle="#fff"}},
  {id:"aurora",name:"Auroral hiss",cat:"nature",kind:"earth",base:12,
   blurb:"Under the northern lights, radio receivers pick up a soft, rushing hiss. It's the same electrons that make the sky glow green, heard instead of seen.",
   draw:function(x){var r=rng(5);for(var i=0;i<900;i++){var xx=r()*128,yy=22+Math.sin(xx/18)*6+(r()-.5)*(r()*26);x.globalAlpha=.25+r()*.5;x.fillRect(xx,yy,1.5,1.5)}x.globalAlpha=1}},
  {id:"meteor",name:"Meteor ping",cat:"nature",kind:"star",base:12,
   blurb:"A grain of space dust burns up and leaves a trail that reflects radio for a moment. Radio hams bounce messages off them on purpose, and in Belgium a radar beam pings every meteor over Europe.",
   draw:function(x){x.beginPath();x.arc(40,24,6,0,7);x.fill();var gr=x.createLinearGradient(40,24,120,24);gr.addColorStop(0,"rgba(255,255,255,.9)");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(40,21,84,6);x.fillStyle="#fff";x.beginPath();x.arc(14,46,3,0,7);x.fill();x.fillRect(14,45,30,2)}},
  {id:"magnetar",name:"Magnetar flare",cat:"nature",kind:"star",base:20,rare:1,
   blurb:"A magnetar is a dead star with a magnetic field a thousand trillion times Earth's. When its crust cracks, it lets out a flash brighter than whole galaxies. In 2020 one in our own galaxy was caught making a fast radio burst.",
   draw:function(x){x.fillRect(30,0,7,64);for(var i=0;i<6;i++){x.globalAlpha=1-i*.15;x.fillRect(38,8+i*9,90-i*12,3)}x.globalAlpha=1}},
  /* ---- human ---- */
  {id:"weather",name:"Weather satellite",cat:"human",kind:"sat",base:14,
   blurb:"Old weather satellites beam down cloud pictures one line at a time, and anyone with a cheap radio dongle and a wire antenna can catch them as they pass overhead. This one sent a storm swirl.",
   draw:function(x){x.lineWidth=5;x.lineCap="round";for(var a=0;a<3;a++){x.beginPath();for(var t=0;t<5.2;t+=.08){var rr=3+t*5.4;x.lineTo(64+Math.cos(t+a*2.09)*rr*1.7,32+Math.sin(t+a*2.09)*rr)}x.stroke()}}},
  {id:"numbers",name:"Numbers station",cat:"human",kind:"earth",base:14,
   blurb:"For decades shortwave stations have read out strings of numbers in flat voices, with no explanation. They're thought to send coded orders to spies, since a one-time code is unbreakable. Some still broadcast today.",
   draw:function(x){text(x,"4 7 1 9 2",33,30)}},
  {id:"morse",name:"Morse beacon",cat:"human",kind:"earth",base:10,
   blurb:"Beacons all over the world tap out their call signs in Morse so radio hams can test how far their signals travel. This one is calling CQ: anyone out there?",
   draw:function(x){var code="-.-. --.-",xx=4;for(var i=0;i<code.length;i++){var c=code[i];if(c===" "){xx+=10;continue}var w=c==="-"?14:5;x.fillRect(xx,29,w,6);xx+=w+4}}},
  {id:"iss",name:"Space station picture",cat:"human",kind:"sat",base:16,
   blurb:"Astronauts on the space station sometimes send slow-scan TV pictures, an old ham radio trick that turns an image into sound. Kids at school radio clubs collect them like trading cards.",
   draw:function(x){x.lineWidth=3;x.strokeRect(36,8,56,48);x.beginPath();x.arc(64,32,15,0,7);x.stroke();x.fillRect(8,26,26,12);x.fillRect(94,26,26,12);x.fillRect(57,26,4,4);x.fillRect(67,26,4,4);x.beginPath();x.arc(64,34,7,.3,Math.PI-.3);x.stroke()}},
  {id:"voyager",name:"Voyager's whisper",cat:"human",kind:"star",base:22,rare:1,
   blurb:"Voyager 1 left Earth in 1977 and is now over 24 billion km away, the most distant thing people have ever made. Its transmitter is about as strong as a fridge light bulb. Giant dishes still hear it.",
   draw:function(x){x.fillRect(0,30,128,4);x.globalAlpha=.45;x.fillRect(0,22,128,2);x.fillRect(0,40,128,2);x.globalAlpha=1}},
  {id:"face",name:"A face in a song",cat:"human",kind:"earth",base:16,
   blurb:"Musicians have hidden pictures inside songs, drawn straight onto the sound so they only show up on a spectrogram. This broadcast had a grinning face tucked into it.",
   draw:function(x){x.lineWidth=3;x.beginPath();x.ellipse(64,32,24,28,0,0,7);x.stroke();x.fillRect(52,20,6,8);x.fillRect(70,20,6,8);x.beginPath();x.arc(64,34,13,.15,Math.PI-.15);x.stroke()}},
  {id:"balloon",name:"Weather balloon",cat:"human",kind:"sat",base:12,
   blurb:"Twice a day, hundreds of balloons rise into the sky and radio back the temperature and wind on the way up. When they pop, someone has to go and find the box. This one's still talking.",
   draw:function(x){x.beginPath();x.ellipse(28,24,13,16,0,0,7);x.fill();x.fillRect(27,40,2,10);x.fillRect(23,50,10,7);text(x,"7",33,42);x.font="800 15px system-ui";x.textAlign="left";x.fillText("12.4 km",58,52)}},
  {id:"clock",name:"Time signal",cat:"human",kind:"earth",base:10,
   blurb:"Radio-controlled clocks set themselves from long-wave stations that send one pulse a second from an atomic clock. A longer pulse marks the minute. Your kitchen clock might be listening right now.",
   draw:function(x){for(var i=0;i<12;i++){var w=i===0?12:i%3===0?6:3;x.fillRect(4+i*10.4,24,w,16)}}},
  {id:"peryton",name:"The kitchen microwave",cat:"human",kind:"earth",base:18,rare:1,
   blurb:"For 17 years the Parkes telescope in Australia caught mystery bursts called perytons. In 2015 they found the source: staff opening the staff-room microwave before it finished. Now you've caught one too.",
   draw:function(x){x.lineWidth=3;x.strokeRect(24,10,80,44);x.strokeRect(30,16,52,32);x.beginPath();x.arc(92,24,3,0,7);x.arc(92,36,3,0,7);x.fill()}},
  /* ---- mystery: a story told across nights ---- */
  {id:"m1",name:"Wow, again",cat:"mystery",kind:"star",base:25,chain:0,
   blurb:"In 1977 a volunteer checking printouts from the Big Ear telescope saw 6EQUJ5, a signal so strong he circled it and wrote \"Wow!\". It was never heard again. Until tonight.",
   draw:function(x){text(x,"6EQUJ5",33,34)}},
  {id:"m2",name:"Counting",cat:"mystery",kind:"star",base:25,chain:1,
   blurb:"Dots in groups of 2, 3, 5, 7 and 11. Prime numbers don't come from stars or lightning. Whoever sent this wants you to know they can count.",
   draw:function(x){var g=[2,3,5,7,11],xx=4;g.forEach(function(n){for(var i=0;i<n;i++){x.beginPath();x.arc(xx+3,32+((i%2)?6:-6),3,0,7);x.fill();xx+=4}xx+=8})}},
  {id:"m3",name:"Someone waving",cat:"mystery",kind:"star",base:30,chain:2,reply:1,
   blurb:"A small figure with one arm up. Waving, you think. Then a question mark. They're waiting for an answer. Paint one in the transmitter and send it back.",
   draw:function(x){figure(x,46,true);text(x,"?",34,40)}},
  {id:"m4",name:"Your echo",cat:"mystery",kind:"star",base:30,chain:3,
   blurb:"They heard you. Your picture came back, mirrored the way they see it, and next to it the figure again, holding up something of its own.",
   draw:function(x,reply){if(reply){var c=document.createElement("canvas");c.width=128;c.height=64;var cx=c.getContext("2d"),d=cx.createImageData(128,64);for(var r=0;r<64;r++)for(var k=0;k<128;k++){var v=reply[r*128+k]>.3?255:0,o=((63-r)*128+(127-k))*4;d.data[o]=d.data[o+1]=d.data[o+2]=255;d.data[o+3]=v}cx.putImageData(d,0,0);x.drawImage(c,0,0,128,64,0,6,80,40)}
     else text(x,"hello",33,30);figure(x,104,true,.9)}},
  {id:"m5",name:"A map",cat:"mystery",kind:"star",base:30,chain:4,
   blurb:"Rings round a bright centre, and a dot on the third ring with an arrow pointing away from it. A star, its planets, and a home. The arrow points towards you.",
   draw:function(x){x.beginPath();x.arc(30,32,6,0,7);x.fill();x.lineWidth=1.6;[12,19,26,33].forEach(function(r){x.beginPath();x.ellipse(30,32,r,r*.8,0,0,7);x.stroke()});x.beginPath();x.arc(30+26,32,3.5,0,7);x.fill();x.lineWidth=3;x.beginPath();x.moveTo(66,32);x.lineTo(118,32);x.moveTo(108,24);x.lineTo(118,32);x.lineTo(108,40);x.stroke()}},
  {id:"m6",name:"Thank you",cat:"mystery",kind:"star",base:40,chain:5,
   blurb:"Two figures and a heart between them. Whoever they are, they were alone out there too, and now they're not. The signal fades, but the sky keeps talking.",
   draw:function(x){figure(x,22,true,.9);figure(x,106,true,.9);x.beginPath();x.moveTo(64,52);x.bezierCurveTo(36,34,46,10,64,22);x.bezierCurveTo(82,10,92,34,64,52);x.fill()}}
  ];
  /* receiver plate modes and tuning frequencies, spread so neighbours aren't close */
  var MODES=[[1,2],[1,3],[2,3],[1,4],[3,4],[2,5],[1,5],[3,5],[4,5],[2,7],[3,7],[5,6],[1,6],[4,7],[2,9],[5,8],[3,8],[1,7],[6,7],[4,9],[2,3],[1,8],[5,7],[3,10],[6,11]];
  L.forEach(function(s,i){s.mode=MODES[i%MODES.length];var h=0;for(var k=0;k<s.id.length;k++)h=(h*31+s.id.charCodeAt(k))>>>0;var u=.06+.88*((h%997)/997);s.f=110*Math.pow(16,u)});
  return L;
})();
