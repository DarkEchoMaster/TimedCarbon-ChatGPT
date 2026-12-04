// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/interfaces/IERC2981.sol";

/**
 * @title TimedCarbonVehiclesAndPartsNFT
 * @author TimedCarbon Genesis Motorsport
 * @notice ERC-721 NFT Smart Contract for minting Base Model Vehicles and Modular Performance Parts
 *         (Tire Compounds, Rims, Ceramic Brakes, Twin Turbos, Aero Wings).
 *         Supports ERC-2981 creator royalties, dynamic CPR stat tuning, and full metadata storage.
 */
contract TimedCarbonVehiclesAndPartsNFT is ERC721Enumerable, ERC721URIStorage, IERC2981, Ownable {
    
    enum AssetType { BaseVehicle, TirePart, BrakePart, EnginePart, AeroCosmetic }

    struct VehicleStats {
        string manufacturer;
        string model;
        uint16 baseCPR;
        uint16 currentCPR;
        uint16 engineHp;
        uint16 topSpeedMph;
        string tireCompound;
        string rimStyle;
        string brakeType;
        bool isGenesis;
    }

    struct PartStats {
        string category; // e.g. "Tires", "Rotors", "Turbo", "Wing"
        string subStyle; // e.g. "Competition Drag Slicks", "Cross-Drilled Carbon Ceramic"
        uint16 cprBoost;
        uint16 gripBoost;
        uint16 brakeBoost;
        uint8 rarityTier; // 1: Common, 2: Rare, 3: Epic, 4: Legendary
    }

    uint256 private _nextTokenId = 1000;
    
    // Royalty fee: 2.5% (250 basis points)
    uint256 public constant ROYALTY_BPS = 250;
    address public royaltyReceiver;

    // Token ID to Asset Classification
    mapping(uint256 => AssetType) public assetTypes;
    mapping(uint256 => VehicleStats) public vehicleStats;
    mapping(uint256 => PartStats) public partStats;

    // Events
    event BaseVehicleMinted(uint256 indexed tokenId, address indexed owner, string manufacturer, string model, uint16 cpr);
    event ModularPartMinted(uint256 indexed tokenId, address indexed owner, string category, string subStyle, uint16 cprBoost);
    event VehicleUpgraded(uint256 indexed vehicleTokenId, uint16 newCPR, string newTires, string newBrakes);

    constructor(address initialOwner, address _royaltyReceiver) 
        ERC721("TimedCarbon Vehicles and Modular Parts", "TCVP") 
        Ownable(initialOwner) 
    {
        royaltyReceiver = _royaltyReceiver != address(0) ? _royaltyReceiver : initialOwner;
    }

    /**
     * @notice Mints a new Base Model Supercar NFT.
     */
    function mintBaseVehicle(
        address to,
        string memory manufacturer,
        string memory model,
        uint16 cpr,
        uint16 hp,
        uint16 topSpeedMph,
        string memory tireCompound,
        string memory rimStyle,
        string memory brakeType,
        string memory tokenURIString
    ) external onlyOwner returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURIString);

        assetTypes[tokenId] = AssetType.BaseVehicle;
        vehicleStats[tokenId] = VehicleStats({
            manufacturer: manufacturer,
            model: model,
            baseCPR: cpr,
            currentCPR: cpr,
            engineHp: hp,
            topSpeedMph: topSpeedMph,
            tireCompound: tireCompound,
            rimStyle: rimStyle,
            brakeType: brakeType,
            isGenesis: true
        });

        emit BaseVehicleMinted(tokenId, to, manufacturer, model, cpr);
        return tokenId;
    }

    /**
     * @notice Mints a modular performance part NFT (e.g. Competition Drag Tires or Ceramic Rotors).
     */
    function mintModularPart(
        address to,
        AssetType pType,
        string memory category,
        string memory subStyle,
        uint16 cprBoost,
        uint16 gripBoost,
        uint16 brakeBoost,
        uint8 rarityTier,
        string memory tokenURIString
    ) external onlyOwner returns (uint256) {
        require(pType != AssetType.BaseVehicle, "TCVP: Must be a modular part type");
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURIString);

        assetTypes[tokenId] = pType;
        partStats[tokenId] = PartStats({
            category: category,
            subStyle: subStyle,
            cprBoost: cprBoost,
            gripBoost: gripBoost,
            brakeBoost: brakeBoost,
            rarityTier: rarityTier
        });

        emit ModularPartMinted(tokenId, to, category, subStyle, cprBoost);
        return tokenId;
    }

    /**
     * @notice Applies modular upgrades (e.g. new tires/brakes) to an owned base vehicle NFT and updates CPR on-chain.
     */
    function upgradeVehicleParts(
        uint256 vehicleTokenId,
        uint16 newCPR,
        string memory newTires,
        string memory newBrakes,
        string memory updatedTokenURI
    ) external {
        require(ownerOf(vehicleTokenId) == msg.sender || owner() == msg.sender, "TCVP: Not vehicle owner");
        require(assetTypes[vehicleTokenId] == AssetType.BaseVehicle, "TCVP: Token is not a vehicle");

        vehicleStats[vehicleTokenId].currentCPR = newCPR;
        vehicleStats[vehicleTokenId].tireCompound = newTires;
        vehicleStats[vehicleTokenId].brakeType = newBrakes;

        _setTokenURI(vehicleTokenId, updatedTokenURI);

        emit VehicleUpgraded(vehicleTokenId, newCPR, newTires, newBrakes);
    }

    /**
     * @notice ERC-2981 Royalty Standard for Immutable zkEVM / OpenSea / Rarible.
     */
    function royaltyInfo(uint256, uint256 salePrice) external view override returns (address, uint256) {
        uint256 royaltyAmount = (salePrice * ROYALTY_BPS) / 10000;
        return (royaltyReceiver, royaltyAmount);
    }

    function setRoyaltyReceiver(address newReceiver) external onlyOwner {
        require(newReceiver != address(0), "TCVP: Invalid receiver");
        royaltyReceiver = newReceiver;
    }

    // Required overrides by Solidity for ERC721Enumerable & ERC721URIStorage
    function _update(address to, uint256 tokenId, address auth) internal override(ERC721, ERC721Enumerable) returns (address) {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value) internal override(ERC721, ERC721Enumerable) {
        super._increaseBalance(account, value);
    }

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721Enumerable, ERC721URIStorage, IERC165) returns (bool) {
        return interfaceId == type(IERC2981).interfaceId || super.supportsInterface(interfaceId);
    }
}
