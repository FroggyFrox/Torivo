const points = [[.22,.72],[.13,.65],[.105,.48],[.15,.28],[.29,.21],[.39,.40],[.49,.43],[.57,.22],[.69,.16],[.83,.24],[.89,.38],[.81,.49],[.68,.46],[.63,.65],[.72,.80],[.61,.87],[.48,.76],[.36,.74]];
const samples = [];
for(let i=0;i<points.length;i++){
  const p = [-1,0,1,2].map(n=>points[(i+n+points.length)%points.length]);
  for(let j=0;j<20;j++){
    const t=j/20;
    samples.push([0,1].map(k=>{
      const [a,b,c,d]=p.map(pt=>pt[k]);
      return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    }));
  }
}

export function drawTrack(canvas, profile, reference, lap, time, sector, compact = false) {
  const ctx=canvas.getContext('2d');
  const {width:w,height:h}=canvas.getBoundingClientRect();
  if(!w || !h)return;
  const scale=window.devicePixelRatio || 1;
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
  function stroke(coordinates,color,width,closed=false){
    ctx.beginPath();
    coordinates.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if(closed)ctx.closePath();
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
  }
  if(!compact){
    for(let x=0;x<w;x+=28)stroke([[x,0],[x,h]],'#26354a',.6);
    for(let y=0;y<h;y+=28)stroke([[0,y],[w,y]],'#26354a',.6);
  }
  const road=samples.map(([x,y])=>[x*w,y*h]);
  const driver=road.map(([x,y],i)=>[x+Math.sin(i*.038)*3,y+3]);
  stroke(road,'#4d5b70',compact?14:22,true);stroke(road,'#1c2a40',compact?11:18,true);
  const edge=[0,112,250,360];
  if(!compact)stroke(road.slice(edge[sector],edge[sector+1]+1).concat(sector===2?[road[0]]:[]),'#623043',16);
  stroke(road,'#e4edf9',2,true);stroke(driver,'#f34b62',2,true);
  if(compact)return;
  ctx.font='600 12px system-ui';ctx.fillStyle='#b9c9df';ctx.fillText('START',w*.21,h*.72+27);
  ctx.fillStyle='#ff91a1';ctx.fillText(profile.corner.toUpperCase(),w*.59,h*.105);
  function position(splits){
    let elapsed=time;
    const total=splits.reduce((sum,n)=>sum+n,0);
    if(elapsed>=total)return 0;
    for(let i=0;i<3;i++){
      if(elapsed<splits[i])return Math.min(359,Math.floor(edge[i]+(edge[i+1]-edge[i])*elapsed/splits[i]));
      elapsed-=splits[i];
    }
    return 0;
  }
  for(const [path,index,col] of [[road,position(reference),'#e4edf9'],[driver,position(lap),'#f34b62']]){
    const [x,y]=path[index];ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#121a29';ctx.lineWidth=2;ctx.stroke();
  }
}
export function traceCoordinates() {
  return samples.map(([x,y])=>({lat:51.70+y*.002,lon:19.40+x*.003}));
}
