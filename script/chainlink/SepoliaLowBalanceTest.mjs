import { ethers } from "ethers";

// 配置
const SEPOLIA_RPC = "https://eth-sepolia.g.alchemy.com/v2/3HstPZZtpAqbA85FoT6Kq";
const PRIVATE_KEY = "542feae82a871b4b68edceaca3db10fb6eb00d8e4254aab557ae805813828d9b";
const BANK_ADDRESS = "0xe800876188444972B93662F723A660c19ae9ACcD";

// Bank contract ABI
const BANK_ABI = [
  "function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory)",
  "function performUpkeep(bytes calldata) external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "function deposit() external payable"
];

// ChainLink 合约地址 (Sepolia)
const LINK_TOKEN = "0x779877A7B0D9E8603169DdbD7836e478b4624789";

class SepoliaLowBalanceTester {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, BANK_ABI, this.wallet);
    this.linkToken = new ethers.Contract(LINK_TOKEN, [
      "function balanceOf(address) external view returns (uint256)"
    ], this.wallet);
  }

  // 检查账户余额
  async checkAccountBalances() {
    try {
      const [ethBalance, linkBalance] = await Promise.all([
        this.provider.getBalance(this.wallet.address),
        this.linkToken.balanceOf(this.wallet.address)
      ]);
      
      console.log("💰 账户余额:");
      console.log(`   ETH: ${ethers.formatEther(ethBalance)} ETH`);
      console.log(`   LINK: ${ethers.formatEther(linkBalance)} LINK`);
      
      return {
        eth: ethers.formatEther(ethBalance),
        link: ethers.formatEther(linkBalance)
      };
    } catch (error) {
      console.error("❌ 检查余额失败:", error.message);
      return null;
    }
  }

  // 检查 Bank 合约状态
  async checkBankStatus() {
    try {
      const [balance, threshold, stats] = await Promise.all([
        this.bank.getBalance(),
        this.bank.threshold(),
        this.bank.getStats()
      ]);
      
      console.log("🏦 Bank 合约状态:");
      console.log(`   💰 当前余额: ${ethers.formatEther(balance)} ETH`);
      console.log(`   🎯 阈值: ${ethers.formatEther(threshold)} ETH`);
      console.log(`   📈 总存款: ${ethers.formatEther(stats.totalDeposits)} ETH`);
      console.log(`   💸 总转移: ${ethers.formatEther(stats.totalTransfers)} ETH`);
      console.log(`   ✅ 应该触发: ${balance >= threshold ? "是" : "否"}`);
      
      return {
        balance: ethers.formatEther(balance),
        threshold: ethers.formatEther(threshold),
        shouldTrigger: balance >= threshold,
        stats: {
          balance: ethers.formatEther(stats.balance),
          totalDeposits: ethers.formatEther(stats.totalDeposits),
          totalTransfers: ethers.formatEther(stats.totalTransfers),
          threshold: ethers.formatEther(stats.threshold)
        }
      };
    } catch (error) {
      console.error("❌ 检查 Bank 状态失败:", error.message);
      return null;
    }
  }

  // 测试 checkUpkeep
  async testCheckUpkeep() {
    try {
      console.log("🔍 测试 checkUpkeep...");
      const [upkeepNeeded, performData] = await this.bank.checkUpkeep("0x");
      
      console.log(`   ✅ Upkeep 需要: ${upkeepNeeded ? "是" : "否"}`);
      console.log(`   📝 Perform Data: ${performData}`);
      
      return { upkeepNeeded, performData };
    } catch (error) {
      console.error("❌ checkUpkeep 测试失败:", error.message);
      return { upkeepNeeded: false, performData: "0x", error: error.message };
    }
  }

  // 小金额存款测试
  async testSmallDeposit() {
    try {
      console.log("💳 小金额存款测试...");
      
      // 计算可用的存款金额（保留 gas 费用）
      const ethBalance = await this.provider.getBalance(this.wallet.address);
      const gasPrice = await this.provider.getFeeData();
      const gasLimit = 30000; // 预估 gas limit
      const gasCost = gasLimit * gasPrice.gasPrice;
      const availableAmount = ethBalance - gasCost;
      
      if (availableAmount <= 0) {
        console.log("❌ 余额不足，无法进行存款测试");
        return { success: false, error: "Insufficient balance" };
      }
      
      const depositAmount = availableAmount / 2n; // 使用一半可用余额
      console.log(`   💰 存款金额: ${ethers.formatEther(depositAmount)} ETH`);
      
      const tx = await this.bank.deposit({ value: depositAmount });
      console.log(`   📤 存款交易: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`   ✅ 存款确认: 区块 ${receipt.blockNumber}`);
      
      // 检查新余额
      const newBalance = await this.bank.getBalance();
      console.log(`   💰 新余额: ${ethers.formatEther(newBalance)} ETH`);
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        newBalance: ethers.formatEther(newBalance)
      };
    } catch (error) {
      console.error("❌ 存款测试失败:", error.message);
      return { success: false, error: error.message };
    }
  }

  // 完整测试流程
  async runFullTest() {
    console.log("🧪 === Sepolia 低余额 ChainLink 测试 ===\n");
    
    // 1. 检查账户余额
    console.log("1️⃣ 检查账户余额");
    const balances = await this.checkAccountBalances();
    if (!balances) {
      console.log("❌ 无法获取账户余额");
      return;
    }
    
    // 2. 检查 Bank 状态
    console.log("\n2️⃣ 检查 Bank 合约状态");
    const bankStatus = await this.checkBankStatus();
    if (!bankStatus) {
      console.log("❌ 无法获取 Bank 状态");
      return;
    }
    
    // 3. 测试 checkUpkeep
    console.log("\n3️⃣ 测试 checkUpkeep");
    const checkResult = await this.testCheckUpkeep();
    
    // 4. 小金额存款测试
    console.log("\n4️⃣ 小金额存款测试");
    const depositResult = await this.testSmallDeposit();
    
    if (depositResult.success) {
      // 5. 重新检查状态
      console.log("\n5️⃣ 存款后重新检查状态");
      const newStatus = await this.checkBankStatus();
      
      // 6. 重新测试 checkUpkeep
      console.log("\n6️⃣ 存款后重新测试 checkUpkeep");
      const newCheckResult = await this.testCheckUpkeep();
    }
    
    console.log("\n🎉 测试完成！");
    console.log("\n💡 提示: 要测试完整的自动化功能，需要更多 ETH 使余额超过阈值");
  }
}

async function main() {
  const tester = new SepoliaLowBalanceTester(SEPOLIA_RPC, PRIVATE_KEY, BANK_ADDRESS);
  
  try {
    await tester.runFullTest();
  } catch (error) {
    console.error("❌ 测试失败:", error.message);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { SepoliaLowBalanceTester };
