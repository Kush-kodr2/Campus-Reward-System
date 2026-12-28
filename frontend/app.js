const $=s=>document.querySelector(s);
const abi=["name() view returns(string)","symbol() view returns(string)","decimals() view returns(uint8)",
 "totalSupply() view returns(uint256)","balanceOf(address) view returns(uint256)",
 "allowance(address,address) view returns(uint256)","transfer(address,uint256) returns(bool)",
 "approve(address,uint256) returns(bool)","transferFrom(address,address,uint256) returns(bool)"].map(x=>"function "+x);
let session,epoch=0,busy=false,ethers;
const wallet=window.ethereum;
const message=(text,error=false)=>{
  $("#status").textContent=text;
  $("#status").className=error?"error":"";
};
function failure(e){
  const detail=String(e.reason||e.shortMessage||e.message);
  message(e.code===4001||e.code==="ACTION_REJECTED"?"Wallet request declined.":
    /InsufficientBalance/.test(detail)?"Insufficient CRS balance.":
    /InsufficientAllowance/.test(detail)?"Insufficient allowance.":
    e.code==="INSUFFICIENT_FUNDS"?"Insufficient test ETH for gas.":
    e.code?"Wallet or network request failed. Check the transaction before retrying.":detail,true);
}
function reset(){
  epoch++;session=null;
  $("#balance").textContent=$("#supply").textContent="—";
  $("#account").textContent="Connect a wallet to view your tokens";
  $("#token").textContent="Awaiting connection";
  $("#net").textContent="Wallet offline";
  $("#connect").hidden=false;$("#disconnect").hidden=true;
  render(0);historyRows();message("Wallet disconnected.");
}
const fmt=n=>ethers.formatUnits(n,18).replace(/\.0$/,"");
async function connect(prompt=true){
  reset();
  const attempt=epoch;
  try{
    if(!wallet)throw Error("Install or enable MetaMask to connect.");
    const accounts=await wallet.request({method:prompt?"eth_requestAccounts":"eth_accounts"});
    if(!accounts.length)return;
    ({ethers}=await import("ethers"));
    const provider=new ethers.BrowserProvider(wallet);
    const id=Number((await provider.getNetwork()).chainId);
    const local=id===31337&&["localhost","127.0.0.1"].includes(location.hostname);
    if(!local&&id!==11155111)throw Error("Switch to Sepolia and reconnect.");
    const config=(await import("./networks.json")).default[id];
    if(!config||await provider.getCode(config.address)==="0x")throw Error("No CRS deployment configured on this network.");
    const signer=await provider.getSigner(accounts[0]);
    const me=await signer.getAddress();
    const t=new ethers.Contract(config.address,abi,signer);
    const [name,symbol,d,supply,balance]=await Promise.all([t.name(),t.symbol(),t.decimals(),t.totalSupply(),t.balanceOf(me)]);
    if(attempt!==epoch)return;
    if(d!==18n||symbol!=="CRS"||name!=="Campus Reward System")throw Error("Unexpected token.");
    session={t,me,id,config,key:"crs:"+id+":"+config.address};
    $("#balance").textContent=fmt(balance);$("#account").textContent=me;
    $("#supply").textContent=fmt(supply)+" "+symbol;$("#token").textContent=name+" · "+d+" decimals";
    $("#net").textContent=local?"Hardhat local":"Sepolia";
    $("#connect").hidden=true;$("#disconnect").hidden=false;
    historyRows();message("Connected · Contract "+config.address);
  }catch(e){if(attempt===epoch)failure(e)}
}
$("#connect").onclick=()=>connect();
$("#disconnect").onclick=reset;
for(const event of ["accountsChanged","chainChanged"])wallet?.on?.(event,()=>{if(session)connect(false);else epoch++});
const rewards={"Volunteering":10,"Academic participation":20,"Mentoring":15};
const panels=[
 [["Transfer CRS","Receiver","Amount"],["Check wallet balance","Wallet"]],
 [["Approve CRS","Spender","Amount"],["Check allowance","Owner","Spender"]],
 [["Transfer from","Owner","Recipient","Amount"],["Revoke allowance","Spender"]],
 [["Campus Achievement Rewards","Student","Category","Amount"]]
];
const tabs=["Transfers","Allowances","Delegated access","Rewards"];
function render(i){
  $("nav").replaceChildren();
  tabs.forEach((name,j)=>{
    const b=document.createElement("button");b.textContent=name;b.className=i===j?"active":"";
    b.onclick=()=>{if(!busy){render(j);message("Review addresses and amounts before signing.")}};
    $("nav").append(b);
  });
  $("#tools").replaceChildren();
  for(const [title,...fields] of panels[i]){
    const card=document.createElement("article");
    card.innerHTML='<small>'+["PAYMENTS","PERMISSIONS","DELEGATION","COORDINATOR"][i]+'</small><h2>'+title+'</h2><form></form>';
    const form=card.querySelector("form");
    for(const f of fields){
      const label=document.createElement("label");
      label.textContent=f==="Amount"?"Amount (CRS)":f==="Category"?"Achievement category":f+" address";
      const input=document.createElement(f==="Category"?"select":"input");
      input.name=f;input.required=true;
      if(f==="Category")for(const name in rewards)input.add(new Option(name,name));
      else input.placeholder=f==="Amount"?"0.00":"0x…";
      label.append(input);form.append(label);
    }
    const submit=document.createElement("button"),out=document.createElement("output");
    submit.textContent=i===3?"Preview reward":title;
    form.append(out,submit);
    let preview="";
    if(i===3){
      const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary";cancel.textContent="Cancel";
      const clear=()=>{preview="";out.textContent="";submit.textContent="Preview reward"};
      form.oninput=clear;
      const preset=()=>form.elements.Amount.value=rewards[form.elements.Category.value];
      form.elements.Category.onchange=preset;preset();
      cancel.onclick=()=>{if(!busy){form.reset();preset();clear();message("Cancelled. No transaction sent.")}};
      form.append(cancel);
    }
    form.onsubmit=async event=>{
      event.preventDefault();if(busy)return;
      const s=session;
      const v=Object.fromEntries(new FormData(form));
      try{
        for(const k of fields){
          v[k]=v[k].trim();
          if(k==="Category")continue;
          if(k==="Amount"){
            if(!/^\d+(\.\d{1,18})?$/.test(v[k])||!/[1-9]/.test(v[k]))throw Error("Enter a positive amount with up to 18 decimals.");
          }else if(!/^0x[\da-f]{40}$/i.test(v[k])||/^0x0{40}$/i.test(v[k])||(ethers&&!ethers.isAddress(v[k])))throw Error("Enter a valid nonzero "+k.toLowerCase()+" address.");
        }
        if(i===3&&preview!==JSON.stringify(v)){
          preview=JSON.stringify(v);out.textContent=v.Category+" · "+v.Amount+" CRS → "+v.Student;
          submit.textContent="Confirm reward";message("Preview only. No tokens sent.");return;
        }
        if(!s)throw Error("Connect MetaMask first.");
        if(i===3&&s.me.toLowerCase()!==s.config.coordinator.toLowerCase())throw Error("Connect the deployment wallet to issue rewards.");
        busy=true;submit.disabled=true;out.textContent="";
        await execute(s,v,title,out);
        if(i===3){preview="";submit.textContent="Preview reward"}
      }catch(e){if(s===session)failure(e)}
      finally{busy=false;submit.disabled=false}
    };
    $("#tools").append(card);
  }
  if(i===3)$("#tools").insertAdjacentHTML("beforeend",'<article><small>REWARD GUIDE</small><h2>Suggested amounts</h2><ul>'+Object.entries(rewards).map(([k,n])=>'<li>'+k+' · <b>'+n+' CRS</b></li>').join("")+'</ul><p>Only the deployment wallet can confirm here. The category stays in this browser session. The blockchain records a token transfer.</p></article>');
}
async function execute(s,v,title,out){
  const {t,me}=s;
  const from=v.Owner||me,to=v.Student||v.Receiver||v.Recipient||v.Spender;
  const n=ethers.parseUnits(v.Amount||"0",18);
  if(n>=ethers.MaxUint256)throw Error("Use a smaller, finite amount.");
  if(v.Wallet||v.Owner&&v.Spender){
    const value=v.Wallet?await t.balanceOf(v.Wallet):await t.allowance(from,to);
    out.textContent=fmt(value)+" CRS";if(session===s)message("Lookup complete.");return;
  }
  if(!v.Spender&&await t.balanceOf(from)<n)throw Error("Insufficient CRS balance.");
  if(v.Owner&&await t.allowance(from,me)<n)throw Error("Insufficient allowance.");
  if(session!==s)return;
  message("Review the request in MetaMask.");
  const tx=await (v.Spender?t.approve(to,n):v.Owner?t.transferFrom(from,to,n):t.transfer(to,n));
  const row=[title,from,to,fmt(n),v.Category||"—",tx.hash,"Pending"];
  const save=()=>{
    try{
      const old=JSON.parse(sessionStorage.getItem(s.key)||"[]");
      sessionStorage.setItem(s.key,JSON.stringify([row,...old.filter(x=>x[5]!==tx.hash)].slice(0,50)));
    }catch{}
    if(session===s)historyRows();
  };
  save();if(session===s)message("Submitted · "+tx.hash);
  try{await tx.wait();row[6]="Confirmed"}
  catch(e){row[6]=e.receipt?.status===0?"Failed":"Check receipt";throw e}
  finally{save()}
  if(session!==s)return;
  message("Confirmed · "+tx.hash);
  const [balance,result,owner]=await Promise.all([t.balanceOf(me),v.Spender?t.allowance(me,to):t.balanceOf(to),t.balanceOf(from)]);
  if(session!==s)return;
  $("#balance").textContent=fmt(balance);
  out.textContent=(v.Spender?"Allowance: ":"Sender: "+fmt(owner)+" CRS · Recipient: ")+fmt(result)+" CRS";
}
function historyRows(){
  const body=$("tbody");body.replaceChildren();
  let rows=[];
  try{if(session)rows=JSON.parse(sessionStorage.getItem(session.key)||"[]")}catch{}
  $("#empty").hidden=!!rows.length;
  for(const row of rows){
    const tr=body.insertRow();
    row.forEach((value,i)=>{
      const cell=tr.insertCell();
      const el=i===5&&session.id===11155111?document.createElement("a"):document.createElement("span");
      if(el.tagName==="A"){el.href="https://sepolia.etherscan.io/tx/"+value;el.target="_blank";el.rel="noopener"}
      el.title=value;el.textContent=[1,2,5].includes(i)?value.slice(0,7)+"…"+value.slice(-5):value;
      cell.append(el);
    });
  }
}
render(0);
import("./mobile.js").then(m=>m.setup()).catch(()=>message("Setup unavailable.",true));

