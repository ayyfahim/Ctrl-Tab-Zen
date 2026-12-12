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

const links=get('links'), editor=get('editor'), address=get('siteURL'), titleField=get('siteName');
const defaults=Array.from(links.children,a=>({name:a.textContent,url:a.href}));
const icons=new Map(Array.from(links.children,a=>[a.hostname,a.querySelector('img').src]));
icons.set('facebook.com','facebook.svg');
icons.set('twitter.com','x.svg');
icons.set('x.com','x.svg');
const add=document.createElement('button');
add.id='addSite';
add.title='Add shortcut';
add.setAttribute('aria-label',add.title);
add.textContent='+';
focusButton.before(add);
let sites, editing, dragging;
function siteURL(value){
  const raw=value.trim();
  if(!raw || /\s/.test(raw) || /^(?!https?:)[a-z][\w+.-]*:(?!\d)/i.test(raw)) throw Error();
  const u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
  if(!['http:','https:'].includes(u.protocol) || u.username || u.password) throw Error();
  return u;
}
function editSite(index){
  editing=index;
  get('editTitle').textContent=index<0?'Add shortcut':'Edit shortcut';
  get('removeSite').hidden=index<0;
  address.value=sites[index]?.url||'';
  address.setCustomValidity('');
  titleField.value=sites[index]?.name||'';
  editor.showModal();
  address.select();
}
function commit(next){
  try{localStorage.setItem('zen.home.sites',JSON.stringify(next))}
  catch{alert('Allow local storage to save shortcuts.');return}
  sites=next;
  editor.close();
  renderSites();
}
function renderSites(){
  links.replaceChildren();
  sites.forEach(({url,name},i)=>{
    const u=new URL(url), a=document.createElement('a');
    a.href=url;
    a.title=name+' · Right-click to edit';
    const tile=document.createElement('span'), img=new Image();
    img.alt='';
    img.draggable=false;
    img.referrerPolicy='no-referrer';
    const local=icons.get(u.hostname.replace(/^(www|m|mobile)\./,''));
    tile.textContent=name[0].toUpperCase();
    img.onload=()=>tile.replaceChildren(img);
    if(local) img.src=local;
    else {
      // Never hold up browser startup waiting for a custom site's server.
      const loadIcon=()=>{
        if(tile.isConnected) img.src=new URL('/favicon.ico',u.origin).href;
      };
      if(document.readyState==='complete') loadAfterRender();
      else window.addEventListener('load',loadAfterRender,{once:true});
      function loadAfterRender(){setTimeout(loadIcon,0)}
    }
    const label=document.createElement('div');
    label.textContent=name;
    a.append(tile,label);
    a.oncontextmenu=e=>{e.preventDefault();editSite(i)};
    a.onkeydown=e=>{if(e.key==='F2'){e.preventDefault();editSite(i)}};
    a.ondragstart=e=>{dragging=i;e.dataTransfer.effectAllowed='move'};
    a.ondragover=e=>{
      if(dragging==null)return;
      e.preventDefault();
      a.classList.add('target');
    };
    a.ondragleave=()=>a.classList.remove('target');
    a.ondragend=()=>{dragging=null;links.querySelectorAll('.target').forEach(el=>el.classList.remove('target'))};
    a.ondrop=e=>{
      e.preventDefault();
      if(dragging==null)return;
      const next=sites.slice();
      next.splice(i,0,next.splice(dragging,1)[0]);
      dragging=null;
      commit(next);
    };
    links.append(a);
  });
}
function loadSites(){
  try{
    sites=JSON.parse(read('sites')).map(({url,name})=>({url:siteURL(url).href,name:name.trim()||siteURL(url).hostname}));
  }catch{sites=defaults}
  renderSites();
}
add.onclick=()=>editSite(-1);
address.oninput=()=>address.setCustomValidity('');
get('cancelSite').onclick=()=>editor.close();
get('removeSite').onclick=()=>commit(sites.filter((_,i)=>i!==editing));
get('shortcutForm').onsubmit=e=>{
  e.preventDefault();
  let u;
  try{u=siteURL(address.value)}catch{
    address.setCustomValidity('Enter a website address such as example.com.');
    address.reportValidity();
    return;
  }
  const next=sites.slice();
  next[editing<0?sites.length:editing]={url:u.href,name:titleField.value.trim()||u.hostname.replace(/^www\./,'')};
  if(!get('shortcuts').checked)get('shortcuts').click();
  commit(next);
};
window.addEventListener('storage',e=>{
  if(e.key==='zen.home.sites'){editor.close();loadSites()}
});
loadSites();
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
