const get = id => document.getElementById(id);
const themes = [...document.querySelectorAll('nav button')];
const controls = ['military','shortcuts','picker','person'].map(get);
function read(key) {
  try { return localStorage.getItem('zen.home.'+key); } catch { return null; }
}
function save(key,value) {
  try { localStorage.setItem('zen.home.'+key,value); } catch {}
}
let deadline = Number(read('deadline')) || 0;
const focusButton = get('focus');
focusButton.onclick = () => {
  deadline = deadline ? 0 : Date.now()+25*60000;
  save('deadline',deadline);
  refresh();
};
window.addEventListener('storage', e => {
  if(e.key==='zen.home.deadline') {
    deadline = Number(e.newValue)||0;
    refresh();
  }
});
function refresh() {
  const left = Math.ceil((deadline-Date.now())/1000);
  focusButton.querySelector('b').textContent = !deadline ? 'Focus' : left<=0 ? 'Done' :
    Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  focusButton.title = !deadline ? 'Start a 25-minute focus timer' : left<=0 ? 'Dismiss' : 'Stop focus timer';
  focusButton.setAttribute('aria-pressed',String(!!deadline));
  const now = new Date();
  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
  const time = (get('military').checked ? String(h).padStart(2,'0') : h%12 || 12) + ':' + String(m).padStart(2,'0');
  get('time').textContent = time;
  get('day').textContent = now.toLocaleDateString('en-US',{weekday:'long'})+'.';
  get('date').textContent = now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}) +
    (document.body.className==='sage' ? '   ·   '+time : '');
  const name = get('person').value.trim();
  get('greeting').textContent = 'Good '+(h<12?'morning':h<18?'afternoon':'evening')+(name?', '+name:'')+'.';
  get('links').hidden = !get('shortcuts').checked;
  document.querySelector('nav').hidden = !get('picker').checked;
  [h*30+m/2,m*6+s/10,s*6].forEach((angle,i)=>get('dial').children[i].style.rotate=angle+'deg');
}
function select(theme){
  document.body.className=theme.className;
  for(const button of themes) button.setAttribute('aria-pressed',button===theme);
  refresh();
}
for(const theme of themes) theme.onclick=()=>{
  save('theme',theme.textContent);
  if(location.hash) location.hash=theme.textContent;
  select(theme);
};
function loadTheme(){
  select(themes.find(b=>b.textContent===(location.hash.slice(1)||read('theme'))) || themes[0]);
}
window.onhashchange=loadTheme;
for(const control of controls){
  const field=control.type==='checkbox'?'checked':'value';
  const key='zen.home.'+control.id;
  try{
    const value=localStorage.getItem(key);
    if(value!==null) control[field]=JSON.parse(value);
  }catch{}
  control.oninput=()=>{
    refresh();
    try{localStorage.setItem(key,JSON.stringify(control[field]))}catch{}
  };
}
loadTheme();
setInterval(refresh,1000);
const search = document.querySelector('input[type=search]');
search.form.onsubmit=e=>{
  e.preventDefault();
  const q=search.value.trim();
  if(!q) return;
  if(/^(https?:\/\/|(?:[\w-]+\.)+[a-z]{2,}(?:[/:?#]|$)|localhost(:|\/|$))/i.test(q) && !/\s/.test(q)){
    try{
      const url=new URL(/^https?:/i.test(q)?q:'https://'+q);
      location.assign(url.href);
      return;
    }catch{}
  }
  location.assign('https://www.google.com/search?q='+encodeURIComponent(q));
};
document.onkeydown=e=>{
  if(e.key==='/' && e.target.tagName!=='INPUT'){
    e.preventDefault();
    search.focus();
  }
};
