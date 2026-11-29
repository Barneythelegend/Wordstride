/* Wordstride — offline, browser-generated A4 notebook PDF. */
(() => {
  'use strict';
  const W=595,H=842,S=2.3,M=34,CW=W-2*M,TOP=129,BOTTOM=798;
  const font='"Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", Arial, sans-serif';
  const palette={ink:'#203447',muted:'#526778',blue:'#225a76',line:'#d7e3ec',pale:'#eaf3f8',green:'#17674d',red:'#a73539',paper:'#ffffff'};
  const encoder=new TextEncoder();
  function jpegPDF(images){
    // PDF objects are built as bytes; image streams are JPEGs encoded by the browser.
    const chunks=[],offsets=[0];let length=0;
    function append(s){let b=typeof s==='string'?encoder.encode(s):s;chunks.push(b);length+=b.length;}
    function obj(i,body){offsets[i]=length;append(`${i} 0 obj\n`);for(const b of body)append(b);append('\nendobj\n');}
    append('%PDF-1.4\n');
    obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2,[`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_,i)=>`${3+3*i} 0 R`).join(' ')}] >>`]);
    images.forEach((im,i)=>{const n=3+3*i;const stream='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
      obj(n,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`]);
      obj(n+1,[`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`,im.bytes,'\nendstream']);
      obj(n+2,[`<< /Length ${encoder.encode(stream).length} >>\nstream\n`,stream,'endstream']);
    });
    const xref=length,n=3+images.length*3;append(`xref\n0 ${n}\n0000000000 65535 f \n`);for(let i=1;i<n;i++)append(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);append(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(chunks,{type:'application/pdf'});
  }
  function build(report){
    let canvas=document.createElement('canvas');canvas.width=Math.round(W*S);canvas.height=Math.round(H*S);const ctx=canvas.getContext('2d');ctx.scale(canvas.width/W,canvas.height/H);ctx.textBaseline='top';
    let images=[],y=TOP;
    function setFont(size,bold=false){ctx.font=`${bold?'700':'400'} ${size}px ${font}`;}
    function text(t,x,y,size=11,bold=false,color=palette.ink){setFont(size,bold);ctx.fillStyle=color;ctx.fillText(String(t),x,y);}
    function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
    function line(x,y,w,color=palette.line){ctx.strokeStyle=color;ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();}
    function wrap(value,width,size,bold=false){setFont(size,bold);let result=[];for(const para of String(value??'').replace(/\r/g,'').split('\n')){let row='';for(const token of para.match(/[A-Za-z0-9_’'./-]+|\s+|[^A-Za-z0-9_’'./\s-]/gu)||[]){if(ctx.measureText(row+token).width<=width){row+=token;continue;}if(row.trim())result.push(row.trimEnd());row='';for(const c of token.trimStart()){if(row&&ctx.measureText(row+c).width>width){result.push(row);row='';}row+=c;}}result.push(row.trimEnd());}return result;}
    function page(){rect(0,0,W,H,palette.paper);rect(0,0,W,7,palette.blue);text('WORDSTRIDE  /  VOCABULARY NOTEBOOK',M,21,10,true,palette.blue);text('單字檢討筆記',M,39,24,true);text(report.date+'  ·  '+report.mode,M,75,12,false,palette.muted);
      const acc=report.total?Math.round(report.right/report.total*100)+'%':'—';rect(M,96,CW,24,palette.pale);text(`完成 ${report.attempts} 回   |   作答 ${report.total} 題   |   正確 ${report.right}   |   錯誤 ${report.total-report.right}   |   ${acc}`,M+10,102,11,true,palette.blue);y=TOP;
    }
    function finish(){line(M,812,CW);text('Wordstride  ·  '+report.date,M,818,9,false,palette.muted);let label=String(images.length+1);setFont(9);text(label,W-M-ctx.measureText(label).width,818,9,false,palette.muted);let data=atob(canvas.toDataURL('image/jpeg',.91).split(',')[1]);images.push({w:canvas.width,h:canvas.height,bytes:Uint8Array.from(data,c=>c.charCodeAt(0))});}
    function next(){finish();page();}
    function need(n){if(y+n>BOTTOM)next();}
    function section(value,{size=11,bold=false,color=palette.ink,bg=null,pad=0,space=5}={}){const lines=wrap(value,CW-24-pad*2,size,bold),lh=size*1.5;
      for(let pos=0;pos<lines.length;){need(lh+pad*2+space);const cap=Math.max(1,Math.floor((BOTTOM-y-pad*2-space)/lh));const group=lines.slice(pos,pos+cap),height=group.length*lh+2*pad;if(bg)rect(M+12,y,CW-24,height,bg);group.forEach((l,i)=>text(l,M+12+pad,y+pad+i*lh,size,bold,color));y+=height+space;pos+=group.length;if(pos<lines.length)next();}
    }
    function rows(q){return [
      [q.prompt,{size:12,bold:true,space:5}],
      ...(q.hint?[[q.hint,{color:palette.muted}]]:[]),
      ...q.options.map((o,i)=>[`${String.fromCharCode(65+i)}. ${o}${o===q.answer?'  ［正解］':o===q.selected?'  ［你的選擇］':''}`,{size:11,space:2,pad:2,color:o===q.answer?palette.green:o===q.selected?palette.red:palette.ink,bg:o===q.answer?'#eaf5ef':o===q.selected?'#faeded':null}]),
      [`你的答案：${q.selected??'未作答'}　｜　正解：${q.answer}`,{bold:true,color:q.correct?palette.green:palette.red,space:7}],
      ['解析｜'+q.explanation,{space:8}],
      [`${q.word}  ${q.pos}  ${q.meaning}`,{bg:palette.pale,pad:7,bold:true,size:13,color:palette.blue,space:4}],
      ['搭配｜'+q.chunk,{space:3}],['補充｜'+q.related,{space:3}],['例句｜'+q.example,{space:5}],
      ...(q.note?[['個人筆記｜'+q.note,{color:palette.muted,space:5}]]:[])
    ];}
    page();if(!report.questions.length)section(report.total?'本日沒有需要檢討的錯題。':'本日尚無已交卷紀錄。',{size:13});
    report.questions.forEach(q=>{let sections=rows(q),est=46+sections.reduce((sum,[v,o])=>sum+wrap(v,CW-24-2*(o.pad||0),o.size||11,o.bold).length*(o.size||11)*1.5+2*(o.pad||0)+(o.space??5),0);
      if(y>TOP&&y+est>BOTTOM)next();need(40);rect(M,y,CW,27,palette.blue);text(`第 ${q.attempt} 回 · Q${q.num}    ${q.word}    ${q.correct?'答對':'答錯'}`,M+12,y+6,12,true,'#fff');y+=34;
      sections.forEach(([v,o])=>section(v,o));need(37);text('筆記 / 訂正',M+12,y,10,true,palette.muted);y+=18;line(M+12,y,CW-24);y+=18;line(M+12,y,CW-24);y+=14;
    });finish();return jpegPDF(images);
  }
  window.WordstridePDF={build,download(report){const blob=build(report),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${report.date}-Wordstride-單字筆記.pdf`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}};
})();
