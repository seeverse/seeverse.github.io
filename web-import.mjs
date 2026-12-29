// Remote builds share URL validation with the AIO reader. Only the local
// development build uses /api/article or accepts a Markdown response.
import {articleAddress,extractArticle} from './article-body.mjs?v=7f06f8317b8e76ae';
import {canonicalArticle,canonical7Marks,fetchArticle,fetch7Marks} from './web-7marks.mjs?v=ecf4a44bf59bbcc2';
export function webImport({available,read,invalidate,fits,limit,sevenMarks=false,publicArticles=false}) {
  const $=id=>document.getElementById(id);
  const box=$('url-dialog'),field=$('article-url'),submit=$('import-url'),status=$('url-status');
  let active=null,suggested=false;
  const invalid=sevenMarks?'目前只支持 7Marks 文章网址。也可以直接粘贴正文。':'请填写公开文章的网址，或直接粘贴正文。';
  const normalize=sevenMarks?canonical7Marks:publicArticles?canonicalArticle:articleAddress;
  const remote=sevenMarks?fetch7Marks:publicArticles?fetchArticle:null;
  // Pasted addresses already show the destination. When typing changes
  // it, show the exact normalized destination, including retained query.
  const help=$('url-help'),originalHelp=help.textContent;
  function preview(){
    if(!remote)return;
    const url=normalize(field.value);
    help.textContent=originalHelp;
    if(url){
      const id=canonical7Marks(url);
      if(!id&&field.value===url)return;
      const title=document.createElement('strong');
      title.textContent=id?'7Marks · 文章编号 '+id.split('/').pop():'将发送：'+url;
      help.replaceChildren(title,id?
        '请只用公开链接。确认后只向取文服务发送文章编号。读不到时保留原稿，可改粘正文。':originalHelp);
    }
  }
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
    preview();
    busy(false);
  }
  function show(value='') {
    if(!available())return;
    invalidate();
    const canonical=normalize(value);
    suggested=!!canonical;
    $('url-title').textContent=suggested?'你是要看这个网址的文章对吗？':'读网页';
    $('example-url').parentElement.hidden=suggested;
    field.autofocus=!suggested;
    $('cancel-url').autofocus=suggested;
    busy(false);
    field.value=canonical;
    preview();
    status.textContent=value&&!canonical?invalid:'';
    box.showModal();
    if(suggested)$('cancel-url').focus();else field.focus();
  }
  const messages={
    invalid,
    type:'这个链接不是可阅读的网页。',
    blocked:'暂不支持这个站点或地址。',
    limit:'网页太大，无法完整提取。',
    empty:'没找到可阅读的正文。',
    busy:'提取服务繁忙，请稍后再试。',
    network:'网页暂时无法读取。',
    timeout:'读取超时，原文章未变。'
  };
  async function load() {
    if(active||!box.open||!available())return;
    let url;
    try{
      url=new URL(normalize(field.value));
      if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error();
      url.hash='';
    }catch{
      status.textContent=invalid;
      field.focus();
      return;
    }
    const job=active=new AbortController();
    const current=()=>job===active&&box.open&&available();
    const timer=setTimeout(()=>job.abort(),25000);
    if(remote)field.value=url.href;
    busy(true);
    status.textContent='正在读取 '+url.hostname+'…';
    let message=messages.network;
    try{
      let payload;
      if(remote){
        payload=await remote(url.href,{signal:job.signal});
      }else{
        const res=await fetch('/api/article',{
          method:'POST',credentials:'omit',cache:'no-store',mode:'same-origin',redirect:'error',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({url:url.href}),signal:job.signal
        });
        payload=await res.json();
        if(!res.ok)payload={kind:'error',code:payload?.code};
      }
      if(!current())return;
      if(job.signal.aborted){message=messages.timeout;return;}
      if(payload?.kind==='error'){
        if(Object.hasOwn(messages,payload?.code))message=messages[payload.code];
        return;
      }
      if(typeof payload?.data!=='string')return;
      let text='';
      if(payload.kind==='html'){
        text=extractArticle(payload.data);
      }else if(!remote&&payload.kind==='markdown')text=payload.data;
      if(!text?.trim()){message=messages.empty;return;}
      text=text.replace(/\r\n?/g,'\n');
      if(!fits(text)){message='正文超过 '+limit+'。';return;}
      if(!job.signal.aborted&&current()){
        cancel();
        read(text);
      }
    }catch{
      if(job.signal.aborted)message=messages.timeout;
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
  $('example-url').onclick=()=>{field.value=$('example-url').dataset.url;preview();field.focus();status.textContent='';};
  $('cancel-url').onclick=cancel;
  box.oncancel=e=>{e.preventDefault();cancel();};
  box.onclose=()=>{if(!box.open)cancel();};
  field.addEventListener('input',()=>{status.textContent='';preview();});
  if(remote)field.addEventListener('paste',e=>{
    // Treat one clipboard URL as a replacement, never append to a draft URL.
    e.preventDefault();
    field.value=normalize(e.clipboardData?.getData('text/plain'));
    preview();
    status.textContent=field.value?'':invalid;
  });
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();load();}};
  submit.onclick=load;
  return {get open(){return box.open;},cancel,show};
}
