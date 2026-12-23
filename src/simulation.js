import {GRAPH, PLACES, findPath} from './world.js';
const clamp=n=>Math.max(0,Math.min(100,n));
const names=['Alex','Sarah','David','Maya','Noah','Lina','Omar','Amina','Ethan','Zara','Adam','Leila','Sam','Hana','Rayan','Nora','Yusuf','Mariam','Leo','Sofia','Amir','Hiba','Daniel','Nadia','Ali','Sara','Hassan','Layla','Rami','Aisha','Kareem','Fatima'];
const palettes=['#a95d43','#557f8d','#70845c','#8b668e','#d0a34f','#465b74','#a85a66','#326a66'];
export const MAX_POP=32;
const pick=(arr,r)=>arr[Math.floor(r()*arr.length)];
const nearest=(c,places)=>[...places].sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
function randomGenerator(seed){let s=seed>>>0;return ()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}}
export function scoreActions(c,sim){
  const home=PLACES.find(p=>p.id===c.home);
  const work=PLACES.find(p=>p.id===c.work);
  return [
    {kind:'eat',label:'Eat',place:nearest(c,PLACES.filter(p=>p.kind==='food')),score:sim.food>0&&c.money>=sim.price?c.hunger*1.45: -1},
    {kind:'rest',label:'Rest',place:home,score:(100-c.energy)*1.25},
    {kind:'work',label:'Work',place:work,score:c.energy>22?Math.max(0,85-c.money)*1.25+22*c.ambition:-1},
    {kind:'social',label:'Socialize',place:nearest(c,PLACES.filter(p=>p.kind==='social')),score:(100-c.happiness)*c.sociability},
    {kind:'walk',label:'Take a walk',place:nearest(c,PLACES.filter(p=>p.kind==='social')),score:18}
  ].sort((a,b)=>b.score-a.score);
}
const tasks={eat:5,rest:9,work:10,social:7,walk:4};
export class Simulation{
  constructor(seed=2718,count=14){
    this.seed=seed;this.random=randomGenerator(seed);this.agents=[];this.time=0;this.food=180;this.price=10;this.events=[];this.totalMeals=0;this.totalEarned=0;this.socialMeetings=0;this.history=[];this.lastSample=-1;this.lastRestock=0;this.shortageUntil=0;
    for(let i=0;i<count;i++) this.addCitizen(false);
    this.log('The neighborhood is open.');
  }
  addCitizen(announce=true){
    const i=this.agents.length;if(i>=MAX_POP)return false;
    const r=this.random,home=pick(PLACES.filter(p=>p.kind==='home'),r),work=pick(PLACES.filter(p=>p.kind==='work'),r);
    const start=PLACES[(i*5)%PLACES.length],p=GRAPH.get(start.node);
    this.agents.push({id:i,name:names[i],dress:i%2===1,skin:['#dda780','#b88361','#8e5c42','#efc4a2'][i%4],hair:['#4a3329','#25272b','#79513b'][i%3],color:palettes[i%palettes.length],home:home.id,work:work.id,x:p.x,z:p.z,node:start.node,angle:0,energy:45+r()*50,hunger:22+r()*63,happiness:42+r()*50,money:25+Math.floor(r()*65),ambition:.8+r()*.65,sociability:.8+r()*.7,speed:2.6+r()*.65,action:null,route:[],routeIndex:0,timer:0,state:'Thinking',reason:'Evaluating needs',history:[],decisions:0,active:false,walking:false});
    if(announce)this.log(names[i]+' joined the neighborhood.');
    return true;
  }
  log(text){this.events.unshift({time:this.time,text});this.events=this.events.slice(0,50)}
  shortage(){this.food=Math.min(this.food,8);this.shortageUntil=this.time+70;this.price=18;this.log('Supply shortage: food is scarce and prices rose.')}
  restock(){this.food=Math.min(260,this.food+100);this.shortageUntil=0;this.price=10;this.log('A delivery replenished the market.')}
  grant(){for(const c of this.agents)c.money+=25;this.log('Every resident received a $25 support payment.')}
  get minutes(){return 8*60+this.time*2}
  get day(){return 1+Math.floor(this.minutes/1440)}
  get hour(){return (this.minutes/60)%24}
  get clock(){const m=Math.floor(this.minutes)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  decide(c){
    const scores=scoreActions(c,this),a=scores[0];c.action={kind:a.kind,label:a.label,place:a.place.id};c.scores=scores.map(({label,score})=>({label,score:Math.max(0,score)}));c.decisions++;c.route=findPath(c.node,a.place.node);c.routeIndex=1;c.timer=tasks[a.kind];c.active=false;
    c.reason={eat:'Hunger and affordable food',rest:'Low energy makes rest valuable',work:'Income and work motivation',social:'Happiness and social needs',walk:'No urgent unmet needs'}[a.kind];
    c.state='Going to '+a.place.name;
    c.history.unshift({time:this.time,text:a.label+' · '+a.place.name});c.history=c.history.slice(0,6);
    this.log(c.name+' chose '+a.label.toLowerCase()+' → '+a.place.name);
  }
  finish(c){
    const k=c.action.kind;
    if(k==='eat'){
      if(this.food>0&&c.money>=this.price){this.food--;c.money-=this.price;c.hunger=clamp(c.hunger-64);this.totalMeals++;this.log(c.name+' bought a meal.')}
      else this.log(c.name+' could not buy food.');
    }else if(k==='rest'){c.energy=clamp(c.energy+60)}
    else if(k==='work'){c.money+=32;c.energy=clamp(c.energy-15);this.totalEarned+=32}
    else if(k==='social'){
      const partner=this.agents.find(a=>a.id!==c.id&&a.active&&a.action?.kind==='social'&&a.action.place===c.action.place);
      c.happiness=clamp(c.happiness+(partner?55:25));
      if(partner){partner.happiness=clamp(partner.happiness+15);this.socialMeetings++;this.log(c.name+' talked with '+partner.name+'.')}
    }else c.happiness=clamp(c.happiness+12);
    c.action=null;c.active=false;c.walking=false;c.state='Thinking';
  }
  step(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.2);this.time+=dt;
    if(this.shortageUntil&&this.time>=this.shortageUntil){this.shortageUntil=0;this.price=10;this.log('Supply prices returned to normal.')}
    if(this.time-this.lastRestock>=35){this.lastRestock=this.time;if(!this.shortageUntil)this.food=Math.min(260,this.food+14)}
    for(const c of this.agents){
      c.hunger=clamp(c.hunger+dt*.37);c.energy=clamp(c.energy-dt*.24);c.happiness=clamp(c.happiness-dt*.20);c.walking=false;
      if(!c.action)this.decide(c);
      const next=c.route[c.routeIndex];
      if(next){
        const p=GRAPH.get(next),dx=p.x-c.x,dz=p.z-c.z,dist=Math.hypot(dx,dz),step=c.speed*dt;
        if(dist<=step){c.x=p.x;c.z=p.z;c.node=next;c.routeIndex++}
        else{c.x+=dx/dist*step;c.z+=dz/dist*step;c.angle=Math.atan2(dx,dz);c.walking=true}
      }else{
        c.active=true;c.state={eat:'Eating',rest:'Resting',work:'Working',social:'Socializing',walk:'Relaxing'}[c.action.kind];
        c.timer-=dt;if(c.timer<=0)this.finish(c);
      }
    }
    if(Math.floor(this.time/10)>this.lastSample){this.lastSample=Math.floor(this.time/10);this.history.push({time:this.time,happiness:this.average('happiness'),food:this.food});this.history=this.history.slice(-50)}
  }
  average(key){return this.agents.reduce((sum,c)=>sum+c[key],0)/Math.max(1,this.agents.length)}
  snapshot(){return JSON.parse(JSON.stringify({version:1,seed:this.seed,agents:this.agents,time:this.time,food:this.food,price:this.price,events:this.events,totalMeals:this.totalMeals,totalEarned:this.totalEarned,socialMeetings:this.socialMeetings,history:this.history,lastSample:this.lastSample,lastRestock:this.lastRestock,shortageUntil:this.shortageUntil}))}
  static restore(data){
    if(data?.version!==1||!Array.isArray(data.agents)||!data.agents.length||data.agents.length>MAX_POP||!Number.isFinite(data.time)||!Number.isFinite(data.food))throw Error('Invalid save');
    for(const a of data.agents)if(!GRAPH.has(a.node)||!Number.isFinite(a.x)||!Number.isFinite(a.z)||!Number.isFinite(a.hunger)||!PLACES.some(p=>p.id===a.home)||!PLACES.some(p=>p.id===a.work)||!Array.isArray(a.route)||a.route.some(n=>!GRAPH.has(n)))throw Error('Invalid resident');
    const sim=new Simulation(data.seed,0);
    Object.assign(sim,data);
    for(let i=0;i<sim.agents.length*12;i++)sim.random();
    return sim;
  }
}
