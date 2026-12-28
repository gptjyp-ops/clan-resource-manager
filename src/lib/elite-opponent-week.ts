// Same cutoff as google/Code.gs manualWeek_: Monday 09:00 KST = Monday 00:00 UTC.
export const ELITE_WEEK_MS=7*24*60*60*1000;
export function eliteResourceWeekStart(now=Date.now()):number {
 const day=new Date(now);
 return Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),day.getUTCDate()-((day.getUTCDay()+6)%7));
}
// Snapshot week is the game matchup date (assigned to the Monday-start resource week).
// Keep this display guard even when the scheduled source cleanup deletes the old snapshot.
export function eliteOpponentWeekStart(week:string):number|null {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(week))return null;
 const timestamp=Date.parse(week+'T00:00:00.000Z');
 if(!Number.isFinite(timestamp)||new Date(timestamp).toISOString().slice(0,10)!==week)return null;
 return eliteResourceWeekStart(timestamp);
}
export function currentEliteOpponents<T extends {week:string}>(snapshots:readonly T[],now=Date.now()):T[]{
 const currentWeek=eliteResourceWeekStart(now);
 return snapshots.filter(snapshot=>eliteOpponentWeekStart(snapshot.week)===currentWeek);
}
