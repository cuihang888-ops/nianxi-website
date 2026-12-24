export function openSegment(from,to,blocked) {
  const samples=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.16));
  for(let i=1;i<=samples;i++){
    const t=i/samples;
    if(blocked(from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t)) return false;
  }
  return true;
}

/**
 * A* over the whole 240x180 basin. Short routes keep the original fine grid
 * for gates and fences; long exploration routes use a coarser grid and only
 * explore a corridor toward the destination instead of flooding the map.
 */
export function routeThroughYard(from,to,bounds,blocked) {
  if(openSegment(from,to,blocked)) return [to];

  const travel=Math.hypot(to.x-from.x,to.z-from.z);
  const step=travel<=30?.4:travel<=75?.65:.9;
  const columns=Math.floor((bounds.maxX-bounds.minX)/step)+1;
  const rows=Math.floor((bounds.maxZ-bounds.minZ)/step)+1;
  const point=index=>({x:bounds.minX+(index%columns)*step,z:bounds.minZ+Math.floor(index/columns)*step});
  const toIndex=(column,row)=>row*columns+column;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const startColumn=clamp(Math.round((from.x-bounds.minX)/step),0,columns-1);
  const startRow=clamp(Math.round((from.z-bounds.minZ)/step),0,rows-1);
  const goalColumn=clamp(Math.round((to.x-bounds.minX)/step),0,columns-1);
  const goalRow=clamp(Math.round((to.z-bounds.minZ)/step),0,rows-1);

  const blockedCache=new Map();
  const isBlocked=index=>{
    if(!blockedCache.has(index)){
      const spot=point(index);
      blockedCache.set(index,blocked(spot.x,spot.z));
    }
    return blockedCache.get(index);
  };
  const nearestOpen=(column,row,anchor)=>{
    for(let radius=0;radius<=6;radius++){
      let best=null,bestDistance=Infinity;
      for(let r=Math.max(0,row-radius);r<=Math.min(rows-1,row+radius);r++){
        for(let c=Math.max(0,column-radius);c<=Math.min(columns-1,column+radius);c++){
          if(Math.max(Math.abs(c-column),Math.abs(r-row))!==radius)continue;
          const index=toIndex(c,r);
          if(isBlocked(index))continue;
          const spot=point(index);
          if(!openSegment(anchor,spot,blocked))continue;
          const distance=Math.hypot(spot.x-from.x,spot.z-from.z)+Math.hypot(spot.x-to.x,spot.z-to.z);
          if(distance<bestDistance){best=index;bestDistance=distance;}
        }
      }
      if(best!==null)return best;
    }
    return null;
  };
  const start=nearestOpen(startColumn,startRow,from);
  const goal=nearestOpen(goalColumn,goalRow,to);
  if(start===null||goal===null)return [];

  const total=columns*rows;
  const cameFrom=new Int32Array(total).fill(-2);
  const score=new Float64Array(total).fill(Infinity);
  const closed=new Uint8Array(total);
  const heuristic=index=>{
    const column=index%columns,row=Math.floor(index/columns);
    const dx=Math.abs(column-goalColumn),dz=Math.abs(row-goalRow);
    return step*(Math.max(dx,dz)+.41421356*Math.min(dx,dz));
  };
  const heap=[start];
  const priority=new Map([[start,heuristic(start)]]);
  const push=index=>{
    heap.push(index);
    let child=heap.length-1;
    while(child>0){
      const parent=Math.floor((child-1)/2);
      if(priority.get(heap[parent])<=priority.get(heap[child]))break;
      [heap[parent],heap[child]]=[heap[child],heap[parent]];
      child=parent;
    }
  };
  const pop=()=>{
    const first=heap[0],last=heap.pop();
    if(heap.length){
      heap[0]=last;
      let parent=0;
      for(;;){
        const left=parent*2+1,right=left+1;
        let smallest=parent;
        if(left<heap.length&&priority.get(heap[left])<priority.get(heap[smallest]))smallest=left;
        if(right<heap.length&&priority.get(heap[right])<priority.get(heap[smallest]))smallest=right;
        if(smallest===parent)break;
        [heap[parent],heap[smallest]]=[heap[smallest],heap[parent]];
        parent=smallest;
      }
    }
    return first;
  };

  score[start]=0;
  cameFrom[start]=-1;
  let expansions=0;
  while(heap.length&&expansions<110000){
    const current=pop();
    if(closed[current])continue;
    closed[current]=1;
    expansions++;
    if(current===goal)break;
    const column=current%columns,row=Math.floor(current/columns);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const c=column+dx,r=row+dz;
      if(c<0||c>=columns||r<0||r>=rows)continue;
      const index=toIndex(c,r);
      if(closed[index]||isBlocked(index))continue;
      if(dx&&dz&&(isBlocked(toIndex(column+dx,row))||isBlocked(toIndex(column,row+dz))))continue;
      if(!openSegment(point(current),point(index),blocked))continue;
      const nextScore=score[current]+step*Math.hypot(dx,dz);
      if(nextScore>=score[index])continue;
      score[index]=nextScore;
      cameFrom[index]=current;
      priority.set(index,nextScore+heuristic(index));
      push(index);
    }
  }
  if(cameFrom[goal]===-2)return [];

  const route=[];
  for(let node=goal;node>=0;node=cameFrom[node])route.push(point(node));
  route.reverse();
  if(openSegment(route.at(-1),to,blocked))route.push(to);

  const turns=[];
  let anchor=from;
  let cursor=0;
  while(cursor<route.length){
    let low=cursor,high=route.length-1,best=cursor;
    while(low<=high){
      const middle=Math.floor((low+high)/2);
      if(openSegment(anchor,route[middle],blocked)){
        best=middle;
        low=middle+1;
      }else high=middle-1;
    }
    anchor=route[best];
    turns.push(anchor);
    cursor=best+1;
  }
  return turns;
}
