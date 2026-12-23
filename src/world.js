export const XS = [-36,-29,-22,-18,-9,-5,5,9,18,22,29,36];
export const ZS = [-22,-5,5,22];
export const CROSS_X = new Set([-36,-18,-9,9,18,36]);
export const nodeId = (x,z) => `${x},${z}`;
export const PLACES = [
  {id:'cedar',name:'Cedar Apartments',kind:'home',x:-29,z:-12,color:'#ad644b',floors:3},
  {id:'birch',name:'Birch House',kind:'home',x:-22,z:-12,color:'#d4b783',floors:2},
  {id:'studio',name:'North Studio',kind:'work',x:-5,z:-12,color:'#6d9698',floors:3},
  {id:'grocery',name:'Corner Market',kind:'food',x:5,z:-12,color:'#d2a773',floors:2},
  {id:'cafe',name:'Maple Café',kind:'food',x:22,z:-12,color:'#b56c55',floors:2},
  {id:'maplepark',name:'Maple Park',kind:'social',x:29,z:-12,color:'#709c68',floors:0},
  {id:'willow',name:'Willow House',kind:'home',x:-29,z:12,color:'#8fae9d',floors:2},
  {id:'baker',name:'The Bakery',kind:'food',x:-22,z:12,color:'#c68e6c',floors:2},
  {id:'office',name:'Civic Works',kind:'work',x:-5,z:12,color:'#849bb1',floors:4},
  {id:'elm',name:'Elm Apartments',kind:'home',x:5,z:12,color:'#d8c6aa',floors:3},
  {id:'community',name:'Community Hub',kind:'social',x:22,z:12,color:'#94a77c',floors:2},
  {id:'southpark',name:'South Park',kind:'social',x:29,z:12,color:'#709c68',floors:0}
].map(p=>({...p,node:nodeId(p.x,p.z<0?-5:5)}));

export function buildGraph(){
  const graph = new Map();
  for(const x of XS) for(const z of ZS) graph.set(nodeId(x,z),{x,z,edges:[]});
  const link=(a,b,crossing=false)=>{
    const p=graph.get(a),q=graph.get(b),cost=Math.hypot(p.x-q.x,p.z-q.z);
    p.edges.push({id:b,cost,crossing});q.edges.push({id:a,cost,crossing});
  };
  for(const z of ZS) for(let i=1;i<XS.length;i++) link(nodeId(XS[i-1],z),nodeId(XS[i],z));
  for(const x of CROSS_X) for(let i=1;i<ZS.length;i++)
    link(nodeId(x,ZS[i-1]),nodeId(x,ZS[i]),ZS[i-1]===-5&&ZS[i]===5);
  return graph;
}
export const GRAPH=buildGraph();
export function findPath(start,goal,graph=GRAPH){
  if(!graph.has(start)||!graph.has(goal)) return [];
  const open=new Set([start]), came=new Map(), g=new Map([[start,0]]);
  const h=id=>{const a=graph.get(id),b=graph.get(goal);return Math.hypot(a.x-b.x,a.z-b.z)};
  while(open.size){
    let current=null,best=Infinity;
    for(const id of open){const score=g.get(id)+h(id);if(score<best){best=score;current=id}}
    if(current===goal){const result=[current];while(came.has(current)){current=came.get(current);result.unshift(current)}return result}
    open.delete(current);
    for(const e of graph.get(current).edges){
      const cost=g.get(current)+e.cost;
      if(cost<(g.get(e.id)??Infinity)){came.set(e.id,current);g.set(e.id,cost);open.add(e.id)}
    }
  }
  return [];
}
