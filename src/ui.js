import { PLACES } from './world.js';
import { MAX_POP } from './simulation.js';
const n=v=>Math.round(v);
const escape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function bar(label,value,color){return `<div class="meter-label"><span>${label}</span><b>${n(value)}%</b></div><div class="meter"><i style="width:${Math.max(0,Math.min(100,value))}%;background:${color}"></i></div>`}
export function createUI(root,handlers){
  root.innerHTML=`
<header class="topbar">
 <div class="brand"><span class="brand-mark">S</span><div><h1>SYNTHARA</h1><p>Autonomous society</p></div></div>
 <div class="clock"><span id="run-dot"></span><div><strong id="clock">08:00</strong><small id="day">DAY 01</small></div></div>
 <div class="toolbar">
  <button id="pause" title="Pause or resume">Ⅱ Pause</button>
  <div class="speed" aria-label="Simulation speed"><button data-speed="1" class="active">1×</button><button data-speed="2">2×</button><button data-speed="4">4×</button></div>
  <button id="save" title="Save simulation to this browser">Save</button><button id="load">Load</button><button id="reset">Reset</button>
 </div>
</header>
<main class="layout">
 <section class="view" id="view" aria-label="Interactive 3D city">
  <div class="view-top">
   <div class="location"><small>NEIGHBORHOOD 01</small><strong>Maple District</strong></div>
   <div class="view-metrics">
    <div><small>Residents</small><b id="population">14</b></div>
    <div><small>Happiness</small><b id="happiness">—</b></div>
    <div><small>Food stock</small><b id="food">—</b></div>
   </div>
  </div>
  <div class="view-bottom">
    <div class="camera-tool"><button data-camera="overview" class="active">Overview</button><button data-camera="street">Street</button><button data-camera="top">Top</button><button id="follow">Focus resident</button></div>
    <div class="view-options"><label><input id="labels" type="checkbox" checked> Names</label><label><input id="route" type="checkbox" checked> A* route</label><label><input id="shadows" type="checkbox" checked> Shadows</label></div>
    <span class="hint">Drag to orbit · scroll to zoom · click a resident to inspect</span>
  </div>
  <div id="toast" role="status"></div>
 </section>
 <aside class="panel">
  <div class="panel-heading"><div><h2>Society monitor</h2><p id="overview-status">Live simulation</p></div><span class="live" id="live-tag">LIVE</span></div>
  <div class="panel-scroll">
    <section class="section resident-section">
     <div class="section-title"><h3>Resident inspector</h3><small>UTILITY AI</small></div>
     <label class="select-label" for="resident">Select a resident</label><select id="resident"></select>
     <div id="resident-details"></div>
    </section>
    <section class="section">
     <div class="section-title"><h3>Experiment controls</h3><small>CHANGE THE WORLD</small></div>
     <div class="events-grid"><button id="shortage">Food shortage</button><button id="restock">Restock market</button><button id="grant">Support payment</button><button id="add">Add resident</button></div>
     <p class="note" id="market-status"></p>
    </section>
    <section class="section">
     <div class="section-title"><h3>Society activity</h3><small>REAL TIME</small></div>
     <div class="stats-row"><div><small>Meals bought</small><b id="meals">0</b></div><div><small>Earned</small><b id="earned">$0</b></div><div><small>Social meetings</small><b id="meetings">0</b></div></div>
     <canvas id="chart" width="290" height="75" aria-label="Average happiness trend"></canvas>
     <div id="activity"></div>
    </section>
  </div>
 </aside>
</main>
<footer><span>Utility-based decisions · A* navigation · agent-based simulation</span><span>Local simulation • v1.0</span></footer>`;
  const $=id=>root.querySelector('#'+id);
  for(const id of ['pause','save','load','reset','shortage','restock','grant','add','follow'])$(id).onclick=()=>handlers[id]();
  $('resident').onchange=()=>handlers.select(Number($('resident').value));
  for(const b of root.querySelectorAll('[data-speed]'))b.onclick=()=>handlers.speed(Number(b.dataset.speed));
  for(const b of root.querySelectorAll('[data-camera]'))b.onclick=()=>handlers.camera(b.dataset.camera);
  for(const id of ['labels','route','shadows'])$(id).onchange=()=>handlers.option(id,$(id).checked);
  let optionCount=0,toastTimer;
  function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2500)}
  function drawChart(history){
    const canvas=$('chart'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    ctx.clearRect(0,0,w,h);ctx.strokeStyle='#354641';ctx.lineWidth=1;
    for(const y of [16,36,56]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
    ctx.fillStyle='#aebcb1';ctx.font='10px Arial';ctx.fillText('HAPPINESS TREND',5,10);
    if(history.length<2)return;
    ctx.strokeStyle='#92c7a5';ctx.lineWidth=2;ctx.beginPath();
    history.forEach((p,i)=>{const x=4+i/(history.length-1)*(w-8),y=66-p.happiness*.49;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y)});ctx.stroke();
  }
  function update(sim,selected,paused,speed,camera){
    $('clock').textContent=sim.clock;$('day').textContent='DAY '+String(sim.day).padStart(2,'0');
    $('run-dot').classList.toggle('paused',paused);$('live-tag').textContent=paused?'PAUSED':'LIVE';$('live-tag').classList.toggle('paused',paused);
    $('pause').textContent=paused?'▶ Resume':'Ⅱ Pause';$('overview-status').textContent=paused?'Simulation paused':'Autonomous decisions are running';
    root.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('active',Number(b.dataset.speed)===speed));
    root.querySelectorAll('[data-camera]').forEach(b=>b.classList.toggle('active',b.dataset.camera===camera));
    $('population').textContent=sim.agents.length;$('happiness').textContent=n(sim.average('happiness'))+'%';$('food').textContent=sim.food;
    $('meals').textContent=sim.totalMeals;$('earned').textContent='$'+sim.totalEarned;$('meetings').textContent=sim.socialMeetings;
    $('market-status').textContent=sim.shortageUntil?'Shortage active · meal costs $'+sim.price:'Stable supply · meal costs $'+sim.price;
    $('market-status').classList.toggle('warning',Boolean(sim.shortageUntil));$('add').disabled=sim.agents.length>=MAX_POP;
    if(optionCount!==sim.agents.length){
      $('resident').innerHTML=sim.agents.map(a=>`<option value="${a.id}">${escape(a.name)} · Citizen ${String(a.id+1).padStart(2,'0')}</option>`).join('');
      optionCount=sim.agents.length;
    }
    $('resident').value=selected;
    const a=sim.agents.find(a=>a.id===selected)||sim.agents[0];
    const p=PLACES.find(p=>p.id===a.action?.place);
    $('resident-details').innerHTML=`<div class="identity"><span class="avatar" style="--citizen:${a.color}">${escape(a.name[0])}</span><div><b>${escape(a.name)}</b><p>${escape(a.state)}</p></div><b class="balance">$${a.money}</b></div>
     ${bar('Hunger',a.hunger,'#d8a35c')}${bar('Energy',a.energy,'#89b3c9')}${bar('Happiness',a.happiness,'#8ebd93')}
     <div class="decision"><span>Current decision</span><b>${escape(a.action?.label||'Thinking')}${p?' · '+escape(p.name):''}</b><p>${escape(a.reason)}</p></div>
     <div class="score-title">Decision scores <small>Highest utility wins</small></div>
     ${(a.scores||[]).slice(0,5).map((s,i)=>`<div class="score"><span>${escape(s.label)}</span><div><i class="${i===0?'winner':''}" style="width:${Math.min(100,s.score/145*100)}%"></i></div><b>${n(s.score)}</b></div>`).join('')}
     <div class="route-note">A* · ${Math.max(0,a.route.length-a.routeIndex)} waypoints remaining · ${a.decisions} decisions</div>`;
    $('activity').innerHTML=sim.events.slice(0,7).map(e=>`<div class="event"><span>${Math.floor(e.time)}s</span><p>${escape(e.text)}</p></div>`).join('');
    drawChart(sim.history);
  }
  return {view:$('view'),toast,update};
}
