// Navigation convenience only; authentication is enforced independently.
export function registerBrandTap(previous,now){
 const within=previous.count>0&&now>=previous.started&&now-previous.started<=4000;
 const count=within?previous.count+1:1;
 if(count>=3)return {state:{count:0,started:0},open:true};
 return {state:{count,started:within?previous.started:now},open:false};
}
