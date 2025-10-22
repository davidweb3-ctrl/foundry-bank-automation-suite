// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";

// ChainLink Automation interfaces
interface AutomationRegistrarInterface {
    function register(
        string memory name,
        bytes calldata encryptedEmail,
        address upkeepContract,
        uint32 gasLimit,
        address adminAddress,
        bytes calldata checkData,
        uint96 amount,
        uint8 source,
        address sender
    ) external returns (uint256);
}

interface LinkTokenInterface {
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

contract RegisterUpkeep is Script {
    // Sepolia testnet addresses
    address constant LINK_TOKEN = 0x779877A7B0D9E8603169DdbD7836e478b4624789;
    address constant AUTOMATION_REGISTRAR = 0x9aCf150bC6fF0D38b4b5d02C8678f82a44C8F482;
    
    // Minimum LINK required for upkeep (0.1 LINK)
    uint96 constant MIN_LINK_JUELS = 100000000000000000;
    
    function run() external {
        address bankAddress = vm.envAddress("BANK_ADDRESS");
        string memory upkeepName = vm.envOr("UPKEEP_NAME", string("Bank Auto Transfer"));
        uint32 gasLimit = uint32(vm.envOr("GAS_LIMIT", uint256(200000)));
        
        console.log("Registering ChainLink Upkeep for Bank at:", bankAddress);
        console.log("Upkeep name:", upkeepName);
        console.log("Gas limit:", gasLimit);
        
        vm.startBroadcast();
        
        // Check LINK balance
        LinkTokenInterface linkToken = LinkTokenInterface(LINK_TOKEN);
        uint256 linkBalance = linkToken.balanceOf(msg.sender);
        console.log("LINK balance:", linkBalance);
        
        if (linkBalance < MIN_LINK_JUELS) {
            console.log("ERROR: Insufficient LINK balance. Need at least 0.1 LINK");
            console.log("Get LINK from: https://faucets.chain.link/sepolia");
            vm.stopBroadcast();
            return;
        }
        
        // Register the upkeep
        AutomationRegistrarInterface registrar = AutomationRegistrarInterface(AUTOMATION_REGISTRAR);
        
        uint256 upkeepId = registrar.register(
            upkeepName,
            "", // encryptedEmail (empty for public)
            bankAddress, // upkeepContract
            gasLimit,
            msg.sender, // adminAddress
            "", // checkData (empty for our use case)
            MIN_LINK_JUELS, // amount
            0, // source (0 for on-chain)
            msg.sender // sender
        );
        
        console.log("Upkeep registered successfully!");
        console.log("Upkeep ID:", upkeepId);
        console.log("View on ChainLink Explorer: https://automation.chain.link/sepolia/", upkeepId);
        
        vm.stopBroadcast();
    }
}
