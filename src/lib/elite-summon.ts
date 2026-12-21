// Elite manual registration only. Each summon type has its own progression cap.
export const eliteSummonMax=(heroic:boolean)=>heroic?150:100;
export const eliteSummonWaiting=(level:string,heroic:boolean)=>/^\d+$/.test(level)&&Number(level)===eliteSummonMax(heroic);
