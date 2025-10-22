import { ethers } from "ethers";
import { execSync } from "child_process";
import { LocalDefenderSimulator } from "./LocalDefenderTest.mjs";

// 配置
const ANVIL_RPC = "http://localhost:8545";
const BANK_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // 部署后的地址

async function startAnvil() {
  console.log("Starting Anvil...");
  try {
    // 启动 Anvil 并获取私钥
    const anvilOutput = execSync("anvil --host 0.0.0.0 --port 8545", { 
      encoding: 'utf8',
      timeout: 5000 
    });
    
    // 从输出中提取私钥
    const privateKeyMatch = anvilOutput.match(/Private Keys:\s*\n\s*\(0\)\s*0x([a-fA-F0-9]{64})/);
    if (privateKeyMatch) {
      return `0x${privateKeyMatch[1]}`;
    }
  } catch (error) {
    console.log("Anvil might already be running or failed to start");
  }
  
  // 如果无法启动，使用默认私钥
  return "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
}

async function deployBank() {
  console.log("Deploying Bank contract to Anvil...");
  
  try {
    // 使用 forge 部署合约
    const deployOutput = execSync(
      `forge script script/DeployBank.s.sol --rpc-url ${ANVIL_RPC} --broadcast --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`,
      { encoding: 'utf8' }
    );
    
    // 从输出中提取合约地址
    const addressMatch = deployOutput.match(/Bank deployed at: (0x[a-fA-F0-9]{40})/);
    if (addressMatch) {
      return addressMatch[1];
    }
  } catch (error) {
    console.error("Failed to deploy contract:", error.message);
  }
  
  return BANK_ADDRESS; // 使用默认地址
}

async function simulateDeposits(bankAddress, privateKey) {
  console.log("Simulating deposits...");
  
  const provider = new ethers.JsonRpcProvider(ANVIL_RPC);
  const wallet = new ethers.Wallet(privateKey, provider);
  
  const bank = new ethers.Contract(bankAddress, [
    "function deposit() external payable",
    "function getBalance() external view returns (uint256)",
    "function threshold() external view returns (uint256)"
  ], wallet);
  
  // 检查当前状态
  const [balance, threshold] = await Promise.all([
    bank.getBalance(),
    bank.threshold()
  ]);
  
  console.log(`Current balance: ${ethers.formatEther(balance)} ETH`);
  console.log(`Threshold: ${ethers.formatEther(threshold)} ETH`);
  
  if (balance < threshold) {
    console.log("Making deposit to trigger automation...");
    
    // 存款到阈值以上
    const depositAmount = ethers.parseEther("1.5"); // 1.5 ETH
    const tx = await bank.deposit({ value: depositAmount });
    await tx.wait();
    
    console.log(`Deposited ${ethers.formatEther(depositAmount)} ETH`);
    console.log(`New balance: ${ethers.formatEther(await bank.getBalance())} ETH`);
  } else {
    console.log("Balance already above threshold");
  }
}

async function main() {
  console.log("=== Local Anvil + Defender Simulation ===\n");
  
  try {
    // 1. 启动 Anvil
    const privateKey = await startAnvil();
    console.log(`Using private key: ${privateKey.substring(0, 10)}...`);
    
    // 等待 Anvil 启动
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // 2. 部署 Bank 合约
    const bankAddress = await deployBank();
    console.log(`Bank deployed at: ${bankAddress}\n`);
    
    // 3. 设置环境变量
    process.env.RPC_URL = ANVIL_RPC;
    process.env.PRIVATE_KEY = privateKey;
    process.env.BANK_ADDRESS = bankAddress;
    
    // 4. 模拟存款
    await simulateDeposits(bankAddress, privateKey);
    
    // 5. 启动本地 Defender 模拟器
    console.log("\n=== Starting Local Defender Simulator ===");
    const simulator = new LocalDefenderSimulator(ANVIL_RPC, privateKey, bankAddress);
    
    // 显示当前状态
    const status = await simulator.getContractStatus();
    console.log("Contract Status:", JSON.stringify(status, null, 2));
    
    // 手动触发一次 Action
    console.log("\n=== Manual Trigger Test ===");
    await simulator.triggerAction();
    
    // 开始监控
    console.log("\n=== Starting Event Monitoring ===");
    await simulator.startMonitoring();
    
    // 在另一个终端中运行以下命令来测试：
    console.log("\n=== Test Commands ===");
    console.log("To test the automation, run in another terminal:");
    console.log(`forge script script/SimulateDeposit.s.sol --rpc-url ${ANVIL_RPC} --broadcast --private-key ${privateKey}`);
    console.log("\nOr use the following JavaScript:");
    console.log(`
const { ethers } = require("ethers");
const provider = new ethers.JsonRpcProvider("${ANVIL_RPC}");
const wallet = new ethers.Wallet("${privateKey}", provider);
const bank = new ethers.Contract("${bankAddress}", [
  "function deposit() external payable"
], wallet);

async function test() {
  const tx = await bank.deposit({ value: ethers.parseEther("0.5") });
  await tx.wait();
  console.log("Deposit completed!");
}
test();
    `);
    
  } catch (error) {
    console.error("Error:", error);
  }
}

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  process.exit(0);
});

if (require.main === module) {
  main().catch(console.error);
}
