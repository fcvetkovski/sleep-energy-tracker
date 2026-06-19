const tabs = document.querySelectorAll('.tab');
const views = document.querySelectorAll('.view');
const sleepInput = document.getElementById('sleepInput');
const energyInput = document.getElementById('energyInput');
const sleepLabel = document.getElementById('sleepLabel');
const energyLabel = document.getElementById('energyLabel');
const dateInput = document.getElementById('dateInput');
const bedInput = document.getElementById('bedInput');
const wakeInput = document.getElementById('wakeInput');
const calculateBtn = document.getElementById('calculateBtn');
const saveBtn = document.getElementById('saveBtn');
const clearBtn = document.getElementById('clearBtn');
const resultScore = document.getElementById('resultScore');
let entries = JSON.parse(localStorage.getItem('sleepEntries')) || [];
let currentScore = 0;
let scoreChart, habitChart;

dateInput.valueAsDate = new Date();

tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(t => t.classList.remove('active'));
  views.forEach(v => v.classList.remove('active-view'));
  tab.classList.add('active');
  document.getElementById(tab.dataset.view).classList.add('active-view');
  if (tab.dataset.view === 'charts') renderCharts();
  if (tab.dataset.view === 'badges') renderBadges();
}));

sleepInput.addEventListener('input', () => sleepLabel.textContent = sleepInput.value);
energyInput.addEventListener('input', () => energyLabel.textContent = energyInput.value);

