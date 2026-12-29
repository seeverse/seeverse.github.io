// The page only posts the explicitly confirmed URL to this origin. It never
// follows a redirect or displays the remote document as live HTML.
import {articleAddress,extractArticle} from './article-body.mjs?v=7f06f8317b8e76ae';
export function webImport({available,read,invalidate,fits,limit}) {
  const $=id=>document.getElementById(id);
  const box=$('url-dialog'),field=$('article-url'),submit=$('import-url'),status=$('url-status');
  let active=null,suggested=false;
  function busy(on) {
    $('example-url').disabled=submit.disabled=field.disabled=on;
    submit.textContent=on?'提取中…':suggested?'确认阅读':'提取正文';
    box.setAttribute('aria-busy',String(on));
  }
  function cancel() {
    const job=active;
    active=null;
    job?.abort();
    if(box.open)box.close();
    status.textContent=field.value='';
    busy(false);
  }
  function show(value='') {
    if(!available())return;
    invalidate();
    suggested=!!value;
    $('url-title').textContent=suggested?'你是要看这个网址的文章对吗？':'读网页';
    $('example-url').parentElement.hidden=suggested;
    field.autofocus=!suggested;
    $('cancel-url').autofocus=suggested;
    busy(false);
    field.value=value;
    box.showModal();
    if(suggested)$('cancel-url').focus();else field.focus();
  }
  const messages={
    invalid:'请填写完整的 HTTPS 文章网址。',
    type:'这个链接不是可阅读的网页。',
    blocked:'暂不支持这个站点或地址。',
    limit:'网页太大，无法完整提取。',
    empty:'没找到可阅读的正文。',
    busy:'提取服务繁忙，请稍后再试。',
    network:'网页暂时无法读取。'
  };
  async function load() {
    if(active||!box.open||!available())return;
    let url;
    try{
      url=new URL(articleAddress(field.value));
      if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error();
      url.hash='';
    }catch{
      status.textContent=messages.invalid;
      field.focus();
      return;
    }
    const job=active=new AbortController();
    const current=()=>job===active&&box.open&&available();
    const timer=setTimeout(()=>job.abort(),25000);
    busy(true);
    status.textContent='正在读取 '+url.hostname+'…';
    let message=messages.network;
    try{
      const res=await fetch('/api/article',{
        method:'POST',credentials:'omit',cache:'no-store',mode:'same-origin',redirect:'error',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({url:url.href}),signal:job.signal
      });
      const payload=await res.json();
      if(!current())return;
      if(!res.ok||payload?.kind==='error'){
        if(Object.hasOwn(messages,payload?.code))message=messages[payload.code];
        return;
      }
      if(typeof payload?.data!=='string')return;
      let text='';
      if(payload.kind==='html'){
        text=extractArticle(payload.data);
      }else if(payload.kind==='markdown')text=payload.data;
      if(!text?.trim()){message=messages.empty;return;}
      text=text.replace(/\r\n?/g,'\n');
      if(!fits(text)){message='正文超过 '+limit+'。';return;}
      if(!job.signal.aborted&&current()){
        cancel();
        read(text);
      }
    }catch{
      if(job.signal.aborted)message='读取超时，原文章未变。';
    }finally{
      clearTimeout(timer);
      if(job===active){
        active=null;
        busy(false);
        status.textContent=message+' 也可以复制正文后点「粘贴」。';
      }
    }
  }
  $('open-url').onclick=()=>show();
  $('example-url').onclick=()=>{field.value=$('example-url').textContent;field.focus();status.textContent='';};
  $('cancel-url').onclick=cancel;
  box.oncancel=e=>{e.preventDefault();cancel();};
  box.onclose=()=>{if(!box.open)cancel();};
  field.addEventListener('input',()=>{status.textContent='';});
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();load();}};
  submit.onclick=load;
  return {get open(){return box.open;},cancel,show};
}
