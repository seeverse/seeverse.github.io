// The public build can send a validated 7Marks ID only. Same-origin
// development builds retain their explicit URL endpoint. Neither follows
// redirects or attaches remote HTML to the live document.
import {articleAddress,extractArticle} from './article-body.mjs?v=7f06f8317b8e76ae';
import {canonical7Marks,fetch7Marks} from './web-7marks.mjs?v=60bd363f34fe1999';
export function webImport({available,read,invalidate,fits,limit,sevenMarks=false}) {
  const $=id=>document.getElementById(id);
  const box=$('url-dialog'),field=$('article-url'),submit=$('import-url'),status=$('url-status');
  let active=null,suggested=false;
  const onlySeven='目前只支持 7Marks 文章网址，例如 https://www.7marks.life/article/140。也可以直接粘贴正文。';
  // A one-line URL field can crop the identifying digits on a narrow phone.
  // Repeat just the validated number, never query parameters or raw input.
  const help=$('url-help'),originalHelp=help.textContent;
  function preview(){
    if(!sevenMarks)return;
    const url=canonical7Marks(field.value);
    help.textContent=originalHelp;
    if(url){
      const title=document.createElement('strong');
      title.textContent='7Marks · 文章编号 '+url.split('/').pop();
      help.replaceChildren(title,document.createElement('br'),
        '确认后只向取文服务发送文章编号，读取成功才替换当前文章。');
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
    const canonical=sevenMarks?canonical7Marks(value):value;
    suggested=!!canonical;
    $('url-title').textContent=suggested?'你是要看这个网址的文章对吗？':'读网页';
    $('example-url').parentElement.hidden=suggested;
    field.autofocus=!suggested;
    $('cancel-url').autofocus=suggested;
    busy(false);
    field.value=canonical;
    preview();
    status.textContent=value&&!canonical?onlySeven:'';
    box.showModal();
    if(suggested)$('cancel-url').focus();else field.focus();
  }
  const messages={
    invalid:sevenMarks?'请填写 7Marks 的 HTTPS 文章网址。':'请填写完整的 HTTPS 文章网址。',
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
      url=new URL(sevenMarks?canonical7Marks(field.value):articleAddress(field.value));
      if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error();
      url.hash='';
    }catch{
      status.textContent=sevenMarks?onlySeven:messages.invalid;
      field.focus();
      return;
    }
    const job=active=new AbortController();
    const current=()=>job===active&&box.open&&available();
    const timer=setTimeout(()=>job.abort(),25000);
    if(sevenMarks)field.value=url.href;
    busy(true);
    status.textContent='正在读取 '+url.hostname+'…';
    let message=messages.network;
    try{
      let payload;
      if(sevenMarks){
        payload=await fetch7Marks(url.href,{signal:job.signal});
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
      }else if(!sevenMarks&&payload.kind==='markdown')text=payload.data;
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
  $('example-url').onclick=()=>{field.value=$('example-url').textContent;preview();field.focus();status.textContent='';};
  $('cancel-url').onclick=cancel;
  box.oncancel=e=>{e.preventDefault();cancel();};
  box.onclose=()=>{if(!box.open)cancel();};
  field.addEventListener('input',()=>{status.textContent='';preview();});
  if(sevenMarks)field.addEventListener('paste',e=>{
    // Validate before type=url can silently discard line breaks.
    e.preventDefault();
    field.value=canonical7Marks(e.clipboardData?.getData('text/plain'));
    preview();
    status.textContent=field.value?'':onlySeven;
  });
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();load();}};
  submit.onclick=load;
  return {get open(){return box.open;},cancel,show};
}
