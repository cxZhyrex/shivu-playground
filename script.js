(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { score: 100, played: 0, theme: "galaxy", customAccent: null, roundDone: false, extraTimers: [], extraInterval: null, extraScore: 0, extraRound: 0, colorTarget: "" };
  const scoreEl = $("#score"), playedEl = $("#gamesPlayed"), rankEl = $("#rank");
  const modal = $("#gameModal"), area = $("#gameArea"), feedback = $("#feedback");

  function updateStats() {
    scoreEl.textContent = state.score;
    playedEl.textContent = state.played;
    rankEl.textContent = state.score >= 300 ? "Legend" : state.score >= 200 ? "Pro" : state.score >= 100 ? "Rookie+" : "Rookie";
    scoreEl.animate?.([{transform:"scale(1.18)",color:"var(--accent)"},{transform:"scale(1)",color:"var(--text)"}], {duration:300});
  }
  function changeScore(points, reason) {
    state.score = Math.max(0, state.score + points);
    updateStats();
    if (reason) showToast(`${points >= 0 ? "+" : ""}${points} points · ${reason}`);
  }
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2100);
  }
  function celebrate() {
    for (let i=0;i<42;i++) {
      const bit=document.createElement("i"); bit.className="confetti"; bit.style.left=Math.random()*100+"vw";
      bit.style.background=["var(--accent)","#55e6a4","#ffcf70","#ff78bd","#68baff"][i%5];
      bit.style.animationDelay=Math.random()*.45+"s"; bit.style.transform=`rotate(${Math.random()*180}deg)`;
      document.body.append(bit); setTimeout(()=>bit.remove(),2400);
    }
  }
  function openGame(name) {
    cleanupGame(); state.roundDone=false; modal.hidden=false; document.body.style.overflow="hidden";
    const configs = {
      whack:["Whack-a-Star","Tap the ⭐ star whenever it appears. You have 20 seconds. Each star is worth 5 points!"],
      bubble:["Bubble Pop","Pop the colourful bubbles before the 20-second timer ends. Each bubble is worth 3 points!"],
      color:["Color Dash","Read the colour name and tap the matching colour. Complete 10 rounds to win 30 bonus points."]
    };
    $("#modalTitle").textContent=configs[name][0]; $("#modalInstructions").textContent=configs[name][1];
    $("#modalEyebrow").textContent="ARCADE GAME · "+({whack:"SPEEDY FUN",bubble:"POP PARTY",color:"COLOUR CHALLENGE"}[name]||"PLAY TIME");
    feedback.textContent="Let's play!"; modal.dataset.game=name;
    ({whack:startWhack,bubble:startBubble,color:startColor})[name]();
    $("#modalClose").focus();
  }
  function closeGame() { cleanupGame(); modal.hidden=true; document.body.style.overflow=""; }
  function cleanupGame() {
    state.extraTimers.forEach(clearTimeout); state.extraTimers=[];
    clearInterval(state.extraInterval); state.extraInterval=null;
  }
  function later(fn, ms) { const id=setTimeout(fn,ms); state.extraTimers.push(id); return id; }
  function startClock(seconds, onEnd) {
    let left=seconds; const clock=$("#gameClock"); if(clock) clock.textContent=left;
    state.extraInterval=setInterval(()=>{left--;if(clock)clock.textContent=left;if(left<=0){clearInterval(state.extraInterval);state.extraInterval=null;onEnd();}},1000);
  }
  function finishTimedGame(message) {
    if(state.roundDone)return;
    state.roundDone=true;clearInterval(state.extraInterval);state.extraInterval=null;
    finishGame();feedback.textContent=message;celebrate();
  }
  function finishGame() { state.played++; updateStats(); }
  function startWhack() {
    state.roundDone=false;state.extraScore=0;
    area.innerHTML=`<div class="arcade-timer">TIME LEFT <b id="gameClock">20</b>s <span>⭐ CAUGHT <b id="whackScore">0</b></span></div><div class="whack-grid" id="whackGrid"></div><p class="mini-help">Tap the star when you spot it!</p>`;
    const grid=$("#whackGrid");let active=-1;
    for(let i=0;i<9;i++){const hole=document.createElement("button");hole.className="whack-hole";hole.type="button";hole.setAttribute("aria-label",`Star spot ${i+1}`);hole.addEventListener("click",()=>{
      if(state.roundDone)return;
      if(i===active){state.extraScore++;$("#whackScore").textContent=state.extraScore;changeScore(5,"Star caught!");hole.classList.remove("has-star");hole.textContent="✨";active=-1;later(()=>{hole.textContent="";},220);}
      else feedback.textContent="Oops! Find the glowing star.";
    });grid.append(hole);}
    function moveStar(){if(state.roundDone)return;grid.querySelectorAll(".whack-hole").forEach(h=>{h.classList.remove("has-star");h.textContent="";});active=Math.floor(Math.random()*9);const target=grid.children[active];target.classList.add("has-star");target.textContent="⭐";}
    moveStar();state.extraInterval=setInterval(moveStar,760);
    startClock(20,()=>{state.roundDone=true;clearInterval(state.extraInterval);state.extraInterval=null;finishGame();feedback.textContent=`Time! You caught ${state.extraScore} stars. Great hunting!`;celebrate();grid.querySelectorAll("button").forEach(b=>b.disabled=true);});
  }

  function startBubble() {
    state.roundDone=false;state.extraScore=0;
    area.innerHTML=`<div class="arcade-timer">TIME LEFT <b id="gameClock">20</b>s <span>🫧 POPPED <b id="bubbleScore">0</b></span></div><div class="bubble-field" id="bubbleField"></div><p class="mini-help">Tap or click the bubbles to pop them!</p>`;
    const field=$("#bubbleField"), emojis=["🫧","🔵","🟣","🟢","🩷","🟡","💠"];
    function addBubble(){if(state.roundDone)return;const b=document.createElement("button");b.type="button";b.className="pop-bubble";b.textContent=emojis[Math.floor(Math.random()*emojis.length)];b.style.left=(4+Math.random()*82)+"%";b.style.top=(6+Math.random()*72)+"%";b.setAttribute("aria-label","Pop bubble");b.addEventListener("click",()=>{if(state.roundDone||!b.isConnected)return;state.extraScore++;$("#bubbleScore").textContent=state.extraScore;changeScore(3,"Bubble popped!");b.classList.add("popped");later(()=>b.remove(),180);});field.append(b);later(()=>{if(b.isConnected)b.remove();},2300);}
    for(let i=0;i<7;i++)addBubble();state.extraInterval=setInterval(addBubble,430);
    startClock(20,()=>{state.roundDone=true;clearInterval(state.extraInterval);state.extraInterval=null;finishGame();feedback.textContent=`Bubble party over! You popped ${state.extraScore}.`;field.querySelectorAll("button").forEach(b=>b.disabled=true);celebrate();});
  }

  function startColor() {
    state.roundDone=false;state.extraRound=0;
    const palette=[{name:"RED",hex:"#ff5d72"},{name:"BLUE",hex:"#55aaff"},{name:"GREEN",hex:"#45ce91"},{name:"YELLOW",hex:"#ffd34f"},{name:"PURPLE",hex:"#ae82ff"},{name:"PINK",hex:"#ff83c8"}];
    area.innerHTML=`<div class="color-progress">ROUND <b id="colorRound">1</b> / 10</div><div class="color-prompt"><small>FIND THIS COLOUR</small><strong id="colorWord">RED</strong></div><div class="color-options" id="colorOptions"></div>`;
    function nextRound(){if(state.roundDone)return;if(state.extraRound>=10){finishTimedGame("Rainbow champion! You cleared all 10 rounds!");changeScore(30,"Color Dash champion!");return;}
      state.extraRound++;$("#colorRound").textContent=state.extraRound;const target=palette[Math.floor(Math.random()*palette.length)];state.colorTarget=target.name;$("#colorWord").textContent=target.name;$("#colorWord").style.color=target.hex;
      const choices=[target,...palette.filter(p=>p.name!==target.name).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);
      const options=$("#colorOptions");options.innerHTML="";
      choices.forEach(p=>{const b=document.createElement("button");b.type="button";b.className="color-choice";b.style.setProperty("--choice",p.hex);b.innerHTML=`<span></span>${p.name}`;b.addEventListener("click",()=>{if(state.roundDone)return;if(p.name===state.colorTarget){changeScore(5,"Colour match!");feedback.textContent="Perfect colour match! 🌈";if(state.extraRound===10){finishTimedGame("Rainbow champion! You cleared all 10 rounds!");changeScore(30,"Color Dash champion!");}else nextRound();}else{changeScore(-2,"Wrong colour");feedback.textContent="Almost! Read the colour name carefully.";}});options.append(b);});
    }
    nextRound();
  }

  $("#themes").addEventListener("click",e=>{const button=e.target.closest("[data-theme]");if(!button)return;state.theme=button.dataset.theme;document.body.dataset.theme=state.theme;$$(".theme-choice").forEach(b=>b.classList.toggle("active",b===button));$("#accentColor").value=({galaxy:"#a78bfa",blue:"#42c7ff",pink:"#ff78bd",forest:"#7bdc9a",sunset:"#ff9b58",gold:"#f4cb58"})[state.theme];});
  $("#accentColor").addEventListener("input",e=>{const hex=e.target.value;const rgb=hex.match(/[A-Fa-f0-9]{2}/g).map(v=>parseInt(v,16));document.documentElement.style.setProperty("--accent",hex);document.documentElement.style.setProperty("--accent-rgb",rgb.join(","));});
  $("#arcadeName").addEventListener("input",e=>{$("#brandName").textContent=e.target.value.trim()||"Your Playground";document.title=($("#brandName").textContent)+" 🎮";});
  $("#settingsToggle").addEventListener("click",()=>$("#sidebar").classList.add("open"));$("#settingsClose").addEventListener("click",()=>$("#sidebar").classList.remove("open"));
  $$("[data-open]").forEach(btn=>btn.addEventListener("click",()=>{openGame(btn.dataset.open);$("#sidebar").classList.remove("open");}));
  $("#modalClose").addEventListener("click",closeGame);modal.addEventListener("click",e=>{if(e.target===modal)closeGame();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)closeGame();});
  $("#resetScore").addEventListener("click",()=>{if(confirm("Reset your score to 100 and games played to 0?")){state.score=100;state.played=0;updateStats();showToast("Score reset. Fresh start!");}});
  updateStats();
})();