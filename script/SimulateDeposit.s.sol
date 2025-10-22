// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";

interface IBank {
    function deposit() external payable;
}

contract SimulateDeposit is Script {
    function run() external {
        address bank = vm.envAddress("BANK_ADDRESS");
        vm.startBroadcast();
        IBank(bank).deposit{value: 2 ether}();
        vm.stopBroadcast();
    }
}
