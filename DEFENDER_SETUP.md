# OpenZeppelin Defender 配置指南

## 🎯 当前状态

- **Bank 合约地址**: `0xe800876188444972B93662F723A660c19ae9ACcD`
- **网络**: Sepolia 测试网
- **当前余额**: 0.5 ETH
- **阈值**: 1 ETH
- **状态**: 等待更多存款以触发自动化

## 🚀 Defender 配置步骤

### 步骤 1: 访问 Defender 平台

1. 打开 [OpenZeppelin Defender](https://defender.openzeppelin.com/)
2. 使用 GitHub 或邮箱注册/登录
3. 创建新项目："Bank Automation Sepolia"

### 步骤 2: 创建 Relayer

1. 进入 **Relayers** 页面
2. 点击 **Create Relayer**
3. 配置：
   ```
   Name: Bank Automation Relayer
   Network: Sepolia
   Gas Policy: Fast
   ```
4. 保存 **API Key** 和 **API Secret**

### 步骤 3: 创建 Action

1. 进入 **Actions** 页面
2. 点击 **Create Action**
3. 配置：
   ```
   Name: Bank Auto Transfer Action
   Network: Sepolia
   Runtime: Node.js 18.x
   ```

4. 使用以下代码：

```javascript
const { ethers } = require("ethers");

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)"
];

exports.handler = async function(event) {
  try {
    console.log("Defender Action triggered:", event);
    
    const { BANK_ADDRESS } = process.env;
    
    // Get relayer signer
    const relayer = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY);
    
    // Connect to Bank contract
    const bank = new ethers.Contract(BANK_ADDRESS, BANK_ABI, relayer);
    
    // Check current balance and threshold
    const [balance, threshold] = await Promise.all([
      bank.getBalance(),
      bank.threshold()
    ]);
    
    console.log("Current balance:", ethers.formatEther(balance), "ETH");
    console.log("Threshold:", ethers.formatEther(threshold), "ETH");
    
    // Check if automation should trigger
    if (balance < threshold) {
      console.log("Balance below threshold, skipping autoTransfer");
      return { 
        success: false, 
        reason: "Balance below threshold",
        balance: balance.toString(),
        threshold: threshold.toString()
      };
    }
    
    // Execute autoTransfer
    console.log("Executing autoTransfer...");
    const tx = await bank.autoTransfer();
    console.log("Transaction sent:", tx.hash);
    
    // Wait for confirmation
    const receipt = await tx.wait();
    console.log("Transaction confirmed in block:", receipt.blockNumber);
    
    // Get updated stats
    const stats = await bank.getStats();
    console.log("Updated stats:", {
      balance: ethers.formatEther(stats.balance),
      totalDeposits: ethers.formatEther(stats.totalDeposits),
      totalTransfers: ethers.formatEther(stats.totalTransfers),
      threshold: ethers.formatEther(stats.threshold)
    });
    
    return { 
      success: true, 
      txHash: tx.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
      stats: {
        balance: stats.balance.toString(),
        totalDeposits: stats.totalDeposits.toString(),
        totalTransfers: stats.totalTransfers.toString(),
        threshold: stats.threshold.toString()
      }
    };
    
  } catch (error) {
    console.error("Error in Defender Action:", error);
    return { 
      success: false, 
      error: error.message,
      stack: error.stack
    };
  }
};
```

5. 配置环境变量：
   ```
   BANK_ADDRESS: 0xe800876188444972B93662F723A660c19ae9ACcD
   RELAYER_PRIVATE_KEY: {{ secrets.RELAYER_PRIVATE_KEY }}
   ```

### 步骤 4: 创建 Sentinel

1. 进入 **Sentinels** 页面
2. 点击 **Create Sentinel**
3. 配置：
   ```
   Name: Bank Balance Monitor
   Network: Sepolia
   Address: 0xe800876188444972B93662F723A660c19ae9ACcD
   ```
4. 设置触发条件：
   ```json
   {
     "eventSignature": "Deposit(address,uint256,uint256)",
     "functionSignature": "deposit()"
   }
   ```
5. 配置 Action：
   - 选择 "Action" 类型
   - 选择您创建的 "Bank Auto Transfer Action"
   - 设置触发条件为 "每次事件触发时"

### 步骤 5: 测试 Defender Action

#### 5.1 手动测试 Action
1. 在 Actions 页面点击 "Test"
2. 查看执行日志和结果

#### 5.2 测试 Sentinel
1. 向 Bank 合约发送存款交易：
   ```bash
   # 存款 0.6 ETH 使余额超过阈值
   cast send 0xe800876188444972B93662F723A660c19ae9ACcD "deposit()" --value 0.6ether --private-key $PRIVATE_KEY --rpc-url $SEPOLIA_RPC_URL
   ```
2. 观察 Sentinel 是否触发 Action

#### 5.3 验证结果
```bash
# 检查合约状态
cast call 0xe800876188444972B93662F723A660c19ae9ACcD "getBalance()" --rpc-url $SEPOLIA_RPC_URL
cast call 0xe800876188444972B93662F723A660c19ae9ACcD "getStats()" --rpc-url $SEPOLIA_RPC_URL
```

## 📊 测试验证清单

- [ ] Bank 合约部署成功
- [ ] Defender Relayer 创建
- [ ] Action 配置正确
- [ ] Sentinel 设置完成
- [ ] 手动测试通过
- [ ] 自动触发正常
- [ ] 监控告警工作

## 🔧 故障排除

### 常见问题

1. **Action 执行失败**
   - 检查环境变量配置
   - 验证合约地址
   - 检查权限设置

2. **Sentinel 不触发**
   - 检查事件签名
   - 验证合约地址
   - 检查网络配置

3. **权限错误**
   - 确保使用正确的 Relayer
   - 检查合约权限设置

## 🎯 下一步

完成 Defender 配置后：
1. **测试自动化流程**
2. **监控执行结果**
3. **设置告警通知**
4. **准备生产环境部署**

---

**注意**: 请确保在测试网环境中进行所有测试！
