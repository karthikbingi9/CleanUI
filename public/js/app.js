import { calculate, simulate, aggregate } from './attendance.js';
const $ = id => document.getElementById(id);
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('cleanui.' + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('cleanui.' + key, JSON.stringify(value)); }
  catch { $('storageNotice').hidden = false; }
}
const system = matchMedia('(prefers-color-scheme: dark)');
let preference = read('theme', null);
function applyTheme() {
  const theme = preference || (system.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  $('theme').firstElementChild.src = '/assets/' + (theme === 'dark' ? 'sun' : 'moon') + '.svg';
  $('theme').ariaLabel = 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode';
}
applyTheme();
system.onchange = applyTheme;
$('theme').onclick = () => {
  preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  save('theme', preference);
  applyTheme();
};
const inputs = read('calculator', { conducted: 0, attended: 0, target: 75 });
const fields = [['conducted','Classes conducted'], ['attended','Classes attended'], ['target','Required target (%)']];
for (const [key, label] of fields) {
  const row = document.createElement('div');
  row.className = 'field';
  row.innerHTML = '<label></label><div class="step"><button>−</button><input type="number"><button>+</button></div>';
  const input = row.querySelector('input');
  input.id = key;
  input.min = key === 'target' ? '0.01' : '0';
  input.max = key === 'target' ? '100' : '1000000000';
  input.step = key === 'target' ? '0.01' : '1';
  input.value = inputs[key];
  const caption = row.querySelector('label');
  caption.htmlFor = key;
  caption.textContent = label;
  row.querySelectorAll('button').forEach((button, index) => {
    button.ariaLabel = (index ? 'Increase ' : 'Decrease ') + label;
    button.onclick = () => {
      input.value = Math.min(+input.max, Math.max(+input.min, (input.valueAsNumber || 0) + (index ? 1 : -1)));
      update();
    };
  });
  input.oninput = update;
  $('fields').append(row);
}
const values = () => Object.fromEntries(fields.map(([key]) => [key, $(key).valueAsNumber]));
const pct = n => n == null ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: 2 }) + '%';
const status = result => result.eligible === null ? 'No classes yet' : result.eligible ? 'On target' : 'Below target';
let subjects = read('subjects', []);
let editing = null;
let previous = null, frame;
function drawPercent(value) {
  cancelAnimationFrame(frame);
  const start = previous, time = performance.now();
  function draw(now) {
    const progress = Math.min(1, (now - time) / 320);
    previous = start == null || value == null || matchMedia('(prefers-reduced-motion: reduce)').matches ? value : start + (value - start) * progress;
    $('percent').textContent = pct(previous);
    if (previous !== value && progress < 1) frame = requestAnimationFrame(draw);
  }
  draw(time);
}
function update() {
  const v = values();
  let r;
  try { r = calculate(v); save('calculator', v); $('error').textContent = ''; }
  catch (err) { $('error').textContent = err.message; }
  drawPercent(r?.percent);
  $('arc').style.strokeDashoffset = 100 - (r?.percent || 0);
  $('status').textContent = r ? status(r) : 'Check class details';
  for (const [id,key] of [['nTotal','conducted'],['nAttend','attended'],['nMiss','missed']]) $(id).textContent = r?.[key] ?? '—';
  $('insight').textContent = !r ? 'Correct the highlighted message to see your insight.' : !r.conducted ? 'Enter your class counts to see your attendance.' : !r.eligible ? (r.needed === null ? 'A past absence puts 100% out of reach.' : 'Attend ' + r.needed + ' consecutive classes to reach ' + pct(r.target) + '.') : r.safeMisses ? 'You can safely miss ' + r.safeMisses + ' consecutive classes.' : 'Attend your next class to stay on target.';
  $('margin').textContent = r?.margin == null ? '' : Math.abs(r.margin).toFixed(2) + ' percentage points ' + (r.margin < 0 ? 'below' : r.margin > 0 ? 'above' : 'from') + ' your target.';
  showForecast();
  showSubjects();
}
function showForecast() {
  const futureAttended = +$('futureAttended').value, futureMissed = +$('futureMissed').value;
  $('attendOut').value = futureAttended;
  $('missOut').value = futureMissed;
  try {
    const base = calculate(values());
    const r = simulate({ ...base, futureAttended, futureMissed });
    $('baseline').textContent = 'Starting from ' + base.attended + ' of ' + base.conducted + ' classes.';
    $('forecast').textContent = pct(r.percent);
    $('prediction').textContent = status(r) + ' · ' + r.attended + ' of ' + r.conducted + ' classes attended';
  } catch (err) { $('baseline').textContent = err.message; $('forecast').textContent = '—'; $('prediction').textContent = ''; }
}
$('futureAttended').oninput = $('futureMissed').oninput = showForecast;
$('reset').onclick = () => { $('futureAttended').value = $('futureMissed').value = 0; showForecast(); };
function endEdit() {
  editing = null;
  $('subjectForm').reset();
  $('formTitle').textContent = $('saveSubject').textContent = 'Add subject';
  $('cancel').hidden = true;
  $('subError').textContent = '';
}
$('cancel').onclick = endEdit;
function showSubjects() {
  $('records').replaceChildren();
  try {
    const target = $('target').valueAsNumber;
    const all = aggregate(subjects, target);
    $('overall').textContent = subjects.length ? 'Overall ' + pct(all.percent) + ' · ' + all.attended + ' of ' + all.conducted + ' classes' : 'Your subjects will appear here.';
    subjects.forEach((subject,index) => {
      const r = calculate({ ...subject, target });
      const detail = document.createElement('details');
      detail.innerHTML = '<summary></summary><p></p><button>Edit</button> <button>Delete</button>';
      detail.querySelector('summary').textContent = subject.name + ' · ' + pct(r.percent) + ' · ' + status(r);
      detail.querySelector('p').textContent = r.attended + ' attended · ' + r.missed + ' missed · ' + r.conducted + ' conducted';
      const [edit, remove] = detail.querySelectorAll('button');
      edit.onclick = () => {
        editing = index;
        $('subjectName').value = subject.name;
        $('subTotal').value = r.conducted;
        $('subAttend').value = r.attended;
        $('formTitle').textContent = 'Edit subject';
        $('saveSubject').textContent = 'Save changes';
        $('cancel').hidden = false;
        $('subjectName').focus();
      };
      remove.onclick = () => { subjects.splice(index,1); save('subjects', subjects); endEdit(); showSubjects(); };
      $('records').append(detail);
    });
  } catch (err) { $('overall').textContent = err.message; }
}
$('subjectForm').onsubmit = event => {
  event.preventDefault();
  try {
    const name = $('subjectName').value.trim();
    if (!name) throw Error('Enter a subject name.');
    const subject = { name, conducted: $('subTotal').valueAsNumber, attended: $('subAttend').valueAsNumber };
    const next = [...subjects];
    next[editing ?? subjects.length] = subject;
    aggregate(next, $('target').valueAsNumber);
    subjects = next;
    save('subjects', subjects); endEdit(); showSubjects();
  } catch (err) { $('subError').textContent = err.message; }
};
const pages = {calculator:['Attendance calculator','Track your classes and see where you stand.'],subjects:['Your subjects','Manage attendance for each course.'],simulator:['Attendance simulator','Explore how future classes affect your attendance.']};
function navigate() {
  const key = location.hash.slice(1);
  const page = Object.hasOwn(pages,key) ? key : 'calculator';
  [$('title').textContent, $('intro').textContent] = pages[page];
  document.querySelectorAll('[data-page]').forEach(button => {
    const selected = button.dataset.page === page;
    $(button.dataset.page).hidden = !selected;
    button.setAttribute('aria-current', selected ? 'page' : 'false');
    button.onclick = () => { location.hash = button.dataset.page; };
  });
}
window.onhashchange = navigate;
update(); navigate();
