// One local slot per host identity. No timestamps, archive, network or clipboard
// history. The unconfirmed clipboard snapshot stays in this closure only.
export function createArticleDraft({key,container,current,accept,apply,notice,available,readOnly=false}) {
  const doc=container.ownerDocument;
  const confirmBox=doc.createElement('dialog');
  confirmBox.id='sv-paste-confirm';
  confirmBox.setAttribute('aria-labelledby','sv-paste-title');
  confirmBox.setAttribute('aria-describedby','sv-paste-message');
  confirmBox.innerHTML='<h2 id="sv-paste-title"></h2><p id="sv-paste-message"></p>'+
    '<div><button type="button" id="sv-paste-cancel" autofocus>取消</button>'+
    '<button type="button" id="sv-paste-accept"></button></div>';
  const title=confirmBox.querySelector('h2'),message=confirmBox.querySelector('p');
  const yes=confirmBox.querySelector('#sv-paste-accept');
  let meta,preview;
  if(readOnly){
    confirmBox.classList.add('sv-prompt');
    yes.classList.add('sv-accept');
    meta=doc.createElement('small');
    meta.id=meta.className='sv-clip-meta';
    preview=doc.createElement('blockquote');
    preview.id=preview.className='sv-preview';
    message.before(meta,preview);
    confirmBox.setAttribute('aria-describedby','sv-clip-meta sv-preview sv-paste-message');
  }
  container.append(confirmBox);
  let pending=null;
  function forget(){
    pending=null;
    if(readOnly){meta.textContent='';preview.textContent='';}
  }
  function cancel(){
    forget();
    if(confirmBox.open)confirmBox.close();
  }
  confirmBox.oncancel=forget;
  confirmBox.onclose=()=>{if(!confirmBox.open)forget();};
  confirmBox.querySelector('#sv-paste-cancel').onclick=cancel;
  yes.onclick=e=>{
    if(!e.isTrusted||!confirmBox.open||!pending)return;
    const {text,original}=pending;
    cancel();
    if(available()&&current()===original)apply(text);
  };
  function restore(){
    try{
      const text=localStorage.getItem(key);
      if(text===null||accept(text,true))return text;
      notice('上次的原文超出上限，未载入。');
    }catch{notice('本机存储不可用，本次只能临时阅读。');}
    return null;
  }
  // null selects the built-in sample. An explicit empty draft is different:
  // reopening after Clear must not resurrect a previous article or the sample.
  function save(text){
    cancel();
    try{
      if(text===null)localStorage.removeItem(key);
      else localStorage.setItem(key,text);
    }catch{
      try{localStorage.removeItem(key);}catch{}
      notice('无法更新本机记录，退出后可能无法恢复当前原文。');
    }
  }
  function offer(raw,automatic=false,details){
    if(typeof raw!=='string'||!available()||confirmBox.open)return;
    const text=raw.replace(/\r\n?/g,'\n');
    if(!text.trim()){
      if(!automatic)notice('剪贴板中没有文字');
      return;
    }
    const original=current(); // null = sample, '' = empty editor
    if(automatic&&original===text)return;
    if(!accept(text,automatic))return;
    if(!readOnly&&!automatic&&original===''){apply(text);return;}
    pending={text,original};
    if(readOnly){
      title.textContent='阅读剪贴板中的文章？';
      meta.textContent=details?.label||'';
      preview.textContent=details?.excerpt||'';
      preview.hidden=!preview.textContent;
      message.textContent=original?'确认后将替换当前文章，只在本机保留最近一篇。':'文章只在本机阅读，不会上传。';
      yes.textContent='确认阅读';
      confirmBox.showModal();
      return;
    }
    title.textContent=original ? '替换当前内容？' : '粘贴剪贴板内容？';
    message.textContent=original===null ? '要用剪贴板中的文字替换示例吗？' :
      original ? '将用剪贴板中的文字替换当前原文。此操作无法撤销。' :
      '剪贴板中有文字，要粘贴到 SeeVerse 吗？';
    yes.textContent=original===''?'粘贴':'替换并粘贴';
    confirmBox.showModal();
  }
  return {restore,save,offer,cancel,get open(){return confirmBox.open;},
    dispose(){cancel();confirmBox.remove();}};
}
