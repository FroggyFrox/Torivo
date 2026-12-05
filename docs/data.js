export const profiles = {
  kart: {name:'Karting', track:'Tor Łódź', vehicle:'Gokart 9 KM', sensors:'IMU + pomiar toru', corner:'Zakręt 4', ideal:[15.02,18.05,14.70], laps:[[15.24,18.52,14.97],[15.18,18.46,14.76],[15.12,18.45,14.75]], advice:'W zakręcie 4 zapis wskazuje hamowanie około 5 m przed punktem wzorcowym. Porównaj przebieg hamowania z linią idealną i omów go z instruktorem.'},
  auto: {name:'Samochód', track:'Autodrom Wschód', vehicle:'Samochód torowy', sensors:'GNSS 10 Hz + OBD-II', corner:'Szykana', laps:[[30.60,32.53,30.02],[30.44,32.80,30.10],[30.55,32.10,29.88]], advice:'Na wyjściu z szykany otwarcie gazu wypada później niż na Twoim najlepszym przejeździe tego sektora. Porównaj zapis OBD-II i powtarzalność wyjścia.'},
  moto: {name:'Motocykl', track:'Tor Południowy', vehicle:'Motocykl szosowy', sensors:'IMU + GNSS 25 Hz', corner:'Zakręt 3', laps:[[25.06,29.11,28.57],[24.86,28.90,28.55],[25.04,28.45,28.39]], advice:'W zakręcie 3 złożenie jest większe, a prędkość niższa niż w Twoim najlepszym sektorze. Porównaj oba przejazdy po sesji z instruktorem. Celem jest powtarzalność własnego przejazdu.'},
  cross: {name:'Motocross', track:'Tor Piaskowy', vehicle:'Motocykl crossowy', sensors:'IMU + transponder toru', corner:'Sekcja fal', laps:[[37.65,43.42,35.58],[37.30,43.20,35.55],[37.52,42.40,35.20]], advice:'W sekcji fal strata czasu wynosi więcej niż w pozostałych sektorach. Porównuj przejazdy przy podobnej nawierzchni i obserwuj równość tempa na kolejnych okrążeniach.'}
};
export const sum = values => Math.round(values.reduce((a,b)=>a+b,0)*100)/100;
export function referenceFor(profile) {
  return profile.ideal || [0,1,2].map(sector=>Math.min(...profile.laps.map(lap=>lap[sector])));
}
export const pipeline = ['Telefon i pomiar toru','Bufor lokalny i API','Cloud Pub/Sub','Analiza Python i modele PyTorch','Wyniki analizy i Trener AI'];
