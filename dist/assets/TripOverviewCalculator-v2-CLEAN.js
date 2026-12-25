import{r as a,j as e,bs as Qe,ai as ue,cx as U,aP as k,a6 as Xe,bt as Ge,bu as Je,aQ as Ue,ak as he,a4 as Ye,aE as Ze,b$ as pe,a2 as es}from"./vendor-react-Bs5V2qFE.js";import{B as c,n as ss,s as ts,v as be,x as ge,C,o as L,q as P,r as I,O as V,L as n,I as d,X as x,D as fe,a as je,b as Ne,c as ve,d as as,S as ye,e as we,g as ke,h as Ce,i as Y,j as _e,t as i,p as Se}from"./index-F7L3R9.js";import{S as p}from"./slider-MQ0bc9CC.js";import{R as rs,T as ls,B as ns,C as os}from"./generateCategoricalChart-BEnIo3F8.js";import{B as ds}from"./BarChart-DOVIJigh.js";import{C as is}from"./CartesianGrid-BCC_9QQg.js";import{X as cs,Y as xs}from"./YAxis-C3vl7O1m.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";
function JbcLocAutocomplete({locations:locs=[],placeholder:ph="Search location...",onPick,compact}){
  const[q,setQ]=a.useState("");
  const[open,setOpen]=a.useState(!1);
  const terms=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches=(locs||[]).filter(loc=>{
    if(terms.length===0)return!0;
    const hay=[loc.name,loc.city,loc.state,loc.category,loc.address].filter(Boolean).join(" ").toLowerCase();
    return terms.every(t=>hay.includes(t));
  }).slice(0,40);
  const pick=loc=>{
    onPick&&onPick(loc);
    setQ(compact?"":(loc.name+(loc.city?", "+loc.city:"")));
    setOpen(!1);
  };
  return a.createElement("div",{className:"relative "+(compact?"w-44":"w-full")},
    a.createElement("div",{className:"relative flex items-center"},
      a.createElement("input",{
        type:"text",
        value:q,
        placeholder:ph,
        onFocus:()=>setOpen(!0),
        onBlur:()=>setTimeout(()=>setOpen(!1),170),
        onChange:ev=>{setQ(ev.target.value);setOpen(!0);},
        onKeyDown:ev=>{if(ev.key==="Enter"&&matches.length>0){ev.preventDefault();pick(matches[0]);}else if(ev.key==="Escape"){setOpen(!1);}},
        className:(compact?"h-6 px-2 pr-5 text-[10px] rounded ":"w-full h-8 px-2.5 pr-7 text-[11px] rounded-lg ")+"w-full border border-cyan-500/30 bg-slate-950 text-cyan-300 placeholder:text-cyan-400/60 focus:outline-none focus:border-cyan-400"
      }),
      q&&a.createElement("button",{type:"button",onMouseDown:ev=>{ev.preventDefault();setQ("");setOpen(!0);},className:"absolute right-1.5 text-[10px] text-slate-400 hover:text-white cursor-pointer"},"✕")
    ),
    open&&a.createElement("div",{className:"absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 shadow-2xl z-50 divide-y divide-slate-800/70"},
      matches.length===0
        ?a.createElement("div",{className:"px-3 py-2 text-[11px] text-slate-400"},"No matching locations found")
        :matches.map(loc=>a.createElement("button",{
          key:loc.id,
          type:"button",
          onMouseDown:ev=>{ev.preventDefault();pick(loc);},
          className:"w-full text-left px-2.5 py-1.5 hover:bg-cyan-500/15 text-[11px] flex items-center justify-between gap-2 cursor-pointer"
        },
          a.createElement("span",{className:"text-slate-100 font-medium truncate"},loc.name+(loc.city?" — "+loc.city:"")),
          loc.category&&a.createElement("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 shrink-0"},loc.category)
        ))
    )
  );
}
const ORR_IC=[{id:"1",code:"1",name:"Kokapet"},{id:"1A",code:"1A",name:"Neopolis"},{id:"2",code:"2",name:"Edula nagulapally"},{id:"3",code:"3",name:"Patancheru"},{id:"4",code:"4",name:"Sultanpur"},{id:"4A",code:"4A",name:"Mallampet"},{id:"5",code:"5",name:"Dindigal / Saragudem"},{id:"6",code:"6",name:"Medchal"},{id:"7",code:"7",name:"Shamirpet"},{id:"8",code:"8",name:"Keesara"},{id:"9",code:"9",name:"Ghatkesar"},{id:"10",code:"10",name:"Taramptipet"},{id:"11",code:"11",name:"Pedda Amberpet"},{id:"12",code:"12",name:"Bonguluru"},{id:"13",code:"13",name:"Raviryal"},{id:"14",code:"14",name:"Tukkuguda"},{id:"15",code:"15",name:"Pedda Golconda"},{id:"16",code:"16",name:"Shamshabad"},{id:"17",code:"17",name:"Rajendra Nagar"},{id:"18",code:"18",name:"TGPA"},{id:"18A",code:"18A",name:"Narsingi"},{id:"19",code:"19",name:"Nanakramguda"}];
const ORR_CATS=[{id:"car_jeep_van_lmv",label:"Car / Jeep / Van / LMV"},{id:"lcv_minibus",label:"LCV / Mini Bus"},{id:"bus_2axle",label:"Bus / 2 Axle Truck"},{id:"truck_3axle",label:"3 Axle Commercial Truck"},{id:"heavy_4_6axle",label:"Heavy Machinery / 4-6 Axle Truck"},{id:"oversized_7plus",label:"Oversized Vehicle (7+ Axles)"}];
const ORR_MAP={"1":0,"1A":1,"2":2,"3":3,"4":4,"4A":5,"5":6,"6":7,"7":8,"8":9,"9":10,"10":11,"11":12,"12":13,"13":14,"14":15,"15":16,"16":17,"17":18,"18":19,"18A":20,"19":21};
const ORR_M1=[[0,10,30,50,70,80,100,120,140,170,170,150,140,110,90,80,60,50,30,20,10,10],[10,0,20,40,60,80,90,110,130,160,180,160,140,110,100,80,60,50,30,20,10,20],[30,20,0,20,40,50,70,90,110,140,160,180,170,140,120,110,90,70,60,50,40,40],[50,40,20,0,20,30,50,70,90,120,140,160,170,160,140,130,110,90,80,70,60,60],[70,60,40,20,0,10,30,50,70,100,120,140,150,180,160,150,130,110,100,90,80,80],[80,80,50,30,10,0,10,40,60,80,100,120,140,170,170,160,140,130,110,100,90,100],[100,90,70,50,30,10,0,20,40,70,90,110,130,150,170,180,160,140,130,110,100,110],[120,110,90,70,50,40,20,0,20,50,70,90,100,130,150,160,180,160,150,140,130,130],[140,130,110,90,70,60,40,20,0,30,50,70,80,110,130,140,160,180,170,160,150,150],[170,160,140,120,100,80,70,50,30,0,20,40,60,80,100,110,130,150,160,170,170,180],[170,180,160,140,120,100,90,70,50,20,0,20,40,60,80,90,110,130,140,150,160,180],[150,160,180,160,140,120,110,90,70,40,20,0,20,40,60,70,90,110,120,140,150,160],[140,140,170,170,150,140,130,100,80,60,40,20,0,30,50,60,80,90,110,120,130,140],[110,110,140,160,180,170,150,130,110,80,60,40,30,0,20,30,50,60,80,90,100,110],[90,100,120,140,160,170,170,150,130,100,80,60,50,20,0,10,30,50,60,70,80,100],[80,80,110,130,150,160,180,160,140,110,90,70,60,30,10,0,20,30,50,60,70,90],[60,60,90,110,130,140,160,180,160,130,110,90,80,50,30,20,0,10,30,40,50,70],[50,50,70,90,110,130,140,160,180,150,130,110,90,60,50,30,10,0,20,30,40,50],[30,30,60,80,100,110,130,150,170,160,140,120,110,80,60,50,30,20,0,10,20,40],[20,20,50,70,90,100,110,140,160,170,150,140,120,90,70,60,40,30,10,0,10,20],[10,10,40,60,80,90,100,130,150,170,160,150,130,100,80,70,50,40,20,10,0,10],[10,20,40,60,80,100,110,130,150,180,180,160,140,110,100,90,70,50,40,20,10,0]];
const ORR_M2=[[0,10,40,80,110,130,150,190,220,270,280,250,220,180,150,130,100,70,50,30,10,20],[10,0,40,70,100,130,150,180,220,260,290,250,230,180,160,140,100,80,60,40,20,30],[40,40,0,30,60,90,110,140,180,220,260,290,270,220,190,170,140,120,90,70,60,70],[80,70,30,0,30,50,80,110,150,190,220,250,280,250,230,210,170,150,130,110,90,100],[110,100,60,30,0,20,40,80,110,160,190,220,250,290,260,240,210,180,160,140,120,130],[130,130,90,50,20,0,20,60,90,140,170,200,220,270,280,260,230,210,180,160,150,160],[150,150,110,80,40,20,0,40,70,110,150,180,200,250,280,280,250,230,200,180,170,180],[190,180,140,110,80,60,40,0,30,80,110,140,170,210,240,260,290,260,240,220,200,210],[220,220,180,150,110,90,70,30,0,40,80,110,130,180,210,230,260,280,270,250,240,250],[270,260,220,190,160,140,110,80,40,0,30,60,90,140,160,180,210,240,260,280,280,290],[280,290,260,220,190,170,150,110,80,30,0,30,60,100,130,150,180,210,230,250,270,290],[250,250,290,250,220,200,180,140,110,60,30,0,30,70,100,120,150,170,200,220,230,260],[220,230,270,280,250,220,200,170,130,90,60,30,0,50,70,90,120,150,170,190,210,230],[180,180,220,250,290,270,250,210,180,140,100,70,50,0,30,50,80,100,130,150,160,190],[150,160,190,230,260,280,280,240,210,160,130,100,70,30,0,20,50,80,100,120,140,160],[130,140,170,210,240,260,280,260,230,180,150,120,90,50,20,0,30,60,80,100,110,140],[100,100,140,170,210,230,250,290,260,210,180,150,120,80,50,30,0,20,50,70,80,110],[70,80,120,150,180,210,230,260,280,240,210,170,150,100,80,60,20,0,20,40,60,80],[50,60,90,130,160,180,200,240,270,260,230,200,170,130,100,80,50,20,0,20,40,60],[30,40,70,110,140,160,180,220,250,280,250,220,190,150,120,100,70,40,20,0,20,40],[10,20,60,90,120,150,170,200,240,280,270,230,210,160,140,110,80,60,40,20,0,20],[20,30,70,100,130,160,180,210,250,290,290,260,230,190,160,140,110,80,60,40,20,0]];
const ORR_M3=[[0,10,80,140,190,230,270,340,400,470,500,440,390,310,260,230,170,130,90,50,20,40],[10,0,70,130,180,220,260,320,380,460,510,450,410,320,280,240,180,140,100,60,40,50],[80,70,0,60,110,150,190,260,320,400,450,510,470,390,340,310,250,210,170,130,100,120],[140,130,60,0,60,100,140,200,260,340,400,450,500,450,400,370,310,270,220,190,160,180],[190,180,110,60,0,40,80,140,200,280,340,390,440,510,460,420,370,320,280,250,220,240],[230,220,150,100,40,0,40,100,160,240,300,350,400,480,500,460,410,360,320,290,260,280],[270,260,190,140,80,40,0,60,120,200,260,310,360,440,490,500,450,400,360,330,300,320],[340,320,260,200,140,100,60,0,60,140,200,250,300,380,430,460,510,470,420,390,360,380],[400,380,320,260,200,160,120,60,0,80,140,190,240,320,370,400,460,500,480,450,420,440],[470,460,400,340,280,240,200,140,80,0,60,110,160,240,290,320,380,420,470,500,500,520],[500,510,450,400,340,300,260,200,140,60,0,50,100,180,230,270,320,360,410,440,470,510],[440,450,510,450,390,350,310,250,190,110,50,0,50,130,180,210,270,310,350,390,420,460],[390,410,470,500,440,400,360,300,240,160,100,50,0,80,130,170,220,260,310,340,370,410],[310,320,390,450,510,480,440,380,320,240,180,130,80,0,50,80,140,180,230,260,290,330],[260,280,340,400,460,500,490,430,370,290,230,180,130,50,0,40,90,130,180,210,240,280],[230,240,310,370,420,460,500,460,400,320,270,210,170,80,40,0,60,100,140,170,200,240],[170,180,250,310,370,410,450,510,460,380,320,270,220,140,90,60,0,40,90,120,150,190],[130,140,210,270,320,360,400,470,500,420,360,310,260,180,130,100,40,0,40,80,110,150],[90,100,170,220,280,320,360,420,480,470,410,350,310,230,180,140,90,40,0,30,60,100],[50,60,130,190,250,290,330,390,450,500,440,390,340,260,210,170,120,80,30,0,30,70],[20,40,100,160,220,260,300,360,420,500,470,420,370,290,240,200,150,110,60,30,0,40],[40,50,120,180,240,280,320,380,440,520,510,460,410,330,280,240,190,150,100,70,40,0]];
const ORR_M4=[[0,10,100,180,250,300,350,430,510,610,640,570,510,400,340,290,220,170,110,70,30,60],[10,0,90,160,240,290,340,420,500,600,650,580,520,420,360,310,240,180,130,80,50,70],[100,90,0,70,150,200,250,330,410,510,580,650,610,510,440,400,330,270,210,170,130,160],[180,160,70,0,70,130,170,260,330,440,510,580,640,580,520,470,400,350,290,250,210,230],[250,240,150,70,0,50,100,180,260,360,440,510,570,650,590,540,470,420,360,320,280,310],[300,290,200,130,50,0,50,130,210,310,380,460,510,620,640,600,530,470,410,370,330,360],[350,340,250,170,100,50,0,80,160,260,340,410,470,570,630,650,570,520,460,420,380,410],[430,420,330,260,180,130,80,0,80,180,250,320,380,490,550,600,660,600,550,500,460,490],[510,500,410,330,260,210,160,80,0,100,180,250,310,410,470,520,590,650,620,580,540,570],[610,600,510,440,360,310,260,180,100,0,70,140,200,310,370,420,490,540,600,640,640,670],[640,650,580,510,440,380,340,250,180,70,0,70,130,240,300,340,420,470,530,570,610,660],[570,580,650,580,510,460,410,320,250,140,70,0,60,170,230,270,350,400,460,500,540,590],[510,520,610,640,570,510,470,380,310,200,130,60,0,110,170,210,290,340,400,440,480,530],[400,420,510,580,650,620,570,490,410,310,240,170,110,0,60,110,180,230,290,330,370,420],[340,360,440,520,590,640,630,550,470,370,300,230,170,60,0,50,120,170,230,270,310,360],[290,310,400,470,540,600,650,600,520,420,340,270,210,110,50,0,70,130,180,230,260,320],[220,240,330,400,470,530,570,660,590,490,420,350,290,180,120,70,0,50,110,150,190,240],[170,180,270,350,420,470,520,600,650,540,470,400,340,230,170,130,50,0,60,100,140,190],[110,130,210,290,360,410,460,550,620,600,530,460,400,290,230,180,110,60,0,40,80,130],[70,80,170,250,320,370,420,500,580,640,570,500,440,330,270,230,150,100,40,0,40,90],[30,50,130,210,280,330,380,460,540,640,610,540,480,370,310,260,190,140,80,40,0,50],[60,70,160,230,310,360,410,490,570,670,660,590,530,420,360,320,240,190,130,90,50,0]];
const ORR_M5=[[0,20,150,250,360,430,500,620,730,880,920,820,730,580,490,420,320,240,160,100,40,80],[20,0,130,230,340,410,480,600,710,860,940,840,750,600,510,440,340,260,180,120,70,100],[150,130,0,110,210,290,360,470,590,730,840,940,880,730,640,570,470,390,310,250,190,230],[250,230,110,0,110,180,250,370,480,630,730,830,920,830,750,680,570,500,420,350,300,330],[360,340,210,110,0,70,150,260,370,520,630,730,810,940,850,780,680,600,520,460,400,440],[430,410,290,180,70,0,70,190,300,450,550,650,740,890,930,860,750,680,600,530,480,510],[500,480,360,250,150,70,0,120,230,380,480,580,670,820,910,930,830,750,670,600,550,580],[620,600,470,370,260,190,120,0,110,260,360,470,550,700,790,860,940,860,780,720,670,700],[730,710,590,480,370,300,230,110,0,150,250,360,440,590,680,750,850,930,890,830,780,810],[880,860,730,630,520,450,380,260,150,0,110,210,290,450,530,600,700,780,860,930,930,960],[920,940,840,730,630,550,480,360,250,110,0,100,190,340,430,500,600,680,760,820,870,950],[820,840,940,830,730,650,580,470,360,210,100,0,90,240,330,390,500,570,660,720,770,850],[730,750,880,920,810,740,670,550,440,290,190,90,0,150,240,310,410,490,570,630,690,760],[580,600,730,830,940,890,820,700,590,450,340,240,150,0,90,160,260,340,420,480,530,610],[490,510,640,750,850,930,910,790,680,530,430,330,240,90,0,70,170,250,330,390,450,520],[420,440,570,680,780,860,930,860,750,600,500,390,310,160,70,0,100,180,260,320,380,450],[320,340,470,570,680,750,830,940,850,700,600,500,410,260,170,100,0,80,160,220,280,350],[240,260,390,500,600,680,750,860,930,780,680,570,490,340,250,180,80,0,80,140,200,270],[160,180,310,420,520,600,670,780,890,860,760,660,570,420,330,260,160,80,0,60,120,190],[100,120,250,350,460,530,600,720,830,930,820,720,630,480,390,320,220,140,60,0,50,130],[40,70,190,300,400,480,550,670,780,930,870,770,690,530,450,380,280,200,120,50,0,70],[80,100,230,330,440,510,580,700,810,960,950,850,760,610,520,450,350,270,190,130,70,0]];
const ORR_M6=[[0,30,180,310,440,530,610,760,890,1070,1120,990,890,700,600,510,390,290,200,120,50,100],[30,0,150,280,410,500,590,730,870,1050,1140,1020,920,730,620,540,420,320,220,150,80,120],[180,150,0,130,260,350,430,580,710,890,1020,1140,1070,880,780,690,570,470,380,300,230,280],[310,280,130,0,130,220,300,450,580,760,890,1010,1120,1010,910,820,700,600,510,430,360,410],[440,410,260,130,0,90,180,320,450,630,760,890,990,1140,1040,950,830,730,630,560,490,530],[530,500,350,220,90,0,90,230,360,540,670,800,900,1080,1130,1040,920,820,720,650,580,620],[610,590,430,300,180,90,0,140,280,460,590,710,810,1000,1110,1130,1000,910,810,730,670,710],[760,730,580,450,320,230,140,0,130,310,440,570,670,860,960,1050,1150,1050,950,880,810,850],[890,870,710,580,450,360,280,130,0,180,310,430,540,720,830,910,1040,1130,1090,1010,950,990],[1070,1050,890,760,630,540,460,310,180,0,130,250,360,540,650,730,860,950,1050,1130,1130,1170],[1120,1140,1020,890,760,670,590,440,310,130,0,120,230,410,520,600,730,820,920,1000,1060,1150],[990,1020,1140,1010,890,800,710,570,430,250,120,0,100,290,400,480,600,700,800,870,940,1030],[890,920,1070,1120,990,900,810,670,540,360,230,100,0,180,290,370,500,600,690,770,840,930],[700,730,880,1010,1140,1080,1000,860,720,540,410,290,180,0,110,190,310,410,510,580,650,740],[600,620,780,910,1040,1130,1110,960,830,650,520,400,290,110,0,80,210,300,400,480,540,630],[510,540,690,820,950,1040,1130,1050,910,730,600,480,370,190,80,0,120,220,320,390,460,550],[390,420,570,700,830,920,1000,1150,1040,860,730,600,500,310,210,120,0,100,190,270,340,430],[290,320,470,600,730,820,910,1050,1130,950,820,700,600,410,300,220,100,0,100,170,240,330],[200,220,380,510,630,720,810,950,1090,1050,920,800,690,510,400,320,190,100,0,80,140,230],[120,150,300,430,560,650,730,880,1010,1130,1000,870,770,580,480,390,270,170,80,0,70,160],[50,80,230,360,490,580,670,810,950,1130,1060,940,840,650,540,460,340,240,140,70,0,90],[100,120,280,410,530,620,710,850,990,1170,1150,1030,930,740,630,550,430,330,230,160,90,0]];
const ORR_ALL_M={car_jeep_van_lmv:ORR_M1,lcv_minibus:ORR_M2,bus_2axle:ORR_M3,truck_3axle:ORR_M4,heavy_4_6axle:ORR_M5,oversized_7plus:ORR_M6};
function calcOrrToll(o,d,v="bus_2axle",t="single"){
  const oi=ORR_MAP[o],di=ORR_MAP[d];
  if(oi===undefined||di===undefined)return{singleFare:0,returnFare24h:0,selectedFare:0,savings:0};
  const m=ORR_ALL_M[v]||ORR_M3;
  const s=m[oi][di]||0;
  const r=s===0?0:Math.round(s*1.5);
  const sav=s===0?0:(s*2)-r;
  return{singleFare:s,returnFare24h:r,selectedFare:t==="return24h"?r:s,savings:sav,origin:ORR_IC[oi],destination:ORR_IC[di]};
}

