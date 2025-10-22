import { ethers } from "ethers";

// 配置
const SEPOLIA_RPC = "https://eth-sepolia.g.alchemy.com/v2/3HstPZZtpAqbA85FoT6Kq";
const PRIVATE_KEY = "542feae82a871b4b68edceaca3db10fb6eb00d8e4254aab557ae805813828d9b";
const BANK_ADDRESS = "0xe800876188444972B93662F723A660c19ae9ACcD";

// Bank contract ABI
const BANK_ABI = [
  "function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory)",
  "function performUpkeep(bytes calldata) external",
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "function deposit() external payable",
  "event Deposit(address indexed depositor, uint256 amount, uint256 newBalance)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

// ChainLink 合约地址 (Sepolia)
const LINK_TOKEN = "0x779877A7B0D9E8603169DdbD7836e478b4624789";
const AUTOMATION_REGISTRAR = "0x9aCf150bC6fF0D38b4b5d02C8678f82a44C8F482";

class SepoliaChainLinkTester {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, BANK_ABI, this.wallet);
    this.linkToken = new ethers.Contract(LINK_TOKEN, [
      "function balanceOf(address) external view returns (uint256)",
      "function transfer(address, uint256) external returns (bool)"
    ], this.wallet);
  }

  // 检查 LINK 余额
  async checkLinkBalance() {
    try {
      const balance = await this.linkToken.balanceOf(this.wallet.address);
      console.log("💰 LINK 余额:", ethers.formatEther(balance), "LINK");
      
      const minRequired = ethers.parseEther("0.1");
      if (balance < minRequired) {
        console.log("❌ LINK 余额不足，需要至少 0.1 LINK");
        console.log("💡 请访问: https://faucets.chain.link/sepolia");
        return false;
      } else {
        console.log("✅ LINK 余额充足");
        return true;
      }
    } catch (error) {
      console.error("❌ 检查 LINK 余额失败:", error.message);
      return false;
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

  // 测试 performUpkeep
  async testPerformUpkeep() {
    try {
      console.log("🚀 测试 performUpkeep...");
      
      const tx = await this.bank.performUpkeep("0x");
      console.log(`   📤 交易发送: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`   ✅ 交易确认: 区块 ${receipt.blockNumber}`);
      console.log(`   ⛽ Gas 使用: ${receipt.gasUsed.toString()}`);
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      console.error("❌ performUpkeep 测试失败:", error.message);
      return { success: false, error: error.message };
    }
  }

  // 存款测试
  async testDeposit(amount = "0.6") {
    try {
      console.log(`💳 存款测试: ${amount} ETH`);
      
      const depositAmount = ethers.parseEther(amount);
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
    console.log("🧪 === ChainLink Automation Sepolia 测试 ===\n");
    
    // 1. 检查 LINK 余额
    console.log("1️⃣ 检查 LINK 余额");
    const linkOk = await this.checkLinkBalance();
    if (!linkOk) {
      console.log("❌ LINK 余额不足，请先获取 LINK 代币");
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
    
    // 4. 如果余额不足，存款测试
    if (!bankStatus.shouldTrigger) {
      console.log("\n4️⃣ 余额不足，进行存款测试");
      const depositResult = await this.testDeposit("0.6");
      
      if (depositResult.success) {
        // 重新检查状态
        console.log("\n5️⃣ 存款后重新检查状态");
        const newStatus = await this.checkBankStatus();
        
        if (newStatus && newStatus.shouldTrigger) {
          console.log("\n6️⃣ 余额超过阈值，测试 performUpkeep");
          const performResult = await this.testPerformUpkeep();
          
          if (performResult.success) {
            console.log("\n✅ ChainLink Automation 测试成功！");
          } else {
            console.log("\n❌ performUpkeep 测试失败");
          }
        }
      }
    } else {
      console.log("\n4️⃣ 余额已超过阈值，直接测试 performUpkeep");
      const performResult = await this.testPerformUpkeep();
      
      if (performResult.success) {
        console.log("\n✅ ChainLink Automation 测试成功！");
      } else {
        console.log("\n❌ performUpkeep 测试失败");
      }
    }
    
    // 5. 最终状态检查
    console.log("\n7️⃣ 最终状态检查");
    const finalStatus = await this.checkBankStatus();
    
    console.log("\n🎉 测试完成！");
  }
}

async function main() {
  const tester = new SepoliaChainLinkTester(SEPOLIA_RPC, PRIVATE_KEY, BANK_ADDRESS);
  
  try {
    await tester.runFullTest();
  } catch (error) {
    console.error("❌ 测试失败:", error.message);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { SepoliaChainLinkTester };
