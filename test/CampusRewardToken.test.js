const {expect}=require("chai");
const {ethers}=require("hardhat");
describe("CampusRewardToken",function(){
  let token,a,b,c;
  const units=n=>ethers.parseUnits(String(n),18);
  const supply=units(1000000);
  beforeEach(async()=>{
    [a,b,c]=await ethers.getSigners();
    token=await ethers.deployContract("CampusRewardToken");
    await token.waitForDeployment();
  });
  async function rejects(call,name){
    try {await (await call).wait()} catch(error){
      expect(error.message).to.include(name);
      return;
    }
    expect.fail("Expected "+name);
  }
  it("sets name",async()=>expect(await token.name()).to.equal("Campus Reward System"));
  it("sets symbol",async()=>expect(await token.symbol()).to.equal("CRS"));
  it("uses 18 decimals",async()=>expect(await token.decimals()).to.equal(18n));
  it("fixes supply",async()=>expect(await token.totalSupply()).to.equal(supply));
  it("funds deployer",async()=>expect(await token.balanceOf(a.address)).to.equal(supply));
  it("moves 100 CRS",async()=>{
    await (await token.transfer(b.address,units(100))).wait();
    expect(await token.balanceOf(a.address)).to.equal(units(999900));
    expect(await token.balanceOf(b.address)).to.equal(units(100));
  });
  it("rejects overdraft",async()=>{
    await rejects(token.transfer(b.address,supply+1n),"ERC20InsufficientBalance");
    expect(await token.balanceOf(a.address)).to.equal(supply);
  });
  const approve=async(n=50)=> (await token.approve(b.address,units(n))).wait();
  const remaining=()=>token.allowance(a.address,b.address);
  const spend=n=>token.connect(b).transferFrom(a.address,c.address,units(n));
  it("approves 50",async()=>{await approve();expect(await remaining()).to.equal(units(50))});
  it("spends 30 of 50",async()=>{
    await approve();await (await spend(30)).wait();
    expect(await remaining()).to.equal(units(20));
    expect(await token.balanceOf(c.address)).to.equal(units(30));
    expect(await token.balanceOf(a.address)).to.equal(units(999970));
  });
  it("preserves state when 21 exceeds remaining 20",async()=>{
    await (await token.transfer(b.address,units(100))).wait();
    await approve();await (await spend(30)).wait();
    await rejects(spend(21),"ERC20InsufficientAllowance");
    expect(await remaining()).to.equal(units(20));
    expect(await token.balanceOf(a.address)).to.equal(units(999870));
    expect(await token.balanceOf(b.address)).to.equal(units(100));
    expect(await token.balanceOf(c.address)).to.equal(units(30));
  });
  it("revokes permission",async()=>{
    await approve();await approve(0);
    expect(await remaining()).to.equal(0n);
    await rejects(spend(1),"ERC20InsufficientAllowance");
  });
});