import{E as le,a as P}from"./vendor-pdf-DtmgLs_2.js";import{utils as A,write as re}from"./xlsx-CNerDvZX.js";import{aS as se,p as I}from"./index-DLxf9dwO.js?v=20270102_w18";let a=null,z=null,T=null;const q=o=>new Promise(s=>{try{const i=document.createElement("img");i.crossOrigin="Anonymous",i.onload=()=>{try{const e=document.createElement("canvas"),w=i.naturalWidth||i.width||100,h=i.naturalHeight||i.height||100;e.width=w,e.height=h,e.getContext("2d").drawImage(i,0,0);const S=e.toDataURL("image/png");s({data:S,width:w,height:h,ratio:w/(h||1)})}catch{s({data:o,width:787,height:494,ratio:787/494})}},i.onerror=()=>s(null),i.src=o}catch{s(null)}}),ce=async()=>{try{const o=await I.collection("company_settings").getOne("companysettings",{$autoCancel:!1});if(a=o,o&&o.company_logo){const s=I.files.getUrl(o,o.company_logo);z=await q(s).catch(()=>null)}else z=null;if(o&&o.e_signature){const s=I.files.getUrl(o,o.e_signature);T=await q(s).catch(()=>null)}else T=localStorage.getItem("jbc_e_signature")||null;return o}catch(o){return console.error("Failed to pre-fetch company settings:",o),null}};ce().catch(()=>{});const pe=(o,s)=>{try{const i=window.URL.createObjectURL(o),e=document.createElement("a");e.href=i,e.download=s,document.body.appendChild(e),e.click(),document.body.removeChild(e),window.URL.revokeObjectURL(i)}catch(i){throw console.error("Download failed:",i),new Error("Failed to download file")}},ue=(o,s,i={})=>{try{const e=new le,{type:g="generic",invoiceObj:S=null,quoteObj:w=null,title:v="Report",columns:p=[],totals:N=null,companyInfo:Y=a?.company_name||"Jai Bhavani Cargo"}=i,R=t=>{if(!t)return null;if(t instanceof Date)return isNaN(t.getTime())?null:t;if(typeof t=="number")return new Date(t);if(typeof t=="string"){const n=t.trim();if(!n)return null;const r=n.includes(" ")&&!n.includes("T")?n.replace(" ","T"):n,h=new Date(r);return isNaN(h.getTime())?null:h}return null};if((g==="invoice"||g==="payment_request")&&S){
  const t=S;
  const n=g==="payment_request"||t.invoice_number?.startsWith("REQ-")||t.invoice_number?.startsWith("PR-");
  const pw=e.internal.pageSize.width;
  const ph=e.internal.pageSize.height;
  const r=[15,23,42];
  const h=[217,119,6];
  const c=[71,85,105];
  const C=[248,250,252];
  const x=[226,232,240];

  const cleanTxt=(val)=>String(val??"")
    .replace(/₹/g,"Rs. ")
    .replace(/[➔→➜➝➤]/g,"->")
    .replace(/[–—]/g,"-")
    .replace(/[•·]/g,"|")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}]/gu,"")
    .replace(/[^\x20-\x7E\n]/g," ")
    .replace(/[ \t]{2,}/g," ")
    .trim();

  const numToWordsIN=(num)=>{
    let nInt=Math.round(Math.max(0,Number(num)||0));
    if(nInt===0)return "Zero";
    const ones=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
    const tens=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
    const two=(v)=>v<20?ones[v]:tens[Math.floor(v/10)]+(v%10?" "+ones[v%10]:"");
    const three=(v)=>(v>=100?ones[Math.floor(v/100)]+" Hundred"+(v%100?" ":""):"")+two(v%100);
    const parts=[];
    const cr=Math.floor(nInt/10000000);nInt%=10000000;
    const lk=Math.floor(nInt/100000);nInt%=100000;
    const th=Math.floor(nInt/1000);nInt%=1000;
    if(cr)parts.push(three(cr)+" Crore");
    if(lk)parts.push(two(lk)+" Lakh");
    if(th)parts.push(two(th)+" Thousand");
    if(nInt)parts.push(three(nInt));
    return parts.join(" ").trim();
  };

  e.setFillColor(...r); e.rect(0,0,pw,7,"F");
  e.setFillColor(...h); e.rect(0,7,pw,1.6,"F");

  const l=se();
  const y=cleanTxt(a?.company_name||t.company_name||l.company_name||"JAI BHAVANI CARGO").toUpperCase();
  const rawAddr=cleanTxt(a?.company_address||t.company_address||l.company_address||"Plot No. 3, Patel Nagar, Ghatkesar, PIN: 501301");
  const F=rawAddr.replace(/plot no\s*3/i,"Plot No. 3").replace(/patel nagar/i,"Patel Nagar").replace(/ghatkesar/i,"Ghatkesar").replace(/pin:/i,"PIN:");
  const b=cleanTxt(a?.company_phone||t.company_phone||l.company_phone||"+91 7794072244");
  const _=cleanTxt(a?.company_email||t.company_email||l.company_email||"operations@jaibhavanicargo.com");
  const U=cleanTxt(a?.company_gstin||l.company_gstin||"36DPXPR9171A1Z8");
  const panCode=U.length>=12?U.slice(2,12):"DPXPR9171A";
  const compState=U.startsWith("36")?"Telangana (36)":"India";

  if(z){
    const logoData=(typeof z==="object"&&z.data)?z.data:z;
    const ratio=(typeof z==="object"&&z.ratio&&z.ratio>0)?z.ratio:(787/494);
    const maxW=32,maxH=14;
    let logoW=maxH*ratio,logoH=maxH;
    if(logoW>maxW){logoW=maxW;logoH=maxW/ratio;}
    e.addImage(logoData,"PNG",14,10+(maxH-logoH)/2,logoW,logoH);
    e.setFont("helvetica","normal"); e.setFontSize(7.5); e.setTextColor(...c);
    e.text(F,14,27.5,{maxWidth:112});
    e.text(`Phone: ${b} | Email: ${_}`,14,31.5,{maxWidth:112});
    e.setFont("helvetica","bold"); e.setTextColor(...r);
    e.text(`GSTIN: ${U}  |  PAN: ${panCode}  |  State: ${compState}`,14,35.5,{maxWidth:122});
  }else{
    e.setFont("helvetica","bold"); e.setFontSize(15); e.setTextColor(...r);
    e.text(y,14,18);
    e.setFont("helvetica","normal"); e.setFontSize(7.8); e.setTextColor(...c);
    e.text(F,14,23.5,{maxWidth:112});
    e.text(`Phone: ${b} | Email: ${_}`,14,28,{maxWidth:112});
    e.setFont("helvetica","bold"); e.setTextColor(...r);
    e.text(`GSTIN: ${U}  |  PAN: ${panCode}  |  State: ${compState}`,14,32.5,{maxWidth:122});
  }

  const M=n?"PAYMENT REQUEST / DEMAND NOTE":"TAX INVOICE";
  e.setFont("helvetica","bold"); e.setFontSize(13.5); e.setTextColor(...r);
  e.text(M,pw-14,17,{align:"right"});
  e.setFont("helvetica","bold"); e.setFontSize(8.5); e.setTextColor(...h);
  e.text(`${n?"Req No":"Invoice No"}: ${cleanTxt(t.invoice_number||t.request_number||"INV-001")}`,pw-14,22.5,{align:"right"});

  const k=R(t.invoice_date||t.request_date||t.date)||new Date();
  const Q=R(t.due_date)||new Date(k.getTime()+7*86400*1e3);
  const W=k.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
  const V=Q.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
  const termDays=Math.max(0,Math.round((Q.getTime()-k.getTime())/86400000));
  const termsLabel=t.credit_days>0?`Credit Account / Net ${t.credit_days} Days`:(termDays===0?"Due on Receipt":`Net ${termDays} Days`);

  e.setFont("helvetica","normal"); e.setFontSize(8); e.setTextColor(...c);
  e.text(`Invoice Date: ${W}`,pw-14,27.5,{align:"right"});
  e.text(`Due Date: ${V}`,pw-14,31.5,{align:"right"});
  e.text(`SAC Code: ${cleanTxt(t.sac_code||"996511")} (Road Freight GTA)`,pw-14,35.5,{align:"right"});

  e.setDrawColor(...x); e.line(14,39,pw-14,39);

  const cardW=pw/2-18;
  e.setFillColor(...C); e.roundedRect(14,42.5,cardW,33,2,2,"F");
  e.setDrawColor(...x); e.roundedRect(14,42.5,cardW,33,2,2,"D");
  e.setFont("helvetica","bold"); e.setFontSize(7.5); e.setTextColor(...h);
  e.text("BILLED TO / CUSTOMER DETAILS",18,48);
  e.setFont("helvetica","bold"); e.setFontSize(9.5); e.setTextColor(0,0,0);
  const custName=cleanTxt(t.customer_name||"Valued Client");
  e.text(custName,18,53.5,{maxWidth:cardW-8});
  e.setFont("helvetica","normal"); e.setFontSize(7.4); e.setTextColor(...c);
  let cy=58;
  const rawCustAddr=cleanTxt(t.customer_address||"");
  if(rawCustAddr && !/^customer address details$/i.test(rawCustAddr) && !/^registered business location$/i.test(rawCustAddr)){
    const addrLines=e.splitTextToSize(rawCustAddr,cardW-8).slice(0,2);
    e.text(addrLines,18,cy); cy+=addrLines.length*3.6;
  }
  const custGst=cleanTxt(t.customer_gstin||"");
  const custState=cleanTxt(t.customer_state||"");
  if(custGst||custState){
    e.text(`${custGst?"GSTIN: "+custGst:""}${custGst&&custState?" | ":""}${custState?"State: "+custState:""}`,18,cy,{maxWidth:cardW-8});
    cy+=3.8;
  }
  const L=t.customer_phone?`Ph: ${cleanTxt(t.customer_phone)}`:"";
  const B=t.customer_email?`Email: ${cleanTxt(t.customer_email)}`:"";
  if(L) { e.text(L,18,Math.min(cy,69),{maxWidth:cardW-8}); cy+=3.6; }
  if(B) { e.text(e.splitTextToSize(B,cardW-8).slice(0,2),18,Math.min(cy,72.5)); }

  const rx=pw/2+4;
  e.setFillColor(...C); e.roundedRect(rx,42.5,cardW,33,2,2,"F");
  e.setDrawColor(...x); e.roundedRect(rx,42.5,cardW,33,2,2,"D");
  e.setFont("helvetica","bold"); e.setFontSize(7.5); e.setTextColor(...h);
  e.text("PAYMENT & TAX SUMMARY",rx+4,48);

  const D=cleanTxt(t.status||"Pending").toUpperCase();
  let stCol=[217,119,6],stBg=[254,243,199];
  if(D==="PAID"){stCol=[5,150,105];stBg=[209,250,229];}
  if(D==="OVERDUE"){stCol=[190,18,60];stBg=[255,228,230];}

  e.setFont("helvetica","bold"); e.setFontSize(8); e.setTextColor(...c);
  e.text("Status:",rx+4,54);
  e.setFillColor(...stBg); e.roundedRect(rx+19,50.3,24,5.2,1.2,1.2,"F");
  e.setTextColor(...stCol); e.setFontSize(7.5);
  e.text(D,rx+31,54,{align:"center"});

  const taxRateNum=Number(t.tax_rate||0);
  const taxAmtNum=Number(t.tax_amount||0);
  e.setFont("helvetica","normal"); e.setFontSize(7.5); e.setTextColor(...c);
  e.text(`Payment Terms: ${termsLabel}`,rx+4,60,{maxWidth:cardW-8});
  e.text(`Reverse Charge (RCM): ${taxAmtNum>0?"No (Forward Charge)":"Yes - 5% by Recipient"}`,rx+4,65,{maxWidth:cardW-8});
  e.text(`Place of Supply: ${custState||compState}`,rx+4,70,{maxWidth:cardW-8});

  const J=o.map(f=>p.map(ie=>cleanTxt(f[ie.key])));
  P(e,{
    startY:79,
    head:[p.map(f=>cleanTxt(f.header||""))],
    body:J,
    theme:"striped",
    headStyles:{fillColor:r,textColor:255,fontStyle:"bold",fontSize:8.2,cellPadding:2.6},
    styles:{fontSize:7.8,cellPadding:2.5,font:"helvetica",overflow:"linebreak"},
    alternateRowStyles:{fillColor:[248,250,252]},
    columnStyles:{[p.length-1]:{halign:"right",fontStyle:"bold",cellWidth:28}}
  });

  let m=e.lastAutoTable.finalY+7;
  if(m>ph-82){e.addPage();m=20;}

  const formatAmt=(val)=>"Rs. "+Number(val||0).toLocaleString("en-IN");
  const grossVal=Number(t.subtotal||t.total_amount||0);
  const advVal=Number(t.advance_received||0);
  const splitVal=Number(t.split_paid||0);
  const munVal=Number(t.munsiyana||0);
  const tdsVal=Number(t.tds_deduction||0);
  const dmgVal=Number(t.damage_deduction||0);
  const othVal=Number(t.other_deduction||0);
  const netVal=Number(t.net_payable!==undefined?t.net_payable:t.total_amount||0);

  const rxLabel=pw-60,rxVal=pw-14;
  let ty=m;
  const drawRow=(lbl,val,color=c,bold=false)=>{
    e.setFont("helvetica",bold?"bold":"normal"); e.setFontSize(7.8); e.setTextColor(...c);
    e.text(lbl,rxLabel,ty,{align:"right"});
    e.setFont("helvetica","bold"); e.setTextColor(...color);
    e.text(val,rxVal,ty,{align:"right"});
    ty+=4.4;
  };
  drawRow("Gross Billable:",formatAmt(grossVal),[0,0,0],true);
  if(taxAmtNum>0){
    const sameState=!custGst||custGst.startsWith("36");
    if(sameState){
      drawRow(`CGST (${taxRateNum/2}%):`,formatAmt(taxAmtNum/2),[0,0,0]);
      drawRow(`SGST (${taxRateNum/2}%):`,formatAmt(taxAmtNum/2),[0,0,0]);
    }else{
      drawRow(`IGST (${taxRateNum}%):`,formatAmt(taxAmtNum),[0,0,0]);
    }
  }
  if(advVal>0) drawRow(`Less: Advance${t.advance_utr?" ("+cleanTxt(t.advance_utr).slice(0,12)+")":""}:`,"- "+formatAmt(advVal),[5,150,105]);
  if(splitVal>0) drawRow("Less: Part Payments:","- "+formatAmt(splitVal),[5,150,105]);
  if(munVal>0) drawRow("Less: Munsiyana:","- "+formatAmt(munVal),[180,83,9]);
  if(tdsVal>0) drawRow("Less: TDS Deducted:","- "+formatAmt(tdsVal),[180,83,9]);
  if(dmgVal>0) drawRow("Less: Damage / Shortage:","- "+formatAmt(dmgVal),[190,18,60]);
  if(othVal>0) drawRow("Less: Other Deductions:","- "+formatAmt(othVal),[190,18,60]);

  ty+=1.5;
  const boxW=90,boxLeft=pw-14-boxW;
  e.setFillColor(...r); e.roundedRect(boxLeft,ty-4.2,boxW,9.5,1.6,1.6,"F");
  e.setFont("helvetica","bold"); e.setFontSize(8.5); e.setTextColor(255,255,255);
  e.text(D==="PAID"?"TOTAL PAID:":"NET BALANCE PAYABLE:",boxLeft+3.5,ty+2,{align:"left"});
  e.text(formatAmt(netVal),pw-17.5,ty+2,{align:"right"});
  ty+=8.5;

  let u=m-1;
  e.setFont("helvetica","bold"); e.setFontSize(8.2); e.setTextColor(...r);
  e.text("BANK DETAILS (NEFT / RTGS / IMPS):",14,u);
  const K=cleanTxt(a?.bank_name||l.bank_name||"HDFC BANK");
  const Z=cleanTxt(a?.account_name||l.account_name||y).toUpperCase();
  const ee=cleanTxt(a?.account_number||l.account_number||"50200117182677");
  const te=cleanTxt(a?.ifsc_code||l.ifsc_code||"HDFC0004480");
  const oe=cleanTxt(a?.branch_name||l.branch_name||"GHATKESAR BRANCH");
  e.setFont("helvetica","normal"); e.setFontSize(7.5); e.setTextColor(...c);
  e.text(`Bank: ${K} | Branch: ${oe}`,14,u+4.5,{maxWidth:96});
  e.text(`A/C Name: ${Z}`,14,u+8.5,{maxWidth:96});
  e.text(`A/C No: ${ee}  |  IFSC: ${te}`,14,u+12.5,{maxWidth:96});

  const wordsY=Math.max(ty+1,u+19);
  e.setFillColor(...C); e.roundedRect(14,wordsY-3.5,pw-28,8.5,1.5,1.5,"F");
  e.setDrawColor(...x); e.roundedRect(14,wordsY-3.5,pw-28,8.5,1.5,1.5,"D");
  e.setFont("helvetica","bold"); e.setFontSize(7.2); e.setTextColor(...h);
  e.text("AMOUNT IN WORDS:",17,wordsY+1.6);
  e.setFont("helvetica","bold"); e.setFontSize(7.4); e.setTextColor(...r);
  e.text(`Rupees ${numToWordsIN(netVal)} Only`,44,wordsY+1.6,{maxWidth:pw-62});

  let d=wordsY+8;
  if(d>ph-42){e.addPage();d=22;}
  e.setDrawColor(...x); e.line(14,d,pw-14,d);

  e.setFont("helvetica","bold"); e.setFontSize(7.3); e.setTextColor(...r);
  e.text(taxAmtNum>0?"GST Declaration: Reverse Charge (RCM): No - Forward Charge GST by Supplier.":"GST Declaration: Reverse Charge (RCM) Applicable - GST @ 5% payable by Recipient (GTA SAC 996511).",14,d+4.5,{maxWidth:122});
  e.setFont("helvetica","bold"); e.setFontSize(7.5); e.setTextColor(...r);
  e.text("Terms & Conditions:",14,d+11.5);
  e.setFont("helvetica","normal"); e.setFontSize(7); e.setTextColor(...c);
  e.text(`1. Payment is due within ${termsLabel.replace("Credit Account / ","")}.\n2. Interest @ 18% p.a. applies on overdue balances.\n3. All disputes subject to Hyderabad jurisdiction.`,14,d+15.5);

  const ne=cleanTxt(a?.signatory_name||l.signatory_name||"Vinod Kumar Rathod");
  const ae=cleanTxt(a?.signatory_title||l.signatory_title||"Managing Director");
  let includeSig=i.includeSignature;
  if(includeSig===undefined&&(g==="invoice"||g==="payment_request")){
    includeSig=(typeof window!=="undefined"&&window.confirm)?window.confirm("Do you need signature on the invoice?\n\nClick [OK] for With Signature\nClick [Cancel] for Without Signature"):true;
  }
  const hasSigImg=Boolean(T&&includeSig!==false);
  e.setFont("helvetica","bold"); e.setFontSize(7.2); e.setTextColor(...r);
  if(hasSigImg){
    try{
      const sigData=(typeof T==="object"&&T.data)?T.data:T;
      const sigRatio=(typeof T==="object"&&T.ratio&&T.ratio>0)?T.ratio:(1118/484);
      const sigH=17,sigW=Math.min(44,sigH*sigRatio);
      e.addImage(sigData,"PNG",pw-14-sigW,d+3.5,sigW,sigH);
    }catch(_){}
    e.setDrawColor(...x); e.line(pw-62,d+21.5,pw-14,d+21.5);
    e.setFont("helvetica","normal"); e.setFontSize(6.9); e.setTextColor(...c);
    e.text(`${ne} (${ae})`,pw-14,d+25,{align:"right"});
  }else{
    e.text(`For ${y}`,pw-14,d+6,{align:"right"});
    e.setDrawColor(...x); e.line(pw-62,d+21.5,pw-14,d+21.5);
    e.setFont("helvetica","normal"); e.setFontSize(6.9); e.setTextColor(...c);
    e.text(`${ne} (${ae}) | Authorized Signatory`,pw-14,d+25,{align:"right"});
  }
}else if(g==="quote"&&w){const t=w,n=[15,23,42],r=[217,119,6],h=[71,85,105],c=[226,232,240];e.setFillColor(...n),e.rect(0,0,e.internal.pageSize.width,7,"F"),e.setFillColor(...r),e.rect(0,7,e.internal.pageSize.width,1.5,"F");const C=a?.company_name||"JAI BHAVANI CARGO",x=a?.company_address||"Plot No 3, Patel Nagar, Ghatkesar",l=a?.company_phone||"+91 7794072244",y=a?.company_email||"vinod@jaibhavanicargo.com";e.setFont("helvetica","bold"),e.setFontSize(18),e.setTextColor(...n),e.text(C,14,20),e.setFont("helvetica","normal"),e.setFontSize(8.5),e.setTextColor(...h),e.text(x,14,25),e.text(`Phone: ${l} | Email: ${y}`,14,29),e.setFont("helvetica","bold"),e.setFontSize(16),e.setTextColor(...n),e.text("FREIGHT QUOTATION",e.internal.pageSize.width-14,20,{align:"right"}),e.setFont("helvetica","normal"),e.setFontSize(9),e.setTextColor(...h),e.text(`Quote No: ${t.quote_number}`,e.internal.pageSize.width-14,26,{align:"right"});const F=o.map(b=>p.map(_=>String(b[_.key]||"")));P(e,{startY:50,head:[p.map(b=>b.header)],body:F,theme:"striped",headStyles:{fillColor:n,textColor:255,fontStyle:"bold",fontSize:9}})}else{e.setFontSize(16),e.setTextColor(15,23,42),e.text(Y,14,15),e.setFontSize(12),e.setTextColor(71,85,105),e.text(v,14,23);const t=o.map(n=>p.map(r=>String(n[r.key]||"")));N&&t.push(p.map(n=>N[n.key]?String(N[n.key]):"")),P(e,{startY:30,head:[p.map(n=>n.header)],body:t,theme:"grid",headStyles:{fillColor:[15,23,42],textColor:255}})}const O=e.internal.getNumberOfPages();for(let t=1;t<=O;t++)e.setPage(t),e.setFontSize(7.5),e.setTextColor(148,163,184),e.text(`Page ${t} of ${O} — Jai Bhavani Cargo Enterprise System (Official Document)`,e.internal.pageSize.width/2,e.internal.pageSize.height-8,{align:"center"});return e.output("blob")}catch(e){throw console.error("PDF generation failed:",e),e}},Se=(o,s,i="Sheet1")=>{try{const e=A.json_to_sheet(o);if(o.length>0){const w=Object.keys(o[0]).map(v=>({wch:Math.max(v.length+5,15)}));e["!cols"]=w}const g=A.book_new();A.book_append_sheet(g,e,i);const S=re(g,{bookType:"xlsx",type:"array"});return new Blob([S],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}catch(e){throw console.error("Excel generation failed:",e),new Error("Failed to generate Excel")}};export{Se as a,pe as d,ce as f,ue as g};
