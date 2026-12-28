require("@nomicfoundation/hardhat-ethers");
require("dotenv").config();
const {subtask} = require("hardhat/config");
const {TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD} = require("hardhat/builtin-tasks/task-names");
subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD).setAction(async ({solcVersion}, _, next) => {
  if(solcVersion !== "0.8.20") return next();
  return {compilerPath:require.resolve("solc/soljson.js"),isSolcJs:true,
    version:solcVersion,longVersion:require("solc").version()};
});
const {SEPOLIA_RPC_URL,PRIVATE_KEY}=process.env;
module.exports={solidity:"0.8.20",networks:{
  hardhat:{chainId:31337}, localhost:{url:"http://127.0.0.1:8545",chainId:31337},
  ...(SEPOLIA_RPC_URL && PRIVATE_KEY ? {sepolia:{
    url:SEPOLIA_RPC_URL,chainId:11155111,accounts:[PRIVATE_KEY]}}:{})
}};