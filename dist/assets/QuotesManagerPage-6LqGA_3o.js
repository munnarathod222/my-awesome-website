import{r as c,j as e,aP as Te,bm as ot,de as Ue,ap as He,ak as se,cx as ct,al as fe,bA as dt,a_ as Xe,aj as Je,av as Ge,ae as mt,aL as ut,d3 as Ke,a0 as pe,ce as Ze,ar as xt,ad as ht,a3 as Se,at as Ye,a1 as qe,ag as et,cc as Fe,a7 as pt,a2 as gt,cq as bt,R as ft,bs as jt,af as yt,az as Nt}from"./vendor-react-Bs5V2qFE.js";import{C as oe,O as ce,X as ie,w as le,u as ke,D as Ae,a as Pe,b as Le,c as ze,n as Re,s as Ee,v as ae,x as re,L as b,I as j,S as me,e as ue,g as xe,h as he,i as Q,B as g,b4 as _t,T as de,p as K,t as v,k as V,am as tt,a9 as vt,a3 as ve,a4 as we,a5 as Ce,a8 as H,y as st,z as at,A as ne,E as B,F as rt,G as M,aW as wt,o as Ct,q as St,b5 as kt}from"./index-DLxf9dwO.js";import{S as $e}from"./scroll-area-Cqb0ppgk.js";import{g as je,d as ye,a as nt}from"./downloadUtils-2aSgxB0V.js";import{S as it}from"./SendMailDialog-DwU-GlVi.js";import{E as Dt,a as It}from"./vendor-pdf-DtmgLs_2.js";import"./vendor-radix-BQCqNqg0.js";import"./xlsx-CNerDvZX.js";const Tt=({actualWeight:m=0,length:a=0,width:t=0,height:f=0,baseRatePerKg:N=0,zoneDistanceMultiplier:x=1,fuelSurcharge:w=0,handlingFees:S=0})=>c.useMemo(()=>{const h=Number(a)*Number(t)*Number(f)/5e3,n=Math.max(Number(m),h),D=Number(m)>=h?"Actual":"Volumetric",I=n*Number(N)*Number(x),p=I+Number(w)+Number(S);return{volumetricWeight:Number(h.toFixed(2)),chargeableWeight:Number(n.toFixed(2)),usedWeightType:D,weightCharge:Number(I.toFixed(2)),totalPrice:Number(p.toFixed(2))}},[m,a,t,f,N,x,w,S]),Ft=({calculations:m,actualWeight:a,baseRatePerKg:t,zoneMultiplier:f,fuelSurcharge:N,handlingFees:x})=>{const{volumetricWeight:w,chargeableWeight:S,usedWeightType:h,weightCharge:n,totalPrice:D}=m;return e.jsx(oe,{className:"bg-muted/30 border-muted",children:e.jsxs(ce,{className:"p-4 space-y-4",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-2",children:[e.jsx(Te,{className:"w-5 h-5 text-primary"}),e.jsx("h3",{className:"font-semibold text-lg",children:"Calculation Breakdown"})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-3 p-3 bg-card rounded-lg border border-border",children:[e.jsxs("div",{className:"flex items-center gap-2 text-sm font-medium text-muted-foreground border-b border-border pb-2",children:[e.jsx(ot,{className:"w-4 h-4"})," Weight Comparison"]}),e.jsxs("div",{className:ie("flex justify-between items-center p-2 rounded transition-colors",h==="Actual"?"bg-primary/10 ring-1 ring-primary/20":""),children:[e.jsx("span",{className:"text-sm",children:"Actual Weight"}),e.jsxs("span",{className:"font-medium",children:[Number(a).toLocaleString()," kg"]})]}),e.jsxs("div",{className:ie("flex justify-between items-center p-2 rounded transition-colors",h==="Volumetric"?"bg-primary/10 ring-1 ring-primary/20":""),children:[e.jsxs("div",{className:"flex flex-col",children:[e.jsx("span",{className:"text-sm",children:"Volumetric Weight"}),e.jsx("span",{className:"text-xs text-muted-foreground",children:"(L × W × H) / 5000"})]}),e.jsxs("span",{className:"font-medium",children:[w.toLocaleString()," kg"]})]}),e.jsxs("div",{className:"flex justify-between items-center pt-2 border-t border-border font-semibold",children:[e.jsx("span",{children:"Chargeable Weight"}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(le,{variant:"outline",className:"bg-background",children:[h," used"]}),e.jsxs("span",{className:"text-primary",children:[S.toLocaleString()," kg"]})]})]})]}),e.jsxs("div",{className:"space-y-3 p-3 bg-card rounded-lg border border-border",children:[e.jsxs("div",{className:"flex items-center gap-2 text-sm font-medium text-muted-foreground border-b border-border pb-2",children:[e.jsx(Ue,{className:"w-4 h-4"})," Pricing Breakdown"]}),e.jsxs("div",{className:"flex justify-between items-center text-sm",children:[e.jsxs("div",{className:"flex flex-col",children:[e.jsx("span",{children:"Freight Charge"}),e.jsxs("span",{className:"text-xs text-muted-foreground",children:[S,"kg × ₹",t," × ",f,"x (Zone)"]})]}),e.jsxs("span",{className:"font-medium",children:["₹",n.toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"flex justify-between items-center text-sm",children:[e.jsx("span",{children:"Fuel Surcharge"}),e.jsxs("span",{className:"font-medium",children:["₹",Number(N).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"flex justify-between items-center text-sm",children:[e.jsx("span",{children:"Handling Fees"}),e.jsxs("span",{className:"font-medium",children:["₹",Number(x).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"flex justify-between items-center pt-2 border-t border-border font-bold text-lg",children:[e.jsx("span",{children:"Total Price"}),e.jsxs("span",{className:"text-primary",children:["₹",D.toLocaleString("en-IN")]})]})]})]})]})})},Ve=[{type:"14FT",name:"14 FT Closed Container / Open Body",baseRatePerKg:3.8,maxWeightCapacity:4500,maxVolumeCapacity:15.5,description:"14ft container suitable for intra-city & express consignments."},{type:"17FT",name:"17 FT Closed Container / Open Body",baseRatePerKg:4.2,maxWeightCapacity:5500,maxVolumeCapacity:21.8,description:"17ft commercial cargo vehicle for regional light cargo."},{type:"19FT",name:"19 FT Closed Container / Open Body",baseRatePerKg:4.5,maxWeightCapacity:7500,maxVolumeCapacity:28.2,description:"19ft high-capacity container for medium consignments."},{type:"20FTSXL",name:"20 FT SXL Single Axle Container",baseRatePerKg:4.8,maxWeightCapacity:8500,maxVolumeCapacity:36.2,description:"20ft single-axle container for industrial freight."},{type:"22FTSXL",name:"22 FT SXL Single Axle Container",baseRatePerKg:5,maxWeightCapacity:9500,maxVolumeCapacity:39.8,description:"22ft single-axle container for volumetric freight."},{type:"24FTSXL",name:"24 FT SXL Single Axle Container",baseRatePerKg:5.2,maxWeightCapacity:1e4,maxVolumeCapacity:46.1,description:"Single Axle 24ft container for heavy industrial loads."},{type:"28FTSXL",name:"28 FT SXL Single Axle Container",baseRatePerKg:5.6,maxWeightCapacity:11e3,maxVolumeCapacity:53.8,description:"28ft high-cube single-axle container."},{type:"32FTSXL",name:"32 FT SXL Single Axle Container (Standard)",baseRatePerKg:6,maxWeightCapacity:9e3,maxVolumeCapacity:61.5,description:"Flagship 32ft SXL high-cube container for corporate supply chains."},{type:"32FTMXL",name:"32 FT MXL Multi Axle Heavy Container",baseRatePerKg:6.8,maxWeightCapacity:18e3,maxVolumeCapacity:61.5,description:"Multi-axle 32ft heavy-duty container for max tonnage."},{type:"40FTHQ",name:"40 FT High Cube Trailer / Container",baseRatePerKg:8,maxWeightCapacity:28e3,maxVolumeCapacity:86,description:"40ft prime mover trailer for mega freight."}],Be=[{zone:"Zone A (Local - up to 100km)",multiplier:1},{zone:"Zone B (Regional - 101 to 500km)",multiplier:1.2},{zone:"Zone C (National - 501 to 1500km)",multiplier:1.5},{zone:"Zone D (Long Haul - over 1500km)",multiplier:1.8}],De=1500,Ie=500,At=({isOpen:m,onClose:a,quote:t,onSuccess:f})=>{const{currentUser:N}=ke(),[x,w]=c.useState(!1),[S,h]=c.useState("customer"),[n,D]=c.useState({quote_number:"",customer_name:"",customer_email:"",customer_phone:"",origin:"",destination:"",destination_zone:"",truck_size:"32 FT SXL",custom_vehicle_requirement:"",container_type:"32 FT SXL",actual_weight:"",length:"",width:"",height:"",base_rate_per_kg:0,zone_distance_multiplier:1,fuel_surcharge:De,handling_fees:Ie,notes:"",status:"Draft"}),I=Tt({actualWeight:n.actual_weight||0,length:n.length||0,width:n.width||0,height:n.height||0,baseRatePerKg:n.base_rate_per_kg||0,zoneDistanceMultiplier:n.zone_distance_multiplier||1,fuelSurcharge:n.fuel_surcharge||0,handlingFees:n.handling_fees||0});c.useEffect(()=>{m&&(h("customer"),D(t?{quote_number:t.quote_number,customer_name:t.customer_name||"",customer_email:t.customer_email||"",customer_phone:t.customer_phone||"",origin:t.origin||"",destination:t.destination||"",destination_zone:t.destination_zone||"",truck_size:t.truck_size||t.container_type||"32 FT SXL",custom_vehicle_requirement:t.custom_vehicle_requirement||"",container_type:t.container_type||t.truck_size||"32 FT SXL",actual_weight:t.actual_weight||"",length:t.length||"",width:t.width||"",height:t.height||"",base_rate_per_kg:t.base_rate_per_kg||0,zone_distance_multiplier:t.zone_distance_multiplier||1,fuel_surcharge:t.fuel_surcharge??De,handling_fees:t.handling_fees??Ie,notes:t.notes||"",status:t.status||"Draft"}:{quote_number:`QT-${Date.now().toString().slice(-6)}`,customer_name:"",customer_email:"",customer_phone:"",origin:"",destination:"",destination_zone:"",truck_size:"32 FT SXL",custom_vehicle_requirement:"",container_type:"32 FT SXL",actual_weight:"",length:"",width:"",height:"",base_rate_per_kg:0,zone_distance_multiplier:1,fuel_surcharge:De,handling_fees:Ie,notes:"",status:"Draft"}))},[m,t]);const p=(o,k)=>{const z={[o]:k};if(o==="truck_size"){z.container_type=k;const y=Ve.find(E=>E.type.toLowerCase().replace(/[^a-z0-9]/g,"")===k.toLowerCase().replace(/[^a-z0-9]/g,""));y?z.base_rate_per_kg=y.baseRatePerKg:z.base_rate_per_kg=5}else if(o==="container_type"){const y=Ve.find(E=>E.type===k);y&&(z.base_rate_per_kg=y.baseRatePerKg)}if(o==="destination_zone"){const y=Be.find(E=>E.zone===k);y&&(z.zone_distance_multiplier=y.multiplier)}D(y=>({...y,...z}))},C=async o=>{o.preventDefault(),w(!0);try{const k={...n,actual_weight:Number(n.actual_weight),length:Number(n.length),width:Number(n.width),height:Number(n.height),volumetric_weight:I.volumetricWeight,chargeable_weight:I.chargeableWeight,weight_charge:I.weightCharge,total_price:I.totalPrice,created_by:N.id};t?(await K.collection("quotes").update(t.id,k,{$autoCancel:!1}),v.success("Quote updated successfully")):(await K.collection("quotes").create(k,{$autoCancel:!1}),v.success("Quote created successfully")),f&&f(),a()}catch(k){console.error(k),v.error(k?.response?.message||"Failed to save quote")}finally{w(!1)}};return e.jsx(Ae,{open:m,onOpenChange:o=>!o&&a(),children:e.jsxs(Pe,{className:"sm:max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden my-auto",children:[e.jsx(Le,{className:"px-6 py-4 border-b border-border",children:e.jsx(ze,{children:t?"Edit Quote":"Create New Quote"})}),e.jsx("form",{onSubmit:C,className:"flex flex-col flex-1 overflow-hidden",children:e.jsxs(Re,{value:S,onValueChange:h,className:"flex-1 flex flex-col overflow-hidden",children:[e.jsx("div",{className:"px-6 pt-4 border-b border-border/50",children:e.jsxs(Ee,{className:"grid w-full grid-cols-4 max-w-2xl bg-muted/50",children:[e.jsx(ae,{value:"customer",children:"1. Customer"}),e.jsx(ae,{value:"cargo",children:"2. Cargo Info"}),e.jsx(ae,{value:"rates",children:"3. Rates"}),e.jsx(ae,{value:"summary",children:"4. Summary"})]})}),e.jsxs("div",{className:"flex-1 overflow-y-auto max-h-[calc(92vh-80px)] px-6 py-4 overscroll-contain",children:[e.jsxs(re,{value:"customer",className:"space-y-4 mt-0",children:[e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"quote_number",children:"Quote Number (Auto)"}),e.jsx(j,{id:"quote_number",value:n.quote_number,readOnly:!0,className:"bg-muted"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"status",children:"Initial Status"}),e.jsxs(me,{value:n.status,onValueChange:o=>p("status",o),children:[e.jsx(ue,{id:"status",children:e.jsx(xe,{})}),e.jsxs(he,{children:[e.jsx(Q,{value:"Draft",children:"Draft"}),e.jsx(Q,{value:"Sent",children:"Sent"})]})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"customer_name",children:"Customer Name *"}),e.jsx(j,{id:"customer_name",required:!0,value:n.customer_name,onChange:o=>p("customer_name",o.target.value)})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"customer_email",children:"Email Address *"}),e.jsx(j,{id:"customer_email",type:"email",required:!0,value:n.customer_email,onChange:o=>p("customer_email",o.target.value)})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"customer_phone",children:"Phone Number"}),e.jsx(j,{id:"customer_phone",value:n.customer_phone,onChange:o=>p("customer_phone",o.target.value)})]})]}),e.jsx("div",{className:"flex justify-end pt-4",children:e.jsx(g,{type:"button",onClick:()=>h("cargo"),children:"Next: Cargo Info →"})})]}),e.jsxs(re,{value:"cargo",className:"space-y-4 mt-0",children:[e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"origin",children:"Origin *"}),e.jsx(j,{id:"origin",required:!0,value:n.origin,onChange:o=>p("origin",o.target.value)})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"destination",children:"Destination *"}),e.jsx(j,{id:"destination",required:!0,value:n.destination,onChange:o=>p("destination",o.target.value)})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"truck_size",children:"Truck Size / Vehicle Type *"}),e.jsxs(me,{required:!0,value:n.truck_size,onValueChange:o=>p("truck_size",o),children:[e.jsx(ue,{id:"truck_size",children:e.jsx(xe,{placeholder:"Select truck size"})}),e.jsx(he,{className:"max-h-[300px]",children:_t.map(o=>e.jsxs(Q,{value:o.value,children:[o.value," (",o.capacity,")"]},o.id))})]})]}),n.truck_size==="Other / Not Sure"&&e.jsxs("div",{className:"space-y-2 bg-amber-500/10 border border-amber-500/30 p-3 rounded-lg animate-in fade-in-50 duration-200",children:[e.jsx(b,{htmlFor:"custom_vehicle_requirement",className:"text-amber-400 font-bold",children:"Please specify vehicle requirement *"}),e.jsx(j,{id:"custom_vehicle_requirement",placeholder:"e.g. 10 ton, 7 ton, Open body, Container, Trailer, Refrigerated truck, Not sure...",value:n.custom_vehicle_requirement,onChange:o=>p("custom_vehicle_requirement",o.target.value)})]}),e.jsxs("div",{className:"grid grid-cols-4 gap-4",children:[e.jsxs("div",{className:"col-span-1 space-y-2",children:[e.jsx(b,{htmlFor:"actual_weight",children:"Weight (kg) *"}),e.jsx(j,{id:"actual_weight",type:"number",required:!0,min:"1",value:n.actual_weight,onChange:o=>p("actual_weight",o.target.value)})]}),e.jsxs("div",{className:"col-span-1 space-y-2",children:[e.jsx(b,{htmlFor:"length",children:"Length (cm) *"}),e.jsx(j,{id:"length",type:"number",required:!0,min:"1",value:n.length,onChange:o=>p("length",o.target.value)})]}),e.jsxs("div",{className:"col-span-1 space-y-2",children:[e.jsx(b,{htmlFor:"width",children:"Width (cm) *"}),e.jsx(j,{id:"width",type:"number",required:!0,min:"1",value:n.width,onChange:o=>p("width",o.target.value)})]}),e.jsxs("div",{className:"col-span-1 space-y-2",children:[e.jsx(b,{htmlFor:"height",children:"Height (cm) *"}),e.jsx(j,{id:"height",type:"number",required:!0,min:"1",value:n.height,onChange:o=>p("height",o.target.value)})]})]}),e.jsxs("div",{className:"flex justify-between pt-4",children:[e.jsx(g,{type:"button",variant:"outline",onClick:()=>h("customer"),children:"← Back"}),e.jsx(g,{type:"button",onClick:()=>h("rates"),children:"Next: Rates →"})]})]}),e.jsxs(re,{value:"rates",className:"space-y-4 mt-0",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"destination_zone",children:"Destination Zone *"}),e.jsxs(me,{required:!0,value:n.destination_zone,onValueChange:o=>p("destination_zone",o),children:[e.jsx(ue,{id:"destination_zone",children:e.jsx(xe,{placeholder:"Select routing zone"})}),e.jsx(he,{children:Be.map(o=>e.jsxs(Q,{value:o.zone,children:[o.zone," (x",o.multiplier,")"]},o.zone))})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4 bg-muted/20 p-4 rounded-xl border border-border",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"base_rate_per_kg",children:"Base Rate per kg (₹)"}),e.jsx(j,{id:"base_rate_per_kg",type:"number",step:"0.1",value:n.base_rate_per_kg,onChange:o=>p("base_rate_per_kg",o.target.value)}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Auto-filled based on container type"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"zone_distance_multiplier",children:"Zone Multiplier"}),e.jsx(j,{id:"zone_distance_multiplier",type:"number",step:"0.1",value:n.zone_distance_multiplier,onChange:o=>p("zone_distance_multiplier",o.target.value)}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Auto-filled based on destination zone"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"fuel_surcharge",children:"Fuel Surcharge (₹)"}),e.jsx(j,{id:"fuel_surcharge",type:"number",value:n.fuel_surcharge,onChange:o=>p("fuel_surcharge",o.target.value)})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"handling_fees",children:"Handling Fees (₹)"}),e.jsx(j,{id:"handling_fees",type:"number",value:n.handling_fees,onChange:o=>p("handling_fees",o.target.value)})]})]}),e.jsxs("div",{className:"flex justify-between pt-4",children:[e.jsx(g,{type:"button",variant:"outline",onClick:()=>h("cargo"),children:"← Back"}),e.jsx(g,{type:"button",onClick:()=>h("summary"),children:"Review Summary →"})]})]}),e.jsxs(re,{value:"summary",className:"space-y-6 mt-0",children:[e.jsx(Ft,{calculations:I,actualWeight:n.actual_weight,baseRatePerKg:n.base_rate_per_kg,zoneMultiplier:n.zone_distance_multiplier,fuelSurcharge:n.fuel_surcharge,handlingFees:n.handling_fees}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{htmlFor:"notes",children:"Additional Notes / Terms"}),e.jsx(de,{id:"notes",placeholder:"E.g., Validity of quote, special handling requirements...",className:"min-h-[100px] resize-y",value:n.notes,onChange:o=>p("notes",o.target.value)})]}),e.jsxs("div",{className:"flex justify-between pt-4 border-t border-border",children:[e.jsx(g,{type:"button",variant:"outline",onClick:()=>h("rates"),children:"← Back to Rates"}),e.jsxs("div",{className:"space-x-2",children:[e.jsx(g,{type:"button",variant:"ghost",onClick:a,children:"Cancel"}),e.jsx(g,{type:"submit",disabled:x,children:x?"Saving...":t?"Update Quote":"Create Quote"})]})]})]})]})]})})]})})},We={Pending:"bg-amber-500/20 text-amber-300 border-amber-500/30",Draft:"bg-muted text-muted-foreground border-border",Quoted:"bg-blue-500/20 text-blue-300 border-blue-500/30",Sent:"bg-blue-100 text-blue-800 border-blue-200",Accepted:"bg-success/20 text-success border-success/30",Negotiating:"bg-purple-500/20 text-purple-300 border-purple-500/30",Rejected:"bg-destructive/20 text-destructive border-destructive/30"},Pt=({isOpen:m,onClose:a,quote:t,onUpdate:f,onEdit:N,onConvertToInvoice:x,onTriggerEmail:w,onConvertToTrip:onTrip,onDeleteQuote:onDelete})=>{const[S,h]=c.useState(!1),[n,D]=c.useState(!1),[I,p]=c.useState(!1),[C,o]=c.useState(!1),[k,z]=c.useState(!1),[y,E]=c.useState(!1),[r,l]=c.useState(""),[d,_]=c.useState("Quoted"),[P,$]=c.useState("");if(c.useEffect(()=>{t&&(l(t.total_price||""),_(t.status||"Pending"),$(t.notes||""))},[t]),!t)return null;t.volumetric_weight,t.chargeable_weight||t.actual_weight,t.chargeable_weight,t.actual_weight,t.weight_charge||t.total_price,Number(r)||t.total_price;const Z=async()=>{D(!0);const u=Number(r)||t.total_price||0,L=d,O=P,U={quoteId:t.id,status:L,quotedAmount:u,notes:O};let R=!1;try{const X=await window.fetch("/hcgi/api/driver/respond-to-quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(U)}),Y=await X.json().catch(()=>({}));X.ok&&Y.success&&(R=!0)}catch{}if(!R)try{const X=await window.fetch("/api/driver/respond-to-quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(U)}),Y=await X.json().catch(()=>({}));X.ok&&Y.success&&(R=!0)}catch{}if(t.id&&!t.id.startsWith("qt_"))try{await K.collection("quotes").update(t.id,{status:L,total_price:u,notes:O},{$autoCancel:!1}),R=!0}catch{}try{const Y=JSON.parse(localStorage.getItem("jbc_public_quotes")||"[]").map(G=>G.id===t.id||G.quote_number===t.quote_number?{...G,status:L,total_price:u,notes:O}:G);localStorage.setItem("jbc_public_quotes",JSON.stringify(Y)),window.dispatchEvent(new Event("storage"))}catch{}D(!1),v.success(`Quote #${t.quote_number} updated to "${L}" (₹${u.toLocaleString("en-IN")})`),f&&f({...t,status:L,total_price:u,notes:O})},ge=()=>{const u=(t.customer_phone||"").replace(/\D/g,""),L=Number(r||t.total_price||0).toLocaleString("en-IN"),O=t.truck_size==="Other / Not Sure"&&t.custom_vehicle_requirement?`Other / Not Sure (${t.custom_vehicle_requirement})`:t.truck_size||t.container_type||"32 FT SXL",U=`🚚 *JAI BHAVANI CARGO - FREIGHT QUOTE ESTIMATE*

📄 *Quote Reference:* ${t.quote_number}
👤 *Customer:* ${t.customer_name}
📍 *Route:* ${t.origin} ➡️ ${t.destination}
🚛 *Truck Size:* ${O}
📦 *Shipment:* ${t.actual_weight||1e3} kg

💰 *Quoted Rate:* ₹${L} (All inclusive)

Please reply with *ACCEPT* to confirm vehicle placement.`;return u&&(u.length===10||u.length===12)?`https://wa.me/${u.length===10?`91${u}`:u}?text=${encodeURIComponent(U)}`:`https://wa.me/?text=${encodeURIComponent(U)}`},ee=()=>{const u=[{Item:"Origin",Value:t.origin},{Item:"Destination",Value:t.destination},{Item:"Truck Size / Vehicle",Value:t.truck_size||t.container_type||"32 FT SXL"}];return t.custom_vehicle_requirement&&u.push({Item:"Vehicle Requirement",Value:t.custom_vehicle_requirement}),u.push({Item:"Actual Weight (kg)",Value:t.actual_weight},{Item:"Chargeable Weight (kg)",Value:t.chargeable_weight},{Item:"Total Price (₹)",Value:r||t.total_price}),u},i=async()=>{p(!0);try{const u=ee(),L=[{header:"Description",key:"Item"},{header:"Details / Amount",key:"Value"}],O=je(u,`Quote_${t.quote_number}`,{type:"quote",quoteObj:{...t,total_price:Number(r)||t.total_price},title:`Freight Quote: ${t.quote_number}`,columns:L,companyInfo:`Jai Bhavani Cargo
Customer: `+t.customer_name});ye(O,`Quote_${t.quote_number}.pdf`),v.success("PDF downloaded successfully")}catch(u){v.error(u.message||"Failed to download PDF")}finally{p(!1)}},W=async()=>{z(!0);try{const u=ee(),L=[{header:"Description",key:"Item"},{header:"Details / Amount",key:"Value"}],O=je(u,`Quote_${t.quote_number}`,{type:"quote",quoteObj:{...t,total_price:Number(r)||t.total_price},title:`Freight Quote: ${t.quote_number}`,columns:L,companyInfo:`Jai Bhavani Cargo
Customer: `+t.customer_name}),U=window.URL.createObjectURL(O),R=window.open(U);R&&(R.onload=()=>{R.print()})}catch(u){v.error(u.message||"Failed to generate PDF for printing")}finally{z(!1)}};return e.jsx(Ae,{open:m,onOpenChange:u=>!u&&a(),children:e.jsxs(Pe,{className:"sm:max-w-3xl max-h-[92vh] flex flex-col p-0 bg-card border-border overflow-hidden my-auto",children:[e.jsx(Le,{className:"px-6 py-4 border-b border-border bg-muted/30",children:e.jsxs("div",{className:"flex justify-between items-start pr-6",children:[e.jsxs("div",{children:[e.jsxs(ze,{className:"text-2xl font-bold flex items-center gap-3",children:[t.quote_number,e.jsx(le,{variant:"outline",className:ie("px-2.5 py-0.5 text-xs font-semibold",We[d]||We.Pending),children:d})]}),e.jsxs("p",{className:"text-sm text-muted-foreground mt-1",children:["Requested on ",t.created?V(new Date(t.created),"MMM dd, yyyy"):"Recent"]})]}),N&&e.jsx("button",{onClick:()=>{a(),N(t)},className:"text-sm font-medium text-primary hover:underline",children:"Edit Form"})]})}),e.jsx("div",{className:"flex-1 overflow-y-auto max-h-[calc(92vh-80px)] px-6 py-4 overscroll-contain",children:e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{className:"bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4",children:[e.jsxs("div",{className:"flex items-center justify-between border-b border-slate-800 pb-3",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(He,{className:"w-4 h-4 text-amber-400"}),e.jsx("h4",{className:"font-bold text-slate-100 text-sm",children:"Dispatch Response & Rate Negotiation"})]}),e.jsx(le,{variant:"outline",className:"text-xs bg-amber-500/10 text-amber-400 border-amber-500/30 font-bold",children:"Quick Respond"})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-4",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx("label",{className:"text-xs font-bold text-slate-400",children:"Quoted Freight Price (₹)"}),e.jsx(j,{type:"number",value:r,onChange:u=>l(u.target.value),placeholder:"e.g. 28000",className:"bg-slate-950 text-emerald-400 font-mono font-bold text-base border-slate-700"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx("label",{className:"text-xs font-bold text-slate-400",children:"Update Status"}),e.jsxs(me,{value:d,onValueChange:_,children:[e.jsx(ue,{className:"bg-slate-950 text-slate-200 border-slate-700",children:e.jsx(xe,{})}),e.jsxs(he,{children:[e.jsx(Q,{value:"Pending",children:"Pending (Inquiry)"}),e.jsx(Q,{value:"Quoted",children:"Quoted (Sent to Client)"}),e.jsx(Q,{value:"Negotiating",children:"Negotiating"}),e.jsx(Q,{value:"Accepted",children:"Accepted (Confirmed)"}),e.jsx(Q,{value:"Rejected",children:"Rejected"})]})]})]}),e.jsx("div",{className:"flex items-end",children:e.jsxs(g,{onClick:Z,disabled:n,className:"w-full bg-primary hover:bg-primary/90 font-bold rounded-xl h-10",children:[n?e.jsx(se,{className:"w-4 h-4 mr-1 animate-spin"}):e.jsx(ct,{className:"w-4 h-4 mr-1"}),"Save Quote Updates"]})})]}),e.jsxs("div",{className:"space-y-1.5 pt-1",children:[e.jsx("label",{className:"text-xs font-bold text-slate-400",children:"Dispatch Notes / Negotiation Details"}),e.jsx(de,{value:P,onChange:u=>$(u.target.value),placeholder:"Enter remarks, toll inclusion, driver details, or special terms...",className:"bg-slate-950 text-slate-200 text-xs border-slate-700 min-h-[60px]"})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800",children:[e.jsxs("a",{href:ge(),target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all hover:scale-105",children:[e.jsx(fe,{className:"w-3.5 h-3.5"})," Send WhatsApp Quote"]}),t.customer_phone&&e.jsxs("a",{href:`tel:${t.customer_phone.replace(/\D/g,"")}`,className:"inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all hover:scale-105",children:[e.jsx(dt,{className:"w-3.5 h-3.5 text-primary"})," Call Customer (",t.customer_phone,")"]}),w&&e.jsxs(g,{variant:"outline",size:"sm",onClick:()=>{w({...t,total_price:Number(r)||t.total_price,notes:P})},className:"h-8 px-3 rounded-xl border-blue-500/40 text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 font-bold text-xs gap-1.5",children:[e.jsx(Xe,{className:"w-3.5 h-3.5"})," Email Quote"]}),x&&e.jsxs(g,{className:"h-8 px-3 rounded-xl bg-success text-success-foreground hover:bg-success/90 font-bold text-xs ml-auto",size:"sm",onClick:()=>{a(),x(t)},children:[e.jsx(Je,{className:"w-3.5 h-3.5 mr-1"})," Convert to Invoice"]}),onTrip&&e.jsxs(g,{className:"h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-md shadow-emerald-600/20",size:"sm",onClick:()=>{a();onTrip(t)},children:[e.jsx(ot,{className:"w-3.5 h-3.5 mr-1"})," 🚚 Convert to Trip (1-Click)"]}),onDelete&&e.jsxs(g,{className:"h-8 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs flex items-center gap-1 cursor-pointer",size:"sm",onClick:()=>{a();onDelete(t)},children:["🗑️ Delete Quote"]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-6",children:[e.jsxs("div",{className:"space-y-4 bg-muted/20 p-4 rounded-xl border border-border",children:[e.jsxs("h4",{className:"flex items-center gap-2 font-semibold text-base border-b border-border pb-2",children:[e.jsx(Ge,{className:"w-4 h-4 text-primary"})," Customer Info"]}),e.jsxs("div",{className:"grid grid-cols-3 gap-y-2 text-sm",children:[e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Name:"}),e.jsx("span",{className:"col-span-2 font-semibold",children:t.customer_name}),e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Email:"}),e.jsx("span",{className:"col-span-2 font-medium",children:t.customer_email||"-"}),e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Phone:"}),e.jsx("span",{className:"col-span-2 font-medium",children:t.customer_phone||"-"})]})]}),e.jsxs("div",{className:"space-y-4 bg-muted/20 p-4 rounded-xl border border-border",children:[e.jsxs("h4",{className:"flex items-center gap-2 font-semibold text-base border-b border-border pb-2",children:[e.jsx(mt,{className:"w-4 h-4 text-primary"})," Route Details"]}),e.jsxs("div",{className:"grid grid-cols-3 gap-y-2 text-sm",children:[e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Origin:"}),e.jsx("span",{className:"col-span-2 font-semibold",children:t.origin}),e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Pickup Map:"}),e.jsx("span",{className:"col-span-2",children:e.jsxs("a",{href:((t.pickup_maps_url&&t.pickup_maps_url.startsWith("http"))?t.pickup_maps_url.trim():((t.notes&&t.notes.match(/(?:Pickup Google Maps|Pickup Map|Pickup Link|Origin Map)[\s:]+(https?:\/\/[^\s\n\r]+)/i))?t.notes.match(/(?:Pickup Google Maps|Pickup Map|Pickup Link|Origin Map)[\s:]+(https?:\/\/[^\s\n\r]+)/i)[1].trim():(t.origin&&t.origin.startsWith("http")?t.origin.trim():`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.origin||"")}`))),target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 hover:underline bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20",children:[e.jsx(ut,{className:"w-3 h-3"})," 📍 Open Pickup Map"]})}),e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Destination:"}),e.jsx("span",{className:"col-span-2 font-semibold",children:t.destination}),e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Drop Map:"}),e.jsx("span",{className:"col-span-2",children:e.jsxs("a",{href:((t.drop_maps_url&&t.drop_maps_url.startsWith("http"))?t.drop_maps_url.trim():((t.notes&&t.notes.match(/(?:Drop Google Maps|Drop Map|Drop Link|Destination Map)[\s:]+(https?:\/\/[^\s\n\r]+)/i))?t.notes.match(/(?:Drop Google Maps|Drop Map|Drop Link|Destination Map)[\s:]+(https?:\/\/[^\s\n\r]+)/i)[1].trim():(t.destination&&t.destination.startsWith("http")?t.destination.trim():`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.destination||"")}`))),target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 hover:underline bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20",children:[e.jsx(ut,{className:"w-3 h-3"})," 📍 Open Drop Map"]})}),e.jsx("span",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Zone:"}),e.jsx("span",{className:"col-span-2 font-medium",children:t.destination_zone||"Standard"})]})]}),e.jsxs("div",{className:"space-y-4 md:col-span-2 bg-muted/20 p-4 rounded-xl border border-border",children:[e.jsxs("h4",{className:"flex items-center gap-2 font-semibold text-base border-b border-border pb-2",children:[e.jsx(ut,{className:"w-4 h-4 text-primary"})," Cargo & Vehicle Specifications"]}),e.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm",children:[e.jsxs("div",{className:"bg-background p-3 rounded-lg border border-border",children:[e.jsx("span",{className:"block text-xs text-muted-foreground mb-1",children:"Truck Size"}),e.jsx("span",{className:"font-bold text-foreground",children:t.truck_size||t.container_type||"32 FT SXL"})]}),e.jsxs("div",{className:"bg-background p-3 rounded-lg border border-border",children:[e.jsx("span",{className:"block text-xs text-muted-foreground mb-1",children:"Actual Weight"}),e.jsxs("span",{className:"font-bold",children:[t.actual_weight||1e3," kg"]})]}),e.jsxs("div",{className:"bg-background p-3 rounded-lg border border-border",children:[e.jsx("span",{className:"block text-xs text-muted-foreground mb-1",children:"Chargeable Wt."}),e.jsxs("span",{className:"font-bold",children:[t.chargeable_weight||t.actual_weight||1e3," kg"]})]}),e.jsxs("div",{className:"bg-primary/10 p-3 rounded-lg border border-primary/30",children:[e.jsx("span",{className:"block text-xs text-primary font-bold mb-1",children:"Total Estimated"}),e.jsxs("span",{className:"font-extrabold text-primary text-base",children:["₹",(Number(r)||t.total_price||0).toLocaleString("en-IN")]})]})]}),t.custom_vehicle_requirement&&e.jsxs("div",{className:"bg-amber-500/10 border border-amber-500/30 p-3 rounded-lg flex items-center justify-between text-xs",children:[e.jsx("span",{className:"text-amber-400 font-bold",children:"Custom Vehicle Requirement:"}),e.jsx("span",{className:"text-slate-100 font-semibold",children:t.custom_vehicle_requirement})]})]})]}),e.jsxs("div",{className:"flex justify-end gap-2 pt-2 border-t border-border",children:[e.jsxs(g,{variant:"outline",size:"sm",onClick:W,disabled:k,className:"bg-background",children:[k?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(Ke,{className:"w-4 h-4 mr-2"}),"Print"]}),e.jsxs(g,{variant:"outline",size:"sm",onClick:i,disabled:I,className:"bg-background",children:[I?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(pe,{className:"w-4 h-4 mr-2 text-destructive"}),"Download PDF"]})]})]})}),e.jsx(tt,{isOpen:y,onClose:()=>E(!1),quote:{...t,total_price:Number(r)||t.total_price,notes:P},defaultTemplate:"quote",overridePhone:t?.customer_phone||t?.phone||""})]})})},Lt={Draft:"bg-muted text-muted-foreground",Sent:"bg-blue-100 text-blue-800 border-blue-200",Paid:"bg-success/20 text-success border-success/30",Overdue:"bg-destructive/20 text-destructive border-destructive/30"},zt=({isOpen:m,onClose:a,invoice:t,onUpdate:f})=>{const[N,x]=c.useState(!1),[w,S]=c.useState(!1),[h,n]=c.useState(!1),[D,I]=c.useState(!1),[p,C]=c.useState(!1);if(!t)return null;const o=async()=>{x(!0);try{const l=await vt.fetch("/invoices/send-email",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({invoiceId:t.id,recipientEmail:t.customer_email})});if(!l.ok){const d=await l.json();throw new Error(d.error||"Failed to send invoice")}if(v.success("Invoice sent successfully!"),f&&t.status==="Draft"){const d=await K.collection("invoices").update(t.id,{status:"Sent"},{$autoCancel:!1});f(d)}}catch(l){v.error(l.message)}finally{x(!1)}},k=()=>t.line_items?.map(l=>({Description:l.description,Quantity:l.quantity,"Unit Price (₹)":l.unit_price,"Amount (₹)":l.amount}))||[],z=async()=>{S(!0);try{const l=k(),d=[{header:"Description",key:"Description"},{header:"Quantity",key:"Quantity"},{header:"Unit Price (₹)",key:"Unit Price (₹)"},{header:"Amount (₹)",key:"Amount (₹)"}],_={Description:"TOTAL DUE",Quantity:"","Unit Price (₹)":"","Amount (₹)":t.total_amount},P=je(l,`Invoice_${t.invoice_number}`,{type:"invoice",invoiceObj:t,title:`Invoice: ${t.invoice_number}`,columns:d,totals:_,companyInfo:`${t.company_name}
Bill To: ${t.customer_name}`});ye(P,`Invoice_${t.invoice_number}.pdf`),v.success("PDF downloaded successfully")}catch(l){v.error(l.message||"Failed to download PDF")}finally{S(!1)}},y=async()=>{n(!0);try{const l=k();l.push({Description:"TOTAL DUE",Quantity:"","Unit Price (₹)":"","Amount (₹)":t.total_amount});const d=nt(l,`Invoice_${t.invoice_number}`,"Invoice Items");ye(d,`Invoice_${t.invoice_number}.xlsx`),v.success("Excel downloaded successfully")}catch(l){v.error(l.message||"Failed to download Excel")}finally{n(!1)}},E=async()=>{I(!0);try{const l=k(),d=[{header:"Description",key:"Description"},{header:"Quantity",key:"Quantity"},{header:"Unit Price (₹)",key:"Unit Price (₹)"},{header:"Amount (₹)",key:"Amount (₹)"}],_={Description:"TOTAL DUE",Quantity:"","Unit Price (₹)":"","Amount (₹)":t.total_amount},P=je(l,`Invoice_${t.invoice_number}`,{type:"invoice",invoiceObj:t,title:`Invoice: ${t.invoice_number}`,columns:d,totals:_,companyInfo:`${t.company_name}
Bill To: ${t.customer_name}`}),$=window.URL.createObjectURL(P),Z=window.open($);Z&&(Z.onload=()=>{Z.print()})}catch(l){v.error(l.message||"Failed to generate PDF for printing")}finally{I(!1)}},r=async()=>{C(!0);try{const l=await K.collection("invoices").update(t.id,{status:"Paid"},{$autoCancel:!1});v.success("Invoice marked as Paid"),f&&f(l)}catch{v.error("Failed to update status")}finally{C(!1)}};return e.jsx(Ae,{open:m,onOpenChange:l=>!l&&a(),children:e.jsxs(Pe,{className:"sm:max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden my-auto",children:[e.jsx(Le,{className:"px-6 py-4 border-b border-border bg-muted/30",children:e.jsx("div",{className:"flex justify-between items-start",children:e.jsxs("div",{children:[e.jsxs(ze,{className:"text-2xl font-bold flex items-center gap-3",children:[t.invoice_number,e.jsx(le,{variant:"outline",className:ie("px-2.5 py-0.5 text-xs font-semibold",Lt[t.status]),children:t.status})]}),e.jsxs("p",{className:"text-sm text-muted-foreground mt-1",children:["Issued: ",(()=>{if(!t.invoice_date)return"—";try{const l=new Date(typeof t.invoice_date=="string"?t.invoice_date.replace(" ","T"):t.invoice_date);return isNaN(l.getTime())?"—":V(l,"MMM dd, yyyy")}catch{return"—"}})()," • Due: ",(()=>{const l=t.due_date||(t.invoice_date?new Date(new Date(t.invoice_date).getTime()+12096e5):null);if(!l)return"—";try{const d=new Date(typeof l=="string"?l.replace(" ","T"):l);return isNaN(d.getTime())?"—":V(d,"MMM dd, yyyy")}catch{return"—"}})()]})]})})}),e.jsx($e,{className:"flex-1 px-6 py-4",children:e.jsxs("div",{className:"space-y-8",children:[e.jsxs("div",{className:"bg-card p-4 rounded-xl border border-border shadow-sm flex flex-wrap items-center justify-between gap-4",children:[e.jsx("span",{className:"text-sm font-medium text-muted-foreground",children:"Actions:"}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs(g,{variant:"outline",size:"sm",onClick:E,disabled:D,children:[D?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(Ke,{className:"w-4 h-4 mr-2"}),"Print"]}),e.jsxs(g,{variant:"outline",size:"sm",onClick:z,disabled:w,children:[w?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(pe,{className:"w-4 h-4 mr-2 text-destructive"}),"PDF"]}),e.jsxs(g,{variant:"outline",size:"sm",onClick:y,disabled:h,children:[h?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(Ze,{className:"w-4 h-4 mr-2 text-success"}),"Excel"]}),e.jsxs(g,{variant:"secondary",size:"sm",onClick:o,disabled:N,children:[N?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(xt,{className:"w-4 h-4 mr-2"}),"Send via Email"]}),t.status!=="Paid"&&e.jsxs(g,{className:"bg-success text-success-foreground hover:bg-success/90",size:"sm",onClick:r,disabled:p,children:[e.jsx(Je,{className:"w-4 h-4 mr-2"})," Mark as Paid"]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-8",children:[e.jsxs("div",{className:"space-y-3 p-4 bg-muted/20 rounded-xl border border-border",children:[e.jsxs("h4",{className:"flex items-center gap-2 font-semibold text-lg text-muted-foreground border-b border-border pb-2",children:[e.jsx(ht,{className:"w-3.5 h-3.5 sm:w-5 sm:h-5"})," From"]}),e.jsxs("div",{className:"space-y-1 text-sm",children:[e.jsx("p",{className:"font-bold text-base",children:t.company_name}),e.jsx("p",{className:"whitespace-pre-line text-muted-foreground",children:t.company_address}),t.company_email&&e.jsx("p",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:t.company_email}),t.company_phone&&e.jsx("p",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:t.company_phone})]})]}),e.jsxs("div",{className:"space-y-3 p-4 bg-muted/20 rounded-xl border border-border",children:[e.jsxs("h4",{className:"flex items-center gap-2 font-semibold text-lg text-muted-foreground border-b border-border pb-2",children:[e.jsx(Ge,{className:"w-3.5 h-3.5 sm:w-5 sm:h-5"})," Bill To"]}),e.jsxs("div",{className:"space-y-1 text-sm",children:[e.jsx("p",{className:"font-bold text-base",children:t.customer_name}),e.jsx("p",{className:"whitespace-pre-line text-muted-foreground",children:t.customer_address}),e.jsx("p",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:t.customer_email}),t.customer_phone&&e.jsx("p",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:t.customer_phone})]})]})]}),e.jsxs("div",{className:"space-y-4",children:[e.jsxs("h4",{className:"flex items-center gap-2 font-semibold text-lg",children:[e.jsx(Se,{className:"w-5 h-5 text-primary"})," Invoice Items"]}),e.jsxs("div",{className:"border border-border rounded-xl overflow-hidden text-sm",children:[e.jsxs("div",{className:"bg-muted grid grid-cols-12 gap-4 p-3 font-medium text-muted-foreground",children:[e.jsx("div",{className:"col-span-6",children:"Description"}),e.jsx("div",{className:"col-span-2 text-right",children:"Quantity"}),e.jsx("div",{className:"col-span-2 text-right",children:"Unit Price"}),e.jsx("div",{className:"col-span-2 text-right",children:"Amount"})]}),e.jsx("div",{className:"divide-y divide-border",children:t.line_items?.map((l,d)=>e.jsxs("div",{className:"grid grid-cols-12 gap-4 p-3 hover:bg-muted/10",children:[e.jsx("div",{className:"col-span-6",children:l.description}),e.jsx("div",{className:"col-span-2 text-right",children:l.quantity}),e.jsxs("div",{className:"col-span-2 text-right",children:["₹",Number(l.unit_price).toLocaleString("en-IN",{minimumFractionDigits:2})]}),e.jsxs("div",{className:"col-span-2 text-right font-medium",children:["₹",Number(l.amount).toLocaleString("en-IN",{minimumFractionDigits:2})]})]},d))})]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-8",children:[e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx("h5",{className:"font-semibold text-sm text-muted-foreground",children:"Payment Terms"}),e.jsx("p",{className:"text-sm bg-muted/30 p-3 rounded border border-border",children:t.payment_terms||"None specified"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx("h5",{className:"font-semibold text-sm text-muted-foreground",children:"Bank Details"}),e.jsx("p",{className:"text-sm bg-muted/30 p-3 rounded border border-border whitespace-pre-line font-mono",children:t.bank_details||"None provided"})]}),t.notes&&e.jsxs("div",{className:"space-y-2",children:[e.jsx("h5",{className:"font-semibold text-sm text-muted-foreground",children:"Notes"}),e.jsx("p",{className:"text-sm bg-muted/30 p-3 rounded border border-border whitespace-pre-line",children:t.notes})]})]}),e.jsxs("div",{className:"bg-card p-3 sm:p-6 rounded-xl border border-border h-fit shadow-sm space-y-2 sm:space-y-3",children:[e.jsxs("div",{className:"flex justify-between items-center text-sm text-muted-foreground",children:[e.jsx("span",{children:"Subtotal"}),e.jsxs("span",{className:"font-medium text-foreground",children:["₹",t.subtotal?.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),t.tax_amount>0&&e.jsxs("div",{className:"flex justify-between items-center text-sm text-muted-foreground",children:[e.jsxs("span",{children:["Tax (",t.tax_percentage,"%)"]}),e.jsxs("span",{className:"font-medium text-foreground",children:["₹",t.tax_amount?.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),t.discount_amount>0&&e.jsxs("div",{className:"flex justify-between items-center text-sm text-muted-foreground",children:[e.jsxs("span",{children:["Discount (",t.discount_percentage,"%)"]}),e.jsxs("span",{className:"font-medium text-destructive",children:["- ₹",t.discount_amount?.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),e.jsxs("div",{className:"flex justify-between items-center pt-4 border-t border-border mt-4",children:[e.jsx("span",{className:"font-bold text-lg",children:"Total Due"}),e.jsxs("span",{className:"font-bold text-2xl text-primary",children:["₹",t.total_amount?.toLocaleString("en-IN",{minimumFractionDigits:2})]})]})]})]})]})})]})})},Ne={Draft:"bg-muted text-muted-foreground",Sent:"bg-blue-100 text-blue-800 border-blue-200",Paid:"bg-success/20 text-success border-success/30",Overdue:"bg-destructive/20 text-destructive border-destructive/30"},Rt=({onCreateNew:m,onEditInvoice:a})=>{const{currentUser:t}=ke(),[f,N]=c.useState([]),[x,w]=c.useState(!0),[S,h]=c.useState(""),[n,D]=c.useState(null),[I,p]=c.useState(!1),[C,o]=c.useState(!1),[k,z]=c.useState(!1),[y,E]=c.useState(!1),[r,l]=c.useState({recipient:"",subject:"",body:"",html:"",label:""}),d=i=>{const W=V(new Date(i.invoice_date),"dd MMM yyyy"),u=V(new Date(i.due_date),"dd MMM yyyy"),L=i.total_amount?.toLocaleString("en-IN",{style:"currency",currency:"INR"});let O="";i.line_items&&i.line_items.length>0&&(O=`
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px;">
          <thead>
            <tr style="background-color: #f8fafc; border-bottom: 2px solid #e2e8f0;">
              <th style="padding: 8px; text-align: left; font-weight: bold; color: #475569;">Description</th>
              <th style="padding: 8px; text-align: center; font-weight: bold; color: #475569;">Qty</th>
              <th style="padding: 8px; text-align: right; font-weight: bold; color: #475569;">Rate</th>
              <th style="padding: 8px; text-align: right; font-weight: bold; color: #475569;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${i.line_items.map(R=>`
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 8px; color: #1e293b;">${R.description}</td>
                <td style="padding: 8px; text-align: center; color: #1e293b;">${R.quantity}</td>
                <td style="padding: 8px; text-align: right; color: #1e293b;">₹${R.unit_price?.toLocaleString("en-IN")}</td>
                <td style="padding: 8px; text-align: right; color: #1e293b; font-weight: bold;">₹${R.amount?.toLocaleString("en-IN")}</td>
              </tr>
            `).join("")}
            <tr style="border-top: 2px solid #e2e8f0; font-weight: bold;">
              <td colspan="3" style="padding: 8px; text-align: right; color: #475569;">Total Amount Due:</td>
              <td style="padding: 8px; text-align: right; color: #2563eb; font-size: 13px;">${L}</td>
            </tr>
          </tbody>
        </table>
      `);const U=`
      <div style="border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; background-color: #ffffff; max-width: 550px; font-family: sans-serif;">
        <div style="border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 12px;">
          <h2 style="margin: 0; color: #0f172a; font-size: 16px; font-weight: 800; text-transform: uppercase; tracking-wider: 1px;">JAI BHAVANI CARGO</h2>
          <p style="margin: 2px 0 0 0; color: #64748b; font-size: 10px;">Heavy Fleet Logistics & Container Transit</p>
        </div>
        
        <table style="width: 100%; font-size: 11px; margin-bottom: 15px; color: #475569;">
          <tr>
            <td style="vertical-align: top; width: 50%;">
              <strong>Billing To:</strong>
              <div style="color: #0f172a; font-weight: bold; margin-top: 2px;">${i.customer_name}</div>
              ${i.customer_email?`<div>${i.customer_email}</div>`:""}
            </td>
            <td style="vertical-align: top; text-align: right; width: 50%;">
              <div><strong>Invoice #:</strong> <span style="font-family: monospace; font-weight: bold; color: #0f172a;">${i.invoice_number}</span></div>
              <div><strong>Date:</strong> ${W}</div>
              <div><strong>Due Date:</strong> <span style="color: #ef4444; font-weight: bold;">${u}</span></div>
            </td>
          </tr>
        </table>

        ${O}

        <div style="margin-top: 20px; font-size: 9px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 12px;">
          This is an official document copy generated via JBC Portal.
        </div>
      </div>
    `;l({recipient:i.customer_email||"",subject:`Jai Bhavani Cargo - Invoice ${i.invoice_number}`,body:`Dear Partner,

Please find attached details for Invoice ${i.invoice_number}.

Total Amount Due: ${L}
Payment Due Date: ${u}

Please process this at your earliest convenience. Thank you!

Regards,
Vinod Kumar Rathod
Jai Bhavani Cargo Ltd`,html:U,label:`Invoice #${i.invoice_number}`}),E(!0)},_=async()=>{w(!0);try{const i=await K.collection("invoices").getList(1,50,{filter:`created_by = "${t.id}"`,sort:"-created",$autoCancel:!1});N(i.items)}catch(i){console.error(i),v.error("Failed to fetch invoices")}finally{w(!1)}};c.useEffect(()=>{_()},[t.id]);const P=async i=>{if(!window.confirm("Are you sure you want to permanently delete this invoice? This action cannot be undone."))return;try{v.info("Deleting invoice...");let deleted=!1;const endpts=[`/hcgi/api/driver/invoices/${encodeURIComponent(i)}`,`/api/driver/invoices/${encodeURIComponent(i)}`,`/hcgi/api/driver/delete-invoice`,`/api/driver/delete-invoice`];for(const ep of endpts)try{const isPost=ep.includes("delete-invoice"),r=await window.fetch(ep,{method:isPost?"POST":"DELETE",...(isPost?{headers:{"Content-Type":"application/json"},body:JSON.stringify({id:i,invoice_id:i})}:{})}),d=await r.json().catch(()=>({}));if(d?.success){deleted=!0;break}}catch(_){}try{await K.collection("invoices").delete(i,{$autoCancel:!1}),deleted=!0}catch(_){}N(prev=>prev.filter(inv=>inv.id!==i)),v.success("Invoice deleted successfully"),_()}catch(err){v.error(err.message||"Failed to delete invoice")}},$=f.filter(i=>i.invoice_number.toLowerCase().includes(S.toLowerCase())||i.customer_name.toLowerCase().includes(S.toLowerCase())),Z=()=>$.map(i=>({"Invoice #":i.invoice_number,Customer:i.customer_name,Date:V(new Date(i.invoice_date),"yyyy-MM-dd"),"Due Date":V(new Date(i.due_date),"yyyy-MM-dd"),Status:i.status,"Total Amount (₹)":i.total_amount})),ge=async()=>{o(!0);try{const i=Z(),W=[{header:"Invoice #",key:"Invoice #"},{header:"Customer",key:"Customer"},{header:"Date",key:"Date"},{header:"Due Date",key:"Due Date"},{header:"Status",key:"Status"},{header:"Total Amount (₹)",key:"Total Amount (₹)"}],L={"Invoice #":"TOTAL",Customer:"",Date:"","Due Date":"",Status:"","Total Amount (₹)":i.reduce((U,R)=>U+Number(R["Total Amount (₹)"]||0),0)},O=je(i,"Invoices_List",{title:"Invoices Report",columns:W,totals:L});ye(O,`Invoices_List_${V(new Date,"yyyyMMdd")}.pdf`),v.success("PDF report downloaded successfully")}catch(i){v.error(i.message||"Failed to export PDF")}finally{o(!1)}},ee=async()=>{z(!0);try{const i=Z(),W=i.reduce((L,O)=>L+Number(O["Total Amount (₹)"]||0),0);i.push({"Invoice #":"TOTAL",Customer:"",Date:"","Due Date":"",Status:"","Total Amount (₹)":W});const u=nt(i,"Invoices_List","Invoices");ye(u,`Invoices_List_${V(new Date,"yyyyMMdd")}.xlsx`),v.success("Excel report downloaded successfully")}catch(i){v.error(i.message||"Failed to export Excel")}finally{z(!1)}};return e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{className:"flex flex-col md:flex-row justify-between items-start md:items-center gap-4",children:[e.jsxs("div",{className:"relative w-full md:w-80",children:[e.jsx(Ye,{className:"absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"}),e.jsx(j,{placeholder:"Search invoice # or customer...",value:S,onChange:i=>h(i.target.value),className:"pl-9 bg-background"})]}),e.jsxs("div",{className:"flex items-center gap-2 w-full md:w-auto",children:[e.jsxs(ve,{children:[e.jsx(we,{asChild:!0,children:e.jsxs(g,{variant:"outline",className:"flex-1 sm:flex-none justify-center",disabled:C||k,children:[C||k?e.jsx(se,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(qe,{className:"w-4 h-4 mr-2"}),"Export"]})}),e.jsxs(Ce,{align:"end",children:[e.jsxs(H,{onClick:ge,disabled:C,children:[e.jsx(pe,{className:"w-4 h-4 mr-2 text-destructive"})," Export as PDF"]}),e.jsxs(H,{onClick:ee,disabled:k,children:[e.jsx(Ze,{className:"w-4 h-4 mr-2 text-success"})," Export as Excel"]})]})]}),e.jsxs(g,{onClick:m,className:"flex-1 sm:flex-none justify-center",children:[e.jsx(et,{className:"w-4 h-4 mr-2"})," Create Invoice"]})]})]}),e.jsx(oe,{className:"border-border shadow-sm",children:e.jsxs(ce,{className:"p-0",children:[e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(st,{children:[e.jsx(at,{className:"bg-muted/30",children:e.jsxs(ne,{children:[e.jsx(B,{className:"w-[140px]",children:"Invoice #"}),e.jsx(B,{children:"Customer"}),e.jsx(B,{children:"Date"}),e.jsx(B,{children:"Due Date"}),e.jsx(B,{className:"text-right",children:"Total Amount"}),e.jsx(B,{className:"text-center w-[120px]",children:"Status"}),e.jsx(B,{className:"text-right w-[80px]",children:"Actions"})]})}),e.jsx(rt,{children:x?e.jsx(ne,{children:e.jsx(M,{colSpan:7,className:"text-center py-12 text-muted-foreground",children:"Loading invoices..."})}):$.length===0?e.jsx(ne,{children:e.jsxs(M,{colSpan:7,className:"text-center py-12 text-muted-foreground",children:[e.jsx(Se,{className:"w-12 h-12 mx-auto text-muted-foreground/30 mb-3"}),"No invoices found. Create one to get started."]})}):$.map(i=>e.jsxs(ne,{className:"hover:bg-muted/40 transition-colors",children:[e.jsx(M,{className:"font-semibold text-primary",children:i.invoice_number}),e.jsxs(M,{children:[e.jsx("div",{className:"font-medium",children:i.customer_name}),e.jsx("div",{className:"text-xs text-muted-foreground",children:i.customer_email})]}),e.jsx(M,{className:"text-sm",children:V(new Date(i.invoice_date),"MMM dd, yyyy")}),e.jsxs(M,{className:"text-sm",children:[V(new Date(i.due_date),"MMM dd, yyyy"),new Date(i.due_date)<new Date&&i.status!=="Paid"&&e.jsx("span",{className:"ml-2 text-xs text-destructive font-medium",children:"(Overdue)"})]}),e.jsxs(M,{className:"text-right font-bold text-primary tabular-nums",children:["₹",i.total_amount?.toLocaleString("en-IN",{minimumFractionDigits:2})]}),e.jsx(M,{className:"text-center",children:e.jsx(le,{variant:"outline",className:ie("text-xs font-semibold px-2 py-0.5 border-transparent",Ne[i.status]||Ne.Draft),children:i.status})}),e.jsx(M,{className:"text-right",children:e.jsxs(ve,{children:[e.jsx(we,{asChild:!0,children:e.jsx(g,{variant:"ghost",className:"h-8 w-8 p-0",children:e.jsx(Fe,{className:"h-4 w-4"})})}),e.jsxs(Ce,{align:"end",children:[e.jsx(H,{onClick:()=>a?.(i),children:"Edit Invoice"}),e.jsx(H,{onClick:()=>{D(i),p(!0)},children:"View Details"}),e.jsx(H,{onClick:()=>d(i),children:"Email Invoice"}),e.jsx(H,{className:"text-destructive focus:bg-destructive/10 focus:text-destructive",onClick:()=>P(i.id),children:"Delete"})]})]})})]},i.id))})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:x?e.jsx("div",{className:"text-center py-8 text-sm text-muted-foreground",children:"Loading invoices..."}):$.length===0?e.jsx("div",{className:"text-center py-12 text-sm text-muted-foreground",children:"No invoices found. Create one to get started."}):$.map(i=>e.jsxs("div",{className:"p-4 space-y-3 hover:bg-muted/5 transition-colors",children:[e.jsxs("div",{className:"flex justify-between items-center",children:[e.jsx("span",{className:"font-semibold text-sm text-primary",children:i.invoice_number}),e.jsx(le,{variant:"outline",className:ie("text-[10px] font-semibold px-2 py-0.5 border-transparent",Ne[i.status]||Ne.Draft),children:i.status})]}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-sm text-foreground",children:i.customer_name}),i.customer_email&&e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:i.customer_email})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2 pt-2 border-t border-border/20 text-xs",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Invoice Date"}),e.jsx("p",{className:"font-semibold text-foreground mt-0.5",children:V(new Date(i.invoice_date),"MMM dd, yyyy")})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Due Date"}),e.jsxs("p",{className:"font-semibold text-foreground mt-0.5",children:[V(new Date(i.due_date),"MMM dd, yyyy"),new Date(i.due_date)<new Date&&i.status!=="Paid"&&e.jsx("span",{className:"ml-1 text-[10px] text-destructive font-bold block",children:"(Overdue)"})]})]})]}),e.jsxs("div",{className:"flex items-center justify-between pt-2 border-t border-border/20",children:[e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-muted-foreground uppercase font-medium block",children:"Total Amount"}),e.jsxs("span",{className:"font-extrabold text-sm text-primary",children:["₹",i.total_amount?.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),e.jsxs("div",{className:"flex items-center gap-1",children:[e.jsx(g,{variant:"outline",size:"sm",onClick:()=>{D(i),p(!0)},className:"h-7 text-[11px] font-bold rounded-lg border-border hover:bg-primary hover:text-primary-foreground transition-all duration-200",children:"View"}),e.jsxs(ve,{children:[e.jsx(we,{asChild:!0,children:e.jsx(g,{variant:"ghost",size:"sm",className:"h-7 w-7 p-0 rounded-lg",children:e.jsx(Fe,{className:"h-3.5 w-3.5"})})}),e.jsxs(Ce,{align:"end",className:"rounded-xl",children:[e.jsx(H,{className:"text-xs font-semibold rounded-lg",onClick:()=>a?.(i),children:"Edit Invoice"}),e.jsx(H,{className:"text-xs font-semibold rounded-lg",onClick:()=>d(i),children:"Email Invoice"}),e.jsx(H,{className:"text-destructive focus:bg-destructive/10 focus:text-destructive text-xs font-semibold rounded-lg",onClick:()=>P(i.id),children:"Delete"})]})]})]})]})]},i.id))})]})}),e.jsx(zt,{isOpen:I,onClose:()=>p(!1),invoice:n,onUpdate:i=>{N(W=>W.map(u=>u.id===i.id?i:u)),D(i)}}),e.jsx(it,{isOpen:y,onOpenChange:E,defaultRecipient:r.recipient,defaultSubject:r.subject,defaultBody:r.body,richHtmlContent:r.html,contextLabel:r.label})]})},Et=({invoice:m,prefilledQuote:a,onSuccess:t,onCancel:f})=>{const{currentUser:N}=ke(),x=wt(),[w,S]=c.useState(!1),h=r=>{if(!r)return"";const l=[];return r.bank_name&&l.push(`Bank: ${r.bank_name}`),r.account_name&&l.push(`A/C Name: ${r.account_name}`),r.account_number&&l.push(`A/C No: ${r.account_number}`),r.ifsc_code&&l.push(`IFSC: ${r.ifsc_code}`),r.branch_name&&l.push(`Branch: ${r.branch_name}`),l.join(`
`)},[n,D]=c.useState({invoice_number:`INV-${Date.now().toString().slice(-6)}`,invoice_date:new Date().toISOString().split("T")[0],due_date:new Date(Date.now()+336*60*60*1e3).toISOString().split("T")[0],customer_name:"",customer_email:"",customer_address:"",customer_phone:"",company_name:x?.company_name||"JAI BHAVANI CARGO",company_address:x?.company_address||"Plot No. 3, Patel Nagar, Ghatkesar, Medchal-Malkajgiri Dist., Telangana - 501301",company_phone:x?.company_phone||"+91 7794072244",company_email:x?.company_email||"operations@jaibhavanicargo.com",payment_terms:"Net 14 Days",bank_details:h(x)||"",notes:"",status:"Draft",tax_percentage:18,discount_percentage:0,quote_reference:""});c.useEffect(()=>{x&&!m&&D(r=>({...r,company_name:x.company_name||r.company_name,company_address:x.company_address||r.company_address,company_phone:x.company_phone||r.company_phone,company_email:x.company_email||r.company_email,bank_details:h(x)||r.bank_details}))},[x,m]);const[I,p]=c.useState([{id:crypto.randomUUID(),description:"",quantity:1,unit_price:0,amount:0}]);c.useEffect(()=>{m?(D({invoice_number:m.invoice_number,invoice_date:(m?.invoice_date||"").split("T")[0],due_date:(m?.due_date||"").split("T")[0],customer_name:m.customer_name||"",customer_email:m.customer_email||"",customer_address:m.customer_address||"",customer_phone:m.customer_phone||"",company_name:m.company_name||"",company_address:m.company_address||"",company_phone:m.company_phone||"",company_email:m.company_email||"",payment_terms:m.payment_terms||"",bank_details:m.bank_details||"",notes:m.notes||"",status:m.status||"Draft",tax_percentage:m.tax_percentage||0,discount_percentage:m.discount_percentage||0,quote_reference:m.quote_reference||""}),p(m.line_items||[])):a&&(D(r=>({...r,customer_name:a.customer_name,customer_email:a.customer_email,customer_phone:a.customer_phone||"",quote_reference:a.id})),p([{id:crypto.randomUUID(),description:`Freight charges for Quote ${a.quote_number} (${a.origin} to ${a.destination})`,quantity:1,unit_price:a.total_price,amount:a.total_price}]))},[m,a]),c.useEffect(()=>{m||K.collection("company_settings").getOne("companysettings",{$autoCancel:!1}).then(r=>{const l=JSON.parse(localStorage.getItem("jbcargo_invoice_from_details")||"{}"),d=h(r);D(_=>({..._,company_name:l.company_name||r.company_name||_.company_name,company_address:l.company_address||r.company_address||_.company_address,company_phone:l.company_phone||r.company_phone||_.company_phone,company_email:l.company_email||r.company_email||_.company_email,bank_details:d||localStorage.getItem("jbcargo_invoice_bank_details")||_.bank_details}))}).catch(r=>{console.error("Failed to load company settings:",r);const l=JSON.parse(localStorage.getItem("jbcargo_invoice_from_details")||"{}");D(d=>({...d,company_name:l.company_name||d.company_name,company_address:l.company_address||d.company_address,company_phone:l.company_phone||d.company_phone,company_email:l.company_email||d.company_email,bank_details:localStorage.getItem("jbcargo_invoice_bank_details")||d.bank_details}))})},[m]);const C=(r,l)=>{D(d=>({...d,[r]:l}))},o=(r,l,d)=>{p(_=>_.map(P=>{if(P.id===r){const $={...P,[l]:d};return(l==="quantity"||l==="unit_price")&&($.amount=Number($.quantity)*Number($.unit_price)),$}return P}))},k=()=>{p(r=>[...r,{id:crypto.randomUUID(),description:"",quantity:1,unit_price:0,amount:0}])},z=r=>{I.length>1&&p(l=>l.filter(d=>d.id!==r))},y=c.useMemo(()=>{const r=I.reduce((P,$)=>P+(Number($.amount)||0),0),l=r*(Number(n.tax_percentage)/100),d=r*(Number(n.discount_percentage)/100),_=r+l-d;return{subtotal:r,tax_amount:l,discount_amount:d,total_amount:_}},[I,n.tax_percentage,n.discount_percentage]),E=async(r,l=null)=>{r.preventDefault(),S(!0);const d=l||n.status;try{const _={...n,status:d,tax_percentage:Number(n.tax_percentage),discount_percentage:Number(n.discount_percentage),subtotal:y.subtotal,tax_amount:y.tax_amount,discount_amount:y.discount_amount,total_amount:y.total_amount,line_items:I,created_by:N.id};m?(await K.collection("invoices").update(m.id,_,{$autoCancel:!1}),v.success(`Invoice updated (${d})`)):(await K.collection("invoices").create(_,{$autoCancel:!1}),v.success(`Invoice created (${d})`)),localStorage.setItem("jbcargo_invoice_from_details",JSON.stringify({company_name:n.company_name,company_address:n.company_address,company_phone:n.company_phone,company_email:n.company_email})),localStorage.setItem("jbcargo_invoice_bank_details",n.bank_details),t&&t()}catch(_){console.error(_),v.error(_.response?.message||"Failed to save invoice")}finally{S(!1)}};return e.jsxs("div",{className:"bg-card border-border rounded-xl shadow-sm border p-6 animate-in fade-in zoom-in-95 duration-300",children:[e.jsxs("div",{className:"flex items-center justify-between mb-6 border-b border-border pb-4",children:[e.jsxs("h2",{className:"text-2xl font-bold flex items-center gap-2",children:[e.jsx(Se,{className:"w-6 h-6 text-primary"}),m?"Edit Invoice":"Create New Invoice"]}),a&&e.jsxs("span",{className:"text-sm bg-primary/10 text-primary px-3 py-1 rounded-full font-medium",children:["Generating from Quote #",a.quote_number]})]}),e.jsxs("form",{onSubmit:r=>E(r,null),className:"space-y-8",children:[e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-3 gap-6",children:[e.jsxs("div",{className:"space-y-4 p-4 bg-muted/30 rounded-xl border border-border",children:[e.jsxs("h3",{className:"font-semibold flex items-center gap-2 text-muted-foreground border-b border-border pb-2",children:[e.jsx(pe,{className:"w-4 h-4"})," Invoice Details"]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Invoice Number"}),e.jsx(j,{value:n.invoice_number,readOnly:!0,className:"bg-muted font-mono"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Status"}),e.jsxs(me,{value:n.status,onValueChange:r=>C("status",r),children:[e.jsx(ue,{className:"bg-background",children:e.jsx(xe,{})}),e.jsxs(he,{children:[e.jsx(Q,{value:"Draft",children:"Draft"}),e.jsx(Q,{value:"Sent",children:"Sent"}),e.jsx(Q,{value:"Paid",children:"Paid"})]})]})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Invoice Date"}),e.jsx(j,{type:"date",required:!0,value:n.invoice_date,onChange:r=>C("invoice_date",r.target.value),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Due Date"}),e.jsx(j,{type:"date",required:!0,value:n.due_date,onChange:r=>C("due_date",r.target.value),className:"bg-background"})]})]})]}),e.jsxs("div",{className:"space-y-4 p-4 bg-muted/30 rounded-xl border border-border",children:[e.jsxs("h3",{className:"font-semibold flex items-center gap-2 text-muted-foreground border-b border-border pb-2",children:[e.jsx(pe,{className:"w-4 h-4"})," From Details (Your Company)"]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Company Name *"}),e.jsx(j,{required:!0,value:n.company_name,onChange:r=>C("company_name",r.target.value),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Email *"}),e.jsx(j,{type:"email",required:!0,value:n.company_email,onChange:r=>C("company_email",r.target.value),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Address *"}),e.jsx(de,{required:!0,value:n.company_address,onChange:r=>C("company_address",r.target.value),className:"resize-none h-12 bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Phone *"}),e.jsx(j,{required:!0,value:n.company_phone,onChange:r=>C("company_phone",r.target.value),className:"bg-background"})]})]})]}),e.jsxs("div",{className:"space-y-4 p-4 bg-muted/30 rounded-xl border border-border",children:[e.jsxs("h3",{className:"font-semibold flex items-center gap-2 text-muted-foreground border-b border-border pb-2",children:[e.jsx(pt,{className:"w-4 h-4"})," Bill To (Customer)"]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Customer Name *"}),e.jsx(j,{required:!0,value:n.customer_name,onChange:r=>C("customer_name",r.target.value),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Email *"}),e.jsx(j,{type:"email",required:!0,value:n.customer_email,onChange:r=>C("customer_email",r.target.value),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Address"}),e.jsx(de,{value:n.customer_address,onChange:r=>C("customer_address",r.target.value),className:"resize-none h-12 bg-background"})]}),e.jsxs("div",{className:"space-y-2 col-span-2",children:[e.jsx(b,{children:"Phone"}),e.jsx(j,{value:n.customer_phone,onChange:r=>C("customer_phone",r.target.value),className:"bg-background"})]})]})]})]}),e.jsxs("div",{className:"space-y-4",children:[e.jsxs("h3",{className:"font-semibold text-lg flex items-center gap-2",children:[e.jsx(Ue,{className:"w-5 h-5 text-primary"})," Line Items"]}),e.jsxs("div",{className:"border border-border rounded-xl overflow-hidden",children:[e.jsxs("div",{className:"bg-muted grid grid-cols-12 gap-4 p-3 text-sm font-medium text-muted-foreground",children:[e.jsx("div",{className:"col-span-6",children:"Description"}),e.jsx("div",{className:"col-span-2 text-right",children:"Quantity"}),e.jsx("div",{className:"col-span-2 text-right",children:"Unit Price (₹)"}),e.jsx("div",{className:"col-span-2 text-right",children:"Amount (₹)"})]}),e.jsx("div",{className:"divide-y divide-border",children:I.map((r,l)=>e.jsxs("div",{className:"grid grid-cols-12 gap-4 p-3 items-center group hover:bg-muted/10 transition-colors",children:[e.jsx("div",{className:"col-span-6",children:e.jsx(j,{placeholder:"Item description...",required:!0,value:r.description,onChange:d=>o(r.id,"description",d.target.value)})}),e.jsx("div",{className:"col-span-2",children:e.jsx(j,{type:"number",min:"1",required:!0,className:"text-right",value:r.quantity,onChange:d=>o(r.id,"quantity",d.target.value)})}),e.jsx("div",{className:"col-span-2",children:e.jsx(j,{type:"number",step:"0.01",required:!0,className:"text-right",value:r.unit_price,onChange:d=>o(r.id,"unit_price",d.target.value)})}),e.jsxs("div",{className:"col-span-2 flex items-center justify-end gap-2",children:[e.jsx("span",{className:"font-medium",children:(r.amount||0).toLocaleString("en-IN",{minimumFractionDigits:2})}),e.jsx(g,{type:"button",variant:"ghost",size:"icon",onClick:()=>z(r.id),disabled:I.length===1,className:"text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8 ml-2",children:e.jsx(gt,{className:"w-4 h-4"})})]})]},r.id))})]}),e.jsxs(g,{type:"button",variant:"outline",size:"sm",onClick:k,className:"mt-2 text-primary border-primary/20 hover:bg-primary/5",children:[e.jsx(bt,{className:"w-4 h-4 mr-2"})," Add Line Item"]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-8 pt-4",children:[e.jsxs("div",{className:"space-y-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{children:"Payment Terms"}),e.jsx(de,{value:n.payment_terms,onChange:r=>C("payment_terms",r.target.value),className:"resize-none"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{children:"Bank Details"}),e.jsx(de,{value:n.bank_details,onChange:r=>C("bank_details",r.target.value),className:"h-24 resize-none font-mono text-sm"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(b,{children:"Internal Notes"}),e.jsx(de,{value:n.notes,onChange:r=>C("notes",r.target.value),className:"resize-none"})]})]}),e.jsxs("div",{className:"bg-muted/30 p-6 rounded-xl border border-border h-fit space-y-4",children:[e.jsx("h3",{className:"font-semibold mb-4 text-muted-foreground",children:"Calculation Summary"}),e.jsxs("div",{className:"flex justify-between items-center text-sm",children:[e.jsx("span",{children:"Subtotal"}),e.jsxs("span",{className:"font-medium",children:["₹",y.subtotal.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),e.jsxs("div",{className:"flex justify-between items-center text-sm",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{children:"Tax (%)"}),e.jsx(j,{type:"number",className:"w-16 h-8 text-right px-2",value:n.tax_percentage,onChange:r=>C("tax_percentage",r.target.value)})]}),e.jsxs("span",{children:["₹",y.tax_amount.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),e.jsxs("div",{className:"flex justify-between items-center text-sm",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{children:"Discount (%)"}),e.jsx(j,{type:"number",className:"w-16 h-8 text-right px-2",value:n.discount_percentage,onChange:r=>C("discount_percentage",r.target.value)})]}),e.jsxs("span",{className:"text-destructive",children:["- ₹",y.discount_amount.toLocaleString("en-IN",{minimumFractionDigits:2})]})]}),e.jsxs("div",{className:"flex justify-between items-center pt-4 border-t border-border mt-4",children:[e.jsx("span",{className:"font-bold text-lg",children:"Total Amount"}),e.jsxs("span",{className:"font-bold text-xl text-primary",children:["₹",y.total_amount.toLocaleString("en-IN",{minimumFractionDigits:2})]})]})]})]}),e.jsxs("div",{className:"flex justify-end gap-3 pt-6 border-t border-border",children:[f&&e.jsx(g,{type:"button",variant:"ghost",onClick:f,children:"Cancel"}),e.jsx(g,{type:"button",variant:"secondary",disabled:w,onClick:r=>E(r,"Draft"),children:"Save as Draft"}),e.jsx(g,{type:"submit",disabled:w,onClick:r=>E(r,"Sent"),children:w?"Saving...":"Save & Send Invoice"})]})]})]})},$t=({quoteToConvert:m,onConverted:a})=>{const[t,f]=c.useState("list"),[N,x]=c.useState(null);c.useEffect(()=>{m&&(x(null),f("create"))},[m]);const w=()=>{x(null),f("list"),a&&a()},S=()=>{x(null),f("list"),a&&a()};return e.jsx("div",{className:"space-y-6",children:e.jsxs(Re,{value:t,onValueChange:h=>{h==="create"&&!N&&x(null),f(h)},className:"w-full",children:[e.jsx("div",{className:"flex justify-between items-center mb-4 sm:mb-6",children:e.jsxs(Ee,{className:"bg-muted/50 p-1 w-full sm:w-auto flex sm:inline-flex",children:[e.jsx(ae,{value:"list",className:"flex-1 sm:flex-none px-4 sm:px-6",children:"All Invoices"}),e.jsx(ae,{value:"create",className:"flex-1 sm:flex-none px-4 sm:px-6",children:N?"Edit Invoice":"Create Invoice"})]})}),e.jsx(re,{value:"list",className:"mt-0 border-none p-0 outline-none",children:e.jsx(Rt,{onCreateNew:()=>{x(null),f("create")},onEditInvoice:h=>{x(h),f("create")}})}),e.jsx(re,{value:"create",className:"mt-0 border-none p-0 outline-none",children:e.jsx(Et,{invoice:N,prefilledQuote:m,onSuccess:w,onCancel:S})})]})})},Ot=m=>{const a=new Dt,t=[15,23,42],f=[217,119,6],N=[71,85,105];a.setFillColor(...t),a.rect(0,0,a.internal.pageSize.width,7,"F"),a.setFillColor(...f),a.rect(0,7,a.internal.pageSize.width,1.5,"F"),a.setFont("helvetica","bold"),a.setFontSize(18),a.setTextColor(...t),a.text("JAI BHAVANI CARGO",14,20),a.setFont("helvetica","normal"),a.setFontSize(8.5),a.setTextColor(...N),a.text("Plot no 3, Patel nagar, Ghatkesar, pin: 501301 | GSTIN: 36DPXPR9171A1Z8",14,25),a.text("Phone: +91 7794072244 | Email: operations@jaibhavanicargo.com",14,30),a.setFont("helvetica","bold"),a.setFontSize(13),a.setTextColor(...f),a.text("B2B LOGISTICS CONTRACT & RATE AGREEMENT",a.internal.pageSize.width-14,20,{align:"right"}),a.setFontSize(8.5),a.setTextColor(...N),a.text(`Agreement Ref: JBC-CTR-${Date.now().toString().substring(7)}`,a.internal.pageSize.width-14,26,{align:"right"}),a.text(`Effective Date: ${new Date().toLocaleDateString("en-IN")}`,a.internal.pageSize.width-14,31,{align:"right"}),a.setDrawColor(226,232,240),a.line(14,37,a.internal.pageSize.width-14,37),a.setFillColor(248,250,252),a.roundedRect(14,42,a.internal.pageSize.width-28,28,2,2,"F"),a.roundedRect(14,42,a.internal.pageSize.width-28,28,2,2,"D"),a.setFont("helvetica","bold"),a.setFontSize(9),a.setTextColor(...t),a.text("SERVICE PROVIDER (TRANSPORTER):",18,48),a.setFont("helvetica","normal"),a.setFontSize(8),a.text("JAI BHAVANI CARGO (Represented by Vinod Kumar Rathod, Managing Director)",18,54),a.setFont("helvetica","bold"),a.setFontSize(9),a.text("CLIENT / CONSIGNOR:",18,60),a.setFont("helvetica","normal"),a.setFontSize(8),a.text(m.clientName||"Valued Corporate Partner (Amazon / Corporate Shipper)",18,66),It(a,{startY:76,head:[["Sl","Origin City / Hub","Destination City / Hub","Vehicle Category / Capacity","Agreed Freight Rate"]],body:[["1","Hyderabad (Telangana)","Bangalore (Karnataka)","32 FT Multi-Axle (15-18 MT)","₹17,100 / Trip"],["2","Warangal (Telangana)","Hyderabad (Telangana)","32 FT Multi-Axle (15-18 MT)","₹7,100 / Trip"],["3","Chennai (Tamil Nadu)","Hyderabad (Telangana)","32 FT Multi-Axle (15-18 MT)","₹26,500 / Trip"],["4","Pune (Maharashtra)","Hyderabad (Telangana)","32 FT Multi-Axle (15-18 MT)","₹24,000 / Trip"]],theme:"striped",headStyles:{fillColor:t,textColor:255,fontStyle:"bold",fontSize:9},styles:{fontSize:8.5,cellPadding:3.5,font:"helvetica"},alternateRowStyles:{fillColor:[248,250,252]},columnStyles:{0:{halign:"center",cellWidth:12},1:{cellWidth:45},2:{cellWidth:45},3:{cellWidth:50},4:{halign:"right",fontStyle:"bold"}}});const w=a.lastAutoTable.finalY+10;a.setFont("helvetica","bold"),a.setFontSize(9),a.setTextColor(...t),a.text("STANDARD TERMS & OPERATIONAL CONDITIONS:",14,w),a.setFont("helvetica","normal"),a.setFontSize(7.5),a.setTextColor(...N);const S=["1. Payment Terms: Credit billing Net 30 days from official statement / invoice submission.","2. Diesel Escalation: Base diesel rate benchmarked at ₹94.20/L. Variance > ₹5/L subject to mutual adjustment.","3. Transit Insurance: Consignment covered under carrier risk as per standard Carriage by Road Act 2007.","4. Detention / Free Hours: 24 free hours permitted for loading and 24 free hours for unloading.","5. Jurisdiction: All disputes arising under this agreement subject to the exclusive jurisdiction of Hyderabad Courts."];a.text(S.join(`
`),14,w+5);const h=w+36;return a.setDrawColor(226,232,240),a.line(14,h,a.internal.pageSize.width-14,h),a.setFont("helvetica","bold"),a.setFontSize(8.5),a.setTextColor(0,0,0),a.text("For JAI BHAVANI CARGO",14,h+6),a.text("For CLIENT (Authorized Signatory)",a.internal.pageSize.width-14,h+6,{align:"right"}),a.setFont("helvetica","normal"),a.setFontSize(7.5),a.setTextColor(...N),a.text("Vinod Kumar Rathod (Managing Director)",14,h+18),a.text("Authorized Representative & Seal",a.internal.pageSize.width-14,h+18,{align:"right"}),a.output("arraybuffer")},_e={Pending:"bg-amber-500/20 text-amber-400 border-amber-500/30",Draft:"bg-muted text-muted-foreground border-border",Quoted:"bg-blue-500/20 text-blue-400 border-blue-500/30",Sent:"bg-blue-100 text-blue-800 border-blue-200",Accepted:"bg-success/20 text-success border-success/30",Negotiating:"bg-purple-500/20 text-purple-400 border-purple-500/30",Rejected:"bg-destructive/20 text-destructive border-destructive/30"},Gt=()=>{const{currentUser:m}=ke(),[a,t]=c.useState([]),[f,N]=c.useState(!0),[x,w]=c.useState(""),[S,h]=c.useState("All"),[n,D]=c.useState("All"),[I,p]=c.useState(!1),[C,o]=c.useState(!1),[k,z]=c.useState(null),[y,E]=c.useState("quotes"),[r,l]=c.useState(null),[d,_]=c.useState(!1),[P,$]=c.useState({recipient:"",subject:"",body:"",html:"",label:""}),[Z,ge]=c.useState(!1),[ee,i]=c.useState(null),W=s=>{i(s),ge(!0)},u=s=>{const J=s.created?V(new Date(s.created),"dd MMM yyyy"):"Today",A=Number(s.total_price||0).toLocaleString("en-IN",{style:"currency",currency:"INR"});let T="";s.origin&&s.destination&&(T=`
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; margin-top: 12px; font-size: 11px;">
          <strong>Transit Route Details:</strong>
          <table style="width: 100%; margin-top: 5px; font-size: 11px;">
            <tr>
              <td style="width: 40%; color: #64748b;">Pickup Origin:</td>
              <td style="color: #0f172a; font-weight: bold;">${s.origin}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Drop Destination:</td>
              <td style="color: #0f172a; font-weight: bold;">${s.destination}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Truck Size / Vehicle:</td>
              <td style="color: #0f172a; font-weight: bold;">${s.truck_size||s.container_type||"32 FT SXL"}</td>
            </tr>
            ${s.custom_vehicle_requirement?`
            <tr>
              <td style="color: #d97706; font-weight: bold;">Vehicle Requirement:</td>
              <td style="color: #0f172a; font-weight: bold;">${s.custom_vehicle_requirement}</td>
            </tr>
            `:""}
            <tr>
              <td style="color: #64748b;">Chargeable Weight:</td>
              <td style="color: #0f172a; font-weight: bold;">${s.chargeable_weight?.toLocaleString()||s.actual_weight||1e3} kg</td>
            </tr>
          </table>
        </div>
      `);const F=`
      <div style="border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; background-color: #ffffff; max-width: 550px; font-family: sans-serif;">
        <div style="border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 12px;">
          <h2 style="margin: 0; color: #0f172a; font-size: 16px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">JAI BHAVANI CARGO</h2>
          <p style="margin: 2px 0 0 0; color: #64748b; font-size: 10px;">Heavy Fleet Logistics & Container Transit</p>
        </div>
        
        <table style="width: 100%; font-size: 11px; margin-bottom: 12px; color: #475569;">
          <tr>
            <td style="vertical-align: top; width: 55%;">
              <strong>Quote Prepared For:</strong>
              <div style="color: #0f172a; font-weight: bold; margin-top: 2px;">${s.customer_name}</div>
              ${s.customer_email?`<div>${s.customer_email}</div>`:""}
              ${s.customer_phone?`<div>Phone: ${s.customer_phone}</div>`:""}
            </td>
            <td style="vertical-align: top; text-align: right; width: 45%;">
              <div><strong>Quote Reference #:</strong> <span style="font-family: monospace; font-weight: bold; color: #0f172a;">${s.quote_number}</span></div>
              <div><strong>Issued Date:</strong> ${J}</div>
              <div><strong>Status:</strong> <span style="color: #2563eb; font-weight: bold;">${s.status||"Quoted"}</span></div>
            </td>
          </tr>
        </table>

        ${T}

        <table style="width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px; border-top: 2px solid #e2e8f0;">
          <tr style="font-weight: bold;">
            <td style="padding: 10px 8px; text-align: left; color: #475569;">Estimated Freight Value Charge:</td>
            <td style="padding: 10px 8px; text-align: right; color: #2563eb; font-size: 14px;">${A}</td>
          </tr>
        </table>

        <div style="margin-top: 20px; font-size: 9px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 12px;">
          This quote is valid for 15 days from the date of issue. Jai Bhavani Cargo (Phone: 7794072244).
        </div>
      </div>
    `;$({recipient:s.customer_email||"",subject:`Jai Bhavani Cargo - Freight Quote Estimate ${s.quote_number}`,body:`Dear ${s.customer_name},

Please find attached the freight quote estimate #${s.quote_number} for container transit from ${s.origin||"origin"} to ${s.destination||"destination"}.

Total Quoted Freight Amount: ${A}

Kindly reply to confirm this vehicle booking.

Regards,
Vinod Kumar Rathod
Jai Bhavani Cargo Ltd
Phone: 7794072244`,html:F,label:`Quote #${s.quote_number}`}),_(!0)},L=async()=>{N(!0);try{const s=new Map;try{const A=["/hcgi/api/driver/get-quotes","/api/driver/get-quotes"];for(const T of A)try{const F=await window.fetch(T);if(F.ok){const q=await F.json();if(q.success&&Array.isArray(q.quotes)){q.quotes.forEach(be=>{const te=be.quote_number||be.id;s.set(te,be)});break}}}catch{}}catch{}try{(await K.collection("quotes").getFullList({sort:"-created",$autoCancel:!1})||[]).forEach(T=>{const F=T.quote_number||T.id;(!s.has(F)||!s.get(F).customer_name)&&s.set(F,T)})}catch(A){console.warn("PocketBase fetch quotes warning:",A)}try{(JSON.parse(localStorage.getItem("jbc_public_quotes")||"[]")||[]).forEach(T=>{const F=T.quote_number||T.id;s.has(F)||s.set(F,T)})}catch{}const J=Array.from(s.values()).sort((A,T)=>{const F=new Date(A.created||A.updated||0).getTime();return new Date(T.created||T.updated||0).getTime()-F});t(J)}catch(s){console.error(s),v.error("Failed to load quotes")}finally{N(!1)}};c.useEffect(()=>{y==="quotes"&&L();const s=()=>{L()};window.addEventListener("jbc_new_quote_submitted",s),window.addEventListener("storage",s);const J=setInterval(()=>{y==="quotes"&&L()},12e3);return()=>{window.removeEventListener("jbc_new_quote_submitted",s),window.removeEventListener("storage",s),clearInterval(J)}},[y]);const O=()=>{z(null),p(!0)},U=s=>{z(s),p(!0)},R=s=>{z(s),o(!0)},X=s=>{l(s),E("invoices")},handleDeleteQuote=async s=>{if(!s)return;const qNum=s.quote_number||s.id||"";if(!window.confirm(`Are you sure you want to permanently delete Quote #${qNum}? This action cannot be undone.`))return;try{v.info(`Deleting quote #${qNum}...`);let deleted=!1;const endpts=[`/hcgi/api/driver/quotes/${encodeURIComponent(s.id||qNum)}`,`/api/driver/quotes/${encodeURIComponent(s.id||qNum)}`];for(const ep of endpts)try{const r=await window.fetch(ep,{method:"DELETE"}),d=await r.json().catch(()=>({}));if(d?.success){deleted=!0;break}}catch(_){}if(!deleted){const postEndpts=["/hcgi/api/driver/delete-quote","/api/driver/delete-quote"];for(const ep of postEndpts)try{const r=await window.fetch(ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({quote_id:s.id,quote_number:s.quote_number,id:s.id})}),d=await r.json().catch(()=>({}));if(d?.success){deleted=!0;break}}catch(_){}}if(s.id&&!String(s.id).startsWith("qt_"))try{await K.collection("quotes").delete(s.id,{$autoCancel:!1}),deleted=!0}catch(_){}try{const local=JSON.parse(localStorage.getItem("jbc_public_quotes")||"[]"),filtered=local.filter(q=>q.id!==s.id&&q.quote_number!==s.quote_number);localStorage.setItem("jbc_public_quotes",JSON.stringify(filtered))}catch(_){}t(prev=>prev.filter(q=>q.id!==s.id&&q.quote_number!==s.quote_number)),v.success(`Quote #${qNum} deleted successfully`),window.dispatchEvent(new CustomEvent("jbc_quote_deleted",{detail:{quote_number:qNum,id:s.id}}))}catch(err){v.error(err.message||"Failed to delete quote")}},handleConvertToTrip=async s=>{/* jbc_convert_to_trip_v1 */if(!s)return;try{v.info(`Converting Quote #${s.quote_number} to Trip...`);let res=null,data=null;try{res=await window.fetch("/hcgi/api/driver/convert-quote-to-trip",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({quote_id:s.id,quote_number:s.quote_number})}),data=await res.json().catch(()=>({}))}catch{}if(!res||!res.ok||!data?.success)try{res=await window.fetch("/api/driver/convert-quote-to-trip",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({quote_id:s.id,quote_number:s.quote_number})}),data=await res.json().catch(()=>({}))}catch{}if(data&&data.success){v.success(data.message||`Quote converted to Trip #${data.tripId} successfully!`);try{const c=JSON.parse(localStorage.getItem("jbc_public_quotes")||"[]"),u=c.map(q=>(q.id===s.id||q.quote_number===s.quote_number)?{...q,status:"Approved"}:q);localStorage.setItem("jbc_public_quotes",JSON.stringify(u))}catch{}Oe&&Oe();try{const bc=new BroadcastChannel("jbc_trips_channel");bc.postMessage({type:"trip_created",trip:data.trip});setTimeout(()=>bc.close(),1e3)}catch{}}else v.error(data?.error||"Failed to convert quote to trip")}catch(err){v.error(err.message||"Failed to convert quote to trip")}},Y=a.filter(s=>{const J=(s.quote_number||"").toLowerCase(),A=(s.customer_name||"").toLowerCase(),T=(s.origin||"").toLowerCase(),F=(s.destination||"").toLowerCase(),q=(s.truck_size||s.container_type||"").toLowerCase(),be=(s.custom_vehicle_requirement||"").toLowerCase(),te=x.toLowerCase();if(!(J.includes(te)||A.includes(te)||T.includes(te)||F.includes(te)||q.includes(te)||be.includes(te)))return!1;if(S!=="All"){if(S==="Pending"){if(s.status!=="Pending"&&s.status!=="Draft"&&s.status)return!1}else if(s.status!==S)return!1}if(n!=="All"){const Me=n.toLowerCase();if(Me==="other / not sure"){if(!(q.includes("other")||q.includes("not sure")||!!s.custom_vehicle_requirement))return!1}else{const Qe=q.replace(/[^a-z0-9]/g,""),lt=Me.replace(/[^a-z0-9]/g,"");if(!Qe.includes(lt))return!1}}return!0}),G=ft.useMemo(()=>{const s=a.length,J=a.filter(F=>F.status==="Pending"||F.status==="Draft"||!F.status).length,A=a.filter(F=>F.status==="Quoted"||F.status==="Sent").length,T=a.filter(F=>F.status==="Accepted").length;return{total:s,pending:J,quoted:A,accepted:T}},[a]),Oe=s=>{s?(t(J=>J.map(A=>A.id===s.id||A.quote_number===s.quote_number?s:A)),z(s)):L()};return e.jsxs("div",{className:"w-full px-3 sm:px-5 lg:px-6 py-4 pb-24 sm:pb-8 space-y-3 sm:space-y-6 animate-in fade-in duration-500 overflow-x-hidden min-w-0",children:[e.jsx(jt,{children:e.jsx("title",{children:"Quotes & Invoices | Dashboard"})}),e.jsx("div",{className:"flex flex-col md:flex-row md:items-center justify-between gap-4",children:e.jsxs("div",{children:[e.jsxs("h1",{className:"text-lg sm:text-3xl font-bold tracking-tight mb-0.5 sm:mb-1 flex items-center gap-2",children:[e.jsx(Te,{className:"w-5 h-5 sm:w-8 sm:h-8 text-primary"})," Quotes & Invoicing Hub"]}),e.jsx("p",{className:"text-xs sm:text-sm text-muted-foreground line-clamp-1 sm:line-clamp-none",children:"Manage landing page inquiries, dispatch rate negotiations, and generate B2B invoices."})]})}),e.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4",children:[e.jsx(oe,{className:"bg-card/60 border-border",children:e.jsxs(ce,{className:"p-2.5 sm:p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-muted-foreground font-bold uppercase",children:"Total Inquiries"}),e.jsx("p",{className:"text-lg sm:text-2xl font-black mt-0.5",children:G.total})]}),e.jsx("div",{className:"w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary/10 flex items-center justify-center text-primary",children:e.jsx(pe,{className:"w-3.5 h-3.5 sm:w-5 sm:h-5"})})]})}),e.jsx(oe,{className:"bg-card/60 border-amber-500/30 bg-amber-500/5",children:e.jsxs(ce,{className:"p-2.5 sm:p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsxs("p",{className:"text-xs text-amber-400 font-bold uppercase flex items-center gap-1",children:[e.jsx(yt,{className:"w-3 h-3"})," Pending Inquiries"]}),e.jsx("p",{className:"text-2xl font-black text-amber-400 mt-0.5",children:G.pending})]}),e.jsx("div",{className:"w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400",children:e.jsx(He,{className:"w-3.5 h-3.5 sm:w-5 sm:h-5"})})]})}),e.jsx(oe,{className:"bg-card/60 border-blue-500/30 bg-blue-500/5",children:e.jsxs(ce,{className:"p-2.5 sm:p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-blue-400 font-bold uppercase",children:"Quoted / Sent"}),e.jsx("p",{className:"text-2xl font-black text-blue-400 mt-0.5",children:G.quoted})]}),e.jsx("div",{className:"w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400",children:e.jsx(fe,{className:"w-3.5 h-3.5 sm:w-5 sm:h-5"})})]})}),e.jsx(oe,{className:"bg-card/60 border-emerald-500/30 bg-emerald-500/5",children:e.jsxs(ce,{className:"p-2.5 sm:p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-emerald-400 font-bold uppercase",children:"Accepted Orders"}),e.jsx("p",{className:"text-2xl font-black text-emerald-400 mt-0.5",children:G.accepted})]}),e.jsx("div",{className:"w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400",children:e.jsx(Nt,{className:"w-3.5 h-3.5 sm:w-5 sm:h-5"})})]})})]}),e.jsxs(Re,{value:y,onValueChange:E,className:"w-full space-y-6",children:[e.jsxs(Ee,{className:"bg-muted/50 p-1 w-full sm:w-auto flex sm:inline-flex items-center justify-start sm:justify-center overflow-x-auto h-auto min-h-[42px] sm:h-12 text-xs gap-1 rounded-xl",children:[e.jsxs(ae,{value:"quotes",className:"shrink-0 whitespace-nowrap px-3 sm:px-6 py-2 flex items-center gap-1.5 data-[state=active]:bg-background",children:[e.jsx(Te,{className:"w-4 h-4"})," Quotes ",G.pending>0&&e.jsx("span",{className:"ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-slate-950",children:G.pending})]}),e.jsxs(ae,{value:"invoices",className:"shrink-0 whitespace-nowrap px-3 sm:px-6 py-2 flex items-center gap-1.5 data-[state=active]:bg-background",children:[e.jsx(Se,{className:"w-4 h-4"})," Invoices"]}),e.jsxs(ae,{value:"contracts",className:"shrink-0 whitespace-nowrap px-3 sm:px-6 py-2 flex items-center gap-1.5 data-[state=active]:bg-background",children:[e.jsx("span",{className:"text-base leading-none",children:"💼"})," B2B Contracts"]}),e.jsxs(ae,{value:"rate_slabs",className:"shrink-0 whitespace-nowrap px-3 sm:px-6 py-2 flex items-center gap-1.5 data-[state=active]:bg-background",children:[e.jsx("span",{className:"text-base leading-none",children:"⚙️"})," Distance & Rate Slabs"]}),e.jsxs(ae,{value:"corridor_rates",className:"shrink-0 whitespace-nowrap px-3 sm:px-6 py-2 flex items-center gap-1.5 data-[state=active]:bg-background",children:[e.jsx("span",{className:"text-base leading-none",children:"🏷️"})," Public Corridor Rates"]})]}),e.jsxs(re,{value:"quotes",className:"space-y-4 sm:space-y-6 m-0 outline-none",children:[e.jsxs("div",{className:"grid grid-cols-2 sm:flex sm:flex-nowrap sm:justify-end items-center gap-2",children:[e.jsx(g,{variant:"outline",onClick:()=>E("rate_slabs"),className:"h-9 px-2.5 sm:px-3 rounded-xl border-amber-500/40 text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 cursor-pointer truncate",children:["⚙️ Rate Slabs & Pricing"]}),e.jsxs(g,{variant:"outline",onClick:()=>{try{const s=Ot({clientName:"Valued Corporate Partner"}),J=new Blob([s],{type:"application/pdf"}),A=window.URL.createObjectURL(J),T=document.createElement("a");T.href=A,T.download="B2B_Transport_Contract_LOI.pdf",document.body.appendChild(T),T.click(),document.body.removeChild(T),window.URL.revokeObjectURL(A),v.success("B2B Transport Contract & Rate LOI exported!")}catch{v.error("Failed to export contract PDF")}},className:"rounded-xl border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 font-semibold gap-1.5 text-[11px] sm:text-xs h-9 px-2.5 sm:px-4 justify-center truncate",children:[e.jsx(qe,{className:"w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"})," B2B Contract LOI"]}),e.jsxs(g,{onClick:O,className:"col-span-2 sm:col-span-1 shadow-sm rounded-xl text-xs font-bold h-10 sm:h-9 px-4 justify-center",children:[e.jsx(et,{className:"w-4 h-4 mr-1.5"})," Create Custom Quote"]})]}),e.jsxs(oe,{className:"border-border shadow-sm overflow-hidden",children:[e.jsx(Ct,{className:"bg-muted/30 border-b border-border p-3.5 sm:p-6 pb-4 space-y-3 sm:space-y-4",children:e.jsxs("div",{className:"flex flex-col md:flex-row gap-3 md:gap-4 items-stretch md:items-center justify-between",children:[e.jsxs(St,{className:"text-base sm:text-xl flex items-center gap-2",children:[e.jsx(pe,{className:"w-5 h-5 text-primary shrink-0"})," Quotes & Landing Inquiries"]}),e.jsxs("div",{className:"grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto",children:[e.jsxs("div",{className:"relative col-span-2 w-full sm:w-60",children:[e.jsx(Ye,{className:"absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"}),e.jsx(j,{placeholder:"Search quote #, customer, route, truck...",className:"pl-9 bg-background w-full",value:x,onChange:s=>w(s.target.value)})]}),e.jsxs(me,{value:S,onValueChange:h,children:[e.jsx(ue,{className:"w-full sm:w-[140px] bg-background text-xs sm:text-sm",children:e.jsx(xe,{placeholder:"Status"})}),e.jsxs(he,{children:[e.jsx(Q,{value:"All",children:"All Statuses"}),e.jsx(Q,{value:"Pending",children:"Pending (Inquiries)"}),e.jsx(Q,{value:"Quoted",children:"Quoted"}),e.jsx(Q,{value:"Negotiating",children:"Negotiating"}),e.jsx(Q,{value:"Accepted",children:"Accepted"}),e.jsx(Q,{value:"Rejected",children:"Rejected"})]})]}),e.jsxs(me,{value:n,onValueChange:D,children:[e.jsx(ue,{className:"w-full sm:w-[160px] bg-background text-xs sm:text-sm",children:e.jsx(xe,{placeholder:"Truck Size"})}),e.jsx(he,{className:"max-h-[300px]",children:kt.map(s=>e.jsx(Q,{value:s,children:s==="All"?"All Truck Sizes":s},s))})]})]})]})}),e.jsxs(ce,{className:"p-0",children:[e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(st,{children:[e.jsx(at,{className:"bg-muted/10",children:e.jsxs(ne,{children:[e.jsx(B,{className:"w-[130px]",children:"Quote #"}),e.jsx(B,{children:"Customer & Route"}),e.jsx(B,{children:"Truck Size / Cargo"}),e.jsx(B,{className:"text-right",children:"Weight"}),e.jsx(B,{className:"text-right",children:"Quoted Price"}),e.jsx(B,{className:"text-center w-[130px]",children:"Status"}),e.jsx(B,{className:"w-[110px]",children:"Date"}),e.jsx(B,{className:"text-right w-[180px]",children:"Quick Action"})]})}),e.jsx(rt,{children:f?e.jsx(ne,{children:e.jsx(M,{colSpan:8,className:"text-center py-8",children:"Loading quotes..."})}):Y.length===0?e.jsx(ne,{children:e.jsx(M,{colSpan:8,className:"text-center py-12 text-muted-foreground",children:"No quotes found matching your filter."})}):Y.map(s=>e.jsxs(ne,{className:"hover:bg-muted/40 transition-colors",children:[e.jsx(M,{className:"font-semibold text-primary font-mono text-xs",children:e.jsxs("div",{className:"flex flex-col gap-1",children:[e.jsx("span",{children:s.quote_number}),(String(s.quote_number||"").startsWith("VND-")||String(s.notes||"").includes("[VENDORSHIP]"))?e.jsx("span",{className:"inline-flex w-fit px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 text-[9px] font-bold",children:"🤝 Vendorship"}):e.jsx("span",{className:"inline-flex w-fit px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 text-[9px] font-bold",children:"⚡ Spot Load"})]})}),e.jsxs(M,{children:[e.jsx("div",{className:"font-bold text-foreground",children:s.customer_name}),e.jsxs("div",{className:"text-xs text-muted-foreground flex items-center gap-1 mt-0.5",children:[e.jsx("span",{children:s.origin}),e.jsx("span",{children:"➡️"}),e.jsx("span",{children:s.destination})]}),s.customer_phone&&e.jsxs("div",{className:"text-[11px] text-slate-400 mt-0.5",children:["📞 ",s.customer_phone]})]}),e.jsxs(M,{className:"text-xs",children:[e.jsx("div",{className:"font-bold text-slate-200",children:s.truck_size||s.container_type||"32 FT SXL"}),s.custom_vehicle_requirement?e.jsxs("div",{className:"text-amber-400 font-medium text-[11px] truncate max-w-[170px]",title:s.custom_vehicle_requirement,children:["Req: ",s.custom_vehicle_requirement]}):s.material_type?e.jsx("div",{className:"text-muted-foreground text-[11px] truncate max-w-[150px]",children:s.material_type}):null]}),e.jsx(M,{className:"text-right text-xs tabular-nums",children:s.actual_weight?`${Number(s.actual_weight).toLocaleString()} kg`:"1,000 kg"}),e.jsxs(M,{className:"text-right font-extrabold tabular-nums text-emerald-400",children:["₹",Number(s.total_price||0).toLocaleString("en-IN")]}),e.jsx(M,{className:"text-center",children:e.jsx(le,{variant:"outline",className:ie("text-xs font-bold px-2.5 py-0.5 border",_e[s.status]||_e.Pending),children:s.status||"Pending"})}),e.jsx(M,{className:"text-xs text-muted-foreground",children:s.created?V(new Date(s.created),"MMM dd"):"Recent"}),e.jsx(M,{className:"text-right",children:e.jsxs("div",{className:"flex items-center justify-end gap-1.5",children:[e.jsx(g,{size:"sm",onClick:()=>R(s),className:"h-8 px-2.5 rounded-xl bg-primary hover:bg-primary/90 font-bold text-xs gap-1 shadow-sm",children:"Respond"}),e.jsx(g,{size:"sm",variant:"outline",onClick:()=>W(s),className:"h-8 px-2 rounded-xl border-emerald-500/30 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 font-bold text-xs gap-1 shadow-sm",title:"Send WhatsApp Quote",children:e.jsx(fe,{className:"w-3.5 h-3.5 text-emerald-400 fill-emerald-500/20"})}),e.jsx(g,{size:"sm",variant:"outline",onClick:()=>handleConvertToTrip(s),className:"h-8 px-2.5 rounded-xl border-emerald-500/40 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 font-bold text-xs gap-1 shadow-sm",title:"1-Click Convert Quote to Trip",children:[e.jsx(ot,{className:"w-3.5 h-3.5 mr-0.5"}),"+Trip"]}),e.jsx(g,{size:"sm",variant:"outline",onClick:()=>handleDeleteQuote(s),className:"h-8 px-2 rounded-xl border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 font-bold text-xs gap-1 shadow-sm cursor-pointer",title:"Delete Quote",children:"🗑️"}),e.jsxs(ve,{children:[e.jsx(we,{asChild:!0,children:e.jsxs(g,{variant:"ghost",className:"h-8 w-8 p-0",children:[e.jsx("span",{className:"sr-only",children:"Open menu"}),e.jsx(Fe,{className:"h-4 w-4"})]})}),e.jsxs(Ce,{align:"end",children:[e.jsx(H,{onClick:()=>R(s),className:"font-bold text-primary",children:"Respond & Negotiate"}),e.jsxs(H,{onClick:()=>W(s),className:"text-emerald-400 font-bold",children:[e.jsx(fe,{className:"w-4 h-4 mr-2 text-emerald-400"}),"Share WhatsApp API"]}),e.jsxs(H,{onClick:()=>u(s),children:[e.jsx(Xe,{className:"w-4 h-4 mr-2"})," Email Quote"]}),e.jsx(H,{onClick:()=>handleConvertToTrip(s),className:"text-emerald-400 font-bold flex items-center gap-1.5 cursor-pointer",children:[e.jsx(ot,{className:"w-4 h-4 mr-2 text-emerald-400"})," 🚚 Convert to Trip (1-Click)"]}),e.jsx(H,{onClick:()=>U(s),children:"Edit Quote Form"}),e.jsx(H,{onClick:()=>X(s),children:"Convert to Invoice"}),e.jsx(H,{onClick:()=>handleDeleteQuote(s),className:"text-destructive focus:bg-destructive/10 focus:text-destructive font-bold cursor-pointer",children:"🗑️ Delete Quote"})]})]})]})})]},s.id||s.quote_number))})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:f?e.jsx("div",{className:"text-center py-8 text-sm text-muted-foreground",children:"Loading quotes..."}):Y.length===0?e.jsx("div",{className:"text-center py-12 text-sm text-muted-foreground",children:"No quotes found."}):Y.map(s=>e.jsxs("div",{className:"p-4 space-y-3 hover:bg-muted/5 transition-colors",children:[e.jsxs("div",{className:"flex justify-between items-center",children:[e.jsx("span",{className:"font-bold text-xs text-primary font-mono",children:s.quote_number}),e.jsx(le,{variant:"outline",className:ie("text-[10px] font-bold px-2 py-0.5 border",_e[s.status]||_e.Pending),children:s.status||"Pending"})]}),e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-sm text-foreground",children:s.customer_name}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-0.5",children:[s.origin," ➡️ ",s.destination]})]}),e.jsxs("div",{className:"grid grid-cols-3 gap-2 pt-2 border-t border-border/20 text-xs",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Truck Size"}),e.jsx("p",{className:"font-semibold text-foreground mt-0.5 truncate",children:s.truck_size||s.container_type||"32 FT SXL"})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Weight"}),e.jsxs("p",{className:"font-semibold text-foreground mt-0.5 truncate",children:[s.actual_weight||1e3," kg"]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Quoted"}),e.jsxs("p",{className:"font-extrabold text-emerald-400 mt-0.5 truncate",children:["₹",Number(s.total_price||0).toLocaleString("en-IN")]})]})]}),s.custom_vehicle_requirement&&e.jsxs("div",{className:"text-[11px] bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-md text-amber-300",children:[e.jsx("span",{className:"font-bold",children:"Req: "}),s.custom_vehicle_requirement]}),e.jsxs("div",{className:"flex items-center justify-between pt-2 border-t border-border/20 gap-2 flex-wrap",children:[e.jsx("span",{className:"text-[10px] text-muted-foreground",children:s.created?V(new Date(s.created),"MMM dd, yyyy"):"Recent"}),e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[e.jsx(g,{size:"sm",onClick:()=>R(s),className:"h-8 px-2.5 text-xs font-bold rounded-lg bg-primary hover:bg-primary/90",children:"Respond"}),e.jsx(g,{size:"sm",variant:"outline",onClick:()=>W(s),className:"h-8 px-2.5 text-xs font-bold rounded-lg border-emerald-500/30 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 gap-1",children:e.jsx(fe,{className:"w-3.5 h-3.5"})}),e.jsxs(g,{size:"sm",variant:"outline",onClick:()=>handleConvertToTrip(s),className:"h-8 px-2.5 text-xs font-bold rounded-lg border-emerald-500/40 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 gap-1",children:[e.jsx(ot,{className:"w-3.5 h-3.5"}),"+Trip"]}),e.jsx(g,{size:"sm",variant:"outline",onClick:()=>handleDeleteQuote(s),className:"h-8 px-2 text-xs font-bold rounded-lg border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 gap-1 cursor-pointer",title:"Delete Quote",children:"🗑️"})]})]})]},s.id||s.quote_number))})]})]})]}),e.jsx(re,{value:"invoices",className:"m-0 outline-none",children:e.jsx($t,{initialQuote:r})}),e.jsx(re,{value:"contracts",className:"m-0 outline-none",children:e.jsx(ContractManagerTab,{})}),e.jsx(re,{value:"rate_slabs",className:"m-0 outline-none",children:e.jsx(RateSlabsManagerTab,{})}),e.jsx(re,{value:"corridor_rates",className:"m-0 outline-none",children:e.jsx(PublicCorridorRatesTab,{})})]}),e.jsx(At,{isOpen:I,onClose:()=>p(!1),quote:k,onSuccess:Oe}),e.jsx(Pt,{isOpen:C,onClose:()=>o(!1),quote:k,onUpdate:Oe,onEdit:U,onConvertToInvoice:X,onConvertToTrip:handleConvertToTrip,onDeleteQuote:handleDeleteQuote,onTriggerEmail:u}),e.jsx(it,{isOpen:d,onClose:()=>_(!1),initialRecipient:P.recipient,initialSubject:P.subject,initialBody:P.body,initialHtml:P.html,documentLabel:P.label}),e.jsx(tt,{isOpen:Z,onClose:()=>ge(!1),quote:ee,defaultTemplate:"quote",overridePhone:ee?.customer_phone||ee?.phone||""})]})};
// --- B2B CONTRACT MANAGER TAB ---

// --- B2B CONTRACT MANAGER TAB ---
function ContractManagerTab() {
  const [contracts, setContracts] = c.useState([]);
  const [loading, setLoading] = c.useState(true);
  const [search, setSearch] = c.useState("");
  const [filter, setFilter] = c.useState("all");
  const [selectedContract, setSelectedContract] = c.useState(null);
  const [editingContract, setEditingContract] = c.useState(null);
  const [isFormOpen, setIsFormOpen] = c.useState(false);
  const fetchContracts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/driver/contracts");
      const data = await res.json();
      if (data.success && Array.isArray(data.contracts)) {
        setContracts(data.contracts);
      }
    } catch (err) {
      console.error("Failed to load contracts:", err);
    } finally {
      setLoading(false);
    }
  };
  c.useEffect(() => {
    fetchContracts();
  }, []);
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to remove this contract agreement?")) return;
    try {
      const res = await fetch("/api/driver/contracts/" + encodeURIComponent(id), { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        v.success("Contract agreement deleted successfully");
        setContracts((prev) => prev.filter((c2) => c2.id !== id && c2.contract_number !== id));
      } else {
        v.error(data.error || "Failed to delete contract");
      }
    } catch (e) {
      v.error("Failed to delete contract");
    }
  };
  const handleSaveContract = async (formPayload) => {
    try {
      const isEdit = !!formPayload.id;
      const url = isEdit ? "/api/driver/contracts/" + encodeURIComponent(formPayload.id) : "/api/driver/contracts";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formPayload)
      });
      const data = await res.json();
      if (data.success) {
        v.success(isEdit ? "Contract updated successfully!" : "New contract agreement created!");
        setIsFormOpen(false);
        setEditingContract(null);
        fetchContracts();
      } else {
        v.error(data.error || "Failed to save contract");
      }
    } catch (e) {
      v.error("Network error saving contract");
    }
  };
  const handleWhatsAppClient = (ctr) => {
    const phone = (ctr.client_contact || "").replace(/\\D/g, "");
    const cleanPhone = phone.length === 10 ? "91" + phone : phone;
    const msg = "Namaste " + ctr.client_name + ", Greetings from Jai Bhavani Cargo. Regarding Agreement " + ctr.contract_number + " (Valid: " + ctr.contract_start + " to " + ctr.contract_end + "). Notice: Days remaining: " + (ctr.days_remaining !== null ? ctr.days_remaining + " days" : "Active") + ". Please let us know if you need freight placement or renewal review.";
    const url = cleanPhone ? "https://api.whatsapp.com/send?phone=" + cleanPhone + "&text=" + encodeURIComponent(msg) : "https://api.whatsapp.com/send?text=" + encodeURIComponent(msg);
    window.open(url, "_blank");
  };
  const expiringAlerts = contracts.filter((c2) => c2.days_remaining !== null && c2.days_remaining >= 0 && c2.days_remaining <= 30);
  const filteredContracts = contracts.filter((c2) => {
    const matchesSearch = (c2.client_name || "").toLowerCase().includes(search.toLowerCase()) || (c2.contract_number || "").toLowerCase().includes(search.toLowerCase()) || (c2.payment_terms || "").toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === "expiring") return c2.days_remaining !== null && c2.days_remaining >= 0 && c2.days_remaining <= 30;
    if (filter === "active") return c2.status === "Active" || c2.days_remaining !== null && c2.days_remaining > 30;
    if (filter === "expired") return c2.status === "Expired" || c2.days_remaining !== null && c2.days_remaining < 0;
    return true;
  });
  const totalRateCards = contracts.reduce((acc, c2) => acc + (Array.isArray(c2.rate_cards) ? c2.rate_cards.length : 0), 0);
  return /* @__PURE__ */ c.createElement("div", { className: "space-y-6" }, expiringAlerts.length > 0 && /* @__PURE__ */ c.createElement("div", { className: "p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-amber-500/15 border-2 border-amber-500/40 text-amber-200 shadow-lg animate-in fade-in duration-300" }, /* @__PURE__ */ c.createElement("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-4" }, /* @__PURE__ */ c.createElement("div", { className: "flex items-start gap-3.5" }, /* @__PURE__ */ c.createElement("span", { className: "text-3xl p-1 bg-amber-500/20 rounded-xl" }, "\u26A0\uFE0F"), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", { className: "font-extrabold text-sm sm:text-base text-amber-300 uppercase tracking-wide" }, "Alert: Contract expires in ", expiringAlerts[0].days_remaining, " days"), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded-full text-xs font-black bg-rose-500 text-white animate-pulse" }, "Action Required")), /* @__PURE__ */ c.createElement("p", { className: "text-xs sm:text-sm text-slate-300 mt-1" }, "Agreement ", /* @__PURE__ */ c.createElement("strong", { className: "text-white font-mono" }, expiringAlerts[0].contract_number), " with ", /* @__PURE__ */ c.createElement("strong", { className: "text-amber-300" }, expiringAlerts[0].client_name), " expires on ", expiringAlerts[0].contract_end, ". Minimum Guarantee & Rate Card escalation terms require immediate renewal discussion."))), /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-2 self-end md:self-center" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setSelectedContract(expiringAlerts[0]),
      className: "px-3.5 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm"
    },
    "Review All 8 Terms"
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => handleWhatsAppClient(expiringAlerts[0]),
      className: "px-3 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 shadow-sm"
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F4AC}"),
    " WhatsApp Client"
  )))), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" }, /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-card border border-border/60 shadow-sm" }, /* @__PURE__ */ c.createElement("p", { className: "text-xs text-muted-foreground font-semibold uppercase" }, "Active Agreements"), /* @__PURE__ */ c.createElement("div", { className: "flex items-baseline justify-between mt-1" }, /* @__PURE__ */ c.createElement("span", { className: "text-2xl font-black text-foreground" }, contracts.filter((c2) => c2.status === "Active" || c2.days_remaining > 30).length), /* @__PURE__ */ c.createElement("span", { className: "text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold" }, "Client Portfolios"))), /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-card border border-amber-500/30 bg-amber-500/5 shadow-sm" }, /* @__PURE__ */ c.createElement("p", { className: "text-xs text-amber-400 font-bold uppercase" }, "Expiring in \u2264 30 Days"), /* @__PURE__ */ c.createElement("div", { className: "flex items-baseline justify-between mt-1" }, /* @__PURE__ */ c.createElement("span", { className: "text-2xl font-black text-amber-400" }, expiringAlerts.length), /* @__PURE__ */ c.createElement("span", { className: "text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-black" }, "Renewal Alert"))), /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-card border border-border/60 shadow-sm" }, /* @__PURE__ */ c.createElement("p", { className: "text-xs text-muted-foreground font-semibold uppercase" }, "Min Guarantee Commitments"), /* @__PURE__ */ c.createElement("div", { className: "flex items-baseline justify-between mt-1" }, /* @__PURE__ */ c.createElement("span", { className: "text-2xl font-black text-primary" }, "80+"), /* @__PURE__ */ c.createElement("span", { className: "text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold" }, "Trips / Month"))), /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-card border border-border/60 shadow-sm" }, /* @__PURE__ */ c.createElement("p", { className: "text-xs text-muted-foreground font-semibold uppercase" }, "Active Rate Cards"), /* @__PURE__ */ c.createElement("div", { className: "flex items-baseline justify-between mt-1" }, /* @__PURE__ */ c.createElement("span", { className: "text-2xl font-black text-emerald-400" }, totalRateCards), /* @__PURE__ */ c.createElement("span", { className: "text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold" }, "Locked Corridors")))), /* @__PURE__ */ c.createElement("div", { className: "flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-card p-3 rounded-xl border border-border/60" }, /* @__PURE__ */ c.createElement("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "Search agreement #, client, or terms...",
      value: search,
      onChange: (e) => setSearch(e.target.value),
      className: "h-9 px-3 text-xs rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-primary"
    }
  ), /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-1 bg-muted/40 p-1 rounded-lg text-xs overflow-x-auto w-full sm:w-auto" }, ["all", "active", "expiring", "expired"].map((tab) => /* @__PURE__ */ c.createElement(
    "button",
    {
      key: tab,
      type: "button",
      onClick: () => setFilter(tab),
      className: "shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md capitalize font-semibold transition-all " + (filter === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")
    },
    tab === "expiring" ? "Expiring Soon (" + expiringAlerts.length + ")" : tab
  )))), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => {
        setEditingContract(null);
        setIsFormOpen(true);
      },
      className: "h-9 px-4 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
    },
    /* @__PURE__ */ c.createElement("span", null, "+"),
    " New Contract Agreement"
  )), /* @__PURE__ */ c.createElement("div", { className: "bg-card rounded-xl border border-border/60 overflow-hidden shadow-sm" }, /* @__PURE__ */ c.createElement("div", { className: "overflow-x-auto" }, /* @__PURE__ */ c.createElement("table", { className: "w-full text-xs text-left" }, /* @__PURE__ */ c.createElement("thead", { className: "bg-muted/30 text-muted-foreground font-bold border-b border-border/60" }, /* @__PURE__ */ c.createElement("tr", null, /* @__PURE__ */ c.createElement("th", { className: "py-3 px-4" }, "Agreement # & Client"), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3" }, "Contract Validity"), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3" }, "Expiry Status"), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3" }, "Minimum Guarantee"), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3" }, "Payment Terms"), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3" }, "Rate Cards"), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-4 text-right" }, "Actions"))), /* @__PURE__ */ c.createElement("tbody", { className: "divide-y divide-border/30" }, loading ? /* @__PURE__ */ c.createElement("tr", null, /* @__PURE__ */ c.createElement("td", { colSpan: 7, className: "py-10 text-center text-muted-foreground font-medium" }, "Loading B2B contracts & agreements...")) : filteredContracts.length === 0 ? /* @__PURE__ */ c.createElement("tr", null, /* @__PURE__ */ c.createElement("td", { colSpan: 7, className: "py-12 text-center text-muted-foreground" }, "No contract agreements found matching your search.")) : filteredContracts.map((c2) => {
    const isExpiring = c2.days_remaining !== null && c2.days_remaining >= 0 && c2.days_remaining <= 30;
    const isExpired = c2.days_remaining !== null && c2.days_remaining < 0;
    return /* @__PURE__ */ c.createElement("tr", { key: c2.id || c2.contract_number, className: "hover:bg-muted/30 transition-colors " + (isExpiring ? "bg-amber-500/5" : "") }, /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-4" }, /* @__PURE__ */ c.createElement("div", { className: "font-mono font-bold text-primary text-xs" }, c2.contract_number), /* @__PURE__ */ c.createElement("div", { className: "font-bold text-foreground text-sm mt-0.5" }, c2.client_name), c2.client_contact && /* @__PURE__ */ c.createElement("div", { className: "text-[11px] text-muted-foreground mt-0.5" }, "\u{1F464} ", c2.client_contact)), /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-3" }, /* @__PURE__ */ c.createElement("div", { className: "font-medium text-foreground" }, c2.contract_start), /* @__PURE__ */ c.createElement("div", { className: "text-[11px] text-muted-foreground" }, "to ", c2.contract_end)), /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-3" }, isExpiring ? /* @__PURE__ */ c.createElement("div", { className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/40" }, /* @__PURE__ */ c.createElement("span", null, "\u26A0\uFE0F"), " Expires in ", c2.days_remaining, "d") : isExpired ? /* @__PURE__ */ c.createElement("span", { className: "inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40" }, "Expired") : /* @__PURE__ */ c.createElement("div", { className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" }, /* @__PURE__ */ c.createElement("span", null, "\u2713"), " ", c2.days_remaining ? c2.days_remaining + "d left" : "Active")), /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-3 max-w-[180px]" }, /* @__PURE__ */ c.createElement("div", { className: "font-semibold text-foreground truncate", title: c2.minimum_guarantee }, c2.minimum_guarantee), /* @__PURE__ */ c.createElement("div", { className: "text-[11px] text-muted-foreground truncate", title: c2.detention_terms }, "Detention: ", c2.detention_terms)), /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-3 max-w-[150px]" }, /* @__PURE__ */ c.createElement("div", { className: "font-semibold text-foreground truncate", title: c2.payment_terms }, c2.payment_terms), /* @__PURE__ */ c.createElement("div", { className: "text-[11px] text-muted-foreground truncate", title: c2.escalation_clause }, c2.escalation_clause)), /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-3" }, /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded-md font-bold text-xs bg-muted text-foreground" }, Array.isArray(c2.rate_cards) ? c2.rate_cards.length + " Corridors" : "0")), /* @__PURE__ */ c.createElement("td", { className: "py-3.5 px-4 text-right" }, /* @__PURE__ */ c.createElement("div", { className: "flex items-center justify-end gap-1.5" }, /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => setSelectedContract(c2),
        className: "h-8 px-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs transition-colors shadow-sm",
        title: "View all 8 Contract Terms & Rate Card"
      },
      "View Terms"
    ), /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleWhatsAppClient(c2),
        className: "h-8 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs transition-colors",
        title: "WhatsApp Client"
      },
      "\u{1F4AC}"
    ), /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setEditingContract(c2);
          setIsFormOpen(true);
        },
        className: "h-8 px-2 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-xs transition-colors",
        title: "Edit Contract Agreement"
      },
      "\u270F\uFE0F"
    ), /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleDelete(c2.id),
        className: "h-8 px-2 rounded-lg hover:bg-rose-500/20 text-rose-400 text-xs transition-colors",
        title: "Delete Contract"
      },
      "\u{1F5D1}\uFE0F"
    ))));
  }))))), selectedContract && /* @__PURE__ */ c.createElement("div", { className: "fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto" }, /* @__PURE__ */ c.createElement("div", { className: "bg-card border border-border/80 rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl space-y-5 my-auto max-h-[90vh] overflow-y-auto" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-start border-b border-border/60 pb-4" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", { className: "font-mono text-xs font-black px-2 py-0.5 rounded bg-primary/20 text-primary border border-primary/30" }, selectedContract.contract_number), selectedContract.days_remaining !== null && selectedContract.days_remaining <= 30 && /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded-full text-xs font-black bg-rose-500 text-white animate-pulse" }, "Alert: Expires in ", selectedContract.days_remaining, " days")), /* @__PURE__ */ c.createElement("h3", { className: "text-xl font-black text-foreground mt-1" }, selectedContract.client_name), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-muted-foreground mt-0.5" }, "\u{1F464} ", selectedContract.client_contact || "N/A", " \u2022 \u2709\uFE0F ", selectedContract.client_email || "N/A")), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setSelectedContract(null),
      className: "w-8 h-8 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-sm font-bold flex items-center justify-center transition-colors"
    },
    "\u2715"
  )), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4 text-xs" }, /* @__PURE__ */ c.createElement("div", { className: "p-3.5 rounded-xl bg-muted/20 border border-border/40 space-y-1" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[11px]" }, "\u{1F4C5} Contract Start / End"), /* @__PURE__ */ c.createElement("div", { className: "text-foreground font-semibold text-sm" }, selectedContract.contract_start, " \u2192 ", selectedContract.contract_end), /* @__PURE__ */ c.createElement("div", { className: "text-muted-foreground text-[11px]" }, selectedContract.days_remaining !== null ? selectedContract.days_remaining >= 0 ? selectedContract.days_remaining + " days remaining before expiration" : "Expired" : "Active open-ended")), /* @__PURE__ */ c.createElement("div", { className: "p-3.5 rounded-xl bg-muted/20 border border-border/40 space-y-1" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[11px]" }, "\u{1F4E6} Minimum Guarantee (MG)"), /* @__PURE__ */ c.createElement("div", { className: "text-foreground font-semibold" }, selectedContract.minimum_guarantee || "None"), /* @__PURE__ */ c.createElement("div", { className: "text-muted-foreground text-[11px]" }, "Contractual volume & shortfall compensation terms")), /* @__PURE__ */ c.createElement("div", { className: "p-3.5 rounded-xl bg-muted/20 border border-border/40 space-y-1" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[11px]" }, "\u{1F4B3} Payment Terms & POD Rules"), /* @__PURE__ */ c.createElement("div", { className: "text-foreground font-semibold" }, selectedContract.payment_terms || "Net 30 Days"), /* @__PURE__ */ c.createElement("div", { className: "text-muted-foreground text-[11px]" }, "Billing cycle and mandatory documentation requirement")), /* @__PURE__ */ c.createElement("div", { className: "p-3.5 rounded-xl bg-muted/20 border border-border/40 space-y-1" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[11px]" }, "\u23F1\uFE0F Detention Terms"), /* @__PURE__ */ c.createElement("div", { className: "text-foreground font-semibold" }, selectedContract.detention_terms || "Free 12h, \u20B92,000/day thereafter"), /* @__PURE__ */ c.createElement("div", { className: "text-muted-foreground text-[11px]" }, "Free loading/unloading window & demurrage charges")), /* @__PURE__ */ c.createElement("div", { className: "p-3.5 rounded-xl bg-muted/20 border border-border/40 space-y-1" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[11px]" }, "\u26A0\uFE0F Penalties & Placement SLA"), /* @__PURE__ */ c.createElement("div", { className: "text-foreground font-semibold" }, selectedContract.penalties || "Standard delay SLA"), /* @__PURE__ */ c.createElement("div", { className: "text-muted-foreground text-[11px]" }, "Indent confirmation delay or driver violation deductions")), /* @__PURE__ */ c.createElement("div", { className: "p-3.5 rounded-xl bg-muted/20 border border-border/40 space-y-1" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider text-[11px]" }, "\u26FD Escalation Clause (Fuel Index)"), /* @__PURE__ */ c.createElement("div", { className: "text-foreground font-semibold" }, selectedContract.escalation_clause || "Quarterly diesel revision formula"), /* @__PURE__ */ c.createElement("div", { className: "text-muted-foreground text-[11px]" }, "Protects margins when diesel market price fluctuates"))), /* @__PURE__ */ c.createElement("div", { className: "space-y-2 border-t border-border/60 pt-4" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-sm text-foreground flex items-center gap-1.5" }, "\u{1F6E3}\uFE0F Agreed Corridor Rate Cards (", Array.isArray(selectedContract.rate_cards) ? selectedContract.rate_cards.length : 0, ")"), /* @__PURE__ */ c.createElement("span", { className: "text-[11px] text-muted-foreground font-mono" }, "Dispute-Free Fixed Rates")), /* @__PURE__ */ c.createElement("div", { className: "border border-border/60 rounded-xl overflow-hidden" }, /* @__PURE__ */ c.createElement("table", { className: "w-full text-xs text-left" }, /* @__PURE__ */ c.createElement("thead", { className: "bg-muted/40 text-muted-foreground font-bold" }, /* @__PURE__ */ c.createElement("tr", null, /* @__PURE__ */ c.createElement("th", { className: "py-2.5 px-3" }, "Route Corridor"), /* @__PURE__ */ c.createElement("th", { className: "py-2.5 px-3" }, "Vehicle Requirement"), /* @__PURE__ */ c.createElement("th", { className: "py-2.5 px-3 text-right" }, "Agreed Rate"), /* @__PURE__ */ c.createElement("th", { className: "py-2.5 px-3 text-right" }, "Transit SLA"))), /* @__PURE__ */ c.createElement("tbody", { className: "divide-y divide-border/40 font-medium" }, Array.isArray(selectedContract.rate_cards) && selectedContract.rate_cards.length > 0 ? selectedContract.rate_cards.map((rc, idx) => /* @__PURE__ */ c.createElement("tr", { key: idx, className: "hover:bg-muted/20" }, /* @__PURE__ */ c.createElement("td", { className: "py-2.5 px-3 font-semibold text-foreground" }, rc.origin, " \u2192 ", rc.destination), /* @__PURE__ */ c.createElement("td", { className: "py-2.5 px-3 text-muted-foreground" }, rc.vehicle_type), /* @__PURE__ */ c.createElement("td", { className: "py-2.5 px-3 text-right font-black text-emerald-400" }, "\u20B9", Number(rc.rate || 0).toLocaleString("en-IN")), /* @__PURE__ */ c.createElement("td", { className: "py-2.5 px-3 text-right text-muted-foreground" }, rc.transit_hours ? rc.transit_hours + " hrs" : "Standard"))) : /* @__PURE__ */ c.createElement("tr", null, /* @__PURE__ */ c.createElement("td", { colSpan: 4, className: "py-4 text-center text-muted-foreground" }, "No custom corridor rate cards registered for this agreement.")))))), /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center border-t border-border/60 pt-4" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => handleWhatsAppClient(selectedContract),
      className: "px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 transition-colors shadow-sm"
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F4AC}"),
    " WhatsApp Client Agreement Summary"
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setSelectedContract(null),
      className: "px-4 py-2 text-xs font-bold rounded-xl bg-muted hover:bg-muted/80 text-foreground transition-colors"
    },
    "Close"
  )))), isFormOpen && /* @__PURE__ */ c.createElement(
    ContractEditModal,
    {
      contract: editingContract,
      onClose: () => {
        setIsFormOpen(false);
        setEditingContract(null);
      },
      onSave: handleSaveContract
    }
  ));
}
function ContractEditModal({ contract, onClose, onSave }) {
  const isEdit = !!contract;
  const [formData, setFormData] = c.useState({
    id: contract?.id || "",
    contract_number: contract?.contract_number || "",
    client_name: contract?.client_name || "",
    client_contact: contract?.client_contact || "",
    client_email: contract?.client_email || "",
    contract_start: contract?.contract_start || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    contract_end: contract?.contract_end || "",
    payment_terms: contract?.payment_terms || "Net 30 Days from POD",
    minimum_guarantee: contract?.minimum_guarantee || "25 trips / month",
    detention_terms: contract?.detention_terms || "Free 12 hours; \u20B92,000/day thereafter",
    penalties: contract?.penalties || "Placement delay >4h: \u20B91,000; Transit delay: \u20B9500/day",
    escalation_clause: contract?.escalation_clause || "Diesel baseline \u20B992.50/L; \u20B90.35/km per \u20B91.50/L revision",
    notes: contract?.notes || "",
    rate_cards: Array.isArray(contract?.rate_cards) ? [...contract.rate_cards] : [
      { origin: "Hyderabad", destination: "Bangalore", vehicle_type: "32 FT Multi-Axle", rate: 42e3, transit_hours: 18 }
    ]
  });
  const handleRateCardChange = (idx, field, value) => {
    const list = [...formData.rate_cards];
    list[idx] = { ...list[idx], [field]: value };
    setFormData({ ...formData, rate_cards: list });
  };
  const handleAddRateCard = () => {
    setFormData({
      ...formData,
      rate_cards: [...formData.rate_cards, { origin: "", destination: "", vehicle_type: "32 FT Single-Axle", rate: 0, transit_hours: 24 }]
    });
  };
  const handleRemoveRateCard = (idx) => {
    setFormData({
      ...formData,
      rate_cards: formData.rate_cards.filter((_, i) => i !== idx)
    });
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.client_name.trim()) {
      alert("Client Legal Name is required");
      return;
    }
    onSave(formData);
  };
  return /* @__PURE__ */ c.createElement("div", { className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto" }, /* @__PURE__ */ c.createElement("div", { className: "bg-card border border-border/80 rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center border-b border-border/60 pb-3" }, /* @__PURE__ */ c.createElement("h3", { className: "text-lg font-black text-foreground" }, isEdit ? "Edit B2B Agreement: " + contract.contract_number : "Create New B2B Contract Agreement"), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: onClose,
      className: "w-7 h-7 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-bold"
    },
    "\u2715"
  )), /* @__PURE__ */ c.createElement("form", { onSubmit: handleSubmit, className: "space-y-4 text-xs" }, /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Client Legal Name *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      required: true,
      placeholder: "e.g. Amazon Transportation Services Pvt Ltd",
      value: formData.client_name,
      onChange: (e) => setFormData({ ...formData, client_name: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Agreement / Contract #"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. AGR-2025-AMZ-01 (Auto-generated if empty)",
      value: formData.contract_number,
      onChange: (e) => setFormData({ ...formData, contract_number: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Client Contact Person & Phone"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. Suresh Nair (+91 98201 54321)",
      value: formData.client_contact,
      onChange: (e) => setFormData({ ...formData, client_contact: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Client Billing Email"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "email",
      placeholder: "e.g. logistics@client.com",
      value: formData.client_email,
      onChange: (e) => setFormData({ ...formData, client_email: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Contract Start Date"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "date",
      value: formData.contract_start,
      onChange: (e) => setFormData({ ...formData, contract_start: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Contract End Date *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "date",
      required: true,
      value: formData.contract_end,
      onChange: (e) => setFormData({ ...formData, contract_end: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Minimum Guarantee (MG)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. 25 trips / month (Shortfall \u20B912,000/truck)",
      value: formData.minimum_guarantee,
      onChange: (e) => setFormData({ ...formData, minimum_guarantee: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Payment Terms"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. Net 30 Days from submission of POD",
      value: formData.payment_terms,
      onChange: (e) => setFormData({ ...formData, payment_terms: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Detention Terms"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. Free 12 hours; \u20B92,000/day thereafter",
      value: formData.detention_terms,
      onChange: (e) => setFormData({ ...formData, detention_terms: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Penalties & SLAs"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. Placement delay >4h: \u20B91,000; Transit delay: \u20B9500/day",
      value: formData.penalties,
      onChange: (e) => setFormData({ ...formData, penalties: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", { className: "sm:col-span-2" }, /* @__PURE__ */ c.createElement("label", { className: "block font-bold text-muted-foreground mb-1" }, "Diesel Escalation Clause"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "e.g. Diesel baseline \u20B992.50/L; \u20B90.35/km revision per \u20B91.50/L variation",
      value: formData.escalation_clause,
      onChange: (e) => setFormData({ ...formData, escalation_clause: e.target.value }),
      className: "w-full h-8 px-3 rounded-lg bg-background border border-border text-foreground text-xs"
    }
  ))), /* @__PURE__ */ c.createElement("div", { className: "border-t border-border/60 pt-3 space-y-2" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-xs text-foreground" }, "Corridor Rate Cards"), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: handleAddRateCard,
      className: "px-2.5 py-1 text-[11px] font-bold rounded bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30"
    },
    "+ Add Corridor"
  )), formData.rate_cards.map((rc, idx) => /* @__PURE__ */ c.createElement("div", { key: idx, className: "grid grid-cols-12 gap-2 items-center bg-muted/20 p-2 rounded-lg border border-border/40" }, /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "Origin (e.g. Hyderabad)",
      value: rc.origin,
      onChange: (e) => handleRateCardChange(idx, "origin", e.target.value),
      className: "col-span-3 h-7 px-2 text-xs rounded bg-background border border-border text-foreground"
    }
  ), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "Destination (e.g. Bangalore)",
      value: rc.destination,
      onChange: (e) => handleRateCardChange(idx, "destination", e.target.value),
      className: "col-span-3 h-7 px-2 text-xs rounded bg-background border border-border text-foreground"
    }
  ), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      placeholder: "Vehicle (e.g. 32 FT Multi-Axle)",
      value: rc.vehicle_type,
      onChange: (e) => handleRateCardChange(idx, "vehicle_type", e.target.value),
      className: "col-span-3 h-7 px-2 text-xs rounded bg-background border border-border text-foreground"
    }
  ), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      placeholder: "Rate \u20B9",
      value: rc.rate,
      onChange: (e) => handleRateCardChange(idx, "rate", Number(e.target.value)),
      className: "col-span-2 h-7 px-2 text-xs rounded bg-background border border-border text-emerald-400 font-bold"
    }
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => handleRemoveRateCard(idx),
      className: "col-span-1 h-7 text-rose-400 hover:text-rose-300 font-bold"
    },
    "\u2715"
  )))), /* @__PURE__ */ c.createElement("div", { className: "flex justify-end gap-2 border-t border-border/60 pt-3" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: onClose,
      className: "px-4 py-2 rounded-lg bg-muted text-foreground font-semibold"
    },
    "Cancel"
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "submit",
      className: "px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm"
    },
    "Save Agreement"
  )))));
}

const { useState, useEffect, useMemo } = c;
const DEFAULT_SLABS_DATA = {
  pricing_mode: "progressive",
  // "progressive" or "flat_min"
  slabs_definition: [
    { id: "below_100", label: "0 - 100 km", min_km: 0, max_km: 100, is_base: true },
    { id: "100_200", label: "100 - 200 km", min_km: 100, max_km: 200, is_base: false },
    { id: "200_300", label: "200 - 300 km", min_km: 200, max_km: 300, is_base: false },
    { id: "300_400", label: "300 - 400 km", min_km: 300, max_km: 400, is_base: false },
    { id: "above_400", label: "400+ km", min_km: 400, max_km: 99999, is_base: false }
  ],
  trip_types: {
    one_way: {
      id: "one_way",
      label: "One-Way Trip",
      short: "One-Way",
      multiplier: 1,
      discount_percent: 0,
      badge: "Standard Trip"
    },
    round_trip: {
      id: "round_trip",
      label: "Two-Way / Round Trip",
      short: "Two-Way",
      multiplier: 1.85,
      discount_percent: 15,
      badge: "15% Return Leg Off",
      description: "Round trip freight with return haulage discount"
    }
  },
  contract_tenures: {
    spot: {
      id: "spot",
      label: "Adhoc / Spot Load",
      short: "Adhoc / Spot",
      multiplier: 1,
      discount_percent: 0,
      badge: "Instant Market Rate",
      description: "Single-indent on-demand market rate"
    },
    contract_1m: {
      id: "contract_1m",
      label: "1 Month Contract",
      short: "1 Month",
      multiplier: 0.95,
      discount_percent: 5,
      badge: "5% Volume Discount",
      description: "Monthly commitment (5% volume discount)"
    },
    contract_3m: {
      id: "contract_3m",
      label: "3 Months Contract",
      short: "3 Months",
      multiplier: 0.92,
      discount_percent: 8,
      badge: "8% Quarterly Discount",
      description: "Quarterly agreement (8% volume discount)"
    },
    contract_6m: {
      id: "contract_6m",
      label: "6 Months Contract",
      short: "6 Months",
      multiplier: 0.88,
      discount_percent: 12,
      badge: "12% Half-Yearly Discount",
      description: "Half-yearly contract (12% volume discount)"
    },
    contract_1y: {
      id: "contract_1y",
      label: "1 Year Contract",
      short: "1 Year",
      multiplier: 0.85,
      discount_percent: 15,
      badge: "15% Annual Enterprise Discount",
      description: "Annual enterprise contract (15% volume discount)"
    }
  },
  weight_payload_rules: {
    standard: {
      id: "standard",
      label: "Standard Payload (Up to 75% Capacity)",
      short: "Standard Payload",
      multiplier: 1,
      surcharge_percent: 0,
      description: "Normal rated payload within standard capacity limits"
    },
    full_payload: {
      id: "full_payload",
      label: "Full Payload / Max Rated Capacity",
      short: "Full Payload",
      multiplier: 1.1,
      surcharge_percent: 10,
      badge: "+10% Heavy Tonnage",
      description: "Full capacity / maximum gross weight load (heavy axle & fuel consumption surcharge)"
    }
  },
  vehicles: [
    {
      id: "32ftsxl",
      name: "32 FT SXL Single Axle Container",
      short: "32 FT SXL",
      capacity: "6 - 9 MT",
      maxMT: 9,
      base_rate_under_100: 1e4,
      rate_100_200: 60,
      rate_200_300: 54,
      rate_300_400: 50,
      rate_above_400: 48,
      description: "Flagship 32ft SXL high-cube container for corporate logistics (6 to 9 Tons)."
    },
    {
      id: "32ft_single_axle",
      name: "32 FT Single Axle High Cube",
      short: "32 FT Single Axle",
      capacity: "7 - 9 MT",
      maxMT: 9,
      base_rate_under_100: 1e4,
      rate_100_200: 60,
      rate_200_300: 54,
      rate_300_400: 50,
      rate_above_400: 48,
      description: "Single-axle high volume 32ft freight container (7 to 9 Tons)."
    },
    {
      id: "32ft_multi_axle",
      name: "32 FT Multi Axle Container (MXL)",
      short: "32 FT Multi Axle",
      capacity: "14 - 18 MT",
      maxMT: 18,
      base_rate_under_100: 12e3,
      rate_100_200: 70,
      rate_200_300: 64,
      rate_300_400: 58,
      rate_above_400: 56,
      description: "Multi-axle heavy container for maximum tonnage transport (14 to 18 Tons)."
    },
    {
      id: "24ftsxl",
      name: "24 FT SXL Single Axle Container",
      short: "24 FT SXL",
      capacity: "7 - 10 MT",
      maxMT: 10,
      base_rate_under_100: 8500,
      rate_100_200: 55,
      rate_200_300: 50,
      rate_300_400: 48,
      rate_above_400: 46,
      description: "Single-axle 24ft container for heavy industrial loads (7 to 10 Tons)."
    },
    {
      id: "22ftsxl",
      name: "22 FT SXL Single Axle Container",
      short: "22 FT SXL",
      capacity: "7 - 9.5 MT",
      maxMT: 9.5,
      base_rate_under_100: 8e3,
      rate_100_200: 52,
      rate_200_300: 48,
      rate_300_400: 45,
      rate_above_400: 44,
      description: "Single-axle 22ft container for volumetric goods (7 to 9.5 Tons)."
    },
    {
      id: "20ftsxl",
      name: "20 FT SXL Single Axle Container",
      short: "20 FT SXL",
      capacity: "6 - 8.5 MT",
      maxMT: 8.5,
      base_rate_under_100: 7500,
      rate_100_200: 50,
      rate_200_300: 46,
      rate_300_400: 43,
      rate_above_400: 42,
      description: "Single-axle 20ft container for industrial freight (6 to 8.5 Tons)."
    },
    {
      id: "17ft",
      name: "17 FT Closed Container / Open Body",
      short: "17 FT",
      capacity: "4 - 5.5 MT",
      maxMT: 5.5,
      base_rate_under_100: 6e3,
      rate_100_200: 44,
      rate_200_300: 40,
      rate_300_400: 38,
      rate_above_400: 36,
      description: "Commercial cargo vehicle for regional light cargo (4 to 5.5 Tons)."
    },
    {
      id: "14ft",
      name: "14 FT Closed Container / Open Body",
      short: "14 FT",
      capacity: "3 - 4.5 MT",
      maxMT: 4.5,
      base_rate_under_100: 5e3,
      rate_100_200: 40,
      rate_200_300: 36,
      rate_300_400: 34,
      rate_above_400: 32,
      description: "Suitable for intra-city and express consignments (3 to 4.5 Tons)."
    },
    {
      id: "other",
      name: "Other / Not Sure (Custom Vehicle Requirement)",
      short: "Other / Not Sure",
      capacity: "Custom Capacity",
      maxMT: 25,
      base_rate_under_100: 1e4,
      rate_100_200: 58,
      rate_200_300: 52,
      rate_300_400: 48,
      rate_above_400: 46,
      description: "Custom vehicle specification or expert vehicle placement assistance."
    }
  ]
};
function calculateQuotePrice(vehicle, distance, options = {}) {
  const mode = typeof options === "string" ? options : options.mode || "progressive";
  const tripType = options.trip_type || "one_way";
  const contractTenure = options.contract_tenure || "spot";
  const payloadType = options.payload_type || (options.weight && vehicle?.maxMT && (options.weight / 1e3 >= vehicle.maxMT * 0.8 || options.weight >= vehicle.maxMT * 0.8) ? "full_payload" : "standard");
  const config = options.ratesData || DEFAULT_SLABS_DATA;
  if (!vehicle || !distance || distance <= 0) {
    return {
      total: 0,
      baseDistanceCost: 0,
      appliedSlab: "N/A",
      slabRate: "N/A",
      breakdown: "",
      multipliers: { trip: 1, payload: 1, tenure: 1 }
    };
  }
  const isContract = contractTenure && contractTenure !== "spot" && contractTenure !== "adhoc";
  let baseRate, r100_200, r200_300, r300_400, rAbove400;
  let rateTypeLabel = "";
  if (isContract) {
    baseRate = Number(vehicle.contract_base_rate_under_100 || Math.round((vehicle.base_rate_under_100 || 1e4) * 0.85));
    r100_200 = Number(vehicle.contract_rate_100_200 || Math.round((vehicle.rate_100_200 || 60) * 0.88));
    r200_300 = Number(vehicle.contract_rate_200_300 || Math.round((vehicle.rate_200_300 || 54) * 0.88));
    r300_400 = Number(vehicle.contract_rate_300_400 || Math.round((vehicle.rate_300_400 || 50) * 0.88));
    rAbove400 = Number(vehicle.contract_rate_above_400 || Math.round((vehicle.rate_above_400 || 48) * 0.88));
    rateTypeLabel = "Contract";
  } else {
    baseRate = Number(vehicle.adhoc_base_rate_under_100 || vehicle.base_rate_under_100 || 1e4);
    r100_200 = Number(vehicle.adhoc_rate_100_200 || vehicle.rate_100_200 || 60);
    r200_300 = Number(vehicle.adhoc_rate_200_300 || vehicle.rate_200_300 || 54);
    r300_400 = Number(vehicle.adhoc_rate_300_400 || vehicle.rate_300_400 || 50);
    rAbove400 = Number(vehicle.adhoc_rate_above_400 || vehicle.rate_above_400 || 48);
    rateTypeLabel = "Adhoc";
  }
  let baseDistanceCost = 0;
  let activeSlab = "";
  let slabRateStr = "";
  let isBase = false;
  let breakdownParts = [];
  if (distance <= 100) {
    baseDistanceCost = baseRate;
    activeSlab = `Below 100 km (${rateTypeLabel} Flat Base \u20B9${baseRate.toLocaleString("en-IN")})`;
    slabRateStr = `\u20B9${baseRate.toLocaleString("en-IN")} Base`;
    isBase = true;
    breakdownParts.push(`Distance ${distance} km <= 100 km -> Flat ${rateTypeLabel} base \u20B9${baseRate.toLocaleString("en-IN")}`);
  } else {
    let rate = rAbove400;
    let slabLabel = "400+ km Long Haul";
    if (distance <= 200) {
      rate = r100_200;
      slabLabel = "100 - 200 km Slab";
    } else if (distance <= 300) {
      rate = r200_300;
      slabLabel = "200 - 300 km Slab";
    } else if (distance <= 400) {
      rate = r300_400;
      slabLabel = "300 - 400 km Slab";
    }
    const raw = distance * rate;
    baseDistanceCost = Math.round(raw);
    activeSlab = `${slabLabel} (${rateTypeLabel} \u20B9${rate}/km)`;
    slabRateStr = `\u20B9${rate}/km`;
    isBase = false;
    breakdownParts.push(`${distance} km \xD7 \u20B9${rate}/km (${slabLabel} ${rateTypeLabel} applies to whole kms) = \u20B9${baseDistanceCost.toLocaleString("en-IN")}`);
  }
  const tripCfg = config?.trip_types?.[tripType] || (tripType === "round_trip" ? { multiplier: 1.85, label: "Two-Way / Round Trip" } : { multiplier: 1, label: "One-Way" });
  const tripMultiplier = Number(tripCfg.multiplier) || 1;
  const tripSubtotal = Math.round(baseDistanceCost * tripMultiplier);
  const payloadCfg = config?.weight_payload_rules?.[payloadType] || (payloadType === "full_payload" ? { multiplier: 1.1, label: "Full Payload" } : { multiplier: 1, label: "Standard Payload" });
  const payloadMultiplier = Number(payloadCfg.multiplier) || 1;
  const payloadSubtotal = Math.round(tripSubtotal * payloadMultiplier);
  const tenureCfg = config?.contract_tenures?.[contractTenure] || { multiplier: 1, label: "Spot / Adhoc" };
  const tenureMultiplier = Number(tenureCfg.multiplier) || 1;
  const finalTotal = Math.round(payloadSubtotal * tenureMultiplier);
  return {
    total: finalTotal,
    baseDistanceCost: Math.round(baseDistanceCost),
    appliedSlab: activeSlab,
    slabRate: slabRateStr,
    isBaseRate: isBase,
    breakdown: breakdownParts.join(" "),
    multipliers: {
      trip: tripMultiplier,
      tripLabel: tripCfg.label,
      payload: payloadMultiplier,
      payloadLabel: payloadCfg.label,
      tenure: tenureMultiplier,
      tenureLabel: tenureCfg.label
    }
  };
}
function RateSlabsManagerTab() {
  const [ratesData, setRatesData] = useState(() => {
    try {
      const saved = localStorage.getItem("jbc_quotation_rate_slabs");
      if (saved) return JSON.parse(saved);
    } catch (_) {
    }
    return DEFAULT_SLABS_DATA;
  });
  const [activeSubTab, setActiveSubTab] = useState("vehicles");
  const [ratePricingView, setRatePricingView] = useState("adhoc");
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [isNewCategoryOpen, setIsNewCategoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [testVehicleId, setTestVehicleId] = useState("32ftsxl");
  const [testDistance, setTestDistance] = useState(150);
  const [testTripType, setTestTripType] = useState("one_way");
  const [testTenure, setTestTenure] = useState("spot");
  const [testPayload, setTestPayload] = useState("standard");
  useEffect(() => {
    const fetchLive = async () => {
      try {
        const res = await fetch("/api/quotation/rates?t=" + Date.now());
        if (res.ok) {
          const data = await res.json();
          if (data && data.rates && Array.isArray(data.rates.vehicles)) {
            setRatesData((prev) => ({
              ...prev,
              ...data.rates,
              trip_types: data.rates.trip_types || prev.trip_types,
              contract_tenures: data.rates.contract_tenures || prev.contract_tenures,
              weight_payload_rules: data.rates.weight_payload_rules || prev.weight_payload_rules
            }));
            localStorage.setItem("jbc_quotation_rate_slabs", JSON.stringify(data.rates));
          }
        }
      } catch (err) {
        console.warn("Using local rates cache:", err.message);
      }
    };
    fetchLive();
  }, []);
  const handleSaveAll = async (overrideData) => {
    setSaving(true);
    setSaveStatus(null);
    const payload = overrideData || ratesData;
    payload.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    try {
      const res = await fetch("/api/quotation/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSaveStatus({ type: "success", msg: "All pricing rules & slabs saved & synced live!" });
        localStorage.setItem("jbc_quotation_rate_slabs", JSON.stringify(payload));
        window.__JBC_RATE_SLABS = payload;
        try {
          const bc = new BroadcastChannel("jbc_rate_slabs_channel");
          bc.postMessage({ rates: payload });
          bc.close();
        } catch (_) {
        }
        window.dispatchEvent(new CustomEvent("jbc_rate_slabs_updated", { detail: payload }));
      } else {
        setSaveStatus({ type: "error", msg: data.error || "Failed to save rates to server" });
      }
    } catch (err) {
      setSaveStatus({ type: "error", msg: "Network error saving rates: " + err.message });
    } finally {
      setSaving(false);
      setTimeout(() => setSaveStatus(null), 6e3);
    }
  };
  const updateTripType = (typeKey, field, val) => {
    setRatesData((prev) => {
      const updated = {
        ...prev,
        trip_types: {
          ...prev.trip_types,
          [typeKey]: {
            ...prev.trip_types[typeKey],
            [field]: val
          }
        }
      };
      if (field === "discount_percent") {
        const disc = parseFloat(val) || 0;
        updated.trip_types[typeKey].multiplier = parseFloat((2 - disc / 100).toFixed(2));
      } else if (field === "multiplier") {
        const mult = parseFloat(val) || 1;
        if (typeKey === "round_trip") {
          updated.trip_types[typeKey].discount_percent = Math.max(0, Math.round((2 - mult) * 100));
        }
      }
      return updated;
    });
  };
  const updateContractTenure = (tenureKey, field, val) => {
    setRatesData((prev) => {
      const updated = {
        ...prev,
        contract_tenures: {
          ...prev.contract_tenures,
          [tenureKey]: {
            ...prev.contract_tenures[tenureKey],
            [field]: val
          }
        }
      };
      if (field === "discount_percent") {
        const disc = parseFloat(val) || 0;
        updated.contract_tenures[tenureKey].multiplier = parseFloat((1 - disc / 100).toFixed(2));
      } else if (field === "multiplier") {
        const mult = parseFloat(val) || 1;
        updated.contract_tenures[tenureKey].discount_percent = Math.max(0, Math.round((1 - mult) * 100));
      }
      return updated;
    });
  };
  const updatePayloadRule = (ruleKey, field, val) => {
    setRatesData((prev) => {
      const updated = {
        ...prev,
        weight_payload_rules: {
          ...prev.weight_payload_rules,
          [ruleKey]: {
            ...prev.weight_payload_rules[ruleKey],
            [field]: val
          }
        }
      };
      if (field === "surcharge_percent") {
        const sur = parseFloat(val) || 0;
        updated.weight_payload_rules[ruleKey].multiplier = parseFloat((1 + sur / 100).toFixed(2));
      } else if (field === "multiplier") {
        const mult = parseFloat(val) || 1;
        updated.weight_payload_rules[ruleKey].surcharge_percent = Math.max(0, Math.round((mult - 1) * 100));
      }
      return updated;
    });
  };
  const handleUpdateVehicle = (updated) => {
    const nextVehicles = ratesData.vehicles.map((v) => v.id === updated.id ? updated : v);
    const nextData = { ...ratesData, vehicles: nextVehicles };
    setRatesData(nextData);
    setEditingVehicle(null);
  };
  const handleAddVehicle = (newVeh) => {
    const nextData = { ...ratesData, vehicles: [...ratesData.vehicles, newVeh] };
    setRatesData(nextData);
    setIsNewCategoryOpen(false);
  };
  const handleDeleteVehicle = (vehId) => {
    if (!window.confirm("Are you sure you want to remove this vehicle category?")) return;
    const nextData = { ...ratesData, vehicles: ratesData.vehicles.filter((v) => v.id !== vehId) };
    setRatesData(nextData);
  };
  const testVehicle = useMemo(() => {
    return ratesData.vehicles.find((v) => v.id === testVehicleId) || ratesData.vehicles[0];
  }, [ratesData.vehicles, testVehicleId]);
  const testResult = useMemo(() => {
    return calculateQuotePrice(testVehicle, Number(testDistance) || 0, {
      trip_type: testTripType,
      contract_tenure: testTenure,
      payload_type: testPayload,
      mode: ratesData.pricing_mode,
      ratesData
    });
  }, [testVehicle, testDistance, testTripType, testTenure, testPayload, ratesData]);
  return /* @__PURE__ */ c.createElement("div", { className: "space-y-6" }, /* @__PURE__ */ c.createElement("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/80 shadow-xl" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-2 mb-1" }, /* @__PURE__ */ c.createElement("span", { className: "text-2xl" }, "\u2699\uFE0F"), /* @__PURE__ */ c.createElement("h2", { className: "text-lg sm:text-xl font-black text-white tracking-wide" }, "Quotation Pricing Matrix & Super Admin Rate Engine"), /* @__PURE__ */ c.createElement("span", { className: "px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 uppercase" }, "Super Admin")), /* @__PURE__ */ c.createElement("p", { className: "text-xs sm:text-sm text-slate-400" }, "Control distance slabs (<100km base \u20B910k for 32ft), one-way vs round trip, contract tenures, and full payload weight surcharges. All changes sync live to the Welcome Page customer calculator.")), /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-2.5 self-stretch md:self-center" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => handleSaveAll(),
      disabled: saving,
      className: `w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 shadow-lg ${saving ? "bg-slate-700 text-slate-400 cursor-not-allowed" : "bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 active:scale-95 shadow-amber-500/25"}`
    },
    /* @__PURE__ */ c.createElement("span", null, saving ? "\u23F3" : "\u{1F4BE}"),
    /* @__PURE__ */ c.createElement("span", null, saving ? "Saving & Syncing..." : "Save & Sync Live")
  ))), saveStatus && /* @__PURE__ */ c.createElement("div", { className: `p-4 rounded-xl text-xs font-bold border flex items-center gap-2.5 animate-in fade-in duration-200 ${saveStatus.type === "success" ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30" : "bg-rose-500/10 text-rose-300 border-rose-500/30"}` }, /* @__PURE__ */ c.createElement("span", null, saveStatus.type === "success" ? "\u2705" : "\u274C"), /* @__PURE__ */ c.createElement("span", null, saveStatus.msg)), /* @__PURE__ */ c.createElement("div", { className: "flex overflow-x-auto sm:flex-wrap items-center gap-2 border-b border-slate-800 pb-3" }, [
    { id: "vehicles", label: "\u{1F69A} Vehicle Distance Slabs", desc: "0-100km Base \u20B910k & progressive tiers" },
    { id: "trip_types", label: "\u{1F504} Trip Type (1-Way / 2-Way)", desc: "Round trip return leg discount" },
    { id: "contracts", label: "\u{1F4C4} Contract Tenures", desc: "Spot, 1M, 3M, 6M, 1Y discounts" },
    { id: "payload", label: "\u2696\uFE0F Weight & Full Payload", desc: "Heavy tonnage surcharge" },
    { id: "tester", label: "\u{1F9EE} Live Pricing Simulator", desc: "Test real-time calculation" }
  ].map((tab) => /* @__PURE__ */ c.createElement(
    "button",
    {
      key: tab.id,
      type: "button",
      onClick: () => setActiveSubTab(tab.id),
      className: `shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${activeSubTab === tab.id ? "bg-amber-500 text-slate-950 shadow-md font-black" : "bg-slate-900/60 hover:bg-slate-800 text-slate-300 border border-slate-800"}`
    },
    tab.label
  ))), activeSubTab === "vehicles" && /* @__PURE__ */ c.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ c.createElement("div", { className: "flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-900/80 p-4 rounded-xl border border-slate-800" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("h3", { className: "text-sm font-bold text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "Distance Rate Slabs by Vehicle Category"), /* @__PURE__ */ c.createElement("span", { className: "text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono" }, ratesData.vehicles.length, " Categories")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400 mt-0.5" }, "Configure distinct rates per km for Adhoc / Spot loads vs Corporate Contracts.")), /* @__PURE__ */ c.createElement("div", { className: "flex flex-wrap items-center gap-2.5" }, /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setRatePricingView("adhoc"),
      className: `px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${ratePricingView === "adhoc" ? "bg-amber-500 text-slate-950 font-black shadow" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u26A1 Adhoc / Spot Slabs")
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setRatePricingView("contract"),
      className: `px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${ratePricingView === "contract" ? "bg-amber-400/20 text-amber-300 font-black border border-amber-500/40 shadow" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F4DC} Contract Slabs")
  )), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setIsNewCategoryOpen(true),
      className: "px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
    },
    /* @__PURE__ */ c.createElement("span", null, "\u2795"),
    " Add Vehicle"
  ))), /* @__PURE__ */ c.createElement("div", { className: "border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60 shadow-lg" }, /* @__PURE__ */ c.createElement("div", { className: "overflow-x-auto" }, /* @__PURE__ */ c.createElement("table", { className: "w-full text-xs text-left" }, /* @__PURE__ */ c.createElement("thead", { className: "bg-slate-950/80 text-slate-400 font-bold border-b border-slate-800" }, /* @__PURE__ */ c.createElement("tr", null, /* @__PURE__ */ c.createElement("th", { className: "py-3 px-4" }, "Vehicle Category"), /* @__PURE__ */ c.createElement("th", { className: `py-3 px-3 text-center border-x font-black ${ratePricingView === "adhoc" ? "bg-amber-500/10 border-amber-500/20 text-amber-300" : "bg-amber-400/10 border-amber-400/20 text-amber-300"}` }, "0 - 100 KM", /* @__PURE__ */ c.createElement("br", null), /* @__PURE__ */ c.createElement("span", { className: "text-[9px] font-normal opacity-90" }, ratePricingView === "adhoc" ? "\u26A1 Adhoc Base Flat" : "\u{1F4DC} Contract Base Flat")), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3 text-center" }, "100 - 200 KM", /* @__PURE__ */ c.createElement("br", null), /* @__PURE__ */ c.createElement("span", { className: "text-[9px] font-normal text-slate-500" }, ratePricingView === "adhoc" ? "\u26A1 Adhoc Rate" : "\u{1F4DC} Contract Rate")), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3 text-center" }, "200 - 300 KM", /* @__PURE__ */ c.createElement("br", null), /* @__PURE__ */ c.createElement("span", { className: "text-[9px] font-normal text-slate-500" }, ratePricingView === "adhoc" ? "\u26A1 Adhoc Rate" : "\u{1F4DC} Contract Rate")), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3 text-center" }, "300 - 400 KM", /* @__PURE__ */ c.createElement("br", null), /* @__PURE__ */ c.createElement("span", { className: "text-[9px] font-normal text-slate-500" }, ratePricingView === "adhoc" ? "\u26A1 Adhoc Rate" : "\u{1F4DC} Contract Rate")), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-3 text-center" }, "400+ KM", /* @__PURE__ */ c.createElement("br", null), /* @__PURE__ */ c.createElement("span", { className: "text-[9px] font-normal text-slate-500" }, ratePricingView === "adhoc" ? "\u26A1 Adhoc Rate" : "\u{1F4DC} Contract Rate")), /* @__PURE__ */ c.createElement("th", { className: "py-3 px-4 text-right" }, "Actions"))), /* @__PURE__ */ c.createElement("tbody", { className: "divide-y divide-slate-800/60" }, ratesData.vehicles.map((v) => {
    const isAdhoc = ratePricingView === "adhoc";
    const baseVal = isAdhoc ? v.adhoc_base_rate_under_100 ?? v.base_rate_under_100 : v.contract_base_rate_under_100 ?? Math.round((v.base_rate_under_100 || 1e4) * 0.85);
    const r1 = isAdhoc ? v.adhoc_rate_100_200 ?? v.rate_100_200 : v.contract_rate_100_200 ?? Math.round((v.rate_100_200 || 60) * 0.88);
    const r2 = isAdhoc ? v.adhoc_rate_200_300 ?? v.rate_200_300 : v.contract_rate_200_300 ?? Math.round((v.rate_200_300 || 54) * 0.88);
    const r3 = isAdhoc ? v.adhoc_rate_300_400 ?? v.rate_300_400 : v.contract_rate_300_400 ?? Math.round((v.rate_300_400 || 50) * 0.88);
    const r4 = isAdhoc ? v.adhoc_rate_above_400 ?? v.rate_above_400 : v.contract_rate_above_400 ?? Math.round((v.rate_above_400 || 48) * 0.88);
    return /* @__PURE__ */ c.createElement("tr", { key: v.id, className: "hover:bg-slate-800/40 transition-colors" }, /* @__PURE__ */ c.createElement("td", { className: "py-3 px-4" }, /* @__PURE__ */ c.createElement("div", { className: "font-bold text-white text-xs sm:text-sm" }, v.name), /* @__PURE__ */ c.createElement("div", { className: "text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5" }, /* @__PURE__ */ c.createElement("span", { className: "font-mono text-amber-400" }, v.short || v.id), /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => setEditingVehicle(v),
        className: "px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/20 font-mono text-[10px] flex items-center gap-1 transition-colors",
        title: "Click to edit payload capacity"
      },
      /* @__PURE__ */ c.createElement("span", null, "\u2696\uFE0F Payload:"),
      /* @__PURE__ */ c.createElement("span", { className: "underline decoration-dashed" }, v.capacity || `${v.maxMT} MT`),
      /* @__PURE__ */ c.createElement("span", { className: "text-[9px] text-emerald-500" }, "\u270F\uFE0F")
    ))), /* @__PURE__ */ c.createElement("td", { className: `py-3 px-3 text-center border-x ${isAdhoc ? "bg-amber-500/5 border-amber-500/15" : "bg-amber-400/5 border-amber-400/15"}` }, /* @__PURE__ */ c.createElement("div", { className: "font-black text-amber-300 text-sm" }, "\u20B9", Number(baseVal || 0).toLocaleString("en-IN")), /* @__PURE__ */ c.createElement("div", { className: "text-[10px] text-slate-400 font-semibold" }, isAdhoc ? "\u26A1 Adhoc Base" : "\u{1F4DC} Contract Base")), /* @__PURE__ */ c.createElement("td", { className: "py-3 px-3 text-center font-bold text-slate-200" }, "\u20B9", r1, "/km"), /* @__PURE__ */ c.createElement("td", { className: "py-3 px-3 text-center font-bold text-slate-200" }, "\u20B9", r2, "/km"), /* @__PURE__ */ c.createElement("td", { className: "py-3 px-3 text-center font-bold text-slate-200" }, "\u20B9", r3, "/km"), /* @__PURE__ */ c.createElement("td", { className: "py-3 px-3 text-center font-bold text-emerald-400" }, "\u20B9", r4, "/km"), /* @__PURE__ */ c.createElement("td", { className: "py-3 px-4 text-right" }, /* @__PURE__ */ c.createElement("div", { className: "flex items-center justify-end gap-1.5" }, /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => setEditingVehicle(v),
        className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold transition-colors"
      },
      "\u270F\uFE0F Edit Slabs"
    ), ratesData.vehicles.length > 1 && /* @__PURE__ */ c.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleDeleteVehicle(v.id),
        className: "px-2 py-1 rounded-lg hover:bg-rose-500/20 text-rose-400 text-xs transition-colors",
        title: "Delete vehicle category"
      },
      "\u{1F5D1}\uFE0F"
    ))));
  })))))), activeSubTab === "trip_types" && /* @__PURE__ */ c.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ c.createElement("div", { className: "bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("h3", { className: "text-base font-black text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u{1F504} Trip Type Directionality Pricing"), /* @__PURE__ */ c.createElement("span", { className: "text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold" }, "Live Synced")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400 mt-1" }, "Configure multipliers and return leg discounts when a client books a One-Way vs Two-Way (Round Trip). Round trip pricing automatically applies the return discount.")), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" }, /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("div", { className: "font-bold text-white text-sm flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u27A1\uFE0F"), " One-Way Trip"), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-bold" }, "Standard Baseline")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400" }, "Single leg destination drop point. Standard calculated rate."), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Pricing Multiplier"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      step: "0.05",
      min: "0.5",
      max: "2",
      value: ratesData.trip_types?.one_way?.multiplier ?? 1,
      onChange: (e) => updateTripType("one_way", "multiplier", e.target.value),
      className: "w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs font-bold"
    }
  ), /* @__PURE__ */ c.createElement("span", { className: "text-[10px] text-slate-500 mt-1 block" }, "1.0 = 100% of single leg distance slab"))), /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-slate-950/70 border border-amber-500/30 bg-amber-500/5 space-y-3" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("div", { className: "font-bold text-amber-300 text-sm flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u{1F504}"), " Two-Way / Round Trip"), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold" }, "Return Leg Discount")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400" }, "Includes return journey with backhaul / return freight savings."), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Return Leg Discount %"), /* @__PURE__ */ c.createElement("div", { className: "relative" }, /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      min: "0",
      max: "50",
      value: ratesData.trip_types?.round_trip?.discount_percent ?? 15,
      onChange: (e) => updateTripType("round_trip", "discount_percent", e.target.value),
      className: "w-full h-9 px-3 pr-7 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold"
    }
  ), /* @__PURE__ */ c.createElement("span", { className: "absolute right-2.5 top-2 text-xs text-slate-500 font-bold" }, "%"))), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Total Trip Multiplier"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      step: "0.05",
      min: "1.0",
      max: "2.5",
      value: ratesData.trip_types?.round_trip?.multiplier ?? 1.85,
      onChange: (e) => updateTripType("round_trip", "multiplier", e.target.value),
      className: "w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs font-bold"
    }
  ))), /* @__PURE__ */ c.createElement("div", { className: "p-2.5 rounded-lg bg-slate-900/80 text-[11px] text-slate-300 flex items-center justify-between border border-slate-800" }, /* @__PURE__ */ c.createElement("span", null, "Effective Formula:"), /* @__PURE__ */ c.createElement("span", { className: "font-mono text-amber-300 font-bold" }, "Total = Single Leg Rate \xD7 ", ratesData.trip_types?.round_trip?.multiplier ?? 1.85)))))), activeSubTab === "contracts" && /* @__PURE__ */ c.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ c.createElement("div", { className: "bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("h3", { className: "text-base font-black text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u{1F4C4} Contract Tenure & Commitment Volume Discounts")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400 mt-1" }, "Clients committing to 1-Month, 3-Month, 6-Month, or 1-Year agreements receive dedicated volume discounts over Adhoc / Spot loads.")), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2" }, [
    { key: "spot", label: "Adhoc / Spot Load", defaultDisc: 0, badge: "No Discount (Spot)", color: "border-slate-800" },
    { key: "contract_1m", label: "1 Month Contract", defaultDisc: 5, badge: "Monthly Tenure", color: "border-emerald-500/30" },
    { key: "contract_3m", label: "3 Months Contract", defaultDisc: 8, badge: "Quarterly Tenure", color: "border-emerald-500/40" },
    { key: "contract_6m", label: "6 Months Contract", defaultDisc: 12, badge: "Half-Yearly Tenure", color: "border-amber-500/40" },
    { key: "contract_1y", label: "1 Year Contract", defaultDisc: 15, badge: "Annual Enterprise", color: "border-purple-500/40" }
  ].map((item) => {
    const cfg = ratesData.contract_tenures?.[item.key] || { discount_percent: item.defaultDisc, multiplier: 1 - item.defaultDisc / 100 };
    return /* @__PURE__ */ c.createElement("div", { key: item.key, className: `p-4 rounded-xl bg-slate-950/70 border ${item.color} space-y-3` }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("span", { className: "font-bold text-white text-xs" }, item.label), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300" }, item.badge)), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-semibold mb-1" }, "Discount %"), /* @__PURE__ */ c.createElement("div", { className: "relative" }, /* @__PURE__ */ c.createElement(
      "input",
      {
        type: "number",
        min: "0",
        max: "40",
        value: cfg.discount_percent ?? item.defaultDisc,
        onChange: (e) => updateContractTenure(item.key, "discount_percent", e.target.value),
        className: "w-full h-8 px-2 text-xs rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold font-mono"
      }
    ), /* @__PURE__ */ c.createElement("span", { className: "absolute right-2 top-1.5 text-xs text-slate-500" }, "%"))), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-semibold mb-1" }, "Multiplier"), /* @__PURE__ */ c.createElement(
      "input",
      {
        type: "number",
        step: "0.01",
        min: "0.5",
        max: "1.0",
        value: cfg.multiplier ?? 1 - (cfg.discount_percent || 0) / 100,
        onChange: (e) => updateContractTenure(item.key, "multiplier", e.target.value),
        className: "w-full h-8 px-2 text-xs rounded bg-slate-900 border border-slate-700 text-white font-bold font-mono"
      }
    ))));
  })))), activeSubTab === "payload" && /* @__PURE__ */ c.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ c.createElement("div", { className: "bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("h3", { className: "text-base font-black text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u2696\uFE0F Weight & Full Payload Utilization Surcharges")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400 mt-1" }, "When a vehicle operates under maximum gross payload (e.g. 9 MT for 32ft SXL or 18 MT for MXL), diesel fuel consumption and axle stress increase. Configure the full-payload pricing premium.")), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" }, /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("div", { className: "font-bold text-white text-sm" }, "\u2696\uFE0F Standard Payload (Partial / Average)"), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-bold" }, "Up to 75% Capacity")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400" }, "Regular freight density within vehicle's comfortable operating tonnage."), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Pricing Multiplier"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      step: "0.05",
      value: ratesData.weight_payload_rules?.standard?.multiplier ?? 1,
      onChange: (e) => updatePayloadRule("standard", "multiplier", e.target.value),
      className: "w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs font-bold"
    }
  ), /* @__PURE__ */ c.createElement("span", { className: "text-[10px] text-slate-500 mt-1 block" }, "1.0 = standard rate (0% surcharge)"))), /* @__PURE__ */ c.createElement("div", { className: "p-4 rounded-xl bg-slate-950/70 border border-rose-500/30 bg-rose-500/5 space-y-3" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("div", { className: "font-bold text-rose-300 text-sm" }, "\u{1F3CB}\uFE0F Full Payload / Maximum Capacity"), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold" }, "100% Rated Tonnage")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400" }, "Full vehicle weight capacity utilization with high diesel consumption."), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Heavy Load Surcharge %"), /* @__PURE__ */ c.createElement("div", { className: "relative" }, /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      min: "0",
      max: "30",
      value: ratesData.weight_payload_rules?.full_payload?.surcharge_percent ?? 10,
      onChange: (e) => updatePayloadRule("full_payload", "surcharge_percent", e.target.value),
      className: "w-full h-9 px-3 pr-7 rounded-lg bg-slate-900 border border-rose-500/40 text-rose-300 font-mono text-xs font-bold"
    }
  ), /* @__PURE__ */ c.createElement("span", { className: "absolute right-2.5 top-2 text-xs text-slate-500 font-bold" }, "%"))), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Multiplier"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      step: "0.01",
      value: ratesData.weight_payload_rules?.full_payload?.multiplier ?? 1.1,
      onChange: (e) => updatePayloadRule("full_payload", "multiplier", e.target.value),
      className: "w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs font-bold"
    }
  ))))))), activeSubTab === "tester" && /* @__PURE__ */ c.createElement("div", { className: "p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-amber-500/30 shadow-2xl space-y-5" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("h3", { className: "text-base font-black text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u{1F9EE} Super Admin Real-Time Dynamic Price Simulator"), /* @__PURE__ */ c.createElement("span", { className: "px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold" }, "Instant Evaluation")), /* @__PURE__ */ c.createElement("p", { className: "text-xs text-slate-400 mt-1" }, "Select any vehicle, distance, trip type, contract tenure, and payload weight to test the exact pricing engine calculations in real time.")), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4" }, /* @__PURE__ */ c.createElement("div", { className: "md:col-span-2 space-y-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800" }, /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Select Vehicle Category"), /* @__PURE__ */ c.createElement(
    "select",
    {
      value: testVehicleId,
      onChange: (e) => setTestVehicleId(e.target.value),
      className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-bold"
    },
    ratesData.vehicles.map((v) => /* @__PURE__ */ c.createElement("option", { key: v.id, value: v.id }, v.name, " (", v.capacity, ")"))
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Trip Distance: ", testDistance, " KM"), /* @__PURE__ */ c.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "range",
      min: "10",
      max: "1500",
      step: "10",
      value: testDistance,
      onChange: (e) => setTestDistance(Number(e.target.value)),
      className: "flex-1 accent-amber-500"
    }
  ), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      min: "1",
      max: "3000",
      value: testDistance,
      onChange: (e) => setTestDistance(Number(e.target.value)),
      className: "w-20 h-9 px-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white font-mono font-bold text-center"
    }
  )))), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Trip Directionality"), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setTestTripType("one_way"),
      className: `p-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${testTripType === "one_way" ? "bg-amber-500 text-slate-950 font-black" : "bg-slate-950 text-slate-400 border border-slate-800"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u27A1\uFE0F"),
    " One-Way Trip (1.0x)"
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setTestTripType("round_trip"),
      className: `p-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${testTripType === "round_trip" ? "bg-amber-500 text-slate-950 font-black" : "bg-slate-950 text-slate-400 border border-slate-800"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F504}"),
    " Two-Way / Round Trip (",
    ratesData.trip_types?.round_trip?.multiplier ?? 1.85,
    "x)"
  ))), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Contract / Engagement Tenure"), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 sm:grid-cols-5 gap-1.5" }, [
    { id: "spot", label: "Spot / Adhoc" },
    { id: "contract_1m", label: "1 Month" },
    { id: "contract_3m", label: "3 Months" },
    { id: "contract_6m", label: "6 Months" },
    { id: "contract_1y", label: "1 Year" }
  ].map((t) => /* @__PURE__ */ c.createElement(
    "button",
    {
      key: t.id,
      type: "button",
      onClick: () => setTestTenure(t.id),
      className: `py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all ${testTenure === t.id ? "bg-primary text-primary-foreground font-black" : "bg-slate-950 text-slate-400 border border-slate-800"}`
    },
    t.label
  )))), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Cargo Weight & Payload"), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setTestPayload("standard"),
      className: `p-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${testPayload === "standard" ? "bg-emerald-600 text-white font-black" : "bg-slate-950 text-slate-400 border border-slate-800"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u2696\uFE0F"),
    " Standard Payload (1.0x)"
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setTestPayload("full_payload"),
      className: `p-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${testPayload === "full_payload" ? "bg-rose-600 text-white font-black" : "bg-slate-950 text-slate-400 border border-slate-800"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F3CB}\uFE0F"),
    " Full Payload (+",
    ratesData.weight_payload_rules?.full_payload?.surcharge_percent ?? 10,
    "%)"
  )))), /* @__PURE__ */ c.createElement("div", { className: "bg-slate-950 p-5 rounded-xl border border-amber-500/40 flex flex-col justify-between space-y-4" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("span", { className: "text-[10px] font-bold uppercase tracking-wider text-amber-400" }, "Total Calculated Estimate"), /* @__PURE__ */ c.createElement("div", { className: "text-3xl sm:text-4xl font-black text-amber-300 mt-1 font-mono" }, "\u20B9", testResult.total.toLocaleString("en-IN")), /* @__PURE__ */ c.createElement("div", { className: "text-xs text-slate-400 mt-1 flex items-center gap-1.5" }, /* @__PURE__ */ c.createElement("span", null, testVehicle?.short || testVehicle?.name), /* @__PURE__ */ c.createElement("span", null, "\u2022"), /* @__PURE__ */ c.createElement("span", null, testDistance, " km"))), /* @__PURE__ */ c.createElement("div", { className: "space-y-2 border-t border-slate-800 pt-3 text-xs" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between text-slate-300" }, /* @__PURE__ */ c.createElement("span", null, "Base Distance Cost:"), /* @__PURE__ */ c.createElement("span", { className: "font-mono font-bold" }, "\u20B9", testResult.baseDistanceCost.toLocaleString("en-IN"))), /* @__PURE__ */ c.createElement("div", { className: "flex justify-between text-slate-400 text-[11px]" }, /* @__PURE__ */ c.createElement("span", null, "Applied Slab:"), /* @__PURE__ */ c.createElement("span", { className: "text-amber-300 font-bold" }, testResult.appliedSlab)), /* @__PURE__ */ c.createElement("div", { className: "flex justify-between text-slate-300" }, /* @__PURE__ */ c.createElement("span", null, "Trip Direction:"), /* @__PURE__ */ c.createElement("span", { className: "font-mono" }, testResult.multipliers.tripLabel, " (", testResult.multipliers.trip, "x)")), /* @__PURE__ */ c.createElement("div", { className: "flex justify-between text-slate-300" }, /* @__PURE__ */ c.createElement("span", null, "Payload:"), /* @__PURE__ */ c.createElement("span", { className: "font-mono" }, testResult.multipliers.payloadLabel, " (", testResult.multipliers.payload, "x)")), /* @__PURE__ */ c.createElement("div", { className: "flex justify-between text-slate-300" }, /* @__PURE__ */ c.createElement("span", null, "Tenure Discount:"), /* @__PURE__ */ c.createElement("span", { className: "font-mono text-emerald-400" }, testResult.multipliers.tenureLabel, " (", testResult.multipliers.tenure, "x)"))), /* @__PURE__ */ c.createElement("div", { className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-400 leading-relaxed font-mono" }, testResult.breakdown)))), editingVehicle && /* @__PURE__ */ c.createElement(
    VehicleSlabsEditModal,
    {
      vehicle: editingVehicle,
      onClose: () => setEditingVehicle(null),
      onSave: handleUpdateVehicle
    }
  ), isNewCategoryOpen && /* @__PURE__ */ c.createElement(
    NewVehicleModal,
    {
      onClose: () => setIsNewCategoryOpen(false),
      onAdd: handleAddVehicle
    }
  ));
}
function VehicleSlabsEditModal({ vehicle, onClose, onSave }) {
  const [form, setForm] = useState({
    ...vehicle,
    adhoc_base_rate_under_100: vehicle.adhoc_base_rate_under_100 ?? vehicle.base_rate_under_100 ?? 1e4,
    adhoc_rate_100_200: vehicle.adhoc_rate_100_200 ?? vehicle.rate_100_200 ?? 60,
    adhoc_rate_200_300: vehicle.adhoc_rate_200_300 ?? vehicle.rate_200_300 ?? 54,
    adhoc_rate_300_400: vehicle.adhoc_rate_300_400 ?? vehicle.rate_300_400 ?? 50,
    adhoc_rate_above_400: vehicle.adhoc_rate_above_400 ?? vehicle.rate_above_400 ?? 48,
    contract_base_rate_under_100: vehicle.contract_base_rate_under_100 ?? Math.round((vehicle.base_rate_under_100 || 1e4) * 0.85),
    contract_rate_100_200: vehicle.contract_rate_100_200 ?? Math.round((vehicle.rate_100_200 || 60) * 0.88),
    contract_rate_200_300: vehicle.contract_rate_200_300 ?? Math.round((vehicle.rate_200_300 || 54) * 0.88),
    contract_rate_300_400: vehicle.contract_rate_300_400 ?? Math.round((vehicle.rate_300_400 || 50) * 0.88),
    contract_rate_above_400: vehicle.contract_rate_above_400 ?? Math.round((vehicle.rate_above_400 || 48) * 0.88)
  });
  const [rateTab, setRateTab] = useState("adhoc");
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      base_rate_under_100: Number(form.adhoc_base_rate_under_100),
      rate_100_200: Number(form.adhoc_rate_100_200),
      rate_200_300: Number(form.adhoc_rate_200_300),
      rate_300_400: Number(form.adhoc_rate_300_400),
      rate_above_400: Number(form.adhoc_rate_above_400),
      adhoc_base_rate_under_100: Number(form.adhoc_base_rate_under_100),
      adhoc_rate_100_200: Number(form.adhoc_rate_100_200),
      adhoc_rate_200_300: Number(form.adhoc_rate_200_300),
      adhoc_rate_300_400: Number(form.adhoc_rate_300_400),
      adhoc_rate_above_400: Number(form.adhoc_rate_above_400),
      contract_base_rate_under_100: Number(form.contract_base_rate_under_100),
      contract_rate_100_200: Number(form.contract_rate_100_200),
      contract_rate_200_300: Number(form.contract_rate_200_300),
      contract_rate_300_400: Number(form.contract_rate_300_400),
      contract_rate_above_400: Number(form.contract_rate_above_400)
    });
  };
  return /* @__PURE__ */ c.createElement("div", { className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto" }, /* @__PURE__ */ c.createElement("div", { className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4 my-auto" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center border-b border-slate-800 pb-3" }, /* @__PURE__ */ c.createElement("h3", { className: "text-base font-bold text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u270F\uFE0F"), " Edit Slabs: ", form.name), /* @__PURE__ */ c.createElement("button", { type: "button", onClick: onClose, className: "w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-bold" }, "\u2715")), /* @__PURE__ */ c.createElement("form", { onSubmit: handleSubmit, className: "space-y-4 text-xs" }, /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Vehicle Name"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      required: true,
      value: form.name,
      onChange: (e) => setForm({ ...form, name: e.target.value }),
      className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Max Capacity (Tons)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      step: "0.5",
      value: form.maxMT || 9,
      onChange: (e) => setForm({ ...form, maxMT: parseFloat(e.target.value) || 0 }),
      className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
    }
  ))), /* @__PURE__ */ c.createElement("div", { className: "space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-amber-300" }, "Payload Range (Capacity Display) *"), /* @__PURE__ */ c.createElement("span", { className: "text-[10px] text-slate-500 font-mono" }, "e.g. 6 - 9 MT or 7 - 8.5 MT")), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      required: true,
      value: form.capacity || "",
      onChange: (e) => setForm({ ...form, capacity: e.target.value }),
      placeholder: "e.g. 6 - 9 MT, 7 - 10 MT, 14 - 18 MT",
      className: "w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs font-bold"
    }
  ), /* @__PURE__ */ c.createElement("div", { className: "flex flex-wrap gap-1.5 pt-1" }, ["2.5 - 3.5 MT", "3 - 4.5 MT", "4 - 5.5 MT", "6 - 8.5 MT", "7 - 9.5 MT", "7 - 10 MT", "6 - 9 MT", "7 - 9 MT", "14 - 18 MT", "18 - 25 MT", "25 - 32 MT"].map((preset) => /* @__PURE__ */ c.createElement(
    "button",
    {
      key: preset,
      type: "button",
      onClick: () => setForm({ ...form, capacity: preset }),
      className: `px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-colors ${form.capacity === preset ? "bg-amber-500 text-slate-950 font-black" : "bg-slate-800 text-slate-400 hover:text-white"}`
    },
    preset
  )))), /* @__PURE__ */ c.createElement("div", { className: "flex rounded-xl bg-slate-950 p-1 border border-slate-800" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setRateTab("adhoc"),
      className: `flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${rateTab === "adhoc" ? "bg-amber-500 text-slate-950 font-black shadow" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u26A1 Adhoc / Spot Load Slabs")
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setRateTab("contract"),
      className: `flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${rateTab === "contract" ? "bg-amber-400/20 text-amber-300 font-black border border-amber-500/40 shadow" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F4DC} Contract Slabs")
  )), rateTab === "adhoc" ? /* @__PURE__ */ c.createElement("div", { className: "space-y-3 p-3 rounded-xl bg-slate-950/60 border border-amber-500/30" }, /* @__PURE__ */ c.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ c.createElement("label", { className: "block text-xs font-bold text-amber-300" }, "0 - 100 KM Adhoc Flat Base Rate (\u20B9) *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      min: "1000",
      value: form.adhoc_base_rate_under_100,
      onChange: (e) => setForm({ ...form, adhoc_base_rate_under_100: Number(e.target.value) }),
      className: "w-full h-8 px-3 rounded-lg bg-slate-900 border border-amber-500/50 text-amber-300 font-bold font-mono"
    }
  )), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "100 - 200 KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_100_200,
      onChange: (e) => setForm({ ...form, adhoc_rate_100_200: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "200 - 300 KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_200_300,
      onChange: (e) => setForm({ ...form, adhoc_rate_200_300: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "300 - 400 KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_300_400,
      onChange: (e) => setForm({ ...form, adhoc_rate_300_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "400+ KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_above_400,
      onChange: (e) => setForm({ ...form, adhoc_rate_above_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold"
    }
  )))) : /* @__PURE__ */ c.createElement("div", { className: "space-y-3 p-3 rounded-xl bg-slate-950/60 border border-amber-400/30" }, /* @__PURE__ */ c.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ c.createElement("label", { className: "block text-xs font-bold text-amber-300" }, "0 - 100 KM Contract Flat Base Rate (\u20B9) *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      min: "1000",
      value: form.contract_base_rate_under_100,
      onChange: (e) => setForm({ ...form, contract_base_rate_under_100: Number(e.target.value) }),
      className: "w-full h-8 px-3 rounded-lg bg-slate-900 border border-amber-400/50 text-amber-300 font-bold font-mono"
    }
  )), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "100 - 200 KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_100_200,
      onChange: (e) => setForm({ ...form, contract_rate_100_200: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "200 - 300 KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_200_300,
      onChange: (e) => setForm({ ...form, contract_rate_200_300: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "300 - 400 KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_300_400,
      onChange: (e) => setForm({ ...form, contract_rate_300_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "400+ KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_above_400,
      onChange: (e) => setForm({ ...form, contract_rate_above_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold"
    }
  )))), /* @__PURE__ */ c.createElement("div", { className: "flex justify-end gap-2 border-t border-slate-800 pt-3" }, /* @__PURE__ */ c.createElement("button", { type: "button", onClick: onClose, className: "px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-bold" }, "Cancel"), /* @__PURE__ */ c.createElement("button", { type: "submit", className: "px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black" }, "Save Slabs")))));
}
function NewVehicleModal({ onClose, onAdd }) {
  const [form, setForm] = useState({
    id: "custom_" + Date.now().toString(36),
    name: "",
    short: "",
    capacity: "8 - 12 MT",
    maxMT: 10,
    base_rate_under_100: 9e3,
    rate_100_200: 55,
    rate_200_300: 50,
    rate_300_400: 46,
    rate_above_400: 44,
    adhoc_base_rate_under_100: 9e3,
    adhoc_rate_100_200: 55,
    adhoc_rate_200_300: 50,
    adhoc_rate_300_400: 46,
    adhoc_rate_above_400: 44,
    contract_base_rate_under_100: 7600,
    contract_rate_100_200: 48,
    contract_rate_200_300: 44,
    contract_rate_300_400: 40,
    contract_rate_above_400: 38,
    description: "Custom commercial transport vehicle"
  });
  const [rateTab, setRateTab] = useState("adhoc");
  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd({
      ...form,
      base_rate_under_100: Number(form.adhoc_base_rate_under_100),
      rate_100_200: Number(form.adhoc_rate_100_200),
      rate_200_300: Number(form.adhoc_rate_200_300),
      rate_300_400: Number(form.adhoc_rate_300_400),
      rate_above_400: Number(form.adhoc_rate_above_400),
      adhoc_base_rate_under_100: Number(form.adhoc_base_rate_under_100),
      adhoc_rate_100_200: Number(form.adhoc_rate_100_200),
      adhoc_rate_200_300: Number(form.adhoc_rate_200_300),
      adhoc_rate_300_400: Number(form.adhoc_rate_300_400),
      adhoc_rate_above_400: Number(form.adhoc_rate_above_400),
      contract_base_rate_under_100: Number(form.contract_base_rate_under_100),
      contract_rate_100_200: Number(form.contract_rate_100_200),
      contract_rate_200_300: Number(form.contract_rate_200_300),
      contract_rate_300_400: Number(form.contract_rate_300_400),
      contract_rate_above_400: Number(form.contract_rate_above_400)
    });
  };
  return /* @__PURE__ */ c.createElement("div", { className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto" }, /* @__PURE__ */ c.createElement("div", { className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4 my-auto" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center border-b border-slate-800 pb-3" }, /* @__PURE__ */ c.createElement("h3", { className: "text-base font-bold text-white flex items-center gap-2" }, /* @__PURE__ */ c.createElement("span", null, "\u2795"), " Add New Vehicle Category"), /* @__PURE__ */ c.createElement("button", { type: "button", onClick: onClose, className: "w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-bold" }, "\u2715")), /* @__PURE__ */ c.createElement("form", { onSubmit: handleSubmit, className: "space-y-4 text-xs" }, /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-3" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Vehicle Full Name *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      required: true,
      placeholder: "e.g. 28 FT Container",
      value: form.name,
      onChange: (e) => setForm({ ...form, name: e.target.value }),
      className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Short Code *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      required: true,
      placeholder: "e.g. 28 FT",
      value: form.short,
      onChange: (e) => setForm({ ...form, short: e.target.value }),
      className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
    }
  ))), /* @__PURE__ */ c.createElement("div", { className: "space-y-1.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800" }, /* @__PURE__ */ c.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ c.createElement("label", { className: "block text-[11px] font-bold text-amber-300" }, "Payload Range (Capacity Display) *"), /* @__PURE__ */ c.createElement("span", { className: "text-[10px] text-slate-500 font-mono" }, "e.g. 6 - 9 MT or 7 - 10 MT")), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "text",
      required: true,
      value: form.capacity || "",
      onChange: (e) => setForm({ ...form, capacity: e.target.value }),
      placeholder: "e.g. 6 - 9 MT",
      className: "w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs font-bold"
    }
  ), /* @__PURE__ */ c.createElement("div", { className: "flex flex-wrap gap-1.5 pt-1" }, ["2.5 - 3.5 MT", "3 - 4.5 MT", "4 - 5.5 MT", "6 - 8.5 MT", "7 - 9.5 MT", "7 - 10 MT", "6 - 9 MT", "7 - 9 MT", "14 - 18 MT", "18 - 25 MT"].map((preset) => /* @__PURE__ */ c.createElement(
    "button",
    {
      key: preset,
      type: "button",
      onClick: () => setForm({ ...form, capacity: preset }),
      className: `px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-colors ${form.capacity === preset ? "bg-amber-500 text-slate-950 font-black" : "bg-slate-800 text-slate-400 hover:text-white"}`
    },
    preset
  )))), /* @__PURE__ */ c.createElement("div", { className: "flex rounded-xl bg-slate-950 p-1 border border-slate-800" }, /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setRateTab("adhoc"),
      className: `flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${rateTab === "adhoc" ? "bg-amber-500 text-slate-950 font-black shadow" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u26A1 Adhoc / Spot Load Slabs")
  ), /* @__PURE__ */ c.createElement(
    "button",
    {
      type: "button",
      onClick: () => setRateTab("contract"),
      className: `flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${rateTab === "contract" ? "bg-amber-400/20 text-amber-300 font-black border border-amber-500/40 shadow" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ c.createElement("span", null, "\u{1F4DC} Contract Slabs")
  )), rateTab === "adhoc" ? /* @__PURE__ */ c.createElement("div", { className: "space-y-3 p-3 rounded-xl bg-slate-950/60 border border-amber-500/30" }, /* @__PURE__ */ c.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ c.createElement("label", { className: "block text-xs font-bold text-amber-300" }, "0 - 100 KM Adhoc Flat Base Rate (\u20B9) *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      min: "1000",
      value: form.adhoc_base_rate_under_100,
      onChange: (e) => setForm({ ...form, adhoc_base_rate_under_100: Number(e.target.value) }),
      className: "w-full h-8 px-3 rounded-lg bg-slate-900 border border-amber-500/50 text-amber-300 font-bold font-mono"
    }
  )), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "100 - 200 KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_100_200,
      onChange: (e) => setForm({ ...form, adhoc_rate_100_200: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "200 - 300 KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_200_300,
      onChange: (e) => setForm({ ...form, adhoc_rate_200_300: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "300 - 400 KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_300_400,
      onChange: (e) => setForm({ ...form, adhoc_rate_300_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "400+ KM Adhoc (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.adhoc_rate_above_400,
      onChange: (e) => setForm({ ...form, adhoc_rate_above_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold"
    }
  )))) : /* @__PURE__ */ c.createElement("div", { className: "space-y-3 p-3 rounded-xl bg-slate-950/60 border border-amber-400/30" }, /* @__PURE__ */ c.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ c.createElement("label", { className: "block text-xs font-bold text-amber-300" }, "0 - 100 KM Contract Flat Base Rate (\u20B9) *"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      min: "1000",
      value: form.contract_base_rate_under_100,
      onChange: (e) => setForm({ ...form, contract_base_rate_under_100: Number(e.target.value) }),
      className: "w-full h-8 px-3 rounded-lg bg-slate-900 border border-amber-400/50 text-amber-300 font-bold font-mono"
    }
  )), /* @__PURE__ */ c.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "100 - 200 KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_100_200,
      onChange: (e) => setForm({ ...form, contract_rate_100_200: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "200 - 300 KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_200_300,
      onChange: (e) => setForm({ ...form, contract_rate_200_300: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "300 - 400 KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_300_400,
      onChange: (e) => setForm({ ...form, contract_rate_300_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold"
    }
  )), /* @__PURE__ */ c.createElement("div", null, /* @__PURE__ */ c.createElement("label", { className: "block text-[10px] text-slate-400 font-bold mb-0.5" }, "400+ KM Contract (\u20B9/km)"), /* @__PURE__ */ c.createElement(
    "input",
    {
      type: "number",
      required: true,
      value: form.contract_rate_above_400,
      onChange: (e) => setForm({ ...form, contract_rate_above_400: Number(e.target.value) }),
      className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold"
    }
  )))), /* @__PURE__ */ c.createElement("div", { className: "flex justify-end gap-2 border-t border-slate-800 pt-3" }, /* @__PURE__ */ c.createElement("button", { type: "button", onClick: onClose, className: "px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-bold" }, "Cancel"), /* @__PURE__ */ c.createElement("button", { type: "submit", className: "px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black" }, "Add Vehicle")))));
}

