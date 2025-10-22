# 本地 Anvil 网络 Defender Action 测试指南

虽然 OpenZeppelin Defender 是云端服务，无法直接在本地 Anvil 网络上运行，但我们可以通过本地模拟来测试 Defender Action 的功能。

## 方案概述

我们提供了三种本地测试方案：

1. **简单测试脚本** - 快速验证 Defender Action 逻辑
2. **完整模拟器** - 模拟 Defender 的完整功能
3. **自动化测试** - 包含 Anvil 启动和合约部署

## 方案一：简单测试脚本

### 1. 启动 Anvil

```bash
# 启动 Anvil 本地网络
anvil --host 0.0.0.0 --port 8545
```

### 2. 部署 Bank 合约

```bash
# 在另一个终端中部署合约
forge script script/DeployBank.s.sol --rpc-url http://localhost:8545 --broadcast --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

### 3. 运行简单测试

```bash
# 设置环境变量
export BANK_ADDRESS=0x... # 使用部署后的地址

# 运行测试
node script/defender/SimpleAnvilTest.mjs
```

### 4. 测试功能

脚本会：
- 检查合约当前状态
- 模拟 Defender Action 逻辑
- 如果余额低于阈值，自动存款
- 执行自动转移
- 设置事件监听

## 方案二：完整模拟器

### 1. 启动监控

```bash
# 设置环境变量
export RPC_URL=http://localhost:8545
export PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
export BANK_ADDRESS=0x... # 部署后的地址

# 启动监控
node script/defender/LocalDefenderTest.mjs monitor
```

### 2. 手动触发

```bash
# 手动触发 Action
node script/defender/LocalDefenderTest.mjs trigger
```

### 3. 查看状态

```bash
# 查看合约状态
node script/defender/LocalDefenderTest.mjs status
```

## 方案三：自动化测试

### 1. 一键启动

```bash
# 运行完整测试（会自动启动 Anvil、部署合约、开始监控）
node script/defender/AnvilTest.mjs
```

## 测试场景

### 场景 1：余额低于阈值

1. 启动测试脚本
2. 脚本检测到余额低于阈值
3. 自动存款到阈值以上
4. 触发自动转移
5. 验证转移结果

### 场景 2：余额高于阈值

1. 启动测试脚本
2. 脚本检测到余额高于阈值
3. 直接执行自动转移
4. 验证转移结果

### 场景 3：事件监听

1. 启动监控模式
2. 在另一个终端发送存款交易
3. 观察事件触发和自动执行

## 模拟存款测试

### 使用 Forge 脚本

```bash
# 模拟存款
forge script script/SimulateDeposit.s.sol --rpc-url http://localhost:8545 --broadcast --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

### 使用 JavaScript

```javascript
const { ethers } = require("ethers");

const provider = new ethers.JsonRpcProvider("http://localhost:8545");
const wallet = new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider);
const bank = new ethers.Contract("BANK_ADDRESS", [
  "function deposit() external payable"
], wallet);

async function test() {
  const tx = await bank.deposit({ value: ethers.parseEther("0.5") });
  await tx.wait();
  console.log("Deposit completed!");
}
test();
```

## 验证 Defender Action 功能

### 1. 检查条件判断

- ✅ 余额检查
- ✅ 阈值比较
- ✅ 权限验证

### 2. 检查执行逻辑

- ✅ 自动转移执行
- ✅ 交易确认
- ✅ 状态更新

### 3. 检查事件处理

- ✅ Deposit 事件监听
- ✅ 自动触发机制
- ✅ 错误处理

## 与真实 Defender 的差异

### 相同点

- ✅ 核心逻辑相同
- ✅ 合约交互相同
- ✅ 事件处理相同

### 不同点

- ❌ 云端执行环境
- ❌ 自动重试机制
- ❌ 监控和告警
- ❌ 多网络支持

## 故障排除

### 常见问题

1. **Anvil 连接失败**
   ```bash
   # 确保 Anvil 正在运行
   anvil --host 0.0.0.0 --port 8545
   ```

2. **合约未部署**
   ```bash
   # 部署合约
   forge script script/DeployBank.s.sol --rpc-url http://localhost:8545 --broadcast
   ```

3. **权限错误**
   ```bash
   # 使用正确的私钥
   export PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```

4. **余额不足**
   ```bash
   # Anvil 默认账户有 10000 ETH，应该足够
   # 检查账户余额
   cast balance 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --rpc-url http://localhost:8545
   ```

## 下一步

完成本地测试后，可以：

1. **部署到测试网**：使用 Sepolia 测试网
2. **配置真实 Defender**：使用云端 Defender 服务
3. **监控生产环境**：设置告警和监控

## 总结

虽然无法在本地 Anvil 上运行真实的 Defender Action，但通过本地模拟可以：

- ✅ 验证核心逻辑
- ✅ 测试合约交互
- ✅ 模拟事件处理
- ✅ 调试自动化流程

这为部署到真实网络提供了充分的测试保障。
