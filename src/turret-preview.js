// Side profiles and paths mirror the turret projectiles in ordnance.js.
const shots={
 laser:'<path stroke-width="5" d="M5 25H105"/><path stroke="white" d="M5 25H105"/><circle cx="94" cy="25" r="12"/>',
 gatling:Array.from({length:5},(_,j)=>'<path d="M'+(10+j%3*12)+' '+(9+j*8)+'h48" stroke-dasharray="7 4"/><path stroke-width="3" d="M'+(62+j%3*12)+' '+(9+j*8)+'h12"/>').join(''),
 pulse:'<path d="M7 16H56M16 34H65"/><path fill="currentColor" d="M49 16L72 12L93 16L72 20ZM58 34L81 30L102 34L81 38Z"/>',
 pierce:'<path d="M3 25H99M21 20H54M27 30H57"/><path fill="currentColor" d="M39 25L55 19L108 25L55 31Z"/>',
 burst:'<path d="M4 25H66M22 18H48M22 32H48"/><circle cx="73" cy="25" r="9" fill="currentColor"/><path d="M87 14L93 8M91 25H103M87 36L93 42"/>',
 arc:'<path d="M6 25L22 16L34 29L47 18L62 25M67 25L80 18L85 20L99 9M67 25L80 32L85 30L99 41"/><circle cx="63" cy="25" r="6" fill="currentColor"/><circle cx="99" cy="9" r="3"/><circle cx="99" cy="41" r="3"/>',
 frost:'<path d="M8 25H64M24 16L59 22M24 34L59 28"/><path fill="currentColor" d="M43 25L65 14L99 25L65 36ZM49 19L43 10L64 17ZM49 31L43 40L64 33Z"/>',
 breaker:'<path d="M4 25H62M15 19H46M15 31H46"/><path fill="currentColor" d="M53 17H81L95 25L81 33H53Z"/><path stroke="#152039" stroke-width="3" d="M62 17V33M73 17V33"/>',
 scatter:Array.from({length:5},(_,i)=>'<path opacity=".55" d="M7 25L'+(81-Math.abs(i-2)*9)+' '+(7+i*9)+'"/><circle fill="currentColor" cx="'+(81-Math.abs(i-2)*9)+'" cy="'+(7+i*9)+'" r="2.6"/>').join(''),
 rockets:'<path stroke-dasharray="4 4" d="M5 25Q34 1 65 12M5 25Q34 49 65 38"/><path fill="currentColor" d="M61 8L85 12L95 19L71 17L59 21L64 14ZM61 42L85 38L95 31L71 33L59 29L64 36Z"/>'
}
export function turretPreview(id,item){
 return '<svg aria-hidden="true" viewBox="0 0 112 50" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shots[id]+'</svg><div><b>'+item.name+'</b><small>Turret · '+item.speed+' m/s</small></div>'
}
