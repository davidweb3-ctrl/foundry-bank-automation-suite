// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/Bank.sol";

contract DeployBank is Script {
    function run() external {
        vm.startBroadcast();
        Bank bank = new Bank(1 ether);
        console.log("Bank deployed at:", address(bank));
        vm.stopBroadcast();
    }
}
