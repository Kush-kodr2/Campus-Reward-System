# Campus Reward System | Mentally Distributed

A fixed-supply ERC-20 and Vite dashboard for Sepolia. No live deployment is bundled. Student records stay out of the source repository.

## 1. Install and verify (PowerShell, Node 22, from repository root)

    npm.cmd install
    npm.cmd run compile
    npm.cmd test
    npm.cmd run build

Stop if any check fails. Save the full test output with the commit ID. Commit package-lock.json after installation. The GitHub Actions workflow repeats these checks on push. solc-js 0.8.20 is installed from npm. No credentials are required for tests.

## 2. Local rehearsal

Run npm.cmd run node in one terminal. In another run npm.cmd run deploy:local then npm.cmd run dev. Keep the first terminal open. Use http://localhost:5173 with a separate local-only browser profile on chain 31337, RPC http://127.0.0.1:8545. The first Hardhat account is coordinator. Never use local development accounts on public networks or capture node startup secrets. Resetting the node erases state. Restart Vite after changes to networks.json.

## 3. GitHub and Vercel

Create an empty Campus-Reward-System repository. If extracted from ZIP, run git init -b main, git add ., git status and git commit -m "Build campus rewards" after checking staged files. Set git remote add origin https://github.com/YOUR-USERNAME/Campus-Reward-System.git then git push -u origin main. Keep .env, credentials, personal records and private screenshots out of Git. Confirm Actions is green.

Import that repo into Vercel. Grant access to this repository from the GitHub account even if your Vercel email differs. Use project root (package.json lives here), Node 22, npm install, npm run build and frontend/dist. vercel.json supplies build and output. No private environment variables on Vercel. The first build provides a deployment tool. It is not the final connected site.

## 4. Choose ONE Sepolia route after tests pass

Phone route: open your own Vercel URL ending in /#deploy inside MetaMask's browser on Sepolia. Verify origin and wallet. Tap Review wallet and check the coordinator. Request deployment once and review contract creation and test gas on the phone. Save the hash. If interrupted, find the receipt before retrying. Copy the entire confirmed JSON into frontend/networks.json, replacing {}. Commit and push this public file. The new build hides the setup panel. Open the plain Vercel URL in MetaMask and connect. Verify 1,000,000 CRS and the contract address against the receipt.

Optional Hardhat route: use a dedicated test-only signer. Copy .env.example to .env locally and fill both values privately. Never send these values to anyone. Run npm.cmd run deploy:sepolia. It writes public metadata automatically. Commit only frontend/networks.json for the deployment and push. Never deploy twice for one submission.

## 5. Acceptance sequence

Use three distinct test wallets A (coordinator), B (spender), C (student). Both A and B need test ETH for gas. Start from a fresh deployment. Expected values only:

|Action|A|B|C|A grants B|
|---|---:|---:|---:|---:|
|A sends B 100|999900|100|0|0|
|A approves B 50|999900|100|0|50|
|B transfers 30 from A to C|999870|100|30|20|
|B requests 21 more, blocked|999870|100|30|20|
|A revokes B|999870|100|30|0|
|A rewards C 10 for volunteering|999860|100|40|0|
|Preview mentoring and cancel|999860|100|40|0|

Approval replaces the previous value. Revoke, wait and recheck before granting a new nonzero limit. A blocked preflight has no hash. Screenshot balances, allowance, account/network, confirmation and the explorer receipt for each successful write. Transaction sender for delegated spend is B while the token owner is A. The session table holds up to 50 submissions per network/contract in that tab. A reload during mining can leave a stale pending status. Verify receipts independently. Disconnect resets UI only. Activity labels stay local. The contract cannot verify achievements or enforce a coordinator role for ordinary transfers.

## Layout

contracts contains Solidity. test contains eleven Chai cases. scripts contains deployment and artifact export. frontend contains the dashboard and phone deployment panel. Never edit generated token.json. The browser loads the token ABI and bytecode from the same compilation used by the tests.