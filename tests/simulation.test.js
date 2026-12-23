import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAPH,PLACES,findPath} from '../src/world.js';
import {Simulation,scoreActions,MAX_POP} from '../src/simulation.js';

test('all destinations are connected by valid adjacent graph edges',()=>{
  for(const start of PLACES)for(const dest of PLACES){
    const path=findPath(start.node,dest.node);assert.equal(path[0],start.node);assert.equal(path.at(-1),dest.node);
    for(let i=1;i<path.length;i++)assert.ok(GRAPH.get(path[i-1]).edges.some(e=>e.id===path[i]));
  }
});
test('A* path has shortest cost compared with Dijkstra',()=>{
  for(const a of PLACES) for(const b of PLACES){
    const costs=new Map([[a.node,0]]), queue=new Set(GRAPH.keys());
    while(queue.size){let p=null,v=Infinity;for(const node of queue)if((costs.get(node)??Infinity)<v){p=node;v=costs.get(node)}
      if(p===null)break;queue.delete(p);for(const edge of GRAPH.get(p).edges)if(v+edge.cost<(costs.get(edge.id)??Infinity))costs.set(edge.id,v+edge.cost)}
    const path=findPath(a.node,b.node);const cost=path.slice(1).reduce((sum,v,i)=>sum+GRAPH.get(path[i]).edges.find(e=>e.id===v).cost,0);
    assert.equal(cost,costs.get(b.node));
  }
});
test('utility reacts to hunger, savings, energy and availability',()=>{
  const sim=new Simulation(1,1),c=sim.agents[0];
  Object.assign(c,{hunger:99,energy:90,money:100,happiness:90});assert.equal(scoreActions(c,sim)[0].kind,'eat');
  sim.food=0;assert.notEqual(scoreActions(c,sim)[0].kind,'eat');
  Object.assign(c,{hunger:5,energy:0,money:50,happiness:90});assert.equal(scoreActions(c,sim)[0].kind,'rest');
});
test('simulation remains finite, bounded and economically active over 600 seconds',()=>{
  const s=new Simulation(22,14);
  for(let i=0;i<6000;i++)s.step(.1);
  for(const a of s.agents){assert.ok(a.decisions>5);assert.ok(a.money>=0);for(const k of ['hunger','energy','happiness'])assert.ok(Number.isFinite(a[k])&&a[k]>=0&&a[k]<=100)}
  assert.ok(s.totalMeals>0);assert.ok(s.totalEarned>0);assert.ok(s.food>=0);
});
test('interventions, population limit, and save restoration work',()=>{
  const s=new Simulation(2,14);s.shortage();assert.ok(s.food<=8);assert.equal(s.price,18);s.restock();assert.ok(s.food>=100);assert.equal(s.price,10);
  const money=s.agents[0].money;s.grant();assert.equal(s.agents[0].money,money+25);
  while(s.addCitizen(false)){}assert.equal(s.agents.length,MAX_POP);assert.equal(s.addCitizen(),false);
  s.step(.1);const restored=Simulation.restore(s.snapshot());assert.equal(restored.agents.length,MAX_POP);assert.equal(restored.food,s.food);restored.step(.1);assert.ok(restored.time>s.time);
});
