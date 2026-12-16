export function foodSummary(world) {
 const total = world.cohorts.reduce((n,c)=>n+c.count,0);
 return total ? Math.round(world.cohorts.reduce((n,c)=>n+c.count*c.food,0)/total) : 0;
}
