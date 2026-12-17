// Snapshots keep only row IDs and fingerprints, never answers or drawings.
// A restart, a new user or a bank update always falls back to a full history.
export function historyEncoder(hash,limit=12){
  const cache=new Map()
  return function encode(state,previousTag){
    const scope=state.bankTag
    const hashes=new Map(state.history.map(i=>[i.id,hash(JSON.stringify(i))]))
    const tag=hash(JSON.stringify([scope,...hashes]))
    const previous=cache.get(previousTag)
    state.historyTag=tag
    if(previous?.scope===scope){
      const changed=state.history.filter(i=>hashes.get(i.id)!==previous.hashes.get(i.id))
      const patch={changed}
      const before=[...previous.hashes.keys()],after=[...hashes.keys()]
      if(before.length!==after.length||after.some((id,i)=>before[i]!==id))patch.order=after
      state.historyPatch=patch
      delete state.history
    }
    cache.delete(tag)
    cache.set(tag,{scope,hashes})
    if(cache.size>limit)cache.delete(cache.keys().next().value)
  }
}
export function applyHistory(previous,{changed,order}){
  if(!changed.length&&!order)return previous
  const updates=new Map(changed.map(i=>[i.id,i]))
  if(!order)return previous.map(i=>updates.get(i.id)??i)
  const old=new Map(previous.map(i=>[i.id,i]))
  return order.map(id=>updates.get(id)??old.get(id))
}
