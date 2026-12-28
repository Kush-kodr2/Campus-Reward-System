const {ethers,network}=require("hardhat");
const fs=require("node:fs");
async function main(){
  const id=Number((await ethers.provider.getNetwork()).chainId);
  if(({localhost:31337,sepolia:11155111})[network.name]!==id) throw Error("Unexpected network");
  const token=await ethers.deployContract("CampusRewardToken");
  const tx=token.deploymentTransaction();
  console.log("Submitted",tx.hash);
  const receipt=await tx.wait();
  if(receipt.status!==1) throw Error("Deployment failed");
  const info={address:await token.getAddress(),coordinator:tx.from,hash:tx.hash,
    block:receipt.blockNumber,name:await token.name(),symbol:await token.symbol(),
    supply:ethers.formatUnits(await token.totalSupply(),await token.decimals())};
  console.log(info);
  if(id===11155111) console.log("https://sepolia.etherscan.io/tx/"+tx.hash);
  const file="frontend/networks.json";
  const data=JSON.parse(fs.readFileSync(file,"utf8"));
  data[id]=info;
  fs.writeFileSync(file,JSON.stringify(data,null,2));
}
main().catch(()=>{console.error("Deployment incomplete. Check network, test ETH and any submitted hash before retrying.");process.exitCode=1});