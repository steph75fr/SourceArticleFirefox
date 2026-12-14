"use strict";

const api = globalThis.browser ?? globalThis.chrome;
let windowId = null;
let pending = Promise.resolve();

function capture(tab) {
  try {
    const url = new URL(tab.url);
    if (!["http:","https:"].includes(url.protocol)) return null;
    return { title: typeof tab.title === "string" && tab.title.trim() ? tab.title.trim() : "Titre indisponible",
      domain: url.hostname, url: tab.url };
  } catch { return null; }
}

async function openOrUpdate(page, incognito) {
  // A normal window must not receive a private page (or conversely).
  const message = {type:"source-update",page,incognito};
  let id = null;
  try {
    const answer = await api.runtime.sendMessage(message);
    if(Number.isInteger(answer?.windowId)) id=answer.windowId;
  } catch {}
  if(id!==null) {
    await api.windows.update(id,{focused:true});
    return;
  }
  // Recover the existing extension window, even after the background worker restarts.
  const base=api.runtime.getURL("popup.html");
  const windows=await api.windows.getAll({populate:true,windowTypes:["popup"]});
  const existing=windows.find(w=>w.incognito===incognito && w.tabs?.some(t=>t.url===base || t.url?.startsWith(base+"#")));
  const url=base+"#"+encodeURIComponent(JSON.stringify(page));
  if(existing) {
    const tab=existing.tabs.find(t=>t.url===base || t.url?.startsWith(base+"#"));
    await api.tabs.update(tab.id,{url});
    await api.windows.update(existing.id,{focused:true});
    return;
  }
  if(windowId!==null) {
    try {
      const w=await api.windows.get(windowId,{populate:true});
      if(w.incognito===incognito && w.tabs?.length===1) {
        await api.tabs.update(w.tabs[0].id,{url});
        await api.windows.update(w.id,{focused:true});
        return;
      }
    } catch { windowId=null; }
  }
  const created=await api.windows.create({url,type:"popup",width:440,height:540,focused:true,incognito});
  windowId=created.id;
}
api.windows.onRemoved.addListener(id=>{if(id===windowId) windowId=null;});
api.action.onClicked.addListener(tab=>{
  const page=capture(tab), incognito=Boolean(tab.incognito);
  pending=pending.catch(()=>{}).then(()=>openOrUpdate(page,incognito));
  pending.catch(error=>console.error("SourceArticleFirefox :",error));
});
