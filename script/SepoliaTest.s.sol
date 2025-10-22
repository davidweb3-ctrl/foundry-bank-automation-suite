// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";

interface IBank {
    function deposit() external payable;
    function getBalance() external view returns (uint256);
    function threshold() external view returns (uint256);
    function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold);
    function autoTransfer() external;
}

contract SepoliaTest is Script {
    address constant BANK_ADDRESS = 0xe800876188444972B93662F723A660c19ae9ACcD;
    
    function run() external {
        IBank bank = IBank(BANK_ADDRESS);
        
        console.log("=== Sepolia Bank Contract Test ===");
        console.log("Bank Address:", BANK_ADDRESS);
        
        vm.startBroadcast();
        
        // Check initial state
        uint256 balance = bank.getBalance();
        uint256 threshold = bank.threshold();
        console.log("Initial Balance:", balance / 1e18, "ETH");
        console.log("Threshold:", threshold / 1e18, "ETH");
        
        // Deposit test
        console.log("\n=== Deposit Test ===");
        bank.deposit{value: 0.5 ether}();
        console.log("Deposited 0.5 ETH");
        
        uint256 newBalance = bank.getBalance();
        console.log("New Balance:", newBalance / 1e18, "ETH");
        
        // Check stats
        (uint256 bal, uint256 totalDeposits, uint256 totalTransfers, uint256 thresh) = bank.getStats();
        console.log("\n=== Statistics ===");
        console.log("Balance:", bal / 1e18, "ETH");
        console.log("Total Deposits:", totalDeposits / 1e18, "ETH");
        console.log("Total Transfers:", totalTransfers / 1e18, "ETH");
        console.log("Threshold:", thresh / 1e18, "ETH");
        
        // If balance exceeds threshold, execute auto transfer
        if (newBalance >= threshold) {
            console.log("\n=== Execute Auto Transfer ===");
            console.log("Balance exceeds threshold, executing auto transfer...");
            bank.autoTransfer();
            console.log("Auto transfer completed");
            
            uint256 finalBalance = bank.getBalance();
            console.log("Final Balance:", finalBalance / 1e18, "ETH");
        }
        
        vm.stopBroadcast();
    }
}