const DARK_MAP_STYLES=[];
let gmSdkPromise=null;
function loadGoogleMapsSdk(key){
  if(!key)return Promise.resolve(null);
  if(window.google?.maps?.places)return Promise.resolve(window.google.maps);
  if(gmSdkPromise)return gmSdkPromise;
  gmSdkPromise=new Promise((resolve)=>{
    const s=document.createElement("script");
    s.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places,geometry`;
    s.async=!0;s.defer=!0;
    s.onload=()=>resolve(window.google?.maps||null);
    s.onerror=()=>resolve(null);
    document.head.appendChild(s);
  });
  return gmSdkPromise;
}
let leafletPromise=null;
function loadLeafletSdk(){
  if(window.L)return Promise.resolve(window.L);
  if(leafletPromise)return leafletPromise;
  leafletPromise=new Promise((resolve)=>{
    if(!document.getElementById("jbc-leaflet-css")){
      const link=document.createElement("link");
      link.id="jbc-leaflet-css";
      link.rel="stylesheet";
      link.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    const sc=document.createElement("script");
    sc.src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    sc.async=!0;
    sc.onload=()=>resolve(window.L||null);
    sc.onerror=()=>resolve(null);
    document.head.appendChild(sc);
  });
  return leafletPromise;
}
function decodePolyline(enc){
  if(!enc)return[];
  let idx=0,lat=0,lng=0,pts=[];
  while(idx<enc.length){
    let b,shift=0,res=0;
    do{b=enc.charCodeAt(idx++)-63;res|=(b&31)<<shift;shift+=5;}while(b>=32);
    lat+=(res&1)?~(res>>1):(res>>1);
    shift=0;res=0;
    do{b=enc.charCodeAt(idx++)-63;res|=(b&31)<<shift;shift+=5;}while(b>=32);
    lng+=(res&1)?~(res>>1):(res>>1);
    pts.push({lat:lat/1e5,lng:lng/1e5});
  }
  return pts;
}

function gs(){const s=a,ia=Qe,ca=U,de=k,ma=Xe,ua=Ge,pa=Je,ba=Ue,xa=he,fa=Ye,ga=Ze,va=pe,Na=es,N=c,ha=ss,ya=ts,Mt=be,Rt=ge,S=C,B=L,$=P,Ca=I,M=V,r=n,m=d,g=x,Ft=fe,Lt=je,Bt=Ne,It=ve,$t=as,Pt=_e,ze=ye,qe=we,We=ke,et=Ce,j=Y,u=i,jt=Se,Q=p,wa=rs,ka=ls,Ta=ns,Sa=os,Da=ds,_a=is,Ma=cs,Ra=xs,[Fa,Et]=s.useState("custom"),[La,Ot]=s.useState("custom"),[E,G]=s.useState("oneway"),[v,X]=s.useState(3),[h,tt]=s.useState(!0),[D,at]=s.useState(!0),[ie,Z]=s.useState([500]),[R,ce]=s.useState([94.5]),[O,ee]=s.useState([4.5]),[me,A]=s.useState([1200]),[te,ue]=s.useState([500]),[xe,Te]=s.useState(18e3),[ae,st]=s.useState([3]),[ot,At]=s.useState(500),[rt,Ba]=s.useState(!1),[De,Kt]=s.useState("1"),[Me,Vt]=s.useState("16"),[nt,Ia]=s.useState("bus_2axle"),[Re,Ht]=s.useState("single"),[$a,zt]=s.useState(!1),[F,lt]=s.useState(32e3),[K,dt]=s.useState(1),[it,Fe]=s.useState(22e3),[ct,Le]=s.useState(36e3),[mt,Be]=s.useState(9e3),[permitsAnnual,setPermitsAnnual]=s.useState(15e3),[Pa,Ie]=s.useState(!1),[ut,qt]=s.useState(!1),[w,H]=s.useState({routeName:"",vehicleNumber:""}),[Wt,ja]=s.useState([]),[pt,Ea]=s.useState([]),[bt,Oa]=s.useState([]),[Aa,Jt]=s.useState(!1),[Qt,xt]=s.useState("calculator"),[l,$e]=s.useState(null),
[fleetPresets,setFleetPresets]=s.useState([]),
[selectedTruckObj,setSelectedTruckObj]=s.useState(null),
[payloadTons,setPayloadTons]=s.useState(9),
[deadheadKm,setDeadheadKm]=s.useState(0),
[rateMode,setRateMode]=s.useState("lumpsum"),
[targetMarginPct,setTargetMarginPct]=s.useState(""),
[mapOpen,setMapOpen]=s.useState(!0),
[mapsConfig,setMapsConfig]=s.useState({enabled:!1,browserKey:""}),
[gmOrigin,setGmOrigin]=s.useState(""),
[gmDest,setGmDest]=s.useState(""),
[gmStops,setGmStops]=s.useState([]),
[gmResult,setGmResult]=s.useState(null),
[dirLocations,setDirLocations]=s.useState([]),
[gmLoading,setGmLoading]=s.useState(!1),
[gmSavingPreset,setGmSavingPreset]=s.useState(!1),
[ghatApplied,setGhatApplied]=s.useState(!1),
[corridorBenchmark,setCorridorBenchmark]=s.useState(null),
[quoteModalOpen,setQuoteModalOpen]=s.useState(!1),
[quoteCustomer,setQuoteCustomer]=s.useState({name:"",phone:"",email:""}),
[savingQuote,setSavingQuote]=s.useState(!1),
[monthlyTrips,setMonthlyTrips]=s.useState(1),
[calcMode,setCalcMode]=s.useState("duration"),
leafletMapRef=s.useRef(null),
leafletLayerRef=s.useRef(null),
mapDivRef=s.useRef(null),
mapInstanceRef=s.useRef(null),
polylineRef=s.useRef(null),
markersRef=s.useRef([]),
originInputRef=s.useRef(null),
destInputRef=s.useRef(null),Pe=async()=>{Jt(!0);try{const t=await(await fetch("/hcgi/api/trip-calculations/list")).json();t.success?Oa(t.calculations||[]):u.error(t.error||"Failed to fetch saved calculations")}catch{u.error("Failed to load saved calculations")}finally{Jt(!1)}},Ka=async e=>{if(window.confirm("Are you sure you want to delete this saved calculation report?"))try{const b=await(await fetch(`/hcgi/api/trip-calculations/${e}`,{method:"DELETE"})).json();b.success?(u.success("Report deleted successfully"),Pe()):u.error(b.error||"Failed to delete report")}catch{u.error("Failed to delete report. Connection error.")}},Gt=e=>{G("oneway"),at(!1),Z([e.distance||500]),ce([e.fuel_price||94.5]),ee([e.mileage||4.5]),A([e.tolls||1200]),ue([e.driver_expenses||1200]),Te(0),st([e.tyre_depreciation_rate||3]),Fe(e.vehicle_emi||0),Le(e.insurance||0),Be(e.quarterly_tax||0),tt(!1),lt(e.freight_revenue||32e3),dt(e.tds_rate!==void 0?e.tds_rate:1),setCalcMode((e.monthly_trips&&Number(e.monthly_trips)>1)?"monthly":"duration"),setMonthlyTrips(Math.max(1,Number(e.monthly_trips)||1)),H({routeName:e.route_name||"",vehicleNumber:e.vehicle_number||""}),xt("calculator"),u.success(`Loaded parameters for Route: ${e.route_name}`)};s.useEffect(()=>{(async()=>{try{const[e,t,fp,mc]=await Promise.all([jt.collection("routes").getFullList({sort:"route_name",$autoCancel:!1}),jt.collection("trucks").getFullList({sort:"truck_number",$autoCancel:!1}),fetch("/hcgi/api/trip-calculations/fleet-presets").then(r=>r.json()).catch(()=>({presets:[]})),fetch("/hcgi/api/maps/config").then(r=>r.json()).catch(()=>({enabled:!1,browserKey:""}))]);ja(e),Ea(t),fp?.presets&&setFleetPresets(fp.presets),mc?.browserKey&&setMapsConfig({enabled:!!mc.enabled,browserKey:mc.browserKey})}catch(e){console.error("Failed to load routes/trucks:",e)}})(),Pe()},[]);
s.useEffect(()=>{fetch("/api/locations?parent_category=FREIGHT_SITE").then(r=>r.json()).then(d=>{if(d&&d.success&&Array.isArray(d.data))setDirLocations(d.data.filter(l=>{const p=String(l.parent_category||"").toUpperCase(),c=String(l.category||"").toUpperCase();return p==="FREIGHT_SITE"||(!p&&["WAREHOUSE","INDUSTRY","HUB","CLIENT_SITE"].includes(c))}))}).catch(()=>{})},[]);
s.useEffect(()=>{
  if(!mapOpen)return;
  let active=!0;
  loadLeafletSdk().then((L)=>{
    if(!active||!L||!mapDivRef.current)return;
    if(leafletMapRef.current&&leafletMapRef.current.getContainer()!==mapDivRef.current){
      try{leafletMapRef.current.remove()}catch{}
      leafletMapRef.current=null;
      leafletLayerRef.current=null;
    }
    if(!leafletMapRef.current){
      mapDivRef.current.innerHTML="";
      const lm=L.map(mapDivRef.current,{zoomControl:!0,attributionControl:!1}).setView([17.385,78.4867],6);
      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",{maxZoom:19}).addTo(lm);
      leafletMapRef.current=lm;
      leafletLayerRef.current=L.layerGroup().addTo(lm);
      setTimeout(()=>{try{lm.invalidateSize()}catch{}},120);
    }
    const lm=leafletMapRef.current,lg=leafletLayerRef.current;
    if(lm&&lg){
      lg.clearLayers();
      const path=gmResult?.overviewPolyline?decodePolyline(gmResult.overviewPolyline):[];
      const latLngs=path.map(pt=>[pt.lat,pt.lng]);
      if(latLngs.length>0){
        L.polyline(latLngs,{color:"#f59e0b",weight:4,opacity:.92}).addTo(lg);
        const sPt=gmResult.originCoords?[gmResult.originCoords.lat,gmResult.originCoords.lng]:latLngs[0];
        const ePt=gmResult.destinationCoords?[gmResult.destinationCoords.lat,gmResult.destinationCoords.lng]:latLngs[latLngs.length-1];
        const mkIcon=(lbl,bg)=>L.divIcon({className:"",html:`<div style="width:24px;height:24px;border-radius:9999px;background:${bg};color:#020617;font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)">${lbl}</div>`,iconSize:[24,24],iconAnchor:[12,12]});
        if(sPt)L.marker(sPt,{icon:mkIcon("A","#10b981")}).addTo(lg);
        if(ePt)L.marker(ePt,{icon:mkIcon("B","#f59e0b")}).addTo(lg);
        try{lm.fitBounds(L.latLngBounds(latLngs),{padding:[28,28]})}catch{}
      }
      setTimeout(()=>{try{lm.invalidateSize()}catch{}},80);
    }
  });
  return()=>{active=!1};
},[mapOpen,gmResult]);
const fetchCorridorBenchmark=async(orig,dest)=>{
  if(!orig||!dest){setCorridorBenchmark(null);return;}
  try{
    const r=await fetch(`/hcgi/api/trip-calculations/corridor-benchmark?origin=${encodeURIComponent(orig)}&destination=${encodeURIComponent(dest)}`).then(x=>x.json());
    if(r?.success&&r.count>0)setCorridorBenchmark(r);else setCorridorBenchmark(null);
  }catch{setCorridorBenchmark(null);}
};
const handleComputeGoogleRoute=async()=>{
  if(!gmOrigin.trim()||!gmDest.trim()){u.error("Please enter both Origin and Destination.");return;}
  setGmLoading(!0);setGhatApplied(!1);
  try{
    const ax=selectedTruckObj?.axle_multiplier||2.2;
    const res=await fetch("/hcgi/api/maps/route",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({origin:gmOrigin.trim(),destination:gmDest.trim(),intermediates:gmStops.map(x=>x.trim()).filter(Boolean),axleMultiplier:ax})});
    const d=await res.json();
    if(!res.ok||!d.success){u.error(d.error||"Could not map route via Google Maps.");return;}
    setGmResult(d);
    const km=Math.round(Number(d.distanceKm)||0);
    if(km>0){
      Z([Math.min(5e3,km)]);
      const totalKmForDays=E==="roundtrip"?km*2:km;
      X(Math.max(1,Math.ceil(totalKmForDays/380+(totalKmForDays>700?.5:0))));
    }
    if(Number(d.estimatedTollInr)>0)A([Math.round(Number(d.estimatedTollInr))]);
    const shortO=gmOrigin.split(",")[0].trim(),shortD=gmDest.split(",")[0].trim();
    H(f=>({...f,routeName:`${shortO} → ${shortD}`}));
    fetchCorridorBenchmark(shortO,shortD);
    u.success(`Mapped ${km} km (${d.durationText}) • Est. Tolls ₹${d.estimatedTollInr||0}`);
  }catch{u.error("Google Maps route lookup failed.");}finally{setGmLoading(!1);}
};
const handleSaveRoutePreset=async()=>{
  if(!gmOrigin.trim()||!gmDest.trim()){u.error("Map an Origin and Destination first.");return;}
  setGmSavingPreset(!0);
  try{
    const shortO=gmOrigin.split(",")[0].trim(),shortD=gmDest.split(",")[0].trim();
    const rName=w.routeName||`${shortO} - ${shortD}`;
    const rCode=`RT-${Date.now().toString().slice(-4)}`;
    const created=await jt.collection("routes").create({route_name:rName,route_code:rCode,origin:shortO,destination:shortD,distance_km:ie[0]||0,fastag_charge:me[0]||0,is_round_trip:E==="roundtrip"},{$autoCancel:!1});
    ja(prev=>[...prev,created]);
    Et(created.id);
    u.success(`Saved "${rName}" to Route Presets!`);
  }catch(err){u.error(err?.message||"Failed to save route preset.");}finally{setGmSavingPreset(!1);}
};
const handleApplyGhatMileage=()=>{
  if(ghatApplied)return;
  ee(([curr])=>[Math.max(1.5,Math.round((curr-.5)*10)/10)]);
  setGhatApplied(!0);
  u.info("Applied -0.5 KM/L Ghat section mileage adjustment");
};const Va=e=>{if(Et(e),e==="custom")return;const t=Wt.find(f=>f.id===e);if(!t)return;const b=Number(t.distance_km||t.distance||0);b>0&&(Z([Math.min(5e3,b)]),X(Math.max(1,Math.ceil((t.is_round_trip?b*2:b)/380)))),t.fastag_charge>0&&A([Number(t.fastag_charge)]),t.is_round_trip&&G("roundtrip"),t.origin&&setGmOrigin(t.origin),t.destination&&setGmDest(t.destination),(t.origin&&t.destination)&&fetchCorridorBenchmark(t.origin,t.destination),H(f=>({...f,routeName:t.route_name||f.routeName})),u.success(`Loaded route: ${t.route_name}`)},Ha=e=>{if(Ot(e),e==="custom"){setSelectedTruckObj(null);return;}const trk=pt.find(J=>J.id===e);const normNum=s=>String(s||"").replace(/\s+/g,"").toUpperCase();const fp=fleetPresets.find(J=>J.id===e||(trk?.truck_number&&normNum(J.truck_number)===normNum(trk.truck_number)));const t=(trk||fp)?{...(trk||{}),...(fp||{})}:null;if(!t)return;setSelectedTruckObj(t);const b=Number(t.avg_mileage_kmpl||t.avg_mileage||t.expected_mileage||t.mileage||0);b>0&&ee([b]);const f=Number(t.monthly_emi||t.emi_amount||t.emi||0),T=Number(t.annual_insurance||t.insurance_amount||t.insurance||0),q=Number(t.quarterly_tax||t.road_tax||t.tax_amount||0),np=Number(t.national_permit||t.permits_annual||t.annual_permit||t.permit_amount||0),W=Number(t.driver_salary||t.monthly_salary||0),cap=Number(t.payload_tons||t.capacity_tons||t.capacity||0);f>0&&Fe(f),T>0&&Le(T),q>0&&Be(q),np>0&&setPermitsAnnual(np),W>0&&Te(W),cap>0&&setPayloadTons(cap),H(J=>({...J,vehicleNumber:t.truck_number||J.vehicleNumber})),u.success(`Loaded ${t.truck_number}${fp?.fuel_samples?` (${fp.avg_mileage_kmpl} km/l from ${fp.fuel_samples} fuel logs)`:(b>0?` (${b} km/l)`:``)}`)},za=()=>{Et("custom"),Ot("custom"),setSelectedTruckObj(null),setPayloadTons(9),setDeadheadKm(0),setRateMode("lumpsum"),setTargetMarginPct(""),setGmResult(null),setCorridorBenchmark(null),setGhatApplied(!1),G("oneway"),setCalcMode("duration"),setMonthlyTrips(1),X(3),tt(!0),at(!0),Z([500]),ce([94.5]),ee([4.5]),A([1200]),ue([500]),Te(18e3),st([3]),At(500),lt(32e3),dt(1),Fe(22e3),Le(36e3),Be(9e3),setPermitsAnnual(15e3),H({routeName:"",vehicleNumber:""}),u.info("Calculator reset to default heavy-truck values")},ft=E==="roundtrip"?2:1,{effDays:effDays,effDistance:Ee,totalRunKm:totalRunKm,effTolls:Oe,effDriver:se,effSalary:oe,dieselLiters:Ae,fuelCost:Ke,tyreExpense:Ve,proratedEmi:qa,proratedIns:Wa,proratedTax:Ja,proratedPermit:proratedPermit,fixedOverheadTotal:He,miscTotal:gt,totalExpenses:vt,tdsAmount:Nt,netProfit:y,profitMargin:_,breakEvenFreight:ht,tierFloor15:tierFloor15,tierStd28:tierStd28,tierExpress40:tierExpress40,perTonRate:perTonRate,revPerKm:Qa,costPerKm:Yt,profitPerKm:Ut,profitPerDay:yt,chartData:Xt}=s.useMemo(()=>{const e=(ie[0]||0)*ft,dh=Math.max(0,parseFloat(deadheadKm)||0),runKm=e+dh,t=R[0]||0,b=O[0]||1,f=(me[0]||0)*ft,mTrips=calcMode==="monthly"?Math.max(1,parseInt(monthlyTrips,10)||1):1,T=calcMode==="monthly"?Math.max(1,Math.round((30/mTrips)*10)/10):Math.max(1,parseFloat(v)||1),q=D?(te[0]||0)*T:(te[0]||0)*ft,W=h?(parseFloat(xe)||0)/30*T:parseFloat(xe)||0,J=ae[0]||0,wt=parseFloat(ot)||0,aa=parseFloat(it)||0,sa=parseFloat(ct)||0,oa=parseFloat(mt)||0,npa=parseFloat(permitsAnnual)||0,ra=h?aa/30*T:aa,na=h?sa/365*T:sa,la=h?oa/90*T:oa,pa=h?npa/365*T:npa,kt=ra+na+la+pa,da=runKm/b,Tt=da*t,St=runKm*J,re=Tt+St+f+q+W+wt+kt,ne=parseFloat(F)||0,Dt=parseFloat(K)||0,_t=ne*Dt/100,le=ne-_t-re,Xa=ne>0?le/ne*100:0,Za=Dt<100?re/(1-Dt/100):re,calcTier=(mPct)=>{const denom=1-(Dt/100)-(mPct/100);return denom>.02?Math.round(re/denom):Math.round(re*1.5);},t15=calcTier(15),t28=calcTier(28),t40=calcTier(40),tons=Math.max(.5,parseFloat(payloadTons)||9),ptRate=Math.round(ne/tons),ms=e>0?ne/e:0,us=e>0?re/e:0,ps=e>0?le/e:0,bs=le/T,fs=[{name:"Fuel",value:Math.round(Tt),color:"#3b82f6"},{name:"Tolls+Batta",value:Math.round(f+q),color:"#8b5cf6"},{name:"Tyre+Misc",value:Math.round(St+wt),color:"#06b6d4"},{name:"Fixed+Sal",value:Math.round(kt+W+_t),color:"#f59e0b"},{name:"Net Profit",value:Math.max(Math.round(le),0),color:"#10b981"}];return{effDays:T,effDistance:e,totalRunKm:runKm,effTolls:f,effDriver:q,effSalary:W,dieselLiters:da,fuelCost:Tt,tyreExpense:St,proratedEmi:ra,proratedIns:na,proratedTax:la,proratedPermit:pa,fixedOverheadTotal:kt,miscTotal:wt,totalExpenses:re,tdsAmount:_t,netProfit:le,profitMargin:Xa,breakEvenFreight:Za,tierFloor15:t15,tierStd28:t28,tierExpress40:t40,perTonRate:ptRate,revPerKm:ms,costPerKm:us,profitPerKm:ps,profitPerDay:bs,chartData:fs}},[ie,deadheadKm,R,O,me,te,xe,D,ae,ot,it,ct,mt,permitsAnnual,F,K,E,v,h,payloadTons,calcMode,monthlyTrips]),buildClientSafeQuoteText=()=>{
  const orig=(gmOrigin||w.routeName?.split("→")[0]||w.routeName?.split("-")[0]||"Origin").trim();
  const dest=(gmDest||w.routeName?.split("→")[1]||w.routeName?.split("-")[1]||"Destination").trim();
  const vSpec=selectedTruckObj?.truck_name||w.vehicleNumber||"Commercial Closed Container";
  const tons=Math.max(.5,parseFloat(payloadTons)||9);
  const fr=Number(F)||0;
  return [
    "*JAI BHAVANI CARGO — FREIGHT QUOTATION*",
    `Route: ${orig} → ${dest} (${E==="roundtrip"?"Round-Trip":"1-Way"} • ${Ee} km)`,
    `Vehicle Specs: ${vSpec} (${tons} Ton Payload)`,
    `Transit Estimate: ${calcMode==="monthly"?`${monthlyTrips} Trips/Mo (~${effDays}d/trip)`:`${v} Day(s)`}`,
    `Quoted Freight (Lump Sum): ${o(fr)} (₹${perTonRate.toLocaleString("en-IN")} / Ton)`,
    `GST / Tax Note: GST extra under RCM (5%) or Forward Charge as applicable`,
    `Detention Terms: Free 12 hrs at loading/unloading; ₹1,500/day detention thereafter`,
    "Please confirm placement to lock vehicle availability."
  ].join("\n");
},handleCopyClientQuote=()=>{
  navigator.clipboard.writeText(buildClientSafeQuoteText());
  u.success("Client-safe quote copied (internal costs & margins hidden)!");
},handleWhatsAppClientQuote=()=>{
  const msg=buildClientSafeQuoteText();
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,"_blank","noopener,noreferrer");
},handleSaveToQuotes=async(ev)=>{
  ev?.preventDefault?.();
  setSavingQuote(!0);
  try{
    const orig=(gmOrigin||w.routeName?.split("→")[0]||w.routeName?.split("-")[0]||"Hyderabad").trim();
    const dest=(gmDest||w.routeName?.split("→")[1]||w.routeName?.split("-")[1]||"Destination").trim();
    const tons=Math.max(.5,parseFloat(payloadTons)||9);
    const fr=Number(F)||0;
    const zone=Ee<=100?"Zone A (Local - up to 100km)":Ee<=500?"Zone B (Regional - 101 to 500km)":Ee<=1500?"Zone C (National - 501 to 1500km)":"Zone D (Long Haul - over 1500km)";
    await jt.collection("quotes").create({
      quote_number:`QT-${Date.now().toString().slice(-6)}`,
      customer_name:quoteCustomer.name.trim()||"Draft B2B Inquiry",
      customer_email:quoteCustomer.email.trim()||"",
      customer_phone:quoteCustomer.phone.trim()||"",
      origin:orig,
      destination:dest,
      destination_zone:zone,
      truck_size:selectedTruckObj?.truck_name||w.vehicleNumber||"32 FT SXL",
      container_type:selectedTruckObj?.truck_name||w.vehicleNumber||"32 FT SXL",
      actual_weight:Math.round(tons*1000),
      chargeable_weight:Math.round(tons*1000),
      weight_charge:fr,
      total_price:fr,
      notes:`${E==="roundtrip"?"Round-Trip":"1-Way"} (${Ee} km, ${effDays}d) • ₹${perTonRate.toLocaleString("en-IN")}/Ton • GST under RCM/FC • Detention ₹1,500/day after 12h`,
      status:"Draft"
    },{$autoCancel:!1});
    u.success("Saved draft quote to Quotes & B2B Contracts!");
    setQuoteModalOpen(!1);
    setQuoteCustomer({name:"",phone:"",email:""});
  }catch(err){
    u.error(err?.message||"Failed to save to Quotes & B2B Contracts.");
  }finally{setSavingQuote(!1);}
},o=e=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(e||0),z=s.useMemo(()=>calcOrrToll(De,Me,nt,Re),[De,Me,nt,Re]),Ga=()=>{z&&(A([z.selectedFare]),zt(!0),setTimeout(()=>zt(!1),1800),u.success(`Applied ORR toll \u20B9${z.selectedFare}`))},Ya=()=>{const e=w.routeName||"Custom Route",t=w.vehicleNumber||"Fleet Truck",b=["*JAI BHAVANI CARGO - TRIP ESTIMATE*",`Route: ${e} (${E==="roundtrip"?"Round-Trip":"1-Way"}, ${effDays} Days)`,`Truck: ${t} \u2022 Distance: ${Ee} km`,`Freight Quote: ${o(F)} (TDS ${K}%: -${o(Nt)})`,`Fuel: ${o(Ke)} (${Ae.toFixed(0)}L @ \u20B9${R[0]}/L, ${O[0]} km/L)`,`Tolls: ${o(Oe)} | Batta: ${o(se)} | Salary(${effDays}d): ${o(oe)}`,`Tyre+Misc: ${o(Ve+gt)} | Fixed(${effDays}d): ${o(He)}`,`*Total Cost: ${o(vt)}* (\u20B9${Yt.toFixed(1)}/km)`,`*Net Profit: ${o(y)} (${_.toFixed(1)}% \u2022 ${o(yt)}/day)*`,`Break-Even Freight: ${o(ht)}`].join(`
`);navigator.clipboard.writeText(b),u.success("Trip summary copied to clipboard!")},Ua=async e=>{if(e.preventDefault(),!w.routeName){u.error("Route Name is required to save calculation.");return}qt(!0);try{const t={route_name:w.routeName,vehicle_number:w.vehicleNumber==="none"?"":w.vehicleNumber,distance:Ee,fuel_price:R[0],mileage:O[0],tolls:Oe,driver_expenses:se+Math.round(oe),tyre_depreciation_rate:ae[0],tyre_expense:Ve,fuel_cost:Ke,vehicle_emi:Math.round(qa),insurance:Math.round(Wa),quarterly_tax:Math.round(Ja),freight_revenue:parseFloat(F)||0,total_expenses:vt,net_profit:y,profit_margin:_,tds_rate:parseFloat(K)||0,tds_amount:Nt},f=await(await fetch("/hcgi/api/trip-calculations/save",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)})).json();f.success?(u.success("Trip calculation report saved!"),Ie(!1),Pe()):u.error(f.error||"Failed to save calculation.")}catch{u.error("Failed to save calculation. Connection error.")}finally{qt(!1)}},Ct=Math.max(1,parseFloat(F)||1),Zt=Math.min(100,Math.round(Ke/Ct*100)),ea=Math.min(100,Math.round((Oe+se)/Ct*100)),ta=Math.min(100,Math.round((He+oe+Ve+gt)/Ct*100));return a.createElement("div",{className:"p-4 sm:p-6 max-w-7xl mx-auto space-y-5 animate-in fade-in duration-500"},a.createElement(ia,null,a.createElement("title",null,"Trip Overview Calculator | Logistics Hub")),a.createElement("div",{className:"flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-card via-card to-primary/5 p-4 sm:p-5 rounded-2xl border border-border shadow-sm"},a.createElement("div",null,a.createElement("h1",{className:"text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5"},a.createElement(ca,{className:"w-6 h-6 text-primary"}),"Trip Overview Calculator"),a.createElement("p",{className:"text-muted-foreground mt-0.5 text-xs sm:text-sm"},"Simulate route profitability, diesel consumption, daily driver & fixed cost proration, and break-even freight.")),a.createElement("div",{className:"flex items-center gap-2 flex-wrap w-full md:w-auto"},Qt==="calculator"?a.createElement(a.Fragment,null,a.createElement(N,{type:"button",variant:"outline",size:"sm",onClick:za,className:"rounded-xl h-9 text-xs"},"Reset"),a.createElement(N,{type:"button",variant:"outline",size:"sm",onClick:Ya,className:"rounded-xl h-9 text-xs"},"Copy Quote"),a.createElement(N,{type:"button",size:"sm",onClick:()=>Ie(!0),className:"rounded-xl font-bold h-9 text-xs shadow-sm"},"Save Calculation")):a.createElement(N,{type:"button",size:"sm",onClick:()=>xt("calculator"),className:"rounded-xl font-bold h-9 gap-1.5"},a.createElement(de,{className:"w-4 h-4"})," Back to Calculator"))),a.createElement(ha,{value:Qt,onValueChange:e=>{xt(e),e==="reports"&&Pe()},className:"w-full"},a.createElement(ya,{className:"bg-muted/50 p-1 mb-5 flex h-auto rounded-xl max-w-sm"},a.createElement(Mt,{value:"calculator",className:"gap-2 px-5 py-2 rounded-lg data-[state=active]:shadow-sm w-1/2 text-xs font-bold"},"Calculator"),a.createElement(Mt,{value:"reports",className:"gap-2 px-5 py-2 rounded-lg data-[state=active]:shadow-sm w-1/2 text-xs font-bold"},"Saved Reports (",bt.length,")")),a.createElement(Rt,{value:"calculator",className:"space-y-5 m-0"},a.createElement(S,{className:"border-border bg-card/85 shadow-sm"},a.createElement(M,{className:"p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end"},a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[11px] font-bold text-muted-foreground"},"Load Route Preset"),a.createElement(ze,{value:Fa,onValueChange:Va},a.createElement(qe,{className:"h-9 bg-background text-xs rounded-xl"},a.createElement(We,{placeholder:"Custom Route"})),a.createElement(et,null,a.createElement(j,{value:"custom"},"Custom / Manual Route"),Wt.map(e=>a.createElement(j,{key:e.id,value:e.id},e.route_name," (",e.distance_km||0," km)"))))),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[11px] font-bold text-muted-foreground"},"Load Truck Preset"),a.createElement(ze,{value:La,onValueChange:Ha},a.createElement(qe,{className:"h-9 bg-background text-xs rounded-xl"},a.createElement(We,{placeholder:"Custom Truck"})),a.createElement(et,null,a.createElement(j,{value:"custom"},"Custom / Any Truck"),pt.map(e=>a.createElement(j,{key:e.id,value:e.id},e.truck_number," ",e.truck_name?`(${e.truck_name})`:""))))),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[11px] font-bold text-muted-foreground"},"Trip Mode"),a.createElement("div",{className:"grid grid-cols-2 gap-1 bg-muted/40 p-1 rounded-xl border border-border/60 h-9"},a.createElement("button",{type:"button",onClick:()=>G("oneway"),className:g("rounded-lg text-xs font-bold transition cursor-pointer",E==="oneway"?"bg-primary text-primary-foreground shadow-sm":"text-muted-foreground hover:text-foreground")},"1-Way"),a.createElement("button",{type:"button",onClick:()=>G("roundtrip"),className:g("rounded-lg text-xs font-bold transition cursor-pointer",E==="roundtrip"?"bg-amber-500 text-slate-950 shadow-sm":"text-muted-foreground hover:text-foreground")},"Round-Trip (2\xD7)"))),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[11px] font-bold text-muted-foreground"},"Calculate By"),a.createElement("div",{className:"grid grid-cols-2 gap-1 bg-muted/40 p-1 rounded-xl border border-border/60 h-9"},a.createElement("button",{type:"button",onClick:()=>setCalcMode("duration"),className:g("rounded-lg text-[11px] font-bold transition cursor-pointer",calcMode==="duration"?"bg-cyan-500 text-slate-950 shadow-sm":"text-muted-foreground hover:text-foreground")},"Trip Duration"),a.createElement("button",{type:"button",onClick:()=>setCalcMode("monthly"),className:g("rounded-lg text-[11px] font-bold transition cursor-pointer",calcMode==="monthly"?"bg-emerald-500 text-slate-950 shadow-sm":"text-muted-foreground hover:text-foreground")},"Trips / Month"))),calcMode==="duration"?a.createElement("div",{className:"space-y-1"},a.createElement("div",{className:"flex items-center justify-between"},a.createElement(r,{className:"text-[11px] font-bold text-muted-foreground"},"Trip Duration (Days)"),a.createElement("span",{className:"text-[10px] font-mono text-cyan-400 font-bold"},o(se+oe+He)," time-cost")),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement("button",{type:"button",onClick:()=>X(e=>Math.max(1,e-1)),className:"h-9 w-9 rounded-xl border border-border bg-background hover:bg-muted font-bold text-sm cursor-pointer"},"-"),a.createElement(m,{type:"number",min:"1",max:"60",value:v,onChange:e=>X(Math.max(1,Number(e.target.value)||1)),className:"h-9 bg-background text-xs font-mono font-bold rounded-xl text-center"}),a.createElement("button",{type:"button",onClick:()=>X(e=>Math.min(60,e+1)),className:"h-9 w-9 rounded-xl border border-border bg-background hover:bg-muted font-bold text-sm cursor-pointer"},"+"))):a.createElement("div",{className:"space-y-1"},a.createElement("div",{className:"flex items-center justify-between"},a.createElement(r,{className:"text-[11px] font-bold text-muted-foreground"},"Trips / Month"),a.createElement("span",{className:"text-[10px] font-mono text-emerald-400 font-bold"},monthlyTrips>1?`×${monthlyTrips}/mo (${effDays}d/trip)`:"1/mo")),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement("button",{type:"button",onClick:()=>setMonthlyTrips(e=>Math.max(1,e-1)),className:"h-9 w-9 rounded-xl border border-border bg-background hover:bg-muted font-bold text-sm cursor-pointer"},"-"),a.createElement(m,{type:"number",min:"1",max:"200",value:monthlyTrips,onChange:e=>setMonthlyTrips(Math.max(1,Number(e.target.value)||1)),className:"h-9 bg-background text-xs font-mono font-bold rounded-xl text-center"}),a.createElement("button",{type:"button",onClick:()=>setMonthlyTrips(e=>Math.min(200,e+1)),className:"h-9 w-9 rounded-xl border border-border bg-background hover:bg-muted font-bold text-sm cursor-pointer"},"+"))))),
a.createElement(S,{className:"border-border bg-slate-900/80 shadow-sm overflow-hidden"},
  a.createElement("div",{className:"px-4 py-3 flex items-center justify-between border-b border-border/50 bg-slate-950/60"},
    a.createElement("div",{className:"flex items-center gap-2.5 flex-wrap"},
      a.createElement("span",{className:"text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5"},a.createElement(ma,{className:"w-4 h-4"}),"Google Maps Route Builder"),
      gmResult&&a.createElement("span",{className:"text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"},`${gmResult.distanceKm} km • ${gmResult.durationHours} hrs`),
      gmResult?.highways?.map(hw=>a.createElement("span",{key:hw,className:"text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30"},hw)),
      gmResult?.crossesStateBorder&&a.createElement("span",{className:"text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30"},"State Border / Checkpost Buffer"),
      gmResult?.hasGhatSection&&a.createElement("button",{type:"button",onClick:handleApplyGhatMileage,className:`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${ghatApplied?"bg-emerald-500/20 text-emerald-300 border-emerald-500/40":"bg-orange-500/15 text-orange-300 border-orange-500/30 hover:bg-orange-500/25"}`},ghatApplied?"✓ Ghat -0.5 KM/L Applied":"Ghat Section • Apply -0.5 KM/L")
    ),
    a.createElement("button",{type:"button",onClick:()=>setMapOpen(p=>!p),className:"text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 cursor-pointer"},mapOpen?"Collapse":"Expand Map")
  ),
  mapOpen&&a.createElement(M,{className:"p-4 space-y-3"},
    a.createElement("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"},
      a.createElement("div",{className:"lg:col-span-5 space-y-2.5"},
        a.createElement("div",{className:"space-y-1"},
          a.createElement("label",{className:"text-[10px] font-bold uppercase text-slate-400"},"Origin (India Places)"),
          a.createElement("input",{ref:originInputRef,type:"text",value:gmOrigin,onChange:e=>setGmOrigin(e.target.value),placeholder:"e.g. Hyderabad, Telangana",className:"w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500"}),
          dirLocations.length>0?a.createElement(JbcLocAutocomplete,{locations:dirLocations,placeholder:"🔍 Search Origin from Locations Directory ("+dirLocations.length+")...",onPick:loc=>setGmOrigin(loc.name+(loc.city?", "+loc.city:""))}):a.createElement("select",{disabled:!0,className:"w-full h-8 px-2.5 rounded-lg border border-slate-800 bg-slate-950 text-[11px] text-slate-500"},a.createElement("option",{value:""},"📍 Locations Directory: No saved places yet"))
        ),
        gmStops.map((stp,idx)=>a.createElement("div",{key:idx,className:"flex items-center gap-1.5"},
          a.createElement("input",{type:"text",value:stp,onChange:e=>setGmStops(prev=>prev.map((x,i)=>i===idx?e.target.value:x)),placeholder:`Stop #${idx+1} (City / Industrial Area)`,className:"flex-1 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500"}),
          a.createElement("button",{type:"button",onClick:()=>setGmStops(prev=>prev.filter((_,i)=>i!==idx)),className:"h-8 px-2 rounded-lg bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer"},"✕")
        )),
        a.createElement("div",{className:"space-y-1"},
          a.createElement("div",{className:"flex items-center justify-between gap-2"},
            a.createElement("label",{className:"text-[10px] font-bold uppercase text-slate-400"},"Destination (India Places)"),
            a.createElement("div",{className:"flex items-center gap-2"},
              dirLocations.length>0&&a.createElement(JbcLocAutocomplete,{locations:dirLocations,compact:!0,placeholder:"🔍 + Stop ("+dirLocations.length+")",onPick:loc=>setGmStops(prev=>[...prev,loc.name+(loc.city?", "+loc.city:"")])}),
              a.createElement("button",{type:"button",onClick:()=>setGmStops(prev=>[...prev,""]),className:"text-[10px] font-bold text-amber-400 hover:underline cursor-pointer"},"+ Add Waypoint")
            )
          ),
          a.createElement("input",{ref:destInputRef,type:"text",value:gmDest,onChange:e=>setGmDest(e.target.value),placeholder:"e.g. Bengaluru, Karnataka",className:"w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500"}),
          dirLocations.length>0?a.createElement(JbcLocAutocomplete,{locations:dirLocations,placeholder:"🔍 Search Destination from Locations Directory ("+dirLocations.length+")...",onPick:loc=>setGmDest(loc.name+(loc.city?", "+loc.city:""))}):a.createElement("select",{disabled:!0,className:"w-full h-8 px-2.5 rounded-lg border border-slate-800 bg-slate-950 text-[11px] text-slate-500"},a.createElement("option",{value:""},"📍 Locations Directory: No saved places yet"))
        ),
        a.createElement("div",{className:"flex flex-wrap items-center gap-2 pt-1"},
          a.createElement(N,{type:"button",size:"sm",onClick:handleComputeGoogleRoute,disabled:gmLoading,className:"rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-8 px-3.5 cursor-pointer"},gmLoading?"Mapping...":"Map Route & Auto-Fill KM / Tolls"),
          a.createElement(N,{type:"button",variant:"outline",size:"sm",onClick:handleSaveRoutePreset,disabled:gmSavingPreset,className:"rounded-xl border-slate-700 text-slate-200 hover:bg-slate-800 text-xs h-8 px-3 cursor-pointer"},gmSavingPreset?"Saving...":"Save as Route Preset"),
          (gmOrigin&&gmDest)&&a.createElement("a",{href:`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(gmOrigin)}&destination=${encodeURIComponent(gmDest)}`,target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1 h-8 px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold"},"🗺️ Open in Google Maps")
        ),
        corridorBenchmark&&a.createElement("div",{className:"p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-[11px] text-cyan-200 flex items-center justify-between gap-2"},
          a.createElement("span",null,`Past ${corridorBenchmark.count} trip(s) on this corridor averaged ${o(corridorBenchmark.avgFreight)} freight • ${o(corridorBenchmark.avgCost)} cost`),
          a.createElement("span",{className:"font-mono font-bold text-cyan-300 shrink-0"},`${corridorBenchmark.avgDistanceKm} km`)
        )
      ),
      a.createElement("div",{className:"lg:col-span-7"},
        a.createElement("div",{ref:mapDivRef,className:"w-full h-[250px] rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden relative z-0"})
      )
    )
  )
),a.createElement("div",{className:"grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"},a.createElement("div",{className:"lg:col-span-5 space-y-5"},a.createElement(S,{className:"border-border shadow-sm bg-card"},a.createElement(B,{className:"border-b border-border/40 pb-3"},a.createElement($,{className:"flex items-center justify-between text-sm font-bold"},a.createElement("span",{className:"flex items-center gap-2"},a.createElement(ma,{className:"w-4 h-4 text-primary"})," Journey & Road Overheads"),E==="roundtrip"&&a.createElement("span",{className:"text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30"},"2\xD7 Distance & Tolls"))),a.createElement(M,{className:"space-y-4 pt-4"},a.createElement("div",{className:"space-y-2"},a.createElement("div",{className:"flex justify-between items-center"},a.createElement(r,{className:"text-xs font-semibold text-muted-foreground"},"1-Way Distance (KM)"),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement(m,{type:"number",min:"0",max:"5000",value:ie[0],onChange:e=>Z([Math.min(5e3,Math.max(0,Number(e.target.value)))]),className:"w-20 h-7 text-right px-2 font-mono font-bold text-xs bg-muted/40"}),a.createElement("span",{className:"text-[10px] text-muted-foreground font-bold"},"KM"))),a.createElement(Q,{value:ie,onValueChange:Z,max:2500,step:5})),
a.createElement("div",{className:"flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-border/60"},
  a.createElement("div",null,
    a.createElement("span",{className:"text-xs font-semibold text-slate-200 block"},"Deadhead / Empty Run (KM)"),
    a.createElement("span",{className:"text-[10px] text-slate-400"},"Empty pickup/return km factored into diesel & tyre wear")
  ),
  a.createElement("div",{className:"flex items-center gap-1.5"},
    a.createElement(m,{type:"number",min:"0",max:"2000",value:deadheadKm,onChange:e=>setDeadheadKm(Math.max(0,Number(e.target.value)||0)),className:"w-20 h-7 text-right px-2 font-mono font-bold text-xs bg-muted/40"}),
    a.createElement("span",{className:"text-[10px] text-muted-foreground font-bold"},"KM")
  )
),a.createElement("div",{className:"space-y-2"},a.createElement("div",{className:"flex justify-between items-center"},a.createElement("div",{className:"flex items-center gap-2"},a.createElement(r,{className:"text-xs font-semibold text-muted-foreground"},"Tolls (\u20B9)"),a.createElement("button",{type:"button",onClick:()=>Ba(!rt),className:"text-[10px] px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-400 border border-orange-500/30 hover:bg-orange-500/25 font-bold cursor-pointer"},rt?"Hide ORR":"ORR Calculator")),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement(m,{type:"number",min:"0",max:"20000",value:me[0],onChange:e=>A([Math.min(2e4,Math.max(0,Number(e.target.value)))]),className:"w-20 h-7 text-right px-2 font-mono font-bold text-xs bg-muted/40"}),a.createElement("span",{className:"text-[10px] text-muted-foreground font-bold"},"\u20B9"))),a.createElement(Q,{value:me,onValueChange:A,max:8e3,step:50}),rt&&a.createElement("div",{className:"p-3 bg-slate-950/70 border border-border rounded-xl space-y-2.5 mt-2"},a.createElement("div",{className:"flex items-center justify-between text-xs font-bold text-orange-400"},a.createElement("span",null,"Hyderabad ORR Toll Matrix"),a.createElement("span",{className:"text-[10px] text-muted-foreground"},"2024-25")),a.createElement("div",{className:"grid grid-cols-5 gap-1.5 items-end"},a.createElement("div",{className:"col-span-2"},a.createElement("span",{className:"text-[10px] text-muted-foreground block mb-0.5"},"Origin"),a.createElement("select",{value:De,onChange:e=>Kt(e.target.value),className:"w-full h-8 text-xs bg-muted/40 border border-border rounded-lg px-1.5 text-foreground"},ORR_IC.map(e=>a.createElement("option",{key:e.id,value:e.id,className:"bg-slate-900 text-white"},"IC ",e.code," - ",e.name)))),a.createElement("div",{className:"flex justify-center"},a.createElement("button",{type:"button",onClick:()=>{const e=De;Kt(Me),Vt(e)},className:"p-1.5 rounded-lg bg-muted/40 border border-border text-xs"},"\u21C4")),a.createElement("div",{className:"col-span-2"},a.createElement("span",{className:"text-[10px] text-muted-foreground block mb-0.5"},"Destination"),a.createElement("select",{value:Me,onChange:e=>Vt(e.target.value),className:"w-full h-8 text-xs bg-muted/40 border border-border rounded-lg px-1.5 text-foreground"},ORR_IC.map(e=>a.createElement("option",{key:e.id,value:e.id,className:"bg-slate-900 text-white"},"IC ",e.code," - ",e.name))))),a.createElement("div",{className:"grid grid-cols-2 gap-2"},a.createElement("select",{value:nt,onChange:e=>Ia(e.target.value),className:"h-8 text-xs bg-muted/40 border border-border rounded-lg px-1.5 text-foreground"},ORR_CATS.map(e=>a.createElement("option",{key:e.id,value:e.id,className:"bg-slate-900 text-white"},e.label))),a.createElement("div",{className:"grid grid-cols-2 gap-1"},a.createElement("button",{type:"button",onClick:()=>Ht("single"),className:g("rounded-lg text-[10px] font-bold border",Re==="single"?"bg-primary text-primary-foreground border-primary":"border-border text-muted-foreground")},"1-Way \u20B9",z.singleFare),a.createElement("button",{type:"button",onClick:()=>Ht("return24h"),className:g("rounded-lg text-[10px] font-bold border",Re==="return24h"?"bg-emerald-600 text-white border-emerald-600":"border-border text-muted-foreground")},"24h \u20B9",z.returnFare24h))),a.createElement("div",{className:"flex items-center justify-between pt-1"},a.createElement("span",{className:"text-sm font-black font-mono text-foreground"},"\u20B9",z.selectedFare),a.createElement(N,{type:"button",size:"sm",onClick:Ga,className:"h-7 text-xs bg-orange-600 hover:bg-orange-500 text-white"},$a?"\u2713 Applied":"Apply to Tolls")))),a.createElement("div",{className:"space-y-2"},a.createElement("div",{className:"flex justify-between items-center"},a.createElement("div",{className:"flex items-center gap-2"},a.createElement(r,{className:"text-xs font-semibold text-muted-foreground"},D?`Driver Batta (\u20B9/Day \xD7 ${v}d)`:"Driver Batta (Flat \u20B9)"),a.createElement("button",{type:"button",onClick:()=>at(!D),className:"text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 font-bold cursor-pointer"},D?"Per Day":"Flat")),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement(m,{type:"number",min:"0",max:"20000",value:te[0],onChange:e=>ue([Math.min(2e4,Math.max(0,Number(e.target.value)))]),className:"w-20 h-7 text-right px-2 font-mono font-bold text-xs bg-muted/40"}),a.createElement("span",{className:"text-[10px] text-muted-foreground font-bold"},D?"\u20B9/d":"\u20B9"))),a.createElement(Q,{value:te,onValueChange:ue,max:D?2500:1e4,step:50})))),a.createElement(S,{className:"border-border shadow-sm bg-card"},a.createElement(B,{className:"border-b border-border/40 pb-3"},a.createElement($,{className:"flex items-center gap-2 text-sm font-bold"},a.createElement(ua,{className:"w-4 h-4 text-emerald-400"})," Fuel, Mileage & Wear")),a.createElement(M,{className:"space-y-4 pt-4"},a.createElement("div",{className:"space-y-2"},a.createElement("div",{className:"flex justify-between items-center"},a.createElement(r,{className:"text-xs font-semibold text-muted-foreground"},"Truck Mileage (KM/L)"),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement(m,{type:"number",min:"0.5",max:"25",step:"0.1",value:O[0],onChange:e=>ee([Math.min(25,Math.max(.5,Number(e.target.value)))]),className:"w-20 h-7 text-right px-2 font-mono font-bold text-xs bg-muted/40"}),a.createElement("span",{className:"text-[10px] text-muted-foreground font-bold"},"KMPL"))),a.createElement(Q,{value:O,onValueChange:ee,max:15,step:.1})),a.createElement("div",{className:"space-y-2"},a.createElement("div",{className:"flex justify-between items-center"},a.createElement(r,{className:"text-xs font-semibold text-muted-foreground"},"Diesel Price (\u20B9/L)"),a.createElement("div",{className:"flex items-center gap-1.5"},a.createElement(m,{type:"number",min:"1",max:"200",step:"0.1",value:R[0],onChange:e=>ce([Math.min(200,Math.max(1,Number(e.target.value)))]),className:"w-20 h-7 text-right px-2 font-mono font-bold text-xs bg-muted/40"}),a.createElement("span",{className:"text-[10px] text-muted-foreground font-bold"},"\u20B9/L"))),a.createElement(Q,{value:R,onValueChange:ce,max:150,step:.5})),a.createElement("div",{className:"grid grid-cols-2 gap-3 pt-1"},a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[11px] font-semibold text-muted-foreground"},"Tyre Wear (\u20B9/KM)"),a.createElement(m,{type:"number",min:"0",max:"20",step:"0.5",value:ae[0],onChange:e=>st([Math.max(0,Number(e.target.value))]),className:"h-8 text-xs font-mono font-bold bg-muted/40"})),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[11px] font-semibold text-muted-foreground"},"Loading / Munsiyana (\u20B9)"),a.createElement(m,{type:"number",min:"0",value:ot,onChange:e=>At(e.target.value),className:"h-8 text-xs font-mono font-bold bg-muted/40"}))))),a.createElement(S,{className:"border-border shadow-sm bg-card"},a.createElement(B,{className:"border-b border-border/40 pb-3"},a.createElement($,{className:"flex items-center justify-between text-sm font-bold"},a.createElement("span",{className:"flex items-center gap-2"},a.createElement(pa,{className:"w-4 h-4 text-primary"})," Revenue & Time-Prorated Costs"),a.createElement("label",{className:"flex items-center gap-1.5 text-[11px] font-medium text-cyan-400 cursor-pointer"},a.createElement("input",{type:"checkbox",checked:h,onChange:e=>tt(e.target.checked),className:"rounded"}),"Prorate by ",v,"d"))),a.createElement(M,{className:"pt-4 space-y-3"},
a.createElement("div",{className:"space-y-1.5"},
  a.createElement("div",{className:"flex items-center justify-between"},
    a.createElement("span",{className:"text-[10px] font-bold uppercase tracking-wider text-slate-400"},"3-Tier Instant Quote Recommendations"),
    a.createElement("div",{className:"flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px] font-bold"},
      a.createElement("button",{type:"button",onClick:()=>setRateMode("lumpsum"),className:`px-2 py-0.5 rounded-md cursor-pointer ${rateMode==="lumpsum"?"bg-amber-500 text-slate-950":"text-slate-400 hover:text-white"}`},"Lump Sum"),
      a.createElement("button",{type:"button",onClick:()=>setRateMode("perton"),className:`px-2 py-0.5 rounded-md cursor-pointer ${rateMode==="perton"?"bg-amber-500 text-slate-950":"text-slate-400 hover:text-white"}`},"Per Ton")
    )
  ),
  a.createElement("div",{className:"grid grid-cols-3 gap-2"},
    a.createElement("button",{type:"button",onClick:()=>{lt(tierFloor15);setTargetMarginPct("15");},className:"p-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-500/50 text-left cursor-pointer transition"},
      a.createElement("span",{className:"text-[9px] font-bold uppercase text-cyan-400 block"},"Floor / Return (15%)"),
      a.createElement("span",{className:"text-xs font-black font-mono text-white"},o(tierFloor15))
    ),
    a.createElement("button",{type:"button",onClick:()=>{lt(tierStd28);setTargetMarginPct("28");},className:"p-2 rounded-xl bg-slate-950/80 border border-emerald-500/30 hover:border-emerald-400 text-left cursor-pointer transition"},
      a.createElement("span",{className:"text-[9px] font-bold uppercase text-emerald-400 block"},"Standard (28%)"),
      a.createElement("span",{className:"text-xs font-black font-mono text-white"},o(tierStd28))
    ),
    a.createElement("button",{type:"button",onClick:()=>{lt(tierExpress40);setTargetMarginPct("40");},className:"p-2 rounded-xl bg-slate-950/80 border border-amber-500/30 hover:border-amber-400 text-left cursor-pointer transition"},
      a.createElement("span",{className:"text-[9px] font-bold uppercase text-amber-400 block"},"Express Spot (40%)"),
      a.createElement("span",{className:"text-xs font-black font-mono text-white"},o(tierExpress40))
    )
  )
),
a.createElement("div",{className:"grid grid-cols-2 gap-2.5 items-end"},
  a.createElement("div",{className:"space-y-1 min-w-0"},
    a.createElement(r,{className:"text-xs font-bold text-primary whitespace-nowrap"},rateMode==="perton"?`Rate / Ton (${payloadTons}T)`:"Freight Revenue (\u20B9)"),
    rateMode==="perton"
      ?a.createElement(m,{type:"number",value:perTonRate,onChange:e=>{const ptVal=Math.max(0,Number(e.target.value)||0);lt(Math.round(ptVal*(parseFloat(payloadTons)||9)));},className:"w-full h-10 text-base font-black font-mono bg-primary/5 border-primary/30"})
      :a.createElement(m,{type:"number",value:F,onChange:e=>lt(e.target.value),className:"w-full h-10 text-base font-black font-mono bg-primary/5 border-primary/30"})
  ),
  a.createElement("div",{className:"space-y-1 min-w-0"},
    a.createElement(r,{className:"text-[11px] text-amber-400 font-bold whitespace-nowrap"},"Target Margin %"),
    a.createElement(m,{type:"number",step:"0.5",min:"0",max:"85",placeholder:"28",value:targetMarginPct,onChange:e=>{
      const vStr=e.target.value;setTargetMarginPct(vStr);
      const mVal=parseFloat(vStr);
      if(Number.isFinite(mVal)&&mVal>=0&&mVal<90){
        const denom=1-(parseFloat(K)||0)/100-(mVal/100);
        if(denom>.02)lt(Math.round(vt/denom));
      }
    },className:"w-full h-10 text-xs font-mono font-bold bg-muted/40"})
  ),
  a.createElement("div",{className:"space-y-1 min-w-0"},
    a.createElement(r,{className:"text-[11px] text-muted-foreground whitespace-nowrap"},"Tons"),
    a.createElement(m,{type:"number",step:"0.5",min:"0.5",max:"60",value:payloadTons,onChange:e=>setPayloadTons(Math.max(.5,Number(e.target.value)||1)),className:"w-full h-9 text-xs font-mono font-bold bg-muted/40"})
  ),
  a.createElement("div",{className:"space-y-1 min-w-0"},
    a.createElement(r,{className:"text-[11px] text-muted-foreground whitespace-nowrap"},"TDS %"),
    a.createElement(m,{type:"number",step:"0.1",min:"0",max:"10",value:K,onChange:e=>dt(e.target.value),className:"w-full h-9 text-xs font-mono font-bold bg-muted/40"})
  )
),
a.createElement("div",{className:"flex items-center justify-between text-[11px] text-slate-400 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800/80"},
  a.createElement("span",null,`Lump Sum: ${o(F)}`),
  a.createElement("span",{className:"font-mono font-bold text-amber-400"},`₹${perTonRate.toLocaleString("en-IN")} / Ton (${payloadTons}T)`)
),a.createElement("div",{className:"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"},a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[10px] text-muted-foreground"},h?"Driver Sal/mo":"Driver Sal"),a.createElement(m,{type:"number",value:xe,onChange:e=>Te(e.target.value),className:"h-8 text-xs font-mono bg-muted/40"})),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[10px] text-muted-foreground"},h?"EMI / mo":"Trip EMI"),a.createElement(m,{type:"number",value:it,onChange:e=>Fe(e.target.value),className:"h-8 text-xs font-mono bg-muted/40"})),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[10px] text-muted-foreground"},h?"Ins / yr":"Trip Ins"),a.createElement(m,{type:"number",value:ct,onChange:e=>Le(e.target.value),className:"h-8 text-xs font-mono bg-muted/40"})),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[10px] text-muted-foreground"},h?"Tax / qtr":"Trip Tax"),a.createElement(m,{type:"number",value:mt,onChange:e=>Be(e.target.value),className:"h-8 text-xs font-mono bg-muted/40"})),a.createElement("div",{className:"space-y-1"},a.createElement(r,{className:"text-[10px] text-muted-foreground whitespace-nowrap"},h?"Nat. Permit / yr":"Nat. Permit"),a.createElement(m,{type:"number",value:permitsAnnual,onChange:e=>setPermitsAnnual(e.target.value),className:"h-8 text-xs font-mono bg-muted/40"})))))),a.createElement("div",{className:"lg:col-span-7 space-y-5 lg:sticky lg:top-4"},a.createElement("div",{className:g("p-4 rounded-2xl border flex items-center justify-between gap-4 shadow-sm",_>=15?"bg-emerald-500/10 border-emerald-500/30 text-emerald-400":y>0?"bg-amber-500/10 border-amber-500/30 text-amber-400":"bg-rose-500/10 border-rose-500/30 text-rose-400")},a.createElement("div",null,a.createElement("h4",{className:"font-bold text-sm text-foreground"},_>=15?"Healthy Profitable Trip":y>0?"Thin Margin \u2014 Review Costs":"Loss Alert \u2014 Below Break-Even"),a.createElement("p",{className:"text-xs text-muted-foreground mt-0.5"},y>=0?`${_.toFixed(1)}% margin across ${Ee} km (${effDays}d) \u2022 ${Ae.toFixed(0)}L diesel needed.`:`Short by ${o(Math.abs(y))}. Increase freight to at least ${o(ht)}.`)),a.createElement("div",{className:"text-right shrink-0"},a.createElement("span",{className:"text-[10px] uppercase font-bold text-muted-foreground block"},"Break-Even"),a.createElement("span",{className:"font-mono font-black text-base text-foreground"},o(ht)))),
calcMode==="monthly"&&a.createElement("div",{className:"p-3.5 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 flex flex-wrap items-center justify-between gap-3"},
  a.createElement("div",null,
    a.createElement("span",{className:"text-[10px] font-bold uppercase tracking-wider text-indigo-300 block"},`📅 Monthly Projection (${monthlyTrips} Trips / Month)`),
    a.createElement("span",{className:"text-xs text-slate-300"},`${(Ee*monthlyTrips).toLocaleString("en-IN")} km/mo • ${(Ae*monthlyTrips).toFixed(0)}L diesel/mo`)
  ),
  a.createElement("div",{className:"flex items-center gap-4 text-right font-mono"},
    a.createElement("div",null,a.createElement("span",{className:"text-[9px] text-slate-400 uppercase block"},"Monthly Rev"),a.createElement("span",{className:"text-xs font-bold text-white"},o((parseFloat(F)||0)*monthlyTrips))),
    a.createElement("div",null,a.createElement("span",{className:"text-[9px] text-slate-400 uppercase block"},"Monthly Cost"),a.createElement("span",{className:"text-xs font-bold text-rose-300"},o(vt*monthlyTrips))),
    a.createElement("div",null,a.createElement("span",{className:"text-[9px] text-slate-400 uppercase block"},"Monthly Profit"),a.createElement("span",{className:`text-sm font-black ${y>=0?"text-emerald-400":"text-rose-400"}`},o(y*monthlyTrips)))
  )
),
a.createElement("div",{className:"flex flex-wrap items-center gap-2"},
  a.createElement(N,{type:"button",variant:"outline",size:"sm",onClick:handleCopyClientQuote,className:"rounded-xl border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-xs font-bold h-8 px-3 cursor-pointer"},"Copy Client Quote"),
  a.createElement(N,{type:"button",variant:"outline",size:"sm",onClick:handleWhatsAppClientQuote,className:"rounded-xl border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold h-8 px-3 cursor-pointer"},"WhatsApp Client Quote"),
  a.createElement(N,{type:"button",size:"sm",onClick:()=>setQuoteModalOpen(!0),className:"rounded-xl bg-primary hover:bg-primary/90 text-xs font-bold h-8 px-3.5 ml-auto cursor-pointer"},"Save to Quotes & B2B Contracts")
),a.createElement("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-3"},a.createElement("div",{className:g("relative overflow-hidden p-4 rounded-2xl border",y>=0?"bg-emerald-950/15 border-emerald-500/25":"bg-rose-950/15 border-rose-500/25")},a.createElement("div",{className:g("absolute top-0 left-0 w-full h-[2px]",y>=0?"bg-emerald-500":"bg-rose-500")}),a.createElement("span",{className:"text-[10px] font-bold uppercase tracking-wider text-muted-foreground"},"Net Profit"),a.createElement("p",{className:g("text-xl font-black font-mono tabular-nums mt-1",y>=0?"text-emerald-400":"text-rose-400")},o(y))),a.createElement("div",{className:"relative overflow-hidden p-4 rounded-2xl border border-border bg-card"},a.createElement("div",{className:"absolute top-0 left-0 w-full h-[2px] bg-cyan-500"}),a.createElement("span",{className:"text-[10px] font-bold uppercase tracking-wider text-muted-foreground"},"Profit Margin"),a.createElement("p",{className:g("text-xl font-black font-mono tabular-nums mt-1",_>=0?"text-emerald-400":"text-rose-400")},_.toFixed(1),"%")),a.createElement("div",{className:"relative overflow-hidden p-4 rounded-2xl border border-border bg-card"},a.createElement("div",{className:"absolute top-0 left-0 w-full h-[2px] bg-blue-500"}),a.createElement("span",{className:"text-[10px] font-bold uppercase tracking-wider text-muted-foreground"},"Total Expenses"),a.createElement("p",{className:"text-xl font-black font-mono tabular-nums text-primary mt-1"},o(vt))),a.createElement("div",{className:"relative overflow-hidden p-4 rounded-2xl border border-border bg-card"},a.createElement("div",{className:"absolute top-0 left-0 w-full h-[2px] bg-violet-500"}),a.createElement("span",{className:"text-[10px] font-bold uppercase tracking-wider text-muted-foreground"},"Profit / Day"),a.createElement("p",{className:g("text-xl font-black font-mono tabular-nums mt-1",yt>=0?"text-amber-400":"text-rose-400")},o(yt)))),a.createElement("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-muted/20 border border-border/60 text-xs"},a.createElement("div",null,a.createElement("span",{className:"text-[10px] text-muted-foreground uppercase font-bold block"},"Revenue / KM"),a.createElement("span",{className:"font-mono font-bold text-foreground text-sm tabular-nums"},"\u20B9",Qa.toFixed(2))),a.createElement("div",null,a.createElement("span",{className:"text-[10px] text-muted-foreground uppercase font-bold block"},"Cost / KM"),a.createElement("span",{className:"font-mono font-bold text-amber-400 text-sm tabular-nums"},"\u20B9",Yt.toFixed(2))),a.createElement("div",null,a.createElement("span",{className:"text-[10px] text-muted-foreground uppercase font-bold block"},"Profit / KM"),a.createElement("span",{className:g("font-mono font-bold text-sm tabular-nums",Ut>=0?"text-emerald-400":"text-rose-400")},"\u20B9",Ut.toFixed(2))),a.createElement("div",null,a.createElement("span",{className:"text-[10px] text-muted-foreground uppercase font-bold block"},"Diesel Required"),a.createElement("span",{className:"font-mono font-bold text-blue-400 text-sm tabular-nums"},Ae.toFixed(1)," L"))),a.createElement("div",{className:"p-3.5 rounded-2xl bg-card border border-border space-y-2"},a.createElement("div",{className:"flex justify-between text-[11px] font-bold text-muted-foreground"},a.createElement("span",null,"Revenue Allocation (",o(F),")"),a.createElement("span",{className:"font-mono"},"Fuel ",Zt,"% \u2022 Road ",ea,"% \u2022 Fixed+Tyre ",ta,"%")),a.createElement("div",{className:"w-full h-2.5 rounded-full bg-muted overflow-hidden flex"},a.createElement("div",{style:{width:Zt+"%",backgroundColor:"#3b82f6"}}),a.createElement("div",{style:{width:ea+"%",backgroundColor:"#8b5cf6"}}),a.createElement("div",{style:{width:ta+"%",backgroundColor:"#f59e0b"}}),y>0&&a.createElement("div",{style:{width:Math.max(0,Math.round(_))+"%",backgroundColor:"#10b981"}}))),a.createElement("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4"},a.createElement(S,{className:"border-border bg-card"},a.createElement(B,{className:"pb-2 border-b border-border/40"},a.createElement($,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground"},"Cost Breakdown (",Ee," km \u2022 ",effDays,"d)")),a.createElement(M,{className:"pt-3 space-y-2 text-xs"},a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Diesel (",Ae.toFixed(0),"L \xD7 \u20B9",R[0],")"),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(Ke))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Tolls"),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(Oe))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Driver Batta ",D?`(${effDays}d)`:""),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(se))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Driver Salary ",h?`(${effDays}d)`:""),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(oe))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Tyre Wear (\u20B9",ae[0],"/km)"),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(Ve))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Loading / Misc"),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(gt))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"EMI+Ins+Tax+NP ",h?`(${effDays}d)`:""),a.createElement("span",{className:"font-mono font-bold tabular-nums"},o(He))),a.createElement("div",{className:"flex justify-between pt-2 border-t border-border/50 text-amber-400"},a.createElement("span",null,"TDS (",K,"%)"),a.createElement("span",{className:"font-mono font-bold tabular-nums"},"-",o(Nt))))),a.createElement(S,{className:"border-border bg-card"},a.createElement(B,{className:"pb-2 border-b border-border/40"},a.createElement($,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"},a.createElement(ba,{className:"w-3.5 h-3.5"})," Expense vs Profit")),a.createElement(M,{className:"pt-3"},a.createElement("div",{style:{width:"100%",height:220}},a.createElement(wa,{width:"100%",height:220},a.createElement(Da,{data:Xt,margin:{top:10,right:8,left:8,bottom:0}},a.createElement(_a,{strokeDasharray:"3 3",vertical:!1,stroke:"rgba(255,255,255,0.06)"}),a.createElement(Ma,{dataKey:"name",axisLine:!1,tickLine:!1,tick:{fill:"#94a3b8",fontSize:10,fontWeight:700}}),a.createElement(Ra,{hide:!0}),a.createElement(ka,{contentStyle:{backgroundColor:"#0f172a",borderColor:"rgba(255,255,255,0.12)",borderRadius:"10px",fontSize:"11px",color:"#fff"},formatter:e=>[o(e),""]}),a.createElement(Ta,{dataKey:"value",radius:[6,6,0,0],maxBarSize:38},Xt.map((e,t)=>a.createElement(Sa,{key:t,fill:e.color})))))))))))),a.createElement(Rt,{value:"reports",className:"space-y-5 m-0"},a.createElement(S,{className:"border-border shadow-sm bg-card"},a.createElement(B,{className:"border-b border-border/50 pb-4"},a.createElement($,{className:"flex items-center gap-2 text-lg"},a.createElement(de,{className:"w-5 h-5 text-primary"})," Saved Simulation Reports"),a.createElement(Ca,null,"Load any past simulation into the calculator or inspect its breakdown.")),a.createElement(M,{className:"pt-5"},Aa?a.createElement("div",{className:"py-12 flex justify-center items-center text-muted-foreground gap-2"},a.createElement(xa,{className:"w-5 h-5 animate-spin text-primary"})," Loading reports..."):bt.length===0?a.createElement("div",{className:"py-12 text-center text-muted-foreground space-y-2"},a.createElement(de,{className:"w-10 h-10 mx-auto opacity-20"}),a.createElement("p",{className:"text-sm font-semibold"},"No saved calculations found")):a.createElement("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"},bt.map(e=>{const t=Number(e.net_profit)>=0;return a.createElement(S,{key:e.id,className:"border-border/60 bg-card rounded-2xl overflow-hidden flex flex-col justify-between"},a.createElement("div",{className:"p-4 space-y-3"},a.createElement("div",{className:"flex justify-between items-start gap-2 border-b border-border/40 pb-2.5"},a.createElement("div",{className:"min-w-0"},a.createElement("h4",{className:"font-bold text-sm text-foreground truncate"},e.route_name),a.createElement("p",{className:"text-[10px] text-muted-foreground font-mono uppercase"},e.vehicle_number||"No Truck Assigned")),a.createElement("span",{className:g("text-[10px] font-bold py-0.5 px-2 rounded-md border shrink-0",t?"bg-emerald-500/10 text-emerald-500 border-emerald-500/20":"bg-destructive/10 text-destructive border-destructive/20")},e.profit_margin?.toFixed(1),"%")),a.createElement("div",{className:"grid grid-cols-2 gap-2 text-xs"},a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Dist:"),a.createElement("span",{className:"font-mono font-semibold"},e.distance," km")),a.createElement("div",{className:"flex justify-between"},a.createElement("span",{className:"text-muted-foreground"},"Mileage:"),a.createElement("span",{className:"font-mono font-semibold"},e.mileage," km/l"))),a.createElement("div",{className:"bg-muted/30 border border-border/50 rounded-xl p-3 grid grid-cols-3 gap-2 text-xs"},a.createElement("div",null,a.createElement("span",{className:"text-[9px] text-muted-foreground uppercase font-bold block"},"Net Profit"),a.createElement("span",{className:g("font-bold font-mono",t?"text-emerald-500":"text-destructive")},o(e.net_profit))),a.createElement("div",{className:"text-center border-x border-border/30"},a.createElement("span",{className:"text-[9px] text-muted-foreground uppercase font-bold block"},"Cost"),a.createElement("span",{className:"font-bold font-mono"},o(e.total_expenses))),a.createElement("div",{className:"text-right"},a.createElement("span",{className:"text-[9px] text-muted-foreground uppercase font-bold block"},"Revenue"),a.createElement("span",{className:"font-bold font-mono"},o(e.freight_revenue))))),a.createElement("div",{className:"bg-muted/10 border-t border-border/50 px-4 py-2.5 flex justify-between items-center"},a.createElement("span",{className:"text-[10px] text-muted-foreground flex items-center gap-1"},a.createElement(Na,{className:"w-3 h-3"})," ",new Date(e.created).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})),a.createElement("div",{className:"flex gap-1"},a.createElement(N,{size:"sm",variant:"outline",onClick:()=>$e(e),className:"h-7 text-[11px] px-2"},a.createElement(ga,{className:"w-3 h-3 mr-1"}),"View"),a.createElement(N,{size:"sm",variant:"outline",onClick:()=>Gt(e),className:"h-7 text-[11px] px-2"},a.createElement(va,{className:"w-3 h-3 mr-1"}),"Load"),a.createElement(N,{size:"sm",variant:"ghost",onClick:()=>Ka(e.id),className:"h-7 w-7 p-0 text-destructive"},a.createElement(fa,{className:"w-3.5 h-3.5"})))))})))))),a.createElement(Ft,{open:Pa,onOpenChange:e=>!e&&Ie(!1)},a.createElement(Lt,{className:"sm:max-w-[460px] rounded-2xl bg-card border-border"},a.createElement(Bt,null,a.createElement(It,{className:"text-lg font-bold"},"Save Profitability Report"),a.createElement($t,null,"Save this simulation for future reference.")),a.createElement("form",{onSubmit:Ua,className:"space-y-4"},a.createElement("div",{className:"space-y-1.5"},a.createElement(r,{className:"text-xs font-semibold"},"Route Name *"),a.createElement(m,{required:!0,value:w.routeName,onChange:e=>H({...w,routeName:e.target.value}),placeholder:"e.g. Hyderabad to Bangalore",className:"bg-background h-10 text-sm"})),a.createElement("div",{className:"space-y-1.5"},a.createElement(r,{className:"text-xs font-semibold"},"Vehicle Number"),a.createElement(ze,{value:w.vehicleNumber||"none",onValueChange:e=>H({...w,vehicleNumber:e})},a.createElement(qe,{className:"bg-background h-10 text-sm"},a.createElement(We,{placeholder:"Select Vehicle"})),a.createElement(et,null,a.createElement(j,{value:"none"},"None / Select later"),pt.map(e=>a.createElement(j,{key:e.id,value:e.truck_number},e.truck_number))))),a.createElement(Pt,null,a.createElement(N,{type:"button",variant:"outline",onClick:()=>Ie(!1),disabled:ut},"Cancel"),a.createElement(N,{type:"submit",disabled:ut},ut?"Saving...":"Save Report"))))),a.createElement(Ft,{open:!!l,onOpenChange:e=>!e&&$e(null)},a.createElement(Lt,{className:"sm:max-w-[520px] bg-card border-border rounded-2xl"},a.createElement(Bt,null,a.createElement(It,{className:"text-lg font-bold flex items-center gap-2"},a.createElement(de,{className:"w-4 h-4 text-primary"})," ",l?.route_name),a.createElement($t,null,l?.vehicle_number||"No Truck Assigned")),l&&a.createElement("div",{className:"space-y-3 text-xs py-2"},a.createElement("div",{className:"grid grid-cols-4 gap-2 bg-muted/20 p-3 rounded-xl text-center"},a.createElement("div",null,a.createElement("span",{className:"text-muted-foreground block"},"Dist"),a.createElement("strong",null,l.distance," km")),a.createElement("div",null,a.createElement("span",{className:"text-muted-foreground block"},"Mileage"),a.createElement("strong",null,l.mileage," km/l")),a.createElement("div",null,a.createElement("span",{className:"text-muted-foreground block"},"Fuel"),a.createElement("strong",null,"\u20B9",l.fuel_price,"/L")),a.createElement("div",null,a.createElement("span",{className:"text-muted-foreground block"},"Tolls"),a.createElement("strong",null,"\u20B9",l.tolls))),a.createElement("div",{className:"space-y-1.5 p-3 border border-border rounded-xl"},a.createElement("div",{className:"flex justify-between"},a.createElement("span",null,"Freight Revenue"),a.createElement("strong",null,o(l.freight_revenue))),a.createElement("div",{className:"flex justify-between text-amber-400"},a.createElement("span",null,"TDS (",l.tds_rate||0,"%)"),a.createElement("strong",null,"-",o(l.tds_amount))),a.createElement("div",{className:"flex justify-between"},a.createElement("span",null,"Total Expenses"),a.createElement("strong",null,o(l.total_expenses))),a.createElement("div",{className:"flex justify-between pt-2 border-t border-border font-bold text-sm"},a.createElement("span",null,"Net Profit (",l.profit_margin?.toFixed(1),"%)"),a.createElement("span",{className:Number(l.net_profit)>=0?"text-emerald-400":"text-rose-400"},o(l.net_profit))))),a.createElement(Pt,null,a.createElement(N,{type:"button",variant:"outline",onClick:()=>$e(null)},"Close"),l&&a.createElement(N,{type:"button",onClick:()=>{Gt(l),$e(null)}},"Load into Calculator")))),
a.createElement(Ft,{open:quoteModalOpen,onOpenChange:e=>!e&&setQuoteModalOpen(!1)},
  a.createElement(Lt,{className:"sm:max-w-[440px] rounded-2xl bg-card border-border"},
    a.createElement(Bt,null,
      a.createElement(It,{className:"text-lg font-bold"},"Save to Quotes & B2B Contracts"),
      a.createElement($t,null,"Creates a formal Draft quote (client-safe rate only; internal costs are not exposed).")
    ),
    a.createElement("form",{onSubmit:handleSaveToQuotes,className:"space-y-3"},
      a.createElement("div",{className:"space-y-1"},
        a.createElement(r,{className:"text-xs font-semibold"},"Customer / Company Name"),
        a.createElement(m,{value:quoteCustomer.name,onChange:e=>setQuoteCustomer({...quoteCustomer,name:e.target.value}),placeholder:"e.g. Delhivery / ITC Foods (optional for Draft)",className:"bg-background h-9 text-xs"})
      ),
      a.createElement("div",{className:"grid grid-cols-2 gap-2.5"},
        a.createElement("div",{className:"space-y-1"},
          a.createElement(r,{className:"text-xs font-semibold"},"Phone"),
          a.createElement(m,{value:quoteCustomer.phone,onChange:e=>setQuoteCustomer({...quoteCustomer,phone:e.target.value}),placeholder:"+91 ...",className:"bg-background h-9 text-xs"})
        ),
        a.createElement("div",{className:"space-y-1"},
          a.createElement(r,{className:"text-xs font-semibold"},"Email"),
          a.createElement(m,{type:"email",value:quoteCustomer.email,onChange:e=>setQuoteCustomer({...quoteCustomer,email:e.target.value}),placeholder:"billing@client.com",className:"bg-background h-9 text-xs"})
        )
      ),
      a.createElement("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs flex justify-between"},
        a.createElement("span",{className:"text-slate-400"},"Quoted Lump Sum:"),
        a.createElement("span",{className:"font-mono font-bold text-amber-400"},`${o(F)} (₹${perTonRate.toLocaleString("en-IN")}/T)`)
      ),
      a.createElement(Pt,null,
        a.createElement(N,{type:"button",variant:"outline",onClick:()=>setQuoteModalOpen(!1),disabled:savingQuote},"Cancel"),
        a.createElement(N,{type:"submit",disabled:savingQuote},savingQuote?"Saving...":"Create Draft Quote")
      )
    )
  )
))}export{gs as default};
