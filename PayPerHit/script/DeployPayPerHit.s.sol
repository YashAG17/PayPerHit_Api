// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/PayPerHit.sol";

contract DeployPayPerHit is Script {
    function run() external returns (PayPerHit deployed) {
        uint256 deployerPk = vm.envUint("PRIVATE_KEY");
        uint256 priceWei = vm.envOr("PRICE_PER_HIT_WEI", uint256(1000000000000000)); // 0.001 ETH

        vm.startBroadcast(deployerPk);
        deployed = new PayPerHit(priceWei);
        vm.stopBroadcast();
    }
}