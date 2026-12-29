// One deliberately slow inspection speed. Higher notches keep their old rates.
export const paces = [.5,1,2,5,10,20];
export const dayRate = (speed,seconds) => speed===1 ? 1/(paces.includes(seconds)?seconds:5) : speed*2;
export class FestivalDiary {
 seen = new Set();
 next = 0;
 admit(title,now){
  if(now<this.next || this.seen.has(title))return false;
  this.seen.add(title);this.next=now+45000;return true;
 }
}
