export function poolRadius(pool,t,level){
 const age=Math.min(18,Math.max(0,t-(pool.start??-2)))
 return Math.min(40,(pool.size||9)+Math.sqrt(pool.amount)*2)*(level===1?.65:1)*(.42+.58*(1-Math.exp(-age*2))+.014*age)
}
export function overPool(p,pools,t,level,clearance){
 return clearance<4&&pools.some(a=>!a.locked&&Math.hypot(a.x-p.x,a.z-p.z)<=poolRadius(a,t,level)*.8)
}
