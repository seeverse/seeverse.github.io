// Match a whole clipboard item, not an arbitrary URL embedded in prose.
// This is only a UI suggestion. Each transport validates the destination again.
export function articleAddress(value){
  if(typeof value!=='string'||value.length>8192)return '';
  let raw=value.trim();
  if(raw.startsWith('<')&&raw.endsWith('>'))raw=raw.slice(1,-1);
  if(!/^(?:https?:\/\/)?(?:[^\s.\\<>"@/:?#]+\.)+[^\s.\\<>"@/:?#]+(?::443)?(?:[/?#][^\s\\<>"]*)?$/i.test(raw))return '';
  try{
    const url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
    if(url.username||url.password||url.port||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/i.test(url.hostname))return '';
    url.protocol='https:';
    return url.href;
  }catch{return '';}
}

// A template's contents have an inert owner document. Never attach those nodes,
// resolve page URLs, run site code, or forward the received HTML to the renderer.
export function extractArticle(html){
  if(typeof html!=='string'||!html||html.length>2097152)return '';
  const tpl=document.createElement('template');
  tpl.innerHTML=html;
  const tree=tpl.content;
  if(tree.querySelectorAll('*').length>30000)return '';
  const compact=s=>s.replace(/\s+/gu,' ').trim();
  const excluded=['script','style','noscript','template','svg','canvas','math','iframe','object','embed',
    'video','audio','picture','img','source','nav','aside','footer','button','dialog','[hidden]',
    '[aria-hidden=true]','[role=navigation]','[role=banner]','[role=contentinfo]','[role=dialog]',
    '.article-actions','.article-meta','.post-meta','.breadcrumb','.breadcrumbs','.share-buttons',
    '#comments','.comments','.comment-list','.recommendations','.related-posts','.advertisement',
    '.social-share','.subscription','.sidebar','.toc','body > header'];
  for(const node of tree.querySelectorAll(excluded.join(',')))node.remove();
  for(const node of tree.querySelectorAll('[style]')){
    if(/(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(node.getAttribute('style')))node.remove();
  }
  const content='[itemprop="articleBody"],.entry-content,.post-content,.article-content,.article-body,.post-body,.rich_media_content,#js_content';
  const semantic='article,main,[role=main]';
  const candidates=[...tree.querySelectorAll(content)];
  if(!candidates.length)candidates.push(...tree.querySelectorAll(semantic));
  if(!candidates.length){
    const counts=new Map();
    for(const p of tree.querySelectorAll('p')){
      const parent=p.parentElement||tree;
      counts.set(parent,(counts.get(parent)||0)+compact(p.textContent).length);
    }
    candidates.push(...counts.keys());
  }
  if(!candidates.length||candidates.length>200)return '';
  const root=candidates.reduce((best,next)=>best.textContent.length>=next.textContent.length?best:next);
  if(root.querySelector('input[type=password]'))return '';
  const scope=root.closest?.(semantic)||tree;
  const heading=root.querySelector('h1')||scope.querySelector('h1:not(header h1)')||
                tree.querySelector('article h1,main h1,h1:not(header h1)');
  let title=compact(heading?.textContent||tree.querySelector('meta[property="og:title"]')?.content||
                    tree.querySelector('title')?.textContent||'');
  if(title.length>260)title='';
  if(/^(?:登录|请登录|访问验证|安全验证|拒绝访问|验证码|404|403|Access denied|Just a moment|Sign in|Log in)(?:[，。… .|:：!-]|$)/i.test(title))return '';
  for(const node of root.querySelectorAll('header,form,input,select,textarea,title,head,meta,link'))node.remove();
  const all=compact(root.textContent).length;
  let linked=0;
  for(const a of root.querySelectorAll('a'))linked+=compact(a.textContent).length;
  if(!all || linked>all*0.6)return '';

  // Walk text nodes, not innerText (which needs a live document). Preserve
  // hard breaks and semantic blocks without splitting in-line scripture links.
  const lines=[];
  let line='',prefix='',depthExceeded=false;
  function flush(){
    const text=line.split('\n').map(compact).filter(Boolean).join('\n');
    if(text&&!(lines.length===0&&title&&compact(text)===title)){
      lines.push(prefix+text);
    }
    line='';prefix='';
  }
  function walk(node,depth){
    if(depth>100){depthExceeded=true;return;}
    if(node.nodeType===3){line+=node.nodeValue.replace(/[\s\u00a0]+/gu,' ');return;}
    if(node.nodeType!==1&&node.nodeType!==11)return;
    const tag=node.tagName||'';
    if(tag==='BR'){line+='\n';return;}
    const block=/^(?:P|DIV|H[1-6]|LI|UL|OL|SECTION|ARTICLE|MAIN|BLOCKQUOTE|PRE|FIGURE|FIGCAPTION|TR|HR|DL|DT|DD)$/.test(tag);
    const inherited=prefix;
    if(block){
      flush();
      if(/^H[1-6]$/.test(tag))prefix='#'.repeat(Math.max(2,Number(tag[1])))+' ';
      else if(tag==='LI')prefix=node.parentElement?.tagName==='OL'?'1. ':'- ';
      else if(tag==='BLOCKQUOTE')prefix='> ';
      else if(tag==='P'&&/^(LI|BLOCKQUOTE)$/.test(node.parentElement?.tagName))prefix=inherited;
    }
    for(const child of node.childNodes)walk(child,depth+1);
    if(block)flush();
    if(tag==='TD'||tag==='TH')line+=' ';
  }
  walk(root,0);flush();
  const body=lines.join('\n\n');
  if(depthExceeded || body.replace(/\s/g,'').length<80)return '';
  return (title?'# '+title+'\n\n':'')+body;
}
