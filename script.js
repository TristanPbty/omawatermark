(() => {
  const $ = id => document.getElementById(id);
  const themeSelect = $('theme-select');
  const wallpaperImg = document.querySelector('.wallpaper-img');
  const buttons = Array.from(document.querySelectorAll('.ws[data-page]'));
  const windowEl = $('window');
  const overview = $('overview');
  const titleText = $('window-title-text');
  const meta = $('window-meta');

  const I18N = {
    fr: {
      'theme.label':'thème','hero.kicker':'image + texte','hero.title':'Oma<span class="accent">watermark</span>.',
      'hero.lead':'Ajoute ton texte sur une image (filigrane) pour dissuader la réutilisation. Tout se fait dans ton navigateur.',
      'p.image':'Image','p.preview':'Aperçu','l.file':'Importer une image','l.text':'Texte du filigrane','l.size':'Taille','l.opacity':'Opacité','l.angle':'Angle','l.color':'Couleur','l.mode':'Mode','l.gap':'Espacement',
      'm.tile':'Répété (recommandé)','m.center':'Centre','m.corner':'Coin bas droite',
      'btn.dl':'Télécharger PNG','btn.reset':'Réinitialiser',
      'note':'Le filigrane décourage la réutilisation, mais ne peut pas empêcher totalement quelqu’un de copier une image (recadrage, retouche, etc.).',
      'disclaimer':'Omawatermark — traitement local, ton image ne quitte pas ton navigateur.'
    },
    en: {
      'theme.label':'theme','hero.kicker':'image + text','hero.title':'Oma<span class="accent">watermark</span>.',
      'hero.lead':'Add your text over an image (watermark) to discourage reuse. Everything happens in your browser.',
      'p.image':'Image','p.preview':'Preview','l.file':'Upload an image','l.text':'Watermark text','l.size':'Size','l.opacity':'Opacity','l.angle':'Angle','l.color':'Color','l.mode':'Mode','l.gap':'Spacing',
      'm.tile':'Tiled (recommended)','m.center':'Center','m.corner':'Bottom right corner',
      'btn.dl':'Download PNG','btn.reset':'Reset',
      'note':'A watermark discourages reuse, but it cannot fully prevent someone from copying an image (cropping, editing, etc.).',
      'disclaimer':'Omawatermark — local processing, your image never leaves your browser.'
    }
  };
  function detectLang(){ const p=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||'en']; for(const l of p){ if(String(l).toLowerCase().startsWith('fr')) return 'fr'; } return 'en'; }
  const lang = detectLang();
  const t = k => (I18N[lang]&&I18N[lang][k]) || I18N.en[k] || k;
  function applyI18n(){ document.documentElement.lang=lang; document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n)); document.querySelectorAll('[data-i18n-html]').forEach(el=>el.innerHTML=t(el.dataset.i18nHtml)); }

  function setActive(pageId,opts={}){
    const btn=buttons.find(b=>b.dataset.page===pageId); if(!btn) return; const isDesktop=pageId==='desktop';
    buttons.forEach(b=>{const a=b.dataset.page===pageId; b.classList.toggle('active',a); b.setAttribute('aria-current',a?'page':'false');});
    if(windowEl) windowEl.classList.toggle('hidden-window', isDesktop);
    if(overview) overview.hidden=!isDesktop;
    if(isDesktop){ document.title='Omawatermark — Sommaire'; if(overview&&!opts.silent){ overview.classList.remove('opening'); void overview.offsetWidth; overview.classList.add('opening'); } }
    else { titleText.textContent='watermark'; meta.textContent=`${btn.dataset.index} / ${buttons.length}`; document.title='Omawatermark — watermark'; if(!opts.silent){ windowEl.classList.remove('opening'); void windowEl.offsetWidth; windowEl.classList.add('opening'); } }
    history.replaceState(null,'',`#${pageId}`);
  }
  buttons.forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.page)));
  document.querySelectorAll('[data-goto]').forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.goto)));

  // watermark
  const canvas = $('canvas'); const ctx = canvas.getContext('2d');
  const imgfile=$('imgfile'), wmtext=$('wmtext'), size=$('size'), opacity=$('opacity'), angle=$('angle'), color=$('color'), mode=$('mode'), gap=$('gap');
  let img = null;

  function makePlaceholder(){
    const c=document.createElement('canvas'); c.width=1200; c.height=800; const g=c.getContext('2d');
    const grd=g.createLinearGradient(0,0,1200,800); grd.addColorStop(0,'#24283b'); grd.addColorStop(1,'#1a1b26'); g.fillStyle=grd; g.fillRect(0,0,1200,800);
    g.strokeStyle='rgba(122,162,247,0.18)'; g.lineWidth=2; for(let x=0;x<1200;x+=80){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,800); g.stroke(); }
    for(let y=0;y<800;y+=80){ g.beginPath(); g.moveTo(0,y); g.lineTo(1200,y); g.stroke(); }
    g.fillStyle='rgba(169,177,214,0.25)'; g.font='700 42px DM Sans, sans-serif'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText('Importe une image / Upload an image', 600, 400);
    const im=new Image(); im.onload=()=>{ img=im; render(); }; im.src=c.toDataURL('image/png');
  }

  function render(){
    if(!img) return;
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);

    const text = (wmtext.value || '').trim();
    if(!text) return;
    const fontSize = Math.max(10, Number(size.value)||36) * (canvas.width/1000);
    const alpha = Math.min(1, Math.max(0.05, (Number(opacity.value)||28)/100));
    const ang = (Number(angle.value)||0) * Math.PI/180;
    const pad = Math.max(20, Number(gap.value)||140) * (canvas.width/1000);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color.value || '#ffffff';
    ctx.font = `700 ${fontSize}px "DM Sans", sans-serif`;
    ctx.textBaseline = 'middle';

    if(mode.value === 'center'){
      ctx.translate(canvas.width/2, canvas.height/2);
      ctx.rotate(ang);
      ctx.textAlign='center';
      ctx.fillText(text, 0, 0);
    } else if(mode.value === 'corner'){
      ctx.textAlign='right';
      ctx.fillText(text, canvas.width - fontSize*0.8, canvas.height - fontSize*0.8);
    } else {
      // tiled
      ctx.translate(canvas.width/2, canvas.height/2);
      ctx.rotate(ang);
      ctx.textAlign='center';
      const diag = Math.sqrt(canvas.width*canvas.width + canvas.height*canvas.height);
      const stepY = fontSize + pad;
      const metrics = ctx.measureText(text);
      const stepX = Math.max(metrics.width + pad, pad*1.5);
      for(let y = -diag; y <= diag; y += stepY){
        const offset = ((Math.round(y/stepY) % 2) === 0) ? 0 : stepX/2;
        for(let x = -diag; x <= diag; x += stepX){
          ctx.fillText(text, x + offset, y);
        }
      }
    }
    ctx.restore();
  }

  imgfile.addEventListener('change', e=>{
    const f=e.target.files && e.target.files[0]; if(!f) return;
    const r=new FileReader();
    r.onload = () => { const im=new Image(); im.onload=()=>{ img=im; render(); }; im.src=r.result; };
    r.readAsDataURL(f);
  });
  [wmtext,size,opacity,angle,color,mode,gap].forEach(el=>el.addEventListener('input', render));

  $('download').addEventListener('click', ()=>{
    const a=document.createElement('a'); a.download='omawatermark.png'; a.href=canvas.toDataURL('image/png'); a.click();
  });
  $('reset').addEventListener('click', ()=>{ wmtext.value='@monnom • ne pas réutiliser'; size.value=36; opacity.value=28; angle.value=-25; color.value='#ffffff'; mode.value='tile'; gap.value=140; render(); });

  // theme
  const THEME_KEY='omarchy-site-theme';
  function hexToRgb2(hexv){const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hexv||''); if(!m) return null; return {r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)};}
  function rgba(hexv,a){const c=hexToRgb2(hexv); if(!c) return `rgba(0,0,0,${a})`; return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;}
  function applyTheme(theme){const root=document.documentElement; const isLight=theme.mode==='light'; root.style.setProperty('--bg',theme.bg); root.style.setProperty('--bg-dark',theme.bgDark); root.style.setProperty('--bg-darker',theme.bgDark); root.style.setProperty('--bg-lighter',theme.bgLighter); root.style.setProperty('--bg-selection',theme.selection); root.style.setProperty('--fg',theme.fg); root.style.setProperty('--fg-dark',theme.fgDark); root.style.setProperty('--fg-light',theme.fg); root.style.setProperty('--fg-bright',theme.fgBright); root.style.setProperty('--accent',theme.accent); root.style.setProperty('--accent-soft',rgba(theme.accent,0.14)); root.style.setProperty('--accent-glow',rgba(theme.accent,0.28)); root.style.setProperty('--green',theme.green); root.style.setProperty('--cyan',theme.cyan); root.style.setProperty('--magenta',theme.magenta); root.style.setProperty('--border',theme.border); root.style.setProperty('--border-active',theme.accent); root.style.setProperty('--muted',theme.border); root.style.setProperty('--yellow',theme.yellow||'#e0af68'); root.style.setProperty('--red',theme.red||'#f7768e'); document.body.style.background=theme.bgDark; if(theme.wallpaper&&wallpaperImg){wallpaperImg.src=theme.wallpaper;} const overlay=document.querySelector('.wallpaper-overlay'); if(overlay){overlay.style.background=isLight?`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bg,0.10)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bg,0.10)} 0%, ${rgba(theme.bgDark,0.30)} 100%)`:`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bgDark,0.08)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bgDark,0.08)} 0%, ${rgba(theme.bgDark,0.28)} 100%)`; if(wallpaperImg) wallpaperImg.style.filter=isLight?'saturate(0.85) brightness(0.95)':'saturate(0.9) brightness(0.88)';} if(themeSelect){themeSelect.style.background=rgba(theme.bgLighter,0.85); themeSelect.style.color=theme.fg; themeSelect.style.borderColor=theme.border;} try{localStorage.setItem(THEME_KEY,theme.id);}catch(_){} }
  async function initThemes(){ if(!themeSelect) return; let themes=Array.isArray(window.OMARCHY_THEMES)?window.OMARCHY_THEMES:[]; if(!themes.length){ try{ const res=await fetch('assets/themes.json'); themes=await res.json(); }catch(e){ return; } } themeSelect.innerHTML=''; themes.forEach(t=>{ const opt=document.createElement('option'); opt.value=t.id; opt.textContent=t.name; themeSelect.appendChild(opt); }); const params=new URLSearchParams(location.search); const paramTheme=params.get('theme'); const saved=(()=>{try{return localStorage.getItem(THEME_KEY);}catch(_){return null;}})(); const defaultId='tokyo-night'; const initialId=(paramTheme&&themes.find(t=>t.id===paramTheme)?paramTheme:null)||(themes.find(t=>t.id===saved)?saved:defaultId); themeSelect.value=initialId; const initialTheme=themes.find(t=>t.id===initialId)||themes[0]; if(initialTheme) applyTheme(initialTheme); themeSelect.addEventListener('change',()=>{ const t=themes.find(x=>x.id===themeSelect.value); if(t) applyTheme(t); }); }

  applyI18n();
  const initial=(location.hash||'#home').replace('#',''); setActive(['home','desktop'].includes(initial)?initial:'home',{silent:true});
  initThemes();
  makePlaceholder();
})();
