import { GelatoRelay, SponsoredCallRequest } from "@gelatonetwork/relay-sdk";
import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

const { PRIVATE_KEY, BANK_ADDRESS, RPC_URL } = process.env;

// Gelato Ops contract addresses (Polygon Mumbai testnet)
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
    console.log("Creating Gelato automation task for Bank contract...");
    
    // Setup provider and wallet
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    
    // Connect to Bank contract
    const bankContract = new ethers.Contract(BANK_ADDRESS, BANK_ABI, wallet);
    
    // Deploy OpsProxy for this task
    console.log("Deploying OpsProxy...");
    const opsProxyFactory = new ethers.Contract(
      GELATO_OPS_PROXY_FACTORY,
      ["function deploy(bytes32 salt) external returns (address proxy)"],
      wallet
    );
    
    const salt = ethers.keccak256(ethers.toUtf8Bytes(`bank-automation-${Date.now()}`));
    const deployTx = await opsProxyFactory.deploy(salt);
    await deployTx.wait();
    
    // Get the deployed proxy address
    const proxyAddress = await opsProxyFactory.getFunction("deploy").staticCall(salt);
    console.log("OpsProxy deployed at:", proxyAddress);
    
    // Create the automation task
    const gelatoOps = new ethers.Contract(
      GELATO_OPS,
      [
        "function createTask(address execAddress, bytes4 execSelector, address resolverAddress, bytes calldata resolverData, address feeToken) external",
        "function getTaskId(address taskCreator, address execAddress, bytes4 execSelector, address resolverAddress, bytes calldata resolverData) external view returns (bytes32)"
      ],
      wallet
    );
    
    // Task parameters
    const execAddress = BANK_ADDRESS;
    const execSelector = "0x3c4b2f7e"; // performUpkeep(bytes)
    const resolverAddress = BANK_ADDRESS;
    const resolverData = "0x"; // empty bytes for checkUpkeep
    const feeToken = "0x0000000000000000000000000000000000000000"; // ETH
    
    console.log("Creating automation task...");
    const createTaskTx = await gelatoOps.createTask(
      execAddress,
      execSelector,
      resolverAddress,
      resolverData,
      feeToken
    );
    
    await createTaskTx.wait();
    console.log("Task created successfully!");
    
    // Get task ID
    const taskId = await gelatoOps.getTaskId(
      wallet.address,
      execAddress,
      execSelector,
      resolverAddress,
      resolverData
    );
    
    console.log("Task ID:", taskId);
    console.log("View on Gelato Ops: https://ops.gelato.network/task/", taskId);
    
    // Test the task
    console.log("\nTesting automation...");
    const balance = await bankContract.getBalance();
    const threshold = await bankContract.threshold();
    
    console.log("Current balance:", ethers.formatEther(balance), "ETH");
    console.log("Threshold:", ethers.formatEther(threshold), "ETH");
    
    if (balance >= threshold) {
      console.log("✅ Balance is above threshold - automation should trigger");
    } else {
      console.log("❌ Balance is below threshold - automation will not trigger");
      console.log("Deposit more ETH to trigger automation");
    }
    
  } catch (error) {
    console.error("Error creating Gelato task:", error);
  }
}

// Alternative: Create task using Gelato Web UI
async function createTaskViaWebUI() {
  console.log("\n=== Alternative: Create Task via Gelato Web UI ===");
  console.log("1. Go to: https://ops.gelato.network/");
  console.log("2. Connect your wallet");
  console.log("3. Click 'Create Task'");
  console.log("4. Fill in the following details:");
  console.log("   - Exec Address:", BANK_ADDRESS);
  console.log("   - Exec Selector: 0x3c4b2f7e (performUpkeep)");
  console.log("   - Resolver Address:", BANK_ADDRESS);
  console.log("   - Resolver Data: 0x (empty)");
  console.log("   - Fee Token: ETH");
  console.log("5. Submit the task");
}

if (require.main === module) {
  createGelatoTask()
    .then(() => createTaskViaWebUI())
    .catch(console.error);
}

export { createGelatoTask, createTaskViaWebUI };
