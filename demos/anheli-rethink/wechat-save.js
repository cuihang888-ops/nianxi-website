const resetKey='anheli-ruili-trial-reset-4675344-v1';
const previous=[
  'anheli-independent-yard-survival-v1',
  'anheli-ruili-exploration-v1',
  'anheli-villagers-v1',
  'anheli-independent-yard-survival-v1-city-v1',
];

// Only the explicitly requested personal preview can remove the previous yard.
// Wait until both the world and the UI have rendered before touching storage.
export function trialSave(api,resetPreview){
  const env=api.getAccountInfoSync?.().miniProgram?.envVersion;
  const reset=resetPreview&&['develop','trial'].includes(env)&&api.getStorageSync(resetKey)!=='done';
  let currentKey;
  function write(key,value){
    api.setStorageSync(key,value);
    if(api.getStorageSync(key)!==value)throw new Error('存档写入未完成');
  }
  return {
    load(key){
      currentKey=key;
      if(reset)return null;
      const raw=api.getStorageSync(key);
      return raw?JSON.parse(raw):null;
    },
    ready(state){
      if(!reset)return;
      if(!currentKey||state.coins!==10000||state.land||state.house)throw new Error('开局数据不正确');
      write(currentKey,JSON.stringify(state));
      for(const key of previous){
        if(!api.getStorageSync(key))continue;
        api.removeStorageSync(key);
        if(api.getStorageSync(key))throw new Error('旧试玩存档未清完');
      }
      write(resetKey,'done');
    },
    save(key,state){write(key,JSON.stringify(state));},
  };
}
