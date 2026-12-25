if(!Object.hasOwn)Object.hasOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
try{
  // Lazy initialization also catches failures when creating the first WebGL context.
  require('./scene.js');
}catch(error){
  console.error(error);
  wx.showModal({title:'安和里暂时未能运行',content:'瑞丽启动 · '+String(error.message||error).slice(0,120),showCancel:false});
}
