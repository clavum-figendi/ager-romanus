// A north-up plan at the same bearings as the parcels, illuminated from the upper left.
// The height grid has an extra row and column. Its values are the ones drawn under the town.
const land = {water:[37,83,96], field:[175,147,78], forest:[61,88,51], grass:[132,146,83], hill:[154,138,103]};
const roads=[220,191,141], roof=[178,85,47];
export function paintRelief(g, map, heights) {
  const {width:w,height:h,tiles}=map, {width,height}=g.canvas;
  const dx=width/w,dz=height/h, pixels=g.createImageData(width,height), data=pixels.data;
  if (heights?.length!==(w+1)*(h+1)) heights=null;
  const dry=(x,z)=>x>=0 && x<w && z>=0 && z<h && tiles[x+z*w].terrain!=='water';
  for (const t of tiles) {
    const {x,y:z,terrain}=t, i=x+z*(w+1), built=!!t.building, road=!!t.road, water=terrain==='water'&&!built&&!road;
    const rgb=road?roads:built?roof:land[terrain]??land.grass;
    const x0=Math.round(x*dx),x1=Math.round((x+1)*dx),z0=Math.round(z*dz),z1=Math.round((z+1)*dz);
    const a=heights?.[i]??0, b=heights?.[i+1]??0, c=heights?.[i+w+1]??0, d=heights?.[i+w+2]??0;
    const left=water&&dry(x-1,z), right=water&&dry(x+1,z), up=water&&dry(x,z-1), down=water&&dry(x,z+1);
    for (let v=z0;v<z1;v++) {
      const q=(v-z0+.5)/(z1-z0);
      for (let u=x0,at=4*(v*width+x0);u<x1;u++,at+=4) {
        const p=(u-x0+.5)/(x1-x0);
        const hash=Math.imul(u,1597334677)^Math.imul(v,3812015801);
        const seed=(Math.imul(hash^(hash>>>16),0x45d9f3b)>>>0)/4294967296;
        let tone=1, glint=0;
        if (water) {
          const edge=Math.min(left?p:2,right?1-p:2,up?q:2,down?1-q:2);
          tone=1.05+.045*seed+.045*Math.sin(v*1.9+x*.42);
          glint=edge<.21?94:Math.max(0,35*(1-edge));
        } else if (built || road) {
          tone=road?1+.05*seed:p+q<1?1.22:.82;
          if (!road && (u===x1-1 || v===z1-1)) tone=.52;
        } else {
          const slope=(b-a)*(1-q)+(d-c)*q+(c-a)*(1-p)+(d-b)*p;
          tone=1+Math.max(-.44,Math.min(.42,slope*1.9))+(seed-.5)*(terrain==='forest'?.55:.22);
          if (terrain==='field') tone*=.88+.16*((u+x)&1);
        }
        for (let j=0;j<3;j++) data[at+j]=rgb[j]*tone+glint;
        data[at+3]=255;
      }
    }
  }
  g.putImageData(pixels,0,0);
}
