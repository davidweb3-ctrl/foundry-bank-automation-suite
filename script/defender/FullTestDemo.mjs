import { ethers } from "ethers";

// 配置
const ANVIL_RPC = "http://localhost:8545";
const OWNER_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const USER_PRIVATE_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";
const BANK_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function deposit() external payable",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "event Deposit(address indexed depositor, uint256 amount, uint256 newBalance)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

async function main() {
  console.log("🚀 === 完整 Defender Action 测试演示 ===\n");
  
  // 连接到 Anvil
  const provider = new ethers.JsonRpcProvider(ANVIL_RPC);
  const ownerWallet = new ethers.Wallet(OWNER_PRIVATE_KEY, provider);
  const userWallet = new ethers.Wallet(USER_PRIVATE_KEY, provider);
  
  console.log("📡 连接到 Anvil 网络");
  console.log(`👤 Owner: ${ownerWallet.address}`);
  console.log(`👤 User: ${userWallet.address}`);
  console.log(`🏦 Bank: ${BANK_ADDRESS}\n`);
  
  const bank = new ethers.Contract(BANK_ADDRESS, BANK_ABI, ownerWallet);
  
  try {
    // 1. 检查初始状态
    console.log("📊 === 步骤 1: 检查初始状态 ===");
    const [balance, threshold, stats] = await Promise.all([
      bank.getBalance(),
      bank.threshold(),
      bank.getStats()
    ]);
    
    console.log(`💰 当前余额: ${ethers.formatEther(balance)} ETH`);
    console.log(`🎯 阈值: ${ethers.formatEther(threshold)} ETH`);
    console.log(`📈 总存款: ${ethers.formatEther(stats.totalDeposits)} ETH`);
    console.log(`💸 总转移: ${ethers.formatEther(stats.totalTransfers)} ETH`);
    console.log(`✅ 应该触发: ${balance >= threshold ? "是" : "否"}\n`);
    
    // 2. 模拟 Defender Action 检查
    console.log("🤖 === 步骤 2: 模拟 Defender Action 检查 ===");
    if (balance >= threshold) {
      console.log("✅ 余额超过阈值，执行自动转移...");
      
      const tx = await bank.autoTransfer();
      console.log(`📤 交易发送: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ 交易确认: 区块 ${receipt.blockNumber}`);
      console.log(`⛽ Gas 使用: ${receipt.gasUsed.toString()}`);
      
      // 检查转移后的状态
      const newBalance = await bank.getBalance();
      console.log(`💰 新余额: ${ethers.formatEther(newBalance)} ETH`);
      
    } else {
      console.log("❌ 余额低于阈值，无需执行自动转移");
    }
    
    // 3. 模拟用户存款
    console.log("\n💳 === 步骤 3: 模拟用户存款 ===");
    const depositAmount = ethers.parseEther("1.5");
    console.log(`💸 存款金额: ${ethers.formatEther(depositAmount)} ETH`);
    
    const userBank = new ethers.Contract(BANK_ADDRESS, BANK_ABI, userWallet);
    const depositTx = await userBank.deposit({ value: depositAmount });
    console.log(`📤 存款交易: ${depositTx.hash}`);
    
    await depositTx.wait();
    console.log("✅ 存款完成");
    
    // 4. 检查存款后的状态
    console.log("\n📊 === 步骤 4: 检查存款后状态 ===");
    const newBalance = await bank.getBalance();
    const newStats = await bank.getStats();
    
    console.log(`💰 新余额: ${ethers.formatEther(newBalance)} ETH`);
    console.log(`📈 总存款: ${ethers.formatEther(newStats.totalDeposits)} ETH`);
    console.log(`✅ 应该触发: ${newBalance >= threshold ? "是" : "否"}`);
    
    // 5. 如果余额超过阈值，执行自动转移
    if (newBalance >= threshold) {
      console.log("\n🤖 === 步骤 5: 执行自动转移 ===");
      console.log("✅ 余额超过阈值，执行自动转移...");
      
      const autoTx = await bank.autoTransfer();
      console.log(`📤 自动转移交易: ${autoTx.hash}`);
      
      const autoReceipt = await autoTx.wait();
      console.log(`✅ 自动转移确认: 区块 ${autoReceipt.blockNumber}`);
      
      // 最终状态
      const finalBalance = await bank.getBalance();
      const finalStats = await bank.getStats();
      
      console.log(`💰 最终余额: ${ethers.formatEther(finalBalance)} ETH`);
      console.log(`💸 总转移: ${ethers.formatEther(finalStats.totalTransfers)} ETH`);
    }
    
    // 6. 设置事件监听
    console.log("\n👂 === 步骤 6: 设置事件监听 ===");
    console.log("🎧 开始监听 Bank 合约事件...");
    
    bank.on("Deposit", (depositor, amount, newBalance) => {
      console.log("\n🔔 存款事件检测到:");
      console.log(`   👤 存款人: ${depositor}`);
      console.log(`   💰 金额: ${ethers.formatEther(amount)} ETH`);
      console.log(`   💰 新余额: ${ethers.formatEther(newBalance)} ETH`);
    });
    
    bank.on("AutoTransfer", (to, amount, remainingBalance) => {
      console.log("\n🔄 自动转移事件检测到:");
      console.log(`   👤 接收人: ${to}`);
      console.log(`   💰 转移金额: ${ethers.formatEther(amount)} ETH`);
      console.log(`   💰 剩余余额: ${ethers.formatEther(remainingBalance)} ETH`);
    });
    
    console.log("✅ 事件监听已启动");
    console.log("💡 提示: 在另一个终端运行以下命令来测试事件监听:");
    console.log(`   forge script script/SimulateDeposit.s.sol --rpc-url ${ANVIL_RPC} --broadcast --private-key ${USER_PRIVATE_KEY}`);
    console.log("\n按 Ctrl+C 停止监听...");
    
    // 保持运行
    process.on('SIGINT', () => {
      console.log('\n👋 停止监听...');
      bank.removeAllListeners();
      process.exit(0);
    });
    
    await new Promise(() => {});
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
    
    if (error.message.includes("could not detect network")) {
      console.log("\n💡 确保 Anvil 正在运行:");
      console.log("   anvil --host 0.0.0.0 --port 8545");
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
