(function(){
  var KEY='mc-tgen-theme';
  function apply(t){document.documentElement.setAttribute('data-theme',t);}
  function stored(){try{return localStorage.getItem(KEY);}catch(e){return null;}}
  function save(t){try{localStorage.setItem(KEY,t);}catch(e){}}
  function system(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';}
  apply(stored()||system());
  document.addEventListener('DOMContentLoaded',function(){
    var btn=document.getElementById('themeBtn');
    if(!btn)return;
    btn.onclick=function(){
      var cur=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';
      var next=cur==='dark'?'light':'dark';
      apply(next);
      save(next);
    };
  });
})();

const CC=[["0","#000000"],["1","#0000AA"],["2","#00AA00"],["3","#00AAAA"],["4","#AA0000"],["5","#AA00AA"],["6","#FFAA00"],["7","#AAAAAA"],["8","#555555"],["9","#5555FF"],["a","#55FF55"],["b","#55FFFF"],["c","#FF5555"],["d","#FF55FF"],["e","#FFFF55"],["f","#FFFFFF"]];

function toast(msg){
  const t=document.getElementById('toast');
  if(!t)return;
  t.textContent=msg;
  t.classList.add('on');
  clearTimeout(t._t);
  t._t=setTimeout(()=>t.classList.remove('on'),1400);
}

function buildColorGrid(){
  const g=document.getElementById('ccGrid');
  if(!g)return;
  CC.forEach(([c,hex])=>{
    const d=document.createElement('div');
    d.className='cc';
    d.style.background=hex;
    d.textContent='§'+c;
    d.title='§'+c+' '+hex+'（点击复制）';
    d.onclick=()=>{
      const code='§'+c;
      if(navigator.clipboard)navigator.clipboard.writeText(code);
      toast('已复制 '+code);
    };
    g.appendChild(d);
  });
}

function countUp(){
  document.querySelectorAll('[data-count]').forEach(el=>{
    const target=+el.dataset.count;
    let n=0;
    const step=Math.max(1,Math.ceil(target/24));
    const t=setInterval(()=>{
      n+=step;
      if(n>=target){n=target;clearInterval(t);}
      el.textContent=n;
    },40);
  });
}

function initNav(){
  const btn=document.getElementById('menuBtn');
  const links=document.getElementById('navLinks');
  if(btn&&links)btn.onclick=()=>links.classList.toggle('on');
  if(links)links.querySelectorAll('a').forEach(a=>a.onclick=()=>links.classList.remove('on'));
}

function initYear(){
  const y=document.getElementById('yr');
  if(y)y.textContent=new Date().getFullYear();
}

document.addEventListener('DOMContentLoaded',()=>{
  buildColorGrid();
  countUp();
  initNav();
  initYear();
});
