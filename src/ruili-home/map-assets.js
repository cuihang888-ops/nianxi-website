import Avatar from '../open-world/vendor/avatar.cjs';
import Houses from '../open-world/vendor/houses.cjs';
import {createHomeEnvironmentModel} from './layout.js';

export function createHomeMapAssets(createCanvas) {
  const house = createHomeEnvironmentModel().house;
  const avatar = Avatar.applyPreset('daiGirl');
  const villagers = ['daiBoy','jingpoMum','oldMan','kid','daiGirl','daiBoy'].map(Avatar.applyPreset);
  const avatarSize = 96;
  const avatarSprites = Avatar.createSpriteCache({size:avatarSize,max:40,createCanvas});
  let selectedStyle = house.styleId;

  function model(savedHome) {
    if (savedHome?.hut && Math.hypot(savedHome.x-house.x,savedHome.z-house.z)<9) return null;
    const {w,d} = Houses.STYLE_MAP[selectedStyle].footprint;
    return {x:house.x,z:house.z,width:w,depth:d,styleId:selectedStyle,seed:house.seed};
  }

  function playerBillboard({player,yaw,elapsed,walking,npc}) {
    const relative = player.heading-yaw;
    const lateral = Math.sin(relative), depth = Math.cos(relative);
    const dir = Math.abs(lateral)>.68 ? (lateral>0?'e':'w') : (depth>0?'s':'n');
    const frame = walking ? Math.floor(elapsed*10)%4 : 0;
    const sprite = avatarSprites.get(villagers[npc]??avatar,walking?'walk':'idle',frame,dir);
    return {...player,canvas:sprite.canvas,height:1.65*sprite.canvas.height/avatarSize,
      anchorX:sprite.ox/sprite.canvas.width,anchorY:sprite.oy/sprite.canvas.height};
  }

  return {
    model,playerBillboard,
    dispose() { avatarSprites.clear(); },
    setStyle(style) { if (Object.hasOwn(Houses.STYLE_MAP,style)) selectedStyle = style; },
  };
}
