const fs=require("node:fs");
const {abi,bytecode}=require("../artifacts/contracts/CampusRewardToken.sol/CampusRewardToken.json");
fs.mkdirSync("frontend/public",{recursive:true});
fs.writeFileSync("frontend/public/token.json",JSON.stringify({abi,bytecode}));