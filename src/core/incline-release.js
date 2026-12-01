/** A 10 m inclined track, released from a selectable position with zero initial speed.
 * Acceleration and contact forces come exclusively from createInclinedPlane's physics.
 * Time stops at the end-stop (a perfectly inelastic collision with the ramp stop).
 * The run shows the impact (v = √(2as) at t_impact) and then 0.8 s of rest on the stop: v = 0, a = 0, ΣF = 0.
 * At rest the split F_msn + Q = P·sinθ is statically indeterminate (F_msn ≤ μN); the view draws the case
 * F_msn = μN, i.e. the smallest stop reaction, and says so.
 */
export const TRACK_LENGTH = 10;
export function createInclineRelease(model, initialPosition = 0) {
  if (!model || !Number.isFinite(model.acceleration) || model.acceleration < 0) throw new RangeError('Mô hình gia tốc không hợp lệ.');
  if (!Number.isFinite(initialPosition) || initialPosition < 0 || initialPosition > TRACK_LENGTH) throw new RangeError('Vị trí thả xe phải thuộc chiều dài máng.');
  const available=TRACK_LENGTH-initialPosition;
  const a=model.acceleration;
  const impact=a>0 && available>0 ? Math.sqrt(2*available/a) : Infinity;
  const duration=impact<=16 ? impact+.8 : a>0 && available>0 ? 16 : 3.5;
  const at=time=>{
    if(!Number.isFinite(time))throw new RangeError('Thời gian phải hữu hạn.');
    const t=Math.max(0,Math.min(duration,time));
    const distance=Math.min(available,.5*a*t*t);
    const position=initialPosition+distance;
    const atEnd=available<=0 || t>impact; // at t_impact itself the block still has its impact speed
    const moving=a>0&&!atEnd;
    // Contact forces along the slope (N, positive up the slope) for the state the block is actually in.
    const friction=model.friction; // μN while sliding or held at the stop, P·sinθ when static friction alone holds it
    const stopForce=atEnd?Math.max(0,model.gravityComponent-friction):0;
    return {t,time:t,velocity:moving?a*t:0,distance,position,acceleration:moving?a:0,atEnd,
      friction,frictionKind:moving?'kinetic':'static',stopForce,netForce:moving?model.netForce:0};
  };
  return {initialPosition,duration,at,sample:(count=140)=>{
    if(!Number.isInteger(count)||count<2||count>1000)throw new RangeError('Số mẫu không hợp lệ.');
    return Array.from({length:count+1},(_,i)=>at(duration*i/count));
  }};
}