function minutesFromTime(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function calculateScore(sleep, bedtime, wakeup, energy) {
  let sleepPoints = Math.min(40, Math.max(0, (sleep / 8) * 40));
  if (sleep > 9.5) sleepPoints -= 6;

  const bedMin = minutesFromTime(bedtime);
  const idealBed = 22 * 60 + 30;
  let bedDiff = Math.abs(bedMin - idealBed);
  if (bedDiff > 12 * 60) bedDiff = 24 * 60 - bedDiff;
  const bedtimePoints = Math.max(0, 20 - bedDiff / 18);

  const wakeMin = minutesFromTime(wakeup);
  const idealWake = 7 * 60;
  let wakeDiff = Math.abs(wakeMin - idealWake);
  if (wakeDiff > 12 * 60) wakeDiff = 24 * 60 - wakeDiff;
  const wakePoints = Math.max(0, 15 - wakeDiff / 20);

  const energyPoints = (energy / 10) * 25;
  return Math.round(Math.max(0, Math.min(100, sleepPoints + bedtimePoints + wakePoints + energyPoints)));
}

function grade(score) {
  if (score >= 85) return {text:'Excellent 🌟', cls:'excellent'};
  if (score >= 70) return {text:'Good 👍', cls:'good'};
  if (score >= 50) return {text:'Fair ⚠️', cls:'fair'};
  return {text:'Needs Work 💪', cls:'needs'};
}

function advice(entry) {
  if (!entry) return 'Log your first day to get a personalized recommendation.';
  const avg = averageSleep();
  if (avg < 7) return `AI совет: Спиеш во просек ${avg.toFixed(1)} часа. Обиди се да легнуваш 30 минути порано.`;
  if (entry.energy <= 4) return 'AI совет: Енергијата ти е ниска. Пробај кратка прошетка, помалку телефон пред спиење и редовно време на легнување.';
  if (minutesFromTime(entry.bedtime) > 23 * 60 + 30) return 'AI совет: Легнуваш доста доцна. Помести го bedtime за 20–30 минути порано оваа недела.';
  if (entry.score >= 85) return 'AI совет: Одличен sleep rhythm. Продолжи со истото време на легнување и будење.';
  return 'AI совет: Добар почеток. Фокусирај се на 8 часа сон и намалување на екраните пред спиење.';
}

function averageSleep(){
  if (!entries.length) return 0;
  return entries.reduce((sum,e)=>sum+Number(e.sleep),0)/entries.length;
}

calculateBtn.addEventListener('click', () => {
  currentScore = calculateScore(Number(sleepInput.value), bedInput.value, wakeInput.value, Number(energyInput.value));
  resultScore.textContent = currentScore;
});

saveBtn.addEventListener('click', () => {
  if (!currentScore) currentScore = calculateScore(Number(sleepInput.value), bedInput.value, wakeInput.value, Number(energyInput.value));
  const entry = {date:dateInput.value, sleep:Number(sleepInput.value), bedtime:bedInput.value, wakeup:wakeInput.value, energy:Number(energyInput.value), score:currentScore};
  entries = entries.filter(e => e.date !== entry.date);
  entries.push(entry);
  entries.sort((a,b)=>new Date(a.date)-new Date(b.date));
  localStorage.setItem('sleepEntries', JSON.stringify(entries));
  updateUI();
  alert('Entry saved!');
});

clearBtn.addEventListener('click', () => {
  if (confirm('Clear all entries?')) {
    entries = [];
    localStorage.removeItem('sleepEntries');
    updateUI();
  }
});

function streak(){
  let count = 0;
  [...entries].reverse().some(e => {
    if (e.score >= 70) { count++; return false; }
    return true;
  });
  return count;
}

function updateUI(){
  const last = entries[entries.length - 1];
  const score = last ? last.score : 0;
  document.getElementById('scoreValue').textContent = score;
  const g = last ? grade(score) : {text:'No entry yet'};
  document.getElementById('gradeText').textContent = g.text;
  document.getElementById('streakValue').textContent = streak();
  document.getElementById('adviceText').textContent = advice(last);
  document.getElementById('lastSleep').textContent = last ? `${last.sleep}h` : '-';
  document.getElementById('lastBedtime').textContent = last ? last.bedtime : '-';
  document.getElementById('lastWakeup').textContent = last ? last.wakeup : '-';
  document.getElementById('lastEnergy').textContent = last ? `${last.energy}/10` : '-';
  document.querySelector('.ring-progress').style.strokeDashoffset = 352 - (352 * score / 100);
  renderHistory();
}

function renderHistory(){
  const body = document.getElementById('historyBody');
  body.innerHTML = '';
  [...entries].reverse().forEach(e => {
    const g = grade(e.score);
    body.innerHTML += `<tr><td>${e.date}</td><td>${e.sleep}h</td><td>${e.bedtime}</td><td>${e.wakeup}</td><td>${e.energy}/10</td><td>${e.score}</td><td><span class="badge ${g.cls}">${g.text}</span></td></tr>`;
  });
}

function renderCharts(){
  const labels = entries.slice(-14).map(e => e.date.slice(5));
  const scores = entries.slice(-14).map(e => e.score);
  const sleep = entries.slice(-14).map(e => e.sleep);
  const energy = entries.slice(-14).map(e => e.energy);
  if (scoreChart) scoreChart.destroy();
  if (habitChart) habitChart.destroy();
  scoreChart = new Chart(document.getElementById('scoreChart'), {type:'line', data:{labels, datasets:[{label:'Sleep Score', data:scores, tension:.35}]}, options:{responsive:true, plugins:{legend:{display:true}}, scales:{y:{min:0,max:100}}}});
  habitChart = new Chart(document.getElementById('habitChart'), {type:'bar', data:{labels, datasets:[{label:'Sleep hours', data:sleep},{label:'Energy /10', data:energy}]}, options:{responsive:true}});
}

function renderBadges(){
  const badges = [
    {name:'First Night 🌙', desc:'Save your first sleep entry.', unlocked: entries.length >= 1},
    {name:'Sleep Streak 🔥', desc:'Reach 3 good sleep days in a row.', unlocked: streak() >= 3},
    {name:'Energy Booster ⚡', desc:'Log energy 8/10 or higher.', unlocked: entries.some(e => e.energy >= 8)},
    {name:'8 Hour Hero 🛌', desc:'Sleep 8 hours or more.', unlocked: entries.some(e => e.sleep >= 8)},
    {name:'Consistency Star ⭐', desc:'Save 7 total entries.', unlocked: entries.length >= 7},
    {name:'Excellent Sleeper 🏆', desc:'Get score 85 or higher.', unlocked: entries.some(e => e.score >= 85)}
  ];
  const list = document.getElementById('badgeList');
  list.innerHTML = badges.map(b => `<div class="achievement ${b.unlocked ? '' : 'locked'}"><strong>${b.name}</strong><p>${b.desc}</p><small>${b.unlocked ? 'Unlocked' : 'Locked'}</small></div>`).join('');
}

updateUI();
