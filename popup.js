"use strict";

const api=globalThis.browser ?? globalThis.chrome;
const $=id=>document.getElementById(id);
let page=null, busy=false, selection=null;
let privateWindow=false;
let currentWindowId=null;

function display(data) {
  page=data;
  $("article-title").textContent=data?.title || "Titre indisponible";
  $("article-domain").textContent=data?.domain || "Domaine indisponible";
  $("article-url").textContent=data?.url || "URL indisponible";
  $("status").textContent=data?"":"Ouvrez une page web HTTP ou HTTPS, puis cliquez sur SourceArticleFirefox.";
  $("save-docx").disabled=!data || busy;
  if(!data) {$("save-options").hidden=true;$("save-docx").setAttribute("aria-expanded","false");}
}
function fromHash() {
  try {display(JSON.parse(decodeURIComponent(location.hash.slice(1))));}
  catch {display(null);}
  if(location.hash) history.replaceState(null,"",location.pathname);
}
const ready=api.windows.getCurrent().then(w=>{currentWindowId=w.id;privateWindow=Boolean(w.incognito);});
api.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type!=="source-update") return false;
  ready.then(()=>{
    if(message.incognito!==privateWindow){sendResponse();return;}
    display(message.page);
    sendResponse({windowId:currentWindowId});
  }).catch(()=>sendResponse());
  return true;
});
window.addEventListener("hashchange",()=>{if(location.hash)fromHash();});
fromHash();
$("close-popup").addEventListener("click",async()=>{
  try {const w=await api.windows.getCurrent();await api.windows.remove(w.id);}
  catch {window.close();}
});
$("save-docx").addEventListener("click",()=>{
  $("save-options").hidden=!$("save-options").hidden;
  $("save-docx").setAttribute("aria-expanded",String(!$("save-options").hidden));
});
function setBusy(value){
  busy=value;
  $("save-docx").disabled=value||!page;
  $("new-docx").disabled=value;$("append-docx").disabled=value;
}
async function save(file,snapshot){
  if(!snapshot||busy)return;
  setBusy(true);
  $("save-status").textContent="Préparation du document…";
  let blobUrl=null;
  try {
    const blob=await WordFile.append(file,snapshot);
    blobUrl=URL.createObjectURL(blob);
    const id=await api.downloads.download({url:blobUrl,filename:"PagesWebVisitees.docx",saveAs:true,conflictAction:"uniquify",incognito:privateWindow});
    // A started download is not necessarily a completed download.
    $("save-status").textContent="Enregistrement lancé. Vérifiez le nom et le dossier dans Téléchargements.";
    const release=()=>{api.downloads.onChanged.removeListener(changed);URL.revokeObjectURL(blobUrl);};
    const changed=delta=>{
      if(delta.id!==id)return;
      if(delta.state?.current==="complete"){
        $("save-status").textContent="Document enregistré.";release();
      }else if(delta.state?.current==="interrupted"){
        $("save-status").textContent="Enregistrement interrompu.";release();
      }
    };
    api.downloads.onChanged.addListener(changed);
    const [item]=await api.downloads.search({id});
    if(item?.state==="complete"||item?.state==="interrupted")changed({id,state:{current:item.state}});
  }catch(error){
    if(blobUrl)URL.revokeObjectURL(blobUrl);
    $("save-status").textContent="Enregistrement annulé ou impossible : "+error.message;
  }finally{setBusy(false);}
}
$("new-docx").addEventListener("click",()=>{
  if(page)save(null,{...page});
});
$("append-docx").addEventListener("click",()=>{
  if(!page)return;
  selection={...page};
  $("docx-input").value="";
  $("docx-input").click();
});
$("docx-input").addEventListener("change",()=>{
  const file=$("docx-input").files[0];
  if(file&&selection)save(file,selection);
  selection=null;
});
