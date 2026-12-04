/**
 * Hardhat / Ethers.js Deployment & Minting Scripts for:
 * 1. TimedCarbonCreditsToken ($CR) - ERC-20
 * 2. TimedCarbonVehiclesAndPartsNFT - ERC-721
 *
 * Networks Supported:
 * - Immutable zkEVM Testnet (Chain ID: 13473)
 * - Base Sepolia / Polygon Amoy / Ethereum Sepolia
 */

const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("🏎️ Deploying TimedCarbon Genesis Smart Contracts with account:", deployer.address);

  // 1. DEPLOY ERC-20 $CR TOKEN CONTRACT
  console.log("\n📦 [1/2] Deploying $CR (ERC-20) Token...");
  const CRTokenFactory = await ethers.getContractFactory("TimedCarbonCreditsToken");
  const crToken = await CRTokenFactory.deploy(deployer.address);
  await crToken.waitForDeployment();
  const crTokenAddress = await crToken.getAddress();
  console.log(`✅ $CR Token deployed at: ${crTokenAddress}`);

  // 2. DEPLOY ERC-721 VEHICLES & MODULAR PARTS NFT CONTRACT
  console.log("\n🏎️ [2/2] Deploying TimedCarbon Vehicles & Parts (ERC-721) NFT...");
  const NFTFactory = await ethers.getContractFactory("TimedCarbonVehiclesAndPartsNFT");
  const nftContract = await NFTFactory.deploy(deployer.address, deployer.address);
  await nftContract.waitForDeployment();
  const nftAddress = await nftContract.getAddress();
  console.log(`✅ Vehicles & Parts NFT deployed at: ${nftAddress}`);

  // 3. MINT BASE MODEL VEHICLE NFT
  console.log("\n⚡ Minting Genesis Base Vehicle (Apex 667 GT2)...");
  const vehicleMetadataUri = "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi/apex_667_gt2.json";
  
  const mintVehicleTx = await nftContract.mintBaseVehicle(
    deployer.address,
    "Apex Motorsport",
    "667 GT2",
    765, // Base CPR
    670, // Horsepower
    215, // Top Speed MPH
    "High-Performance Sport Compound",
    "Forged Carbon 5-Spoke Wheels",
    "Slotted Steel Calipers",
    vehicleMetadataUri
  );
  const vehicleReceipt = await mintVehicleTx.wait();
  console.log(`🎉 Base Vehicle minted! Transaction hash: ${vehicleReceipt?.hash}`);

  // 4. MINT MODULAR TIRE UPGRADE PART NFT
  console.log("\n🛞 Minting Modular Tire Upgrade Part (Sticky Drag Slicks)...");
  const tireMetadataUri = "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi/drag_slicks.json";
  
  const mintTireTx = await nftContract.mintModularPart(
    deployer.address,
    1, // AssetType.TirePart
    "Tires",
    "Competition Drag Slicks (Soft Compound)",
    45,  // CPR Boost
    60,  // Grip Boost
    0,   // Brake Boost
    4,   // Legendary Rarity
    tireMetadataUri
  );
  const tireReceipt = await mintTireTx.wait();
  console.log(`🎉 Modular Tire Part minted! Transaction hash: ${tireReceipt?.hash}`);

  // 5. MINT $CR TO DRIVER
  console.log("\n💰 Minting 5,000 $CR Race Rewards...");
  const rewardTx = await crToken.mintRaceReward(deployer.address, ethers.parseEther("5000"), "RACE-1MILE-SPRINT-001");
  await rewardTx.wait();
  console.log(`🏆 5,000 $CR transferred to racer account!`);
}

main().catch((error) => {
  console.error("Error deploying contracts:", error);
  process.exitCode = 1;
});
