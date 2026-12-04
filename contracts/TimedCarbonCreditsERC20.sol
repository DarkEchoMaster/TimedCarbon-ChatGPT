// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TimedCarbonCreditsToken ($CR)
 * @author TimedCarbon Genesis Motorsport
 * @notice ERC-20 utility and reward token powering race tournament entries, garage part upgrades,
 *         fuel refills, and staking rewards.
 */
contract TimedCarbonCreditsToken is ERC20, ERC20Burnable, Ownable {
    
    // Total hard cap: 1,000,000,000 $CR
    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 10**18;

    // Authorized minter contracts (e.g. Drag Race Tournament Escrow, Staking Vault, Daily Quest Oracle)
    mapping(address => bool) public authorizedMinters;

    // Events
    event MinterStatusUpdated(address indexed minter, bool status);
    event RaceRewardClaimed(address indexed racer, uint256 amount, string raceId);
    event PartUpgradedAndBurned(address indexed racer, uint256 amountBurned, string partType);

    /**
     * @dev Constructor initializes $CR token and mints initial ecosystem treasury allocation.
     * @param initialOwner Address of the multisig treasury or deployer.
     */
    constructor(address initialOwner) 
        ERC20("TimedCarbon Credits", "CR") 
        Ownable(initialOwner) 
    {
        // Mint 25% Genesis liquidity & treasury supply (250M $CR)
        _mint(initialOwner, 250_000_000 * 10**18);
    }

    modifier onlyMinter() {
        require(authorizedMinters[msg.sender] || owner() == msg.sender, "CR: Caller is not an authorized minter");
        _;
    }

    /**
     * @notice Grants or revokes minter role for game reward contracts.
     */
    function setMinter(address minter, bool status) external onlyOwner {
        require(minter != address(0), "CR: Invalid minter address");
        authorizedMinters[minter] = status;
        emit MinterStatusUpdated(minter, status);
    }

    /**
     * @notice Mints $CR race rewards to victorious drivers.
     * @param racer Address of the recipient driver.
     * @param amount Amount of $CR in wei.
     * @param raceId Identifier of the competitive sprint or 1-mile event.
     */
    function mintRaceReward(address racer, uint256 amount, string calldata raceId) external onlyMinter {
        require(totalSupply() + amount <= MAX_SUPPLY, "CR: Exceeds maximum token supply cap");
        _mint(racer, amount);
        emit RaceRewardClaimed(racer, amount, raceId);
    }

    /**
     * @notice Burns $CR tokens when a driver purchases or upgrades modular vehicle parts.
     * @param amount Amount of $CR to burn.
     * @param partType Category of part (e.g., "Tires", "Twin-Turbo", "Ceramic Brakes").
     */
    function burnForPartUpgrade(uint256 amount, string calldata partType) external {
        _burn(msg.sender, amount);
        emit PartUpgradedAndBurned(msg.sender, amount, partType);
    }
}
