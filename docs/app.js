import {profiles, referenceFor, sum, pipeline} from './data.js';
import {drawTrack, traceCoordinates} from './map.js';

const $ = id => document.getElementById(id);
const seconds = n => n.toFixed(2).replace('.', ',') + ' s';
const delta = n => (n > 0 ? '+' : '') + seconds(n);
let key = 'kart', lapIndex = 1, sector = 1, time = 0, frame = 0, view = 'start';
let period = 'week', flowTimer, tourTimer, simulationTimer, recording = false;
let context = {track: profiles.kart.track, vehicle: profiles.kart.vehicle, weather:'Suchy asfalt'};
const titles = {start:'Czas na Twój kolejny rekord.', sessions:'Każdy zakręt ma znaczenie.', coach:'Dwie wskazówki. Twój kolejny krok.', ranking:'Znajdź swoje miejsce na torze.', passport:'Wracaj na tor. Zbieraj opony.', settings:'Torivo po Twojemu.'};
let prefs = {ranking:false, objection:false, ratings:{}};
try {
  const stored = JSON.parse(localStorage.getItem('torivo.preferences.v1'));
  if(stored && typeof stored === 'object'){
    prefs = {ranking:stored.ranking===true, objection:stored.objection===true, ratings:stored.ratings && typeof stored.ratings==='object' ? stored.ratings : {}};
  }
} catch {}
function savePreferences(){
  try {localStorage.setItem('torivo.preferences.v1', JSON.stringify(prefs));}
  catch {toast('Przeglądarka blokuje zapis. Ustawienie działa do odświeżenia strony.');}
}
function toast(message){
  $('toast').textContent=message;
  clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>$('toast').textContent='',4500);
}
function profile(){return profiles[key];}
function reference(){return referenceFor(profile());}
function selected(){return profile().laps[lapIndex];}
function best(){return Math.min(...profile().laps.map(sum));}
function referenceName(){return key==='kart'?'Linia idealna toru':'Twoje najlepsze sektory';}
function draw(){
  drawTrack($('track'), profile(), reference(), selected(), time, sector);
  drawTrack($('home-map'), profile(), reference(), selected(), 0, sector, true);
}
function stopPlayback(){
  cancelAnimationFrame(frame);frame=0;$('play').textContent='Odtwórz';
}
function updateTime(){
  $('seek').value=time;$('clock').value=seconds(time);draw();
}
function play(){
  if(frame){stopPlayback();return;}
  if(time>=sum(selected()))time=0;
  let previous=performance.now();
  $('play').textContent='Wstrzymaj';
  function tick(now){
    time=Math.min(sum(selected()),time+(now-previous)*sum(selected())/12000);
    previous=now;updateTime();
    if(time>=sum(selected())){stopPlayback();return;}
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
function stopTour(){
  clearTimeout(tourTimer);tourTimer=0;$('tour').textContent='Prezentacja';
}
function show(next){
  stopPlayback();
  clearInterval(flowTimer);
  $('pipeline-play').disabled=false;
  view=next;
  document.querySelectorAll('.view').forEach(section=>{section.hidden=section.id!==view;});
  document.querySelectorAll('[data-view]').forEach(button=>{
    if(button.dataset.view===view)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  $('page-title').textContent=titles[next];
  $('eyebrow').textContent=next==='start'?'Każda sesja to krok do przodu':profile().name+' · '+context.track;
  draw();
}
function element(tag, text, className){
  const node=document.createElement(tag);node.textContent=text;
  if(className)node.className=className;
  return node;
}
function renderReport(){
  const p=profile(), ref=reference(), splits=selected();
  $('session-track').textContent=context.track;
  $('session-context').textContent=context.vehicle+' · '+context.weather+' · '+p.sensors;
  $('lap-badge').textContent='Okrążenie '+(lapIndex+1);
  $('lap-total').textContent=seconds(sum(splits));
  $('lap-gap').textContent=delta(sum(splits)-sum(ref))+' względem wzorca';
  $('reference-label').textContent=referenceName();
  $('reference-note').textContent=p.ideal?'Wzorzec kartingowy wyznaczony z danych toru (demo).':'Sektory z tej samej sesji. Ich suma to teoretyczne najlepsze okrążenie.';
  $('benchmark-explanation').textContent=key==='kart'
    ? 'W kartingu porównujemy przejazd z linią idealną danego toru. W demonstracji wzorzec ma czas '+seconds(sum(ref))+'.'
    : 'Wzorzec powstaje z Twojego najlepszego czasu każdego sektora w tej sesji. Teoretyczny czas wynosi '+seconds(sum(ref))+'.';
  $('laps').replaceChildren(...p.laps.map((lap,i)=>{
    const button=element('button','Okr. '+(i+1));
    button.setAttribute('aria-pressed',i===lapIndex);
    button.onclick=()=>{stopTour();stopPlayback();lapIndex=i;time=0;renderReport();};
    return button;
  }));
  $('sectors').replaceChildren(...splits.map((value,i)=>{
    const button=element('button','', 'sector');
    button.setAttribute('aria-pressed',sector===i);
    const name=element('span','Sektor '+(i+1));
    name.append(element('small',seconds(value)));
    button.append(name,element('b',delta(value-ref[i])));
    button.onclick=()=>{stopTour();stopPlayback();sector=i;time=sum(selected().slice(0,i));renderReport();};
    return button;
  }));
  $('benchmark-table').replaceChildren(...splits.map((value,i)=>{
    const row=document.createElement('tr');
    const source=key==='kart'?'Model toru': 'Okrążenie '+(p.laps.findIndex(lap=>lap[i]===ref[i])+1);
    [String(i+1),seconds(value),seconds(ref[i]),source].forEach(value=>row.append(element('td',value)));
    return row;
  }));
  $('corner-name').textContent=sector===1?p.corner:'Sektor '+(sector+1);
  $('corner-loss').textContent=delta(splits[sector]-ref[sector]);
  $('seek').max=sum(splits);updateTime();
}
function renderCoach(){
  const p=profile(), ref=reference();
  const gap=p.laps[1][1]-ref[1];
  $('coach-context').textContent=context.track+' · '+context.vehicle+' · '+context.weather+' · analiza okrążenia 2';
  const tips=[
    {title:p.corner+' · różnica '+delta(gap), text:p.advice},
    {title:'Powtarzalność sektora 2', text:'W tej sesji zakres czasów sektora 2 wynosi '+seconds(Math.max(...p.laps.map(l=>l[1]))-Math.min(...p.laps.map(l=>l[1])))+'. W kolejnej sesji porównaj kilka przejazdów w zbliżonych warunkach.'}
  ];
  $('advice-list').replaceChildren(...tips.map((tip,i)=>{
    const card=element('article','', 'card');
    card.append(element('h2',tip.title),element('p',tip.text));
    const buttons=element('div','', 'button-row');
    const state=element('div','', 'rating-state');
    const id=key+'-'+i;
    const choices=['Pomocna','Niepomocna'].map(label=>{
      const button=element('button',label);
      button.setAttribute('aria-pressed',prefs.ratings[id]===label);
      button.onclick=()=>{
        stopTour();prefs.ratings[id]=label;savePreferences();
        choices.forEach(b=>b.setAttribute('aria-pressed',b===button));
        state.textContent='Zapisano ocenę w tej przeglądarce.';
      };
      return button;
    });
    buttons.append(...choices);card.append(buttons,state);return card;
  }));
  $('answer').textContent='Wybierz pytanie dotyczące analizowanej sesji.';
}
function renderRanking(){
  $('ranking-track').textContent=context.track;
  const offset=period==='all'?.2:0;
  const entries=[['Kamil_R6',best()-.44-offset],['Jack_Track',best()-.20-offset],['Driver_PL',best()-.07-offset],...(prefs.ranking?[['Ty · Kierowca demo',best()]]:[]),['Moto_Ania',best()+.23]];
  $('ranking-body').replaceChildren(...entries.map(([name,total],i)=>{
    const row=document.createElement('tr');
    if(name.startsWith('Ty'))row.className='you';
    [String(i+1),name,seconds(total)].forEach(value=>row.append(element('td',value)));return row;
  }));
  $('ranking-note').textContent=prefs.ranking?'Widoczny wynik demonstracyjny dla tej dyscypliny i klasy pojazdu.':'Włącz publikację wyniku, aby zobaczyć swój pseudonim w rankingu demo.';
  document.querySelectorAll('[data-period]').forEach(b=>b.setAttribute('aria-pressed',period===b.dataset.period));
}
function render(){
  const p=profile();
  $('home-track').textContent=context.track;
  $('home-context').textContent=p.name+' · '+context.vehicle+' · '+context.weather;
  $('home-best').textContent=seconds(best());
  $('stat-best').textContent=seconds(best());
  $('stat-gap').textContent=delta(best()-sum(reference()));
  $('stat-reference').textContent=referenceName();
  $('home-tip').textContent=p.advice;
  const history=[best()+1.55,best()+1.10,best()+.76,best()];
  $('progress-chart').replaceChildren(...history.map((value,i)=>{
    const bar=element('div','');bar.style.height=(30+(value-best())*37)+'px';bar.append(element('small',seconds(value)));return bar;
  }));
  renderReport();renderCoach();renderRanking();
}
document.querySelector('.brand').onclick=event=>{event.preventDefault();stopTour();show('start');};
document.querySelectorAll('[data-view],[data-go]').forEach(button=>button.onclick=()=>{
  stopTour();show(button.dataset.view||button.dataset.go);
});
$('discipline').onchange=()=>{
  stopTour();stopPlayback();key=$('discipline').value;
  context={track:profile().track,vehicle:profile().vehicle,weather:'Suchy asfalt'};
  lapIndex=1;sector=1;time=0;render();show(view);
};
$('play').onclick=()=>{stopTour();play();};
$('seek').oninput=()=>{stopTour();stopPlayback();time=Number($('seek').value);updateTime();};
document.querySelectorAll('[data-question]').forEach(button=>button.onclick=()=>{
  stopTour();
  $('answer').textContent=button.dataset.question==='source'
    ? 'Przykładowa analiza porównuje sektor 2 okrążenia 2 ('+seconds(profile().laps[1][1])+') ze wzorcem ('+seconds(reference()[1])+'). '+referenceName()+'. Tekst trenera jest przygotowaną odpowiedzią demonstracyjną.'
    : 'Sprawdź zakres czasów sektora 2 w kilku kolejnych okrążeniach. Zachowaj porównywalny tor, pojazd i warunki. W moto i crossie punktem odniesienia pozostają Twoje najlepsze sektory z sesji.';
});
document.querySelectorAll('[data-period]').forEach(button=>button.onclick=()=>{period=button.dataset.period;renderRanking();});
$('ranking-consent').checked=prefs.ranking;
$('training-objection').checked=prefs.objection;
$('ranking-consent').onchange=()=>{prefs.ranking=$('ranking-consent').checked;savePreferences();renderRanking();};
$('training-objection').onchange=()=>{prefs.objection=$('training-objection').checked;savePreferences();$('settings-state').textContent='Preferencja zapisana lokalnie.';};
$('reset-local').onclick=()=>{
  prefs={ranking:false,objection:false,ratings:{}};
  savePreferences();$('ranking-consent').checked=false;$('training-objection').checked=false;
  renderCoach();renderRanking();$('settings-state').textContent='Preferencje demonstracji zostały wyczyszczone.';
};
$('stamps').replaceChildren(...Array.from({length:10},(_,i)=>element('span','◎','stamp'+(i<6?' filled':'')+(i===4?' gold':''))));
$('copy-code').onclick=async()=>{
  try {await navigator.clipboard.writeText($('referral-code').value);$('copy-state').textContent='Kod skopiowany.';}
  catch {$('referral-code').select();$('copy-state').textContent='Zaznaczono kod. Skopiuj go skrótem Ctrl+C lub ⌘C.';}
};
function download(name, text, type){
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function csv(all=false){
  const rows=[['data_kind','discipline','track','vehicle','conditions','lap','sector_1_s','sector_2_s','sector_3_s','total_s']];
  const keys=all?Object.keys(profiles):[key];
  keys.forEach(id=>{
    const p=profiles[id], c=id===key?context:{track:p.track,vehicle:p.vehicle,weather:'Suchy asfalt'};
    p.laps.forEach((splits,i)=>rows.push(['DEMO',p.name,c.track,c.vehicle,c.weather,i+1,...splits,sum(splits)]));
  });
  const quote=value=>'"'+String(value).replaceAll('"','""')+'"';
  download('torivo-sesje-demo.csv','\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
$('csv').onclick=()=>csv();
$('export-all').onclick=()=>csv(true);
$('gpx').onclick=()=>{
  const lapTime=sum(selected());
  const coords=traceCoordinates();
  const start=Date.UTC(2026,11,5,10,0);
  const points=[...coords,coords[0]].map((p,i)=>{
    const stamp=new Date(start+i/coords.length*lapTime*1000).toISOString();
    return '<trkpt lat="'+p.lat.toFixed(7)+'" lon="'+p.lon.toFixed(7)+'"><time>'+stamp+'</time></trkpt>';
  }).join('');
  download('torivo-slad-demo.gpx','<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Torivo demo" xmlns="http://www.topografix.com/GPX/1/1"><metadata><desc>Syntetyczny ślad demonstracyjny, bez powiązania z rzeczywistym torem.</desc></metadata><trk><name>Torivo DEMO</name><trkseg>'+points+'</trkseg></trk></gpx>','application/gpx+xml');
};
$('new-session').onclick=()=>{
  stopTour();$('track-input').value=context.track;$('vehicle-input').value=context.vehicle;
  $('weather-input').value=context.weather;$('session-dialog').showModal();
};
function resetRecording(){
  clearTimeout(simulationTimer);recording=false;$('record-button').textContent='Rozpocznij symulację';
  $('record-state').textContent='Symulacja odtwarza gotowy zestaw danych dla wybranej dyscypliny.';
}
function closeSession(){resetRecording();$('session-dialog').close();}
$('close-session').onclick=closeSession;
$('session-dialog').addEventListener('cancel',resetRecording);
$('session-form').onsubmit=event=>{
  event.preventDefault();
  if(!recording){
    const track=$('track-input').value.trim(), vehicle=$('vehicle-input').value.trim();
    if(!track || !vehicle){$('record-state').textContent='Podaj nazwę toru i pojazdu.';return;}
    recording=true;$('record-button').textContent='Zakończ i analizuj';
    $('record-state').textContent='Symulowane nagrywanie · dane są buforowane w telefonie.';
  } else {
    context={track:$('track-input').value.trim(),vehicle:$('vehicle-input').value.trim(),weather:$('weather-input').value};
    $('record-button').disabled=true;$('record-state').textContent='Przesyłanie do Cloud Pub/Sub i analiza danych…';
    simulationTimer=setTimeout(()=>{
      resetRecording();$('record-button').disabled=false;$('session-dialog').close();
      render();show('sessions');toast('Raport demonstracyjny jest gotowy.');
    },1600);
  }
};
$('session-dialog').addEventListener('close',()=>{$('record-button').disabled=false;});
$('pipeline').replaceChildren(...pipeline.map(label=>element('li',label)));
$('pipeline-play').onclick=()=>{
  stopTour();
  clearInterval(flowTimer);let current=0;const items=[...$('pipeline').children];
  $('pipeline-play').disabled=true;
  const step=()=>{
    items.forEach((item,i)=>{item.classList.toggle('active',i===current);item.classList.toggle('done',i<current);});
    if(current===items.length){clearInterval(flowTimer);$('pipeline-play').disabled=false;$('pipeline-state').textContent='Raport i wskazówki gotowe.';return;}
    $('pipeline-state').textContent=pipeline[current];current++;
  };
  step();flowTimer=setInterval(step,800);
};
$('tour').onclick=()=>{
  if(tourTimer){stopTour();stopPlayback();return;}
  show('start');$('tour').textContent='Zatrzymaj prezentację';
  const steps=[['sessions',12500],['coach',6000],['ranking',4000],['passport',4000]];
  function advance(){
    const next=steps.shift();
    if(!next){stopTour();return;}
    show(next[0]);if(next[0]==='sessions'){time=0;play();}
    tourTimer=setTimeout(advance,next[1]);
  }
  tourTimer=setTimeout(advance,3000);
};
new ResizeObserver(draw).observe($('track'));
new ResizeObserver(draw).observe($('home-map'));
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopTour();stopPlayback();}});
render();show('start');
