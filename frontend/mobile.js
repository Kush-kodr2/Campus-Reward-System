// Only the unconfigured deployment page exposes this tool.
export async function setup(){
  if(location.hash!=="#deploy")return;
  const config=(await import("./networks.json")).default;
  if(config[11155111])return;
  const box=document.createElement("article");
  document.querySelector("main").prepend(box);
  box.innerHTML='<h2>Deploy CRS on Sepolia</h2><p>One new contract per confirmation. The signing wallet receives 1,000,000 CRS. Review the test ETH gas fee in MetaMask. Save the transaction hash before leaving.</p><button>Review wallet</button><p role="status"></p><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
  const btn=box.querySelector("button"),status=box.querySelector('[role="status"]'),result=box.querySelector("pre");
  let reviewed;
  btn.onclick=async()=>{
    btn.disabled=true;
    let sent=false;
    try{
      if(!window.ethereum)throw Error("Open this link inside MetaMask.");
      const {ethers}=await import("ethers");
      const provider=new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts",[]);
      const signer=await provider.getSigner();
      const coordinator=await signer.getAddress();
      if((await provider.getNetwork()).chainId!==11155111n)throw Error("Select Sepolia first.");
      if(reviewed!==coordinator){
        reviewed=coordinator;status.textContent="Coordinator on Sepolia: "+coordinator;
        btn.textContent="Request deployment in MetaMask";return;
      }
      const {abi,bytecode}=await (await fetch("/token.json")).json();
      const token=await new ethers.ContractFactory(abi,bytecode,signer).deploy();
      sent=true;
      const tx=token.deploymentTransaction();
      status.textContent="Submitted · https://sepolia.etherscan.io/tx/"+tx.hash;
      const receipt=await tx.wait();
      result.textContent=JSON.stringify({"11155111":{address:receipt.contractAddress,coordinator:tx.from,hash:tx.hash,block:receipt.blockNumber}},null,2);
      status.textContent="Confirmed. Save this public JSON as frontend/networks.json and redeploy the site.";
    }catch(e){status.textContent+=(sent?" Check the submitted transaction on Etherscan.":" "+(e.shortMessage||e.message))}
    finally{btn.disabled=sent}
  };
}