import { describe, it, expect } from 'vitest';
import { SHOT_TYPES, HOUSE, HACK, inHouse } from '../../game/src/config.js';
import { makeStone, launchStone, stepStones, scoreEnd, collideStones } from '../../game/src/physics.js';
import { planRivalShot, seededRandom } from '../../game/src/ai.js';
function settle(stones){let t=0;while(stepStones(stones,1/60,false,{x:0,y:0})&&t<30)t+=1/60;}
function preset(kind,existing=[]){
  const p=SHOT_TYPES.find(s=>s.id===kind);
  let target={x:HOUSE.x,y:HOUSE.y};
  if(kind==='guard')target={x:HOUSE.x-235,y:HOUSE.y};
  if(kind==='takeout'&&existing.length)target=existing[0];
  const st=makeStone(0,HACK.x,HACK.y);const stones=[...existing,st];
  launchStone(st,Math.atan2(target.y-HACK.y,target.x-HACK.x),p.power,0);settle(stones);
  return{st,stones};
}
describe('shot presets are distinct mechanisms',()=>{
  it('draw stops in the house',()=>{expect(inHouse(preset('draw').st)).toBe(true);});
  it('guard stops short of the house',()=>{const g=preset('guard').st;expect(inHouse(g)).toBe(false);expect(g.x).toBeLessThan(HOUSE.x-132);});
  it('takeout removes the shot stone and stays',()=>{
    const v=makeStone(1,HOUSE.x,HOUSE.y);const{st}=preset('takeout',[v]);
    expect(v.out).toBe(true);expect(inHouse(st)).toBe(true);});
  it('sweeping carries a stone farther',()=>{
    const dist=(sweep)=>{const st=makeStone(0,HACK.x,HACK.y);launchStone(st,0,332,0);
      let t=0;while(stepStones([st],1/60,sweep,{x:st.x+40,y:st.y})&&t<30)t+=1/60;return st.x;};
    expect(dist(true)).toBeGreaterThan(dist(false)+50);});
});
describe('physics edge cases',()=>{
  it('friction stops a slow stone',()=>{const st=makeStone(0,500,368);launchStone(st,0,20,0);settle([st]);expect(st.moving).toBe(false);});
  it('collision transfers momentum',()=>{
    const a=makeStone(0,900,368),b=makeStone(1,932,368);a.vx=200;a.moving=true;
    collideStones([a,b]);expect(b.vx).toBeGreaterThan(100);expect(a.vx).toBeLessThan(60);});
  it('stone past back line is out',()=>{const st=makeStone(0,1200,368);launchStone(st,0,400,0);settle([st]);expect(st.out).toBe(true);});
});
describe('scoring',()=>{
  const s=(team,x,y)=>makeStone(team,x,y);
  it('counts only stones before the best rival',()=>{
    expect(scoreEnd([s(0,HOUSE.x,HOUSE.y),s(0,HOUSE.x+30,HOUSE.y),s(1,HOUSE.x+80,HOUSE.y)])).toEqual({team:0,points:2});});
  it('rival single',()=>{expect(scoreEnd([s(1,HOUSE.x,HOUSE.y),s(0,HOUSE.x+40,HOUSE.y)])).toEqual({team:1,points:1});});
  it('blank end',()=>{expect(scoreEnd([s(0,500,368),s(1,600,368)])).toEqual({team:-1,points:0});});
  it('out stones never count',()=>{const o=s(0,HOUSE.x,HOUSE.y);o.out=true;
    expect(scoreEnd([o,s(1,HOUSE.x+20,HOUSE.y)])).toEqual({team:1,points:1});});
});
describe('AI + deterministic testing',()=>{
  it('seeded RNG replays identically',()=>{
    const a=seededRandom(42),b=seededRandom(42);
    expect([a(),a(),a()]).toEqual([b(),b(),b()]);});
  it('same seed, same rival plan',()=>{
    const state={stones:[],thrown:[0,0]};
    expect(planRivalShot(state,seededRandom(7))).toEqual(planRivalShot(state,seededRandom(7)));});
  it('full 4-end match completes with a final score',()=>{
    const rng=seededRandom(20270101);let score=[0,0],hammer=0;
    for(let end=0;end<4;end++){const stones=[];let turn=1-hammer;
      for(let i=0;i<12;i++){const st=makeStone(turn,HACK.x,HACK.y);stones.push(st);
        if(turn===1){const plan=planRivalShot({stones:stones.filter(x=>x!==st),thrown:[3,3]},rng);
          launchStone(st,plan.angle,plan.power,plan.curl);}
        else launchStone(st,0,332,-0.2);
        settle(stones);turn=1-turn;}
      const r=scoreEnd(stones);if(r.team>=0){score[r.team]+=r.points;hammer=1-r.team;}}
    expect(score[0]+score[1]).toBeGreaterThan(0);});
});
