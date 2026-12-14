"use strict";

// Minimal ZIP/OOXML implementation. All processing is local.
const WordFile = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder("utf-8", {fatal:true});
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const LIMIT = 25 * 1024 * 1024;
  const crc32 = bytes => {
    let c = 0xffffffff;
    for (const b of bytes) {
      c ^= b;
      for (let k=0;k<8;k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const view = b => new DataView(b.buffer,b.byteOffset,b.byteLength);
  const bytes = s => enc.encode(s);
  function assert(ok, message) { if (!ok) throw new Error(message); }
  function stored(name, data) {
    return {name, data, method:0, size:data.length, crc:crc32(data)};
  }
  function zip(entries) {
    let offset=0, centralSize=0;
    const chunks=[], central=[];
    for (const e of entries) {
      const name=bytes(e.name);
      const h=new Uint8Array(30+name.length), v=view(h);
      v.setUint32(0,0x04034b50,true); v.setUint16(4,20,true);
      v.setUint16(6,0x800,true); v.setUint16(8,e.method,true);
      v.setUint16(12,33,true); v.setUint32(14,e.crc,true);
      v.setUint32(18,e.data.length,true); v.setUint32(22,e.size,true);
      v.setUint16(26,name.length,true); h.set(name,30);
      const c=new Uint8Array(46+name.length), d=view(c);
      d.setUint32(0,0x02014b50,true); d.setUint16(4,20,true);
      d.setUint16(6,20,true); d.setUint16(8,0x800,true);
      d.setUint16(10,e.method,true); d.setUint16(14,33,true);
      d.setUint32(16,e.crc,true); d.setUint32(20,e.data.length,true);
      d.setUint32(24,e.size,true); d.setUint16(28,name.length,true);
      d.setUint32(42,offset,true); c.set(name,46);
      chunks.push(h,e.data); central.push(c);
      offset+=h.length+e.data.length; centralSize+=c.length;
    }
    const end=new Uint8Array(22), v=view(end);
    v.setUint32(0,0x06054b50,true); v.setUint16(8,entries.length,true);
    v.setUint16(10,entries.length,true); v.setUint32(12,centralSize,true);
    v.setUint32(16,offset,true);
    return new Blob([...chunks,...central,end],{type:MIME});
  }
  async function read(file) {
    assert(file.size<=LIMIT,"Document trop volumineux (maximum 25 Mo).");
    const a=new Uint8Array(await file.arrayBuffer()), v=view(a);
    let end=-1;
    for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--) {
      if(v.getUint32(i,true)===0x06054b50 && i+22+v.getUint16(i+20,true)===a.length){end=i;break;}
    }
    assert(end>=0,"Document Word ZIP invalide ou chiffré.");
    assert(v.getUint16(end+4,true)===0 && v.getUint16(end+6,true)===0,"Archive multi-volume non prise en charge.");
    const count=v.getUint16(end+10,true), start=v.getUint32(end+16,true), length=v.getUint32(end+12,true);
    assert(count>0 && count<10000 && start+length===end,"Archive ZIP64 ou structure non prise en charge.");
    let p=start;
    const result=[], names=new Set();
    for(let i=0;i<count;i++) {
      assert(p+46<=end && v.getUint32(p,true)===0x02014b50,"Répertoire ZIP invalide.");
      const flag=v.getUint16(p+8,true), method=v.getUint16(p+10,true),
        crc=v.getUint32(p+16,true), compressed=v.getUint32(p+20,true),
        size=v.getUint32(p+24,true), nl=v.getUint16(p+28,true),
        extra=v.getUint16(p+30,true), comment=v.getUint16(p+32,true),
        offset=v.getUint32(p+42,true);
      assert((flag & 0x2041)===0 && (method===0 || method===8),"Archive chiffrée ou compression non prise en charge.");
      assert(p+46+nl+extra+comment<=end && offset+30<=start,"Archive tronquée.");
      const name=dec.decode(a.subarray(p+46,p+46+nl));
      assert(!names.has(name),"Entrée ZIP en double."); names.add(name);
      assert(v.getUint32(offset,true)===0x04034b50,"En-tête ZIP invalide.");
      const dataStart=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);
      assert(dataStart+compressed<=start,"Données ZIP tronquées.");
      result.push({name,method,crc,size,data:a.slice(dataStart,dataStart+compressed)});
      p+=46+nl+extra+comment;
    }
    assert(p===end,"Répertoire ZIP non pris en charge.");
    assert(!result.some(e=>e.name.startsWith("_xmlsignatures/")),"Document signé : modification refusée.");
    return result;
  }
  async function inflate(entry) {
    assert(entry.size<=LIMIT,"Contenu Word trop volumineux.");
    let data=entry.data;
    if(entry.method===8) {
      const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
      const parts=[]; let size=0;
      try {
        while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;
          assert(size<=LIMIT && size<=entry.size,"Taille décompressée invalide.");parts.push(value);}
      } catch(e) { await reader.cancel(); throw e; }
      data=new Uint8Array(size);let pos=0;for(const part of parts){data.set(part,pos);pos+=part.length;}
    }
    assert(data.length===entry.size && crc32(data)===entry.crc,"Contenu Word corrompu.");
    return dec.decode(data);
  }
  function initial() {
    return [
      stored("[Content_Types].xml",bytes('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')),
      stored("_rels/.rels",bytes('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')),
      stored("word/document.xml",bytes('<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="'+W+'"><w:body><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>'))
    ];
  }
  async function append(file, page) {
    const entries=file?await read(file):initial();
    const idx=entries.findIndex(e=>e.name==="word/document.xml");
    assert(idx>=0 && entries.some(e=>e.name==="[Content_Types].xml") && entries.some(e=>e.name==="_rels/.rels"),"Ce fichier n'est pas un DOCX standard.");
    const xml=await inflate(entries[idx]);
    assert(!/<!DOCTYPE/i.test(xml),"XML non pris en charge.");
    const doc=new DOMParser().parseFromString(xml,"application/xml");
    const body=doc.getElementsByTagNameNS(W,"body")[0];
    assert(body && !doc.getElementsByTagName("parsererror").length,"Document Word non pris en charge.");
    const sect=Array.from(body.children).find(e=>e.namespaceURI===W&&e.localName==="sectPr")||null;
    function paragraph(text,bold=false) {
      const p=doc.createElementNS(W,"w:p"), r=doc.createElementNS(W,"w:r");
      if(bold){const rp=doc.createElementNS(W,"w:rPr");rp.append(doc.createElementNS(W,"w:b"));r.append(rp);}
      const t=doc.createElementNS(W,"w:t");
      t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
      t.textContent=String(text).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,"");
      r.append(t);p.append(r);body.insertBefore(p,sect);
    }
    if(!file) paragraph("Pages web visitées",true);
    paragraph("Titre : "+page.title,true);
    paragraph("Domaine : "+page.domain);
    paragraph("URL : "+page.url);
    paragraph("");
    entries[idx]=stored("word/document.xml",bytes(new XMLSerializer().serializeToString(doc)));
    return zip(entries);
  }
  return {append};
})();
