async function renderCivicSprites(){
  await TD('forum',144,Et);
  const stage=Sr,urls={};
  const camera=new ls(-1,1,1.55,-.45,.1,40);
  camera.position.set(.5+6,Math.sqrt(24),.5+6);camera.lookAt(.5,0,.5);
  stage.renderer.setSize(512,512,false);
  for(const role of ['forum','temple','well','market']){
    const tile={id:0,x:0,y:0,terrain:'grass',owner:'public',road:false,building:{type:role,progress:100,condition:100,level:1}};
    const map={width:1,height:1,tiles:[tile]},field=N5(map);
    field.fill(0);
    const model=A7({day:0,map},null,field,stage.geometries,stage.materialSet.materials,'high',stage.art);
    for(const item of model.group.children){
       if(item.name.startsWith('terrain/')||item.name==='box/earth')item.visible=false;
    }
    const scene=new ba();scene.add(model.group);
    stage.renderer.render(scene,camera);
    urls[role]=stage.canvas.toDataURL('image/webp',.95).split(',')[1];
    scene.remove(model.group);model.dispose();
  }
  return urls;
}
