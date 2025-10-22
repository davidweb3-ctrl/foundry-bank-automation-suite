import { ethers } from "ethers";

// 配置
const SEPOLIA_RPC = "https://eth-sepolia.g.alchemy.com/v2/3HstPZZtpAqbA85FoT6Kq";
const PRIVATE_KEY = "542feae82a871b4b68edceaca3db10fb6eb00d8e4254aab557ae805813828d9b";
const BANK_ADDRESS = "0xe800876188444972B93662F723A660c19ae9ACcD";

// Gelato Ops contract addresses (Sepolia)
const GELATO_OPS = "0xB3f5503f93d5Ef84b0693a2569954e0285EB0BAb";
const GELATO_OPS_PROXY_FACTORY = "0x56a076550B3b3128fB8C7506aFc1C97d2d77C463";

// Bank contract ABI
const BANK_ABI = [
  "function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory)",
  "function performUpkeep(bytes calldata) external",
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)"
];

async function createGelatoTask() {
  try {
    console.log("🔗 创建 Gelato 自动化任务...");
    
    // Setup provider and wallet
    const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    
    console.log("👤 钱包地址:", wallet.address);
    console.log("🏦 Bank 合约:", BANK_ADDRESS);
    
    // Connect to Bank contract
    const bankContract = new ethers.Contract(BANK_ADDRESS, BANK_ABI, wallet);
    
    // Check current state
    const [balance, threshold] = await Promise.all([
      bankContract.getBalance(),
      bankContract.threshold()
    ]);
    
    console.log("💰 当前余额:", ethers.formatEther(balance), "ETH");
    console.log("🎯 阈值:", ethers.formatEther(threshold), "ETH");
    console.log("✅ 应该触发:", balance >= threshold ? "是" : "否");
    
    // Create the automation task using Gelato Web UI
    console.log("\n🌐 === 使用 Gelato Web UI 创建任务 ===");
    console.log("1. 访问: https://ops.gelato.network/");
    console.log("2. 连接钱包");
    console.log("3. 点击 'Create Task'");
    console.log("4. 填写以下参数:");
    console.log("   - Exec Address:", BANK_ADDRESS);
    console.log("   - Exec Selector: 0x3c4b2f7e (performUpkeep)");
    console.log("   - Resolver Address:", BANK_ADDRESS);
    console.log("   - Resolver Data: 0x (empty)");
    console.log("   - Fee Token: ETH");
    console.log("5. 提交任务");
    
    // Test the task manually
    console.log("\n🧪 === 手动测试自动化 ===");
    if (balance >= threshold) {
      console.log("✅ 余额超过阈值，执行自动转移...");
      
      const tx = await bankContract.autoTransfer();
      console.log("📤 交易发送:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ 交易确认: 区块", receipt.blockNumber);
      
      const newBalance = await bankContract.getBalance();
      console.log("💰 新余额:", ethers.formatEther(newBalance), "ETH");
    } else {
      console.log("❌ 余额低于阈值，无需执行自动转移");
      console.log("💡 提示: 先存款使余额超过阈值");
    }
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
  }
}

// 创建任务配置
function createTaskConfig() {
  return {
    name: "Bank Auto Transfer Sepolia",
    execAddress: BANK_ADDRESS,
    execSelector: "0x3c4b2f7e", // performUpkeep
    resolverAddress: BANK_ADDRESS,
    resolverData: "0x", // empty
    feeToken: "0x0000000000000000000000000000000000000000", // ETH
    network: "sepolia"
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createGelatoTask()
    .then(() => {
      console.log("\n📋 任务配置:");
      console.log(JSON.stringify(createTaskConfig(), null, 2));
    })
    .catch(console.error);
}

export { createGelatoTask, createTaskConfig };