function PublicCorridorRatesTab() {
  const h = c.createElement;
  const TIERS = [
    { key: "mxl_32", label: "32 FT Container (MXL)", sub: "Closed Body · 15 Ton" },
    { key: "sxl_32", label: "32 FT Container (SXL)", sub: "Closed Body · 7–9 Ton" },
    { key: "c_20_24", label: "20 / 22 / 24 FT Container", sub: "Closed Body · 6–8 Ton" },
    { key: "open_19", label: "17 / 19 FT Open Truck", sub: "Open Body · 6–7 Ton" },
    { key: "tyre_10", label: "10 Tyre Open Truck", sub: "Open Body · 16–18 Ton" },
    { key: "tyre_12", label: "12 Tyre Open Truck", sub: "Open Body · 22–25 Ton" },
  ];
  const emptyRates = () => ({ mxl_32: { price: "", range_text: "" }, sxl_32: { price: "", range_text: "" }, c_20_24: { price: "", range_text: "" }, open_19: { price: "", range_text: "" }, tyre_10: { price: "", range_text: "" }, tyre_12: { price: "", range_text: "" } });
  const [corridors, setCorridors] = c.useState([]);
  const [loading, setLoading] = c.useState(true);
  const [saving, setSaving] = c.useState(false);
  const [editingId, setEditingId] = c.useState(null);
  const [form, setForm] = c.useState({ origin: "", destination: "", distance_km: "", is_featured: true, rates: emptyRates() });

  const loadCorridors = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/quotes/public-corridor-rates?t=" + Date.now());
      const j = await r.json();
      if (j.success && Array.isArray(j.corridors)) setCorridors(j.corridors);
    } catch (_) {}
    setLoading(false);
  };
  c.useEffect(() => { loadCorridors(); }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({ origin: "", destination: "", distance_km: "", is_featured: true, rates: emptyRates() });
  };

  const handleSave = async (ev) => {
    ev.preventDefault();
    if (!form.origin.trim() || !form.destination.trim()) {
      v.error("Enter both Origin and Destination cities.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/quotes/public-corridor-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          origin: form.origin.trim(),
          destination: form.destination.trim(),
          distance_km: Number(form.distance_km) || 0,
          is_featured: form.is_featured,
          rates: form.rates,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Save failed");
      setCorridors(json.corridors || []);
      v.success(editingId ? "Corridor rates updated!" : "Corridor rate card added to /quote!");
      resetForm();
    } catch (err) {
      v.error(err.message || "Failed to save corridor rates");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    const nextRates = emptyRates();
    TIERS.forEach((t) => {
      const r = item.rates?.[t.key] || {};
      nextRates[t.key] = { price: r.price > 0 ? String(r.price) : "", range_text: r.range_text || "" };
    });
    setForm({
      origin: item.origin || "",
      destination: item.destination || "",
      distance_km: item.distance_km ? String(item.distance_km) : "",
      is_featured: item.is_featured !== false,
      rates: nextRates,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this corridor rate card from /quote?")) return;
    try {
      const r = await fetch("/api/quotes/public-corridor-rates/" + encodeURIComponent(id), { method: "DELETE" });
      const j = await r.json();
      if (j.success) {
        setCorridors(j.corridors || []);
        v.success("Corridor rate card deleted.");
        if (editingId === id) resetForm();
      }
    } catch (_) {}
  };

  return h("div", { className: "space-y-6" },
    h("form", { onSubmit: handleSave, className: "rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4" },
      h("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3" },
        h("div", null,
          h("h3", { className: "text-base font-extrabold text-white" }, editingId ? "Edit Public Corridor Rates" : "Add Manual Corridor Rate Card (Shown on /quote)"),
          h("p", { className: "text-xs text-slate-400" }, "Enter exact ₹ rates per truck. Leave any truck blank to display 'Contact Desk / Get Rates' on /quote.")
        ),
        h("div", { className: "flex items-center gap-2" },
          !editingId && h("button", {
            type: "button",
            onClick: () => setForm({ ...form, origin: "Hyderabad Local", destination: "Hyderabad Local", distance_km: "35", is_featured: true }),
            className: "px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
          }, "🏙️ + Hyderabad Local Preset"),
          editingId && h("button", { type: "button", onClick: resetForm, className: "px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer" }, "Cancel Edit")
        )
      ),
      h("div", { className: "grid grid-cols-1 sm:grid-cols-4 gap-3 items-end" },
        h("div", null,
          h("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Origin City *"),
          h("input", { type: "text", required: true, placeholder: "e.g. Hyderabad", value: form.origin, onChange: (ev) => setForm({ ...form, origin: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" })
        ),
        h("div", null,
          h("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Destination City *"),
          h("input", { type: "text", required: true, placeholder: "e.g. Hubli", value: form.destination, onChange: (ev) => setForm({ ...form, destination: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" })
        ),
        h("div", null,
          h("label", { className: "block text-[11px] font-bold text-slate-400 mb-1" }, "Distance (KM)"),
          h("input", { type: "number", min: 0, placeholder: "e.g. 535", value: form.distance_km, onChange: (ev) => setForm({ ...form, distance_km: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white" })
        ),
        h("label", { className: "flex items-center gap-2 h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer text-xs font-bold text-slate-200" },
          h("input", { type: "checkbox", checked: Boolean(form.is_featured), onChange: (ev) => setForm({ ...form, is_featured: ev.target.checked }), className: "accent-amber-500" }),
          "Featured on /quote"
        )
      ),
      h("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" },
        TIERS.map((t) => {
          const cur = form.rates[t.key] || { price: "", range_text: "" };
          return h("div", { key: t.key, className: "p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2" },
            h("div", null,
              h("div", { className: "text-xs font-bold text-white" }, t.label),
              h("div", { className: "text-[10px] text-slate-400" }, t.sub)
            ),
            h("div", { className: "grid grid-cols-2 gap-2" },
              h("input", {
                type: "number",
                min: 0,
                placeholder: "Rate ₹ (or blank)",
                value: cur.price,
                onChange: (ev) => setForm({ ...form, rates: { ...form.rates, [t.key]: { ...cur, price: ev.target.value } } }),
                className: "h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-400 font-bold"
              }),
              h("input", {
                type: "text",
                placeholder: "Range e.g. 27k-30k",
                value: cur.range_text,
                onChange: (ev) => setForm({ ...form, rates: { ...form.rates, [t.key]: { ...cur, range_text: ev.target.value } } }),
                className: "h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300"
              })
            )
          );
        })
      ),
      h("div", { className: "flex justify-end" },
        h("button", { type: "submit", disabled: saving, className: "px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer" }, saving ? "Saving..." : editingId ? "Update Corridor Rates" : "+ Save Corridor Rate Card")
      )
    ),

    h("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" },
      loading && h("div", { className: "text-xs text-slate-400 col-span-full py-6 text-center" }, "Loading corridor rate cards..."),
      !loading && corridors.length === 0 && h("div", { className: "text-xs text-slate-400 col-span-full py-8 text-center border border-dashed border-slate-800 rounded-2xl" }, "No manual corridor rate cards added yet. Add your first lane above (e.g. Hyderabad → Hubli)."),
      corridors.map((cItem) =>
        h("div", { key: cItem.id, className: "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3" },
          h("div", { className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-2" },
            h("div", null,
              h("div", { className: "text-sm font-extrabold text-white" }, `${cItem.origin} → ${cItem.destination}`),
              h("div", { className: "text-[11px] text-slate-400" }, `${cItem.distance_km || 0} km${cItem.is_featured ? " · ★ Featured" : ""}`)
            ),
            h("div", { className: "flex gap-1.5" },
              h("button", { type: "button", onClick: () => handleEdit(cItem), className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer" }, "Edit"),
              h("button", { type: "button", onClick: () => handleDelete(cItem.id), className: "px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs font-bold text-rose-400 cursor-pointer" }, "Del")
            )
          ),
          h("div", { className: "space-y-1.5 text-xs" },
            TIERS.map((t) => {
              const r = cItem.rates?.[t.key];
              return h("div", { key: t.key, className: "flex items-center justify-between" },
                h("span", { className: "text-slate-400 truncate pr-2" }, t.label),
                r && r.price > 0
                  ? h("span", { className: "font-mono font-bold text-emerald-400 shrink-0" }, `₹${Number(r.price).toLocaleString("en-IN")}`)
                  : h("span", { className: "text-[10px] text-amber-400 font-semibold shrink-0" }, "Contact Desk")
              );
            })
          )
        )
      )
    )
  );
}

export{Gt as default,RateSlabsManagerTab as PricingEngine};
