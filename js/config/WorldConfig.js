/**
 * Configuración centralizada y escalable (POO) para la Metrópoli Panetonera Alpina.
 * 34 mesetas con identidades y altitudes variadas (24m–74m), 16 picos alpinos interiores,
 * 39 fábricas explorables (9 Mega-Fábricas incluyendo Titanes colosales, 14 Medianas, 16 Pequeñas),
 * 65 Cabañas de Troncos, 5 Teleféricos, 3 Trenes con túneles, Trineo de Santa,
 * Flota de Camiones con portales ocultos y 28+ Robots/Entidades.
 */
export class WorldConfig {
    constructor() {
        this.palette = {
            snow: 0xe8eef4,
            snowShadow: 0xcbd5e1,
            rock: 0x3b495e,
            rockDark: 0x1e293b,
            frozenSea: 0x1e3a5f,
            iceberg: 0xbae6fd,

            brickWall: 0x8b3a2b,
            industrialSteel: 0x475569,
            darkSteel: 0x1e293b,
            stainlessSteel: 0x94a3b8,
            gold: 0xf59e0b,
            christmasRed: 0xdc2626,
            christmasGreen: 0x15803d,
            pineGreen: 0x1f5f3b,
            trunkBrown: 0x5c3a21,
            cabinWood: 0x7c4a27,
            warmLight: 0xffd27d,
            cyanLed: 0x38bdf8,
            craneYellow: 0xeab308,
            concrete: 0x64748b,
            asphalt: 0x262c36,
            chocolate: 0x4a2511
        };

        this.terrain = {
            size: 5200,
            segments: 196,
            summitY: 42,
            frozenSeaY: -28,
            mountainRingInner: 1180,
            mountainRingOuter: 2350,
            icebergCount: 340,
            // 16 picos montañosos interiores escarpados con identidad propia alrededor de las mesetas
            interiorMountains: [
                { name: "Pico Glaciar Central", x: -64, z: 32, height: 112, radius: 36, seed: 1.7 },
                { name: "Aguja del Viento Norte", x: -75, z: -135, height: 132, radius: 42, seed: 3.1 },
                { name: "Cumbre de los Silos", x: -168, z: -32, height: 124, radius: 44, seed: 4.8 },
                { name: "Monte Cristal Este", x: 185, z: -92, height: 128, radius: 46, seed: 6.2 },
                { name: "Cresta Chocolatera", x: 158, z: 82, height: 118, radius: 38, seed: 7.9 },
                { name: "Picacho del Abismo", x: 25, z: 145, height: 108, radius: 36, seed: 9.4 },
                { name: "Cordillera de la Ciudadela", x: -425, z: -410, height: 188, radius: 74, seed: 11.3 },
                { name: "Macizo Criogénico", x: 335, z: -395, height: 175, radius: 68, seed: 13.7 },
                { name: "Coloso del Bosque Oeste", x: -340, z: -15, height: 146, radius: 52, seed: 15.1 },
                { name: "Aguja Real de Santa", x: -320, z: 245, height: 138, radius: 48, seed: 17.5 },
                { name: "Monte Esmeralda Sur", x: 65, z: 325, height: 134, radius: 48, seed: 19.2 },
                { name: "Acantilado del Puerto Bajo", x: 340, z: 125, height: 126, radius: 46, seed: 21.6 },
                { name: "Espolón del Oriente", x: 470, z: -65, height: 152, radius: 56, seed: 23.4 },
                { name: "Ventisquero Austral", x: -60, z: 485, height: 165, radius: 64, seed: 25.8 },
                { name: "Baluarte del Hierro", x: -495, z: 195, height: 160, radius: 60, seed: 27.1 },
                { name: "Picacho Ártico Norte", x: -30, z: -460, height: 172, radius: 66, seed: 29.9 }
            ],
            plateaus: [
                // --- Anillo 1: Núcleo (9 mesetas) ---
                { id: "main", name: "Distrito Central · Plaza Mayor", style: "central_alpine", x: 0, z: 0, radius: 66, slopeRadius: 104, y: 42 },
                { id: "northMega", name: "Distrito Norte · Hornos Maestros", style: "industrial_foundry", x: 8, z: -124, radius: 54, slopeRadius: 88, y: 44 },
                { id: "silos", name: "Distrito Noroeste · Silos y Energía", style: "industrial_foundry", x: -102, z: -72, radius: 42, slopeRadius: 72, y: 46 },
                { id: "logistics", name: "Distrito Este · Logística y Muelles", style: "industrial_foundry", x: 112, z: -8, radius: 46, slopeRadius: 78, y: 40 },
                { id: "sweets", name: "Distrito Sureste · Chocolatería", style: "royal_gold", x: 86, z: 96, radius: 38, slopeRadius: 68, y: 39 },
                { id: "village", name: "Villa Alpina Sur-Oeste · Cabañas", style: "festive_village", x: -88, z: 68, radius: 42, slopeRadius: 72, y: 38 },
                { id: "westVillage", name: "Aldea del Bosque Oeste", style: "forest_ridge", x: -116, z: 4, radius: 32, slopeRadius: 58, y: 41 },
                { id: "overlook", name: "Mirador Sur · Estación Abismo", style: "high_citadel", x: -20, z: 102, radius: 22, slopeRadius: 42, y: 35 },
                { id: "megaCrown", name: "Distrito Corona · Planta Integral", style: "royal_gold", x: -142, z: -162, radius: 90, slopeRadius: 126, y: 45 },

                // --- Anillo 2: Metropolitano (8 mesetas) ---
                { id: "eastAnnex", name: "Mega-Planta Oriental", style: "industrial_foundry", x: 265, z: -16, radius: 64, slopeRadius: 100, y: 41 },
                { id: "northEastDistrict", name: "Distrito Lácteo Noreste", style: "central_alpine", x: 162, z: -180, radius: 52, slopeRadius: 84, y: 43 },
                { id: "farNorthDistrict", name: "Central Térmica Norte", style: "industrial_foundry", x: -12, z: -268, radius: 54, slopeRadius: 86, y: 46 },
                { id: "nwHighland", name: "Altos de Corona · Villa Nevada", style: "festive_village", x: -292, z: -160, radius: 50, slopeRadius: 82, y: 44 },
                { id: "farWestDistrict", name: "Distrito Empaque Oeste", style: "forest_ridge", x: -245, z: 54, radius: 52, slopeRadius: 84, y: 42 },
                { id: "farSouthVillage", name: "Gran Villa Navideña Sur", style: "festive_village", x: -112, z: 222, radius: 56, slopeRadius: 88, y: 36 },
                { id: "southDistrict", name: "Mega-Planta Sur", style: "industrial_foundry", x: 46, z: 225, radius: 60, slopeRadius: 94, y: 38 },
                { id: "southEastPort", name: "Terminal Logística Sureste", style: "glacier_crystal", x: 225, z: 158, radius: 50, slopeRadius: 82, y: 38 },

                // --- Anillo 3: Expansión Intermedia (7 mesetas) ---
                { id: "mega6District", name: "Complejo Exportador NE", style: "royal_gold", x: 325, z: -205, radius: 62, slopeRadius: 98, y: 43 },
                { id: "farEastVillage", name: "Villa Nevada del Oriente", style: "festive_village", x: 415, z: 18, radius: 50, slopeRadius: 84, y: 40 },
                { id: "farNorthApex", name: "Cumbre Ártica Norte · Silos", style: "high_citadel", x: -140, z: -345, radius: 54, slopeRadius: 88, y: 52 },
                { id: "farNWForest", name: "Aldea Pinos del Norte", style: "forest_ridge", x: -395, z: -280, radius: 48, slopeRadius: 82, y: 50 },
                { id: "farWestApex", name: "Planta Empaque Occidente", style: "industrial_foundry", x: -385, z: 120, radius: 52, slopeRadius: 86, y: 41 },
                { id: "deepSouthVillage", name: "Aldea del Mirador Austral", style: "festive_village", x: -245, z: 335, radius: 50, slopeRadius: 84, y: 37 },
                { id: "deepSouthIndustrial", name: "Complejo Dulcero Austral", style: "royal_gold", x: 180, z: 345, radius: 54, slopeRadius: 88, y: 39 },

                // --- Anillo 4: Titanes, Ciudadelas de Altura y Terrazas Glaciares (+10 mesetas = 34 mesetas totales) ---
                { id: "citadelSummit", name: "Ciudadela Suprema del Pico Alto (Titan)", style: "high_citadel", x: -295, z: -385, radius: 102, slopeRadius: 148, y: 74 },
                { id: "cryoReactorPlateau", name: "Complejo Criogénico Ártico (Titan)", style: "glacier_crystal", x: 225, z: -375, radius: 88, slopeRadius: 132, y: 64 },
                { id: "glacierHarbor", name: "Gran Puerto Glaciar Bajo (Titan)", style: "glacier_crystal", x: 345, z: 255, radius: 82, slopeRadius: 122, y: 24 },
                { id: "royalCocoaHighland", name: "Meseta Real del Cacao y Especias", style: "royal_gold", x: 435, z: -145, radius: 56, slopeRadius: 90, y: 58 },
                { id: "hydroBasin", name: "Cuenca Hidro-Térmica del Norte", style: "glacier_crystal", x: 70, z: -375, radius: 54, slopeRadius: 88, y: 26 },
                { id: "westSentinel", name: "Bastión Industrial y Radar Oeste", style: "industrial_foundry", x: -455, z: -75, radius: 56, slopeRadius: 92, y: 62 },
                { id: "santaWorkshopRidge", name: "Villa Taller Real de Santa Claus", style: "festive_village", x: -405, z: 285, radius: 64, slopeRadius: 98, y: 54 },
                { id: "emeraldLookout", name: "Terraza del Bosque Esmeralda Sur", style: "forest_ridge", x: -45, z: 395, radius: 58, slopeRadius: 92, y: 30 },
                { id: "eastCrystalPeak", name: "Cumbre Cristalina y Observatorio", style: "high_citadel", x: 495, z: 145, radius: 54, slopeRadius: 88, y: 56 },
                { id: "southFoundryBay", name: "Distrito Fundición y Empaque Austral", style: "industrial_foundry", x: -165, z: 455, radius: 60, slopeRadius: 96, y: 44 },

                // --- Anillo 5: Exhibición Real, Bóveda de Reservas y Ciudadela Estrella (+4 mesetas = 38 mesetas) ---
                { id: "northStarPlateau", name: "Ciudadela Estrella del Norte (Titan)", style: "high_citadel", x: 65, z: -495, radius: 88, slopeRadius: 132, y: 60 },
                { id: "panettoneExhibitionPlateau", name: "Palacio de Exhibición del Panetón", style: "royal_gold", x: 185, z: 58, radius: 56, slopeRadius: 90, y: 40 },
                { id: "reserveVaultPlateau", name: "Bóveda Central de Reservas", style: "industrial_foundry", x: -175, z: 122, radius: 56, slopeRadius: 90, y: 40 },
                { id: "auroraVillagePlateau", name: "Villa Luminosa de la Aurora", style: "festive_village", x: 355, z: -345, radius: 60, slopeRadius: 94, y: 48 },

                // --- Anillo 6: Colosos Industriales y Parque de Atractivos Monumentales (+4 mesetas = 42 mesetas) ---
                { id: "grandMillColossusPlateau", name: "Complejo Molino Real Norte (Coloso)", style: "industrial_foundry", x: -115, z: -485, radius: 92, slopeRadius: 132, y: 50 },
                { id: "westSmelterPlateau", name: "Mega-Fundición Automatizada Oeste (Coloso)", style: "industrial_foundry", x: -520, z: 25, radius: 90, slopeRadius: 128, y: 54 },
                { id: "southDistributionPlateau", name: "Gran Hub Logístico Austral (Coloso)", style: "royal_gold", x: 65, z: 455, radius: 90, slopeRadius: 128, y: 40 },
                { id: "eastFerrisParkPlateau", name: "Parque Estrella Alpina · Gran Noria", style: "central_alpine", x: 305, z: 92, radius: 74, slopeRadius: 112, y: 42 }
            ]
        };

        this.bridges = {
            // Anillo 1
            northViaduct: { from: { x: 8, y: 42, z: -56 }, to: { x: 8, y: 44, z: -76 }, width: 10.0, style: "industrial" },
            industrialBridge: { from: { x: -44, y: 42, z: -38 }, to: { x: -68, y: 46, z: -54 }, width: 7.4, style: "pipes" },
            northWestBridge: { from: { x: -66, y: 46, z: -88 }, to: { x: -40, y: 44, z: -112 }, width: 6.4, style: "industrial" },
            megaCrownBridge: { from: { x: -119, y: 46, z: -91 }, to: { x: -137, y: 45, z: -124 }, width: 11.0, style: "highway" },
            highwayBridge: { from: { x: 54, y: 42, z: -6 }, to: { x: 74, y: 40, z: -6 }, width: 12.0, style: "highway" },
            sweetsBridge: { from: { x: 38, y: 42, z: 44 }, to: { x: 60, y: 39, z: 72 }, width: 7.6, style: "highway" },
            eastLinkBridge: { from: { x: 106, y: 40, z: 30 }, to: { x: 96, y: 39, z: 66 }, width: 7.2, style: "industrial" },
            suspensionBridge: { from: { x: -42, y: 42, z: 38 }, to: { x: -58, y: 38, z: 52 }, width: 6.0, style: "suspension" },
            villageWestBridge: { from: { x: -102, y: 38, z: 34 }, to: { x: -110, y: 41, z: 26 }, width: 5.4, style: "wood" },
            westCentralBridge: { from: { x: -90, y: 41, z: 2 }, to: { x: -58, y: 42, z: 2 }, width: 5.8, style: "wood" },
            overlookBridge: { from: { x: -56, y: 38, z: 82 }, to: { x: -36, y: 35, z: 94 }, width: 5.2, style: "wood" },

            // Anillo 2
            eastAnnexBridge: { from: { x: 152, y: 40, z: -10 }, to: { x: 206, y: 41, z: -14 }, width: 11.0, style: "highway" },
            northEastBridgeA: { from: { x: 56, y: 44, z: -142 }, to: { x: 116, y: 43, z: -168 }, width: 9.0, style: "industrial" },
            northEastBridgeB: { from: { x: 196, y: 43, z: -136 }, to: { x: 242, y: 41, z: -72 }, width: 8.5, style: "highway" },
            farNorthBridge: { from: { x: 2, y: 44, z: -174 }, to: { x: -6, y: 46, z: -218 }, width: 9.0, style: "pipes" },
            farNorthCrownBridge: { from: { x: -92, y: 45, z: -222 }, to: { x: -56, y: 46, z: -252 }, width: 8.0, style: "industrial" },
            nwHighlandBridge: { from: { x: -222, y: 45, z: -162 }, to: { x: -246, y: 44, z: -160 }, width: 6.8, style: "suspension" },
            farWestBridgeA: { from: { x: -144, y: 41, z: 16 }, to: { x: -198, y: 42, z: 40 }, width: 7.4, style: "highway" },
            farWestBridgeB: { from: { x: -268, y: 44, z: -112 }, to: { x: -252, y: 42, z: 6 }, width: 6.5, style: "wood" },
            farSouthBridgeA: { from: { x: -96, y: 38, z: 106 }, to: { x: -106, y: 36, z: 168 }, width: 6.4, style: "suspension" },
            southBridgeA: { from: { x: 74, y: 39, z: 132 }, to: { x: 58, y: 38, z: 170 }, width: 8.8, style: "highway" },
            southBridgeLink: { from: { x: -58, y: 36, z: 222 }, to: { x: -10, y: 38, z: 224 }, width: 6.6, style: "wood" },
            southEastPortBridgeA: { from: { x: 120, y: 39, z: 112 }, to: { x: 180, y: 38, z: 142 }, width: 9.5, style: "highway" },
            southEastPortBridgeB: { from: { x: 256, y: 41, z: 44 }, to: { x: 238, y: 38, z: 112 }, width: 8.5, style: "industrial" },

            // Anillo 3
            mega6NorthEastBridge: { from: { x: 210, y: 43, z: -186 }, to: { x: 268, y: 43, z: -198 }, width: 9.2, style: "highway" },
            mega6EastAnnexBridge: { from: { x: 288, y: 41, z: -72 }, to: { x: 310, y: 43, z: -148 }, width: 9.0, style: "industrial" },
            farEastVillageBridge: { from: { x: 324, y: 41, z: -4 }, to: { x: 368, y: 40, z: 10 }, width: 6.8, style: "suspension" },
            farNorthApexBridge: { from: { x: -58, y: 46, z: -292 }, to: { x: -94, y: 52, z: -318 }, width: 8.4, style: "pipes" },
            farNWForestBridge: { from: { x: -326, y: 44, z: -196 }, to: { x: -362, y: 50, z: -242 }, width: 6.4, style: "wood" },
            farWestApexBridge: { from: { x: -292, y: 42, z: 74 }, to: { x: -338, y: 41, z: 102 }, width: 8.2, style: "highway" },
            deepSouthVillageBridge: { from: { x: -156, y: 36, z: 258 }, to: { x: -206, y: 37, z: 300 }, width: 6.4, style: "suspension" },
            deepSouthIndustrialBridge: { from: { x: 96, y: 38, z: 264 }, to: { x: 142, y: 39, z: 308 }, width: 8.6, style: "highway" },

            // Anillo 4 (puentes inclinados de altura hacia Titanes, Bastión y Puerto Bajo)
            citadelNorthAscent: { from: { x: -186, y: 52, z: -360 }, to: { x: -208, y: 74, z: -372 }, width: 11.5, style: "highway" },
            citadelWestAscent: { from: { x: -368, y: 50, z: -320 }, to: { x: -346, y: 74, z: -342 }, width: 10.5, style: "industrial" },
            cryoAscentBridge: { from: { x: 280, y: 43, z: -258 }, to: { x: 255, y: 64, z: -302 }, width: 10.5, style: "pipes" },
            cryoHydroBridge: { from: { x: 120, y: 26, z: -372 }, to: { x: 148, y: 64, z: -374 }, width: 9.5, style: "industrial" },
            hydroNorthBridge: { from: { x: 26, y: 46, z: -306 }, to: { x: 46, y: 26, z: -336 }, width: 8.4, style: "pipes" },
            glacierHarborBridge: { from: { x: 266, y: 38, z: 188 }, to: { x: 286, y: 24, z: 204 }, width: 12.0, style: "highway" },
            glacierDulceroBridge: { from: { x: 230, y: 39, z: 318 }, to: { x: 278, y: 24, z: 285 }, width: 10.0, style: "highway" },
            royalCocoaBridge: { from: { x: 378, y: 43, z: -182 }, to: { x: 392, y: 58, z: -165 }, width: 9.0, style: "industrial" },
            eastCrystalBridge: { from: { x: 444, y: 40, z: 58 }, to: { x: 466, y: 56, z: 102 }, width: 7.4, style: "suspension" },
            westSentinelNorth: { from: { x: -336, y: 44, z: -136 }, to: { x: -406, y: 62, z: -102 }, width: 9.2, style: "industrial" },
            westSentinelSouth: { from: { x: -432, y: 62, z: -26 }, to: { x: -406, y: 41, z: 74 }, width: 9.0, style: "highway" },
            santaWorkshopBridgeA: { from: { x: -396, y: 41, z: 168 }, to: { x: -402, y: 54, z: 228 }, width: 7.2, style: "wood" },
            santaWorkshopBridgeB: { from: { x: -348, y: 54, z: 306 }, to: { x: -292, y: 37, z: 325 }, width: 6.8, style: "suspension" },
            emeraldLookoutBridgeA: { from: { x: -72, y: 36, z: 270 }, to: { x: -58, y: 30, z: 342 }, width: 7.0, style: "wood" },
            emeraldLookoutBridgeB: { from: { x: 4, y: 30, z: 378 }, to: { x: 132, y: 39, z: 356 }, width: 7.6, style: "highway" },
            southFoundryBridgeA: { from: { x: -222, y: 37, z: 378 }, to: { x: -195, y: 44, z: 408 }, width: 8.8, style: "industrial" },
            southFoundryBridgeB: { from: { x: -112, y: 44, z: 432 }, to: { x: -86, y: 30, z: 414 }, width: 8.4, style: "highway" },

            // Anillo 5 (conexiones terrestres y puentes para nuevas mesetas y rutas de camiones)
            exhibitionLogisticsBridge: { from: { x: 144, y: 40, z: 22 }, to: { x: 162, y: 40, z: 36 }, width: 10.5, style: "highway" },
            exhibitionEastBridge: { from: { x: 226, y: 40, z: 32 }, to: { x: 244, y: 41, z: 16 }, width: 9.5, style: "highway" },
            reserveVaultBridgeA: { from: { x: -120, y: 38, z: 90 }, to: { x: -140, y: 40, z: 102 }, width: 10.0, style: "industrial" },
            reserveVaultBridgeB: { from: { x: -154, y: 40, z: 158 }, to: { x: -136, y: 36, z: 184 }, width: 9.0, style: "highway" },
            northStarBridgeA: { from: { x: 68, y: 26, z: -414 }, to: { x: 66, y: 60, z: -440 }, width: 11.0, style: "highway" },
            auroraCryoBridge: { from: { x: 288, y: 64, z: -364 }, to: { x: 312, y: 48, z: -356 }, width: 9.0, style: "suspension" },
            auroraMega6Bridge: { from: { x: 342, y: 43, z: -254 }, to: { x: 350, y: 48, z: -294 }, width: 8.5, style: "wood" },

            // Anillo 6 (puentes hacia Colosos Industriales y Parque Gran Noria)
            grandMillBridgeA: { from: { x: -130, y: 52, z: -388 }, to: { x: -122, y: 50, z: -405 }, width: 12.0, style: "pipes" },
            grandMillStarBridge: { from: { x: -32, y: 50, z: -490 }, to: { x: -10, y: 60, z: -492 }, width: 11.5, style: "industrial" },
            westSmelterBridgeA: { from: { x: -424, y: 41, z: 92 }, to: { x: -446, y: 54, z: 62 }, width: 11.0, style: "industrial" },
            westSmelterBridgeB: { from: { x: -474, y: 62, z: -36 }, to: { x: -488, y: 54, z: -18 }, width: 10.0, style: "pipes" },
            southHubBridgeA: { from: { x: 142, y: 39, z: 382 }, to: { x: 120, y: 40, z: 404 }, width: 12.0, style: "highway" },
            southHubBridgeB: { from: { x: 0, y: 30, z: 418 }, to: { x: 14, y: 40, z: 432 }, width: 10.0, style: "industrial" },
            ferrisParkBridgeA: { from: { x: 226, y: 40, z: 72 }, to: { x: 256, y: 42, z: 82 }, width: 10.5, style: "highway" },
            ferrisParkBridgeB: { from: { x: 282, y: 41, z: 32 }, to: { x: 294, y: 42, z: 54 }, width: 10.0, style: "suspension" },

            // Carreteras viaducto hacia el mar de niebla (con túneles ocultos)
            cityExitRoad: [
                { x: 124, y: 40.1, z: 24 },
                { x: 146, y: 30, z: 52 },
                { x: 170, y: 18, z: 82 },
                { x: 194, y: 4, z: 114 },
                { x: 218, y: -11, z: 144 }
            ],
            cityEntryRoad: [
                { x: 204, y: -11, z: -124 },
                { x: 176, y: 6, z: -94 },
                { x: 150, y: 22, z: -64 },
                { x: 128, y: 36, z: -38 },
                { x: 116, y: 40.1, z: -28 }
            ],
            outerExitRoad: [
                { x: 378, y: 24.1, z: 325 },
                { x: 418, y: 14, z: 365 },
                { x: 458, y: 2, z: 404 },
                { x: 498, y: -11, z: 442 }
            ]
        };

        this.atmosphere = {
            initialWorldTime: 0.52,
            timeSpeed: 0.0025,
            fogDensityFactor: 0.85,
            snowEnabled: true,
            snowIntensity: 1,
            snowCount: 7200,
            weatherPresets: [
                { id: "calm", label: "❄️ Suave", activeRatio: 0.35, windX: 1.5, speed: 6 },
                { id: "normal", label: "🌨️ Normal", activeRatio: 0.72, windX: 4.5, speed: 10 },
                { id: "blizzard", label: "💨 Ventisca", activeRatio: 1.0, windX: 14.0, speed: 18 }
            ],
            bloom: {
                enabled: true,
                strength: 0.46,
                radius: 0.45,
                threshold: 0.78
            }
        };

        // 14 Mega-Fábricas Colosales (con naves múltiples, silos exteriores y grúas industriales)
        this.megaFactories = {
            mega1: { position: { x: -14, y: 42, z: -15 }, width: 52, height: 22, depth: 32, style: "industrial_core", label: "Mega-Fábrica Central 1" },
            mega2: { position: { x: 10, y: 44, z: -124 }, width: 54, height: 22, depth: 34, style: "industrial_core", label: "Mega-Fábrica Hornos 2" },
            mega3: { position: { x: -142, y: 45, z: -162 }, width: 126, height: 29, depth: 88, label: "Megamegafábrica Corona" },
            mega4: { position: { x: 265, y: 41, z: -22 }, width: 86, height: 25, depth: 56, style: "foundry", label: "Mega-Planta Oriental", bayCount: 4 },
            mega5: { position: { x: 48, y: 38, z: 224 }, width: 82, height: 24, depth: 52, style: "foundry", label: "Mega-Planta Sur", bayCount: 4 },
            mega6: { position: { x: 325, y: 43, z: -206 }, width: 88, height: 25, depth: 56, style: "citadel", label: "Mega-Planta Exportadora NE", bayCount: 4 },
            titanCitadel: { position: { x: -295, y: 74, z: -385 }, width: 162, height: 36, depth: 106, style: "citadel", label: "CIUDADELA SUPREMA TITÁN", bayCount: 6 },
            glacierReactorPlant: { position: { x: 225, y: 64, z: -375 }, width: 140, height: 33, depth: 92, style: "cryo", label: "COMPLEJO CRIOGÉNICO ÁRTICO", bayCount: 5 },
            grandHarborDepot: { position: { x: 345, y: 24, z: 255 }, width: 136, height: 31, depth: 84, style: "harbor", label: "GRAN PUERTO FERROVIARIO GLACIAR", bayCount: 5 },
            northStarBakery: { position: { x: 65, y: 60, z: -495 }, width: 142, height: 33, depth: 90, style: "northstar", label: "CIUDADELA ESTRELLA DEL NORTE", bayCount: 5 },
            panettoneExhibition: { position: { x: 185, y: 40, z: 58 }, width: 64, height: 23, depth: 44, style: "exhibition", label: "PALACIO EXHIBICIÓN DEL PANETÓN", bayCount: 3 },
            mega7Colossus: { position: { x: -115, y: 50, z: -485 }, width: 150, height: 36, depth: 96, style: "mill_colossus", label: "COMPLEJO MOLINO REAL NORTE", bayCount: 6 },
            mega8Colossus: { position: { x: -520, y: 54, z: 25 }, width: 138, height: 34, depth: 88, style: "foundry", label: "MEGA-FUNDICIÓN AUTOMATIZADA OESTE", bayCount: 5 },
            mega9Colossus: { position: { x: 65, y: 40, z: 455 }, width: 140, height: 34, depth: 88, style: "harbor", label: "GRAN HUB LOGÍSTICO AUSTRAL", bayCount: 5 }
        };

        // 17 Fábricas Medianas explorables (incluye Bóvedas de Reservas Panetoneras)
        this.mediumFactories = {
            silosPlant: { position: { x: -102, y: 46, z: -76 } },
            warehouse: { position: { x: 116, y: 40, z: -24 } },
            chocolaterie: { position: { x: 92, y: 39, z: 98 } },
            extras: [
                { type: "chocolaterie", position: { x: 164, y: 43, z: -182 } },
                { type: "warehouse", position: { x: -246, y: 42, z: 54 } },
                { type: "silosPlant", position: { x: -10, y: 46, z: -272 } },
                { type: "warehouse", position: { x: 225, y: 38, z: 152 } },
                { type: "silosPlant", position: { x: -138, y: 52, z: -348 } },
                { type: "warehouse", position: { x: -385, y: 41, z: 116 } },
                { type: "chocolaterie", position: { x: 180, y: 39, z: 344 } },
                { type: "cocoaRefinery", position: { x: 435, y: 58, z: -148 } },
                { type: "hydroThermalPlant", position: { x: 70, y: 26, z: -376 } },
                { type: "cocoaRefinery", position: { x: -45, y: 30, z: 395 } },
                { type: "warehouse", position: { x: -165, y: 44, z: 452 } },
                { type: "warehouse", position: { x: -175, y: 40, z: 114 } },
                { type: "warehouse", position: { x: -175, y: 40, z: 138 } },
                { type: "cocoaRefinery", position: { x: 355, y: 48, z: -355 } }
            ]
        };

        // 18 Fábricas Pequeñas explorables
        this.smallFactories = {
            bakeryPilot: { position: { x: -40, y: 42, z: 24 }, rotY: 0 },
            giftPacking: { position: { x: -24, y: 44, z: -112 }, rotY: 0 },
            powerSubstation: { position: { x: -84, y: 46, z: -56 }, rotY: 0 },
            roboticsWorkshop: { position: { x: 68, y: 39, z: 86 }, rotY: 0 },
            extras: [
                { type: "bakeryPilot", position: { x: 138, y: 43, z: -154 } },
                { type: "powerSubstation", position: { x: -34, y: 46, z: -248 } },
                { type: "roboticsWorkshop", position: { x: -222, y: 42, z: 28 } },
                { type: "giftPacking", position: { x: 20, y: 38, z: 198 } },
                { type: "bakeryPilot", position: { x: 296, y: 43, z: -178 } },
                { type: "powerSubstation", position: { x: -115, y: 52, z: -322 } },
                { type: "roboticsWorkshop", position: { x: -358, y: 41, z: 96 } },
                { type: "giftPacking", position: { x: 152, y: 39, z: 320 } },
                { type: "observatoryTower", position: { x: -455, y: 62, z: -78 } },
                { type: "observatoryTower", position: { x: 495, y: 56, z: 145 } },
                { type: "wrappingLab", position: { x: -405, y: 54, z: 270 } },
                { type: "wrappingLab", position: { x: -145, y: 44, z: 435 } },
                { type: "bakeryPilot", position: { x: 332, y: 48, z: -332 } },
                { type: "giftPacking", position: { x: 158, y: 40, z: 78 } }
            ]
        };

        this.conveyor = {
            start: { x: 10, y: 44.1, z: -10 },
            end: { x: 46, y: 43.2, z: -10 },
            width: 2.3,
            boxCount: 14,
            speed: 4.0
        };

        this.logistics = {
            yardCenter: { x: 104, y: 40, z: 10 },
            helipadPosition: { x: 152, y: 40.1, z: -2 },
            helipadRadius: 8.8
        };

        // 5 Líneas de Teleféricos con pilonas (incluyendo ascenso monumental a la Ciudadela Alta)
        this.cableCars = {
            passengerLine: {
                cabinColor: "christmasRed",
                speed: 0.06,
                cabinCount: 3,
                nodes: [
                    { type: "station", x: -14, y: 42, z: 54, cableY: 48.5 },
                    { type: "pylon", x: -48, y: 28, z: 72, cableY: 49.5 },
                    { type: "station", x: -78, y: 38, z: 84, cableY: 44.6 },
                    { type: "pylon", x: -114, y: 10, z: 104, cableY: 26.0 },
                    { type: "station", x: -152, y: -12, z: 124, cableY: -6.0 }
                ]
            },
            cargoLine: {
                cabinColor: "gold",
                speed: 0.052,
                cabinCount: 3,
                nodes: [
                    { type: "station", x: -90, y: 46, z: -52, cableY: 66.0 },
                    { type: "pylon", x: -12, y: 22, z: -48, cableY: 68.5 },
                    { type: "station", x: 96, y: 40, z: -36, cableY: 61.0 }
                ]
            },
            eastPanoramicLine: {
                cabinColor: "christmasGreen",
                speed: 0.058,
                cabinCount: 3,
                nodes: [
                    { type: "station", x: 140, y: 40, z: 22, cableY: 48.0 },
                    { type: "pylon", x: 184, y: 24, z: 82, cableY: 54.0 },
                    { type: "station", x: 224, y: 38, z: 130, cableY: 46.5 }
                ]
            },
            outerSouthLine: {
                cabinColor: "christmasRed",
                speed: 0.055,
                cabinCount: 3,
                nodes: [
                    { type: "station", x: -112, y: 36, z: 262, cableY: 43.0 },
                    { type: "pylon", x: -176, y: 18, z: 294, cableY: 46.0 },
                    { type: "station", x: -222, y: 37, z: 318, cableY: 43.5 }
                ]
            },
            citadelExpressLine: {
                cabinColor: "gold",
                speed: 0.048,
                cabinCount: 4,
                nodes: [
                    { type: "station", x: -202, y: 45, z: -214, cableY: 55.0 },
                    { type: "pylon", x: -220, y: 58, z: -264, cableY: 71.0 },
                    { type: "station", x: -234, y: 74, z: -312, cableY: 82.5 }
                ]
            }
        };

        this.plaza = {
            center: { x: 24, y: 42, z: 24 },
            treeScale: 1.25
        };

        // 65 Cabañas de madera con troncos reales en villas y terrazas de toda la cordillera
        this.cabins = [
            // Villa Alpina Sur-Oeste (6)
            { x: -102, y: 38, z: 54, rotY: 0.5 }, { x: -86, y: 38, z: 46, rotY: 0.1 },
            { x: -74, y: 38, z: 54, rotY: -0.4 }, { x: -108, y: 38, z: 72, rotY: 1.1 },
            { x: -92, y: 38, z: 82, rotY: 2.6 }, { x: -72, y: 38, z: 72, rotY: -2.2 },
            // Aldea del Bosque Oeste (4)
            { x: -126, y: 41, z: -8, rotY: 0.8 }, { x: -110, y: 41, z: -12, rotY: -0.3 },
            { x: -128, y: 41, z: 14, rotY: 1.5 }, { x: -110, y: 41, z: 16, rotY: -2.4 },
            // Mirador Sur (2)
            { x: -28, y: 35, z: 108, rotY: 0.4 }, { x: -10, y: 35, z: 108, rotY: -0.5 },
            // Gran Villa Navideña Sur (8)
            { x: -136, y: 36, z: 204, rotY: 0.4 }, { x: -118, y: 36, z: 196, rotY: -0.2 },
            { x: -98, y: 36, z: 202, rotY: -0.7 }, { x: -140, y: 36, z: 226, rotY: 1.3 },
            { x: -122, y: 36, z: 244, rotY: 2.9 }, { x: -96, y: 36, z: 238, rotY: -2.4 },
            { x: -84, y: 36, z: 218, rotY: -1.6 }, { x: -112, y: 36, z: 222, rotY: 0.0 },
            // Altos de Corona Noroeste (6)
            { x: -312, y: 44, z: -176, rotY: 0.5 }, { x: -292, y: 44, z: -182, rotY: 0.0 },
            { x: -272, y: 44, z: -174, rotY: -0.6 }, { x: -314, y: 44, z: -146, rotY: 1.4 },
            { x: -290, y: 44, z: -138, rotY: 2.8 }, { x: -268, y: 44, z: -148, rotY: -2.1 },
            // Bosque Oeste Profundo (4)
            { x: -270, y: 42, z: 42, rotY: 0.9 }, { x: -268, y: 42, z: 72, rotY: 1.7 },
            { x: -230, y: 42, z: 82, rotY: -2.5 }, { x: -218, y: 42, z: 66, rotY: -1.2 },
            // Villa Nevada del Oriente (5)
            { x: 398, y: 40, z: 2, rotY: 0.4 }, { x: 422, y: 40, z: -4, rotY: -0.3 },
            { x: 438, y: 40, z: 16, rotY: -1.4 }, { x: 424, y: 40, z: 38, rotY: -2.6 },
            { x: 398, y: 40, z: 34, rotY: 2.1 },
            // Aldea Pinos del Norte (5)
            { x: -412, y: 50, z: -294, rotY: 0.6 }, { x: -390, y: 50, z: -302, rotY: 0.1 },
            { x: -372, y: 50, z: -288, rotY: -0.8 }, { x: -410, y: 50, z: -264, rotY: 1.8 },
            { x: -384, y: 50, z: -260, rotY: 2.7 },
            // Aldea del Mirador Austral (5)
            { x: -264, y: 37, z: 322, rotY: 0.5 }, { x: -242, y: 37, z: 316, rotY: -0.2 },
            { x: -224, y: 37, z: 332, rotY: -1.2 }, { x: -258, y: 37, z: 354, rotY: 2.2 },
            { x: -232, y: 37, z: 352, rotY: -2.5 },
            // Villa Taller Real de Santa Claus (10)
            { x: -428, y: 54, z: 294, rotY: 0.4 }, { x: -408, y: 54, z: 308, rotY: -0.2 },
            { x: -386, y: 54, z: 312, rotY: -0.9 }, { x: -368, y: 54, z: 296, rotY: -1.7 },
            { x: -372, y: 54, z: 274, rotY: -2.4 }, { x: -436, y: 54, z: 272, rotY: 1.5 },
            { x: -422, y: 54, z: 252, rotY: 0.8 }, { x: -388, y: 54, z: 250, rotY: -0.3 },
            { x: -414, y: 54, z: 288, rotY: 2.6 }, { x: -388, y: 54, z: 286, rotY: -2.8 },
            // Terraza Bosque Esmeralda (5)
            { x: -64, y: 30, z: 376, rotY: 0.5 }, { x: -28, y: 30, z: 374, rotY: -0.5 },
            { x: -68, y: 30, z: 412, rotY: 1.8 }, { x: -24, y: 30, z: 414, rotY: -2.2 },
            { x: -45, y: 30, z: 424, rotY: 3.1 },
            // Meseta Real del Cacao + Cumbre Cristalina (5)
            { x: 412, y: 58, z: -130, rotY: 0.6 }, { x: 454, y: 58, z: -128, rotY: -0.5 },
            { x: 472, y: 56, z: 162, rotY: 1.1 }, { x: 514, y: 56, z: 160, rotY: -1.2 },
            { x: 492, y: 56, z: 176, rotY: 2.9 },
            // Villa Luminosa de la Aurora (10)
            { x: 332, y: 48, z: -318, rotY: 0.4 }, { x: 356, y: 48, z: -314, rotY: -0.3 },
            { x: 378, y: 48, z: -326, rotY: -1.1 }, { x: 384, y: 48, z: -352, rotY: -2.1 },
            { x: 368, y: 48, z: -376, rotY: 2.8 }, { x: 342, y: 48, z: -378, rotY: 2.1 },
            { x: 320, y: 48, z: -362, rotY: 1.2 }, { x: 322, y: 48, z: -338, rotY: 0.7 },
            { x: 352, y: 48, z: -346, rotY: -0.6 }, { x: 368, y: 48, z: -340, rotY: -1.7 }
        ];

        this.campfires = [
            { x: -88, y: 38, z: 64 }, { x: -98, y: 38, z: 70 },
            { x: -118, y: 41, z: 4 }, { x: -18, y: 35, z: 98 },
            { x: 18, y: 42, z: 36 }, { x: -110, y: 36, z: 214 },
            { x: -124, y: 36, z: 228 }, { x: -292, y: 44, z: -160 },
            { x: -252, y: 42, z: 64 }, { x: 24, y: 38, z: 238 },
            { x: 416, y: 40, z: 18 }, { x: 426, y: 40, z: 22 },
            { x: -395, y: 50, z: -280 }, { x: -245, y: 37, z: 336 },
            { x: 320, y: 43, z: -180 },
            { x: -405, y: 54, z: 292 }, { x: -392, y: 54, z: 276 },
            { x: -45, y: 30, z: 414 }, { x: 435, y: 58, z: -126 },
            { x: 494, y: 56, z: 162 }, { x: -295, y: 74, z: -322 },
            { x: 345, y: 24, z: 206 }
        ];

        this.candyCanePositions = [
            { x: 14, y: 42, z: 14 }, { x: 34, y: 42, z: 14 }, { x: 14, y: 42, z: 34 }, { x: 34, y: 42, z: 34 },
            { x: -22, y: 42, z: 4 }, { x: -6, y: 42, z: 4 }, { x: 2, y: 44, z: -104 }, { x: 18, y: 44, z: -104 },
            { x: -41, y: 42, z: 34 }, { x: -57, y: 38, z: 48 }, { x: 55, y: 42, z: -12 }, { x: 73, y: 40, z: -12 },
            { x: 4, y: 42, z: -57 }, { x: 4, y: 44, z: -75 }, { x: -80, y: 38, z: 60 }, { x: -96, y: 38, z: 62 },
            { x: -114, y: 41, z: -2 }, { x: -122, y: 41, z: 10 }, { x: -24, y: 35, z: 98 }, { x: 76, y: 39, z: 82 },
            { x: 236, y: 41, z: -4 }, { x: 256, y: 41, z: 4 }, { x: 152, y: 43, z: -164 }, { x: 174, y: 43, z: -164 },
            { x: -114, y: 36, z: 208 }, { x: -104, y: 36, z: 226 }, { x: 32, y: 38, z: 208 }, { x: 64, y: 38, z: 208 },
            { x: -292, y: 44, z: -168 }, { x: -282, y: 44, z: -152 }, { x: 214, y: 38, z: 168 }, { x: -244, y: 42, z: 74 },
            { x: 315, y: 43, z: -182 }, { x: 335, y: 43, z: -182 },
            { x: 406, y: 40, z: 14 }, { x: 426, y: 40, z: 14 },
            { x: -386, y: 50, z: -274 }, { x: -402, y: 50, z: -274 },
            { x: -372, y: 41, z: 112 }, { x: -396, y: 41, z: 112 },
            { x: -236, y: 37, z: 328 }, { x: -254, y: 37, z: 342 },
            { x: 170, y: 39, z: 336 }, { x: 190, y: 39, z: 336 },
            // Anillo 4
            { x: -315, y: 74, z: -326 }, { x: -275, y: 74, z: -326 },
            { x: -242, y: 74, z: -358 }, { x: -242, y: 74, z: -392 },
            { x: 210, y: 64, z: -322 }, { x: 240, y: 64, z: -322 },
            { x: 325, y: 24, z: 206 }, { x: 365, y: 24, z: 206 },
            { x: 420, y: 58, z: -126 }, { x: 450, y: 58, z: -126 },
            { x: 56, y: 26, z: -362 }, { x: 84, y: 26, z: -362 },
            { x: -440, y: 62, z: -56 }, { x: -470, y: 62, z: -56 },
            { x: -420, y: 54, z: 280 }, { x: -390, y: 54, z: 298 },
            { x: -60, y: 30, z: 376 }, { x: -30, y: 30, z: 376 },
            { x: 480, y: 56, z: 132 }, { x: 510, y: 56, z: 132 }
        ];

        this.population = {
            pineCount: 3000,
            slopePineCount: 1350,
            rockCount: 780
        };

        this.railway = {
            speed: 24.0,
            stationPos: { x: 46, y: 42, z: 32 },
            controlPoints: [
                { x: 46, y: 42.3, z: 34 },
                { x: 132, y: 40.3, z: 36 },
                { x: 288, y: 41.3, z: 24 },
                { x: 435, y: 40.3, z: 46 },
                { x: 472, y: 56.3, z: 120 },
                { x: 368, y: 24.3, z: 230 },
                { x: 246, y: 38.3, z: 174 },
                { x: 200, y: 39.3, z: 370 },
                { x: -45, y: 30.3, z: 410 },
                { x: -165, y: 44.3, z: 430 },
                { x: -270, y: 37.3, z: 365 },
                { x: -405, y: 54.3, z: 265 },
                { x: -410, y: 41.3, z: 130 },
                { x: -445, y: 62.3, z: -55 },
                { x: -328, y: 44.3, z: -160 },
                { x: -415, y: 50.3, z: -290 },
                { x: -255, y: 74.3, z: -348 },
                { x: -140, y: 52.3, z: -365 },
                { x: 70, y: 26.3, z: -365 },
                { x: 220, y: 64.3, z: -345 },
                { x: 356, y: 43.3, z: -230 },
                { x: 425, y: 58.3, z: -125 },
                { x: 186, y: 43.3, z: -210 },
                { x: 20, y: 46.3, z: -302 },
                { x: 122, y: 39.3, z: 96 },
                { x: 30, y: 42.3, z: 54 }
            ],
            // Túneles ferroviarios de montaña a lo largo del circuito
            tunnelFractions: [0.16, 0.38, 0.62, 0.84]
        };

        // Ruta aérea de Santa Claus sobrevolando Ciudadela Titán, Complejo Criogénico, Centro y Puerto
        this.santaSleigh = {
            speed: 38,
            flightPoints: [
                { x: 20, y: 74, z: 12 },
                { x: -95, y: 78, z: -65 },
                { x: -145, y: 92, z: -165 },
                { x: -295, y: 122, z: -370 },
                { x: -110, y: 94, z: -315 },
                { x: 225, y: 108, z: -360 },
                { x: 345, y: 90, z: -195 },
                { x: 435, y: 92, z: -120 },
                { x: 475, y: 88, z: 125 },
                { x: 345, y: 64, z: 245 },
                { x: 175, y: 82, z: 325 },
                { x: -45, y: 68, z: 390 },
                { x: -240, y: 84, z: 330 },
                { x: -405, y: 94, z: 275 },
                { x: -435, y: 98, z: -55 },
                { x: -95, y: 74, z: 65 }
            ]
        };

        this.fuelStation = {
            position: { x: 112, y: 40, z: 32 },
            rotY: -0.58
        };

        this.winterPlaza = {
            rinkCenter: { x: 40, y: 42, z: 16 },
            kiosks: [
                { x: 14, y: 42, z: 36, rotY: 0.4, type: "cocoa" },
                { x: 34, y: 42, z: 36, rotY: -0.5, type: "panettone" },
                { x: -106, y: 36, z: 224, rotY: 0.3, type: "cocoa" },
                { x: 246, y: 41, z: 12, rotY: -0.6, type: "panettone" },
                { x: 410, y: 40, z: 18, rotY: 0.5, type: "cocoa" },
                { x: -245, y: 37, z: 334, rotY: -0.4, type: "panettone" },
                { x: -402, y: 54, z: 298, rotY: 0.2, type: "cocoa" },
                { x: -42, y: 30, z: 386, rotY: -0.5, type: "panettone" },
                { x: -270, y: 74, z: -332, rotY: 0.6, type: "cocoa" }
            ],
            snowmen: [
                { x: 20, y: 42, z: 16, rotY: 0.2 }, { x: 30, y: 42, z: 14, rotY: -0.6 },
                { x: -84, y: 38, z: 58, rotY: 0.9 }, { x: -118, y: 41, z: 10, rotY: -0.3 },
                { x: -114, y: 36, z: 212, rotY: 0.4 }, { x: -294, y: 44, z: -154, rotY: -0.5 },
                { x: 28, y: 38, z: 216, rotY: 0.7 }, { x: 242, y: 41, z: 6, rotY: -0.8 },
                { x: 414, y: 40, z: 24, rotY: 0.3 }, { x: -392, y: 50, z: -272, rotY: -0.4 },
                { x: -248, y: 37, z: 342, rotY: 0.9 }, { x: 176, y: 39, z: 330, rotY: -0.6 },
                { x: -398, y: 54, z: 280, rotY: 0.3 }, { x: -380, y: 54, z: 288, rotY: -0.7 },
                { x: -282, y: 74, z: -328, rotY: 0.2 }, { x: 432, y: 58, z: -128, rotY: -0.4 },
                { x: -50, y: 30, z: 405, rotY: 0.8 }, { x: 332, y: 24, z: 208, rotY: -0.3 }
            ],
            lightArches: [
                { x: -4, y: 42, z: 8, rotY: -0.35 },
                { x: 16, y: 42, z: 24, rotY: Math.PI / 2 },
                { x: -50, y: 38, z: 45, rotY: -0.68 },
                { x: -102, y: 36, z: 196, rotY: 0.1 },
                { x: 230, y: 41, z: -12, rotY: Math.PI / 2 },
                { x: 375, y: 40, z: 12, rotY: Math.PI / 2 },
                { x: -216, y: 37, z: 308, rotY: -0.65 },
                { x: -295, y: 74, z: -326, rotY: 0.0 },
                { x: -396, y: 54, z: 256, rotY: 0.1 },
                { x: 472, y: 56, z: 124, rotY: 0.45 },
                { x: 345, y: 24, z: 204, rotY: 0.0 }
            ]
        };

        this.goldenBoxes = [
            { id: "gb1", label: "Caja Dorada · Sala Control Mega 1 (2.º piso)", x: -6, y: 52.0, z: -3 },
            { id: "gb2", label: "Caja Dorada · Torre Espiral Mega 2", x: 20, y: 45.2, z: -129 },
            { id: "gb3", label: "Caja Dorada · Megamegafábrica Corona", x: -142, y: 46.2, z: -178 },
            { id: "gb4", label: "Caja Dorada · Mega-Planta Oriental", x: 265, y: 42.2, z: -32 },
            { id: "gb5", label: "Caja Dorada · Mega-Planta Sur", x: 48, y: 39.2, z: 214 },
            { id: "gb6", label: "Caja Dorada · Mega-Planta Exportadora NE", x: 325, y: 44.2, z: -216 },
            { id: "gb7", label: "Caja Dorada · Ciudadela Suprema Titán (3.er Nivel)", x: -295, y: 84.0, z: -380 },
            { id: "gb8", label: "Caja Dorada · Complejo Criogénico Ártico", x: 225, y: 65.2, z: -365 },
            { id: "gb9", label: "Caja Dorada · Gran Puerto Glaciar Bajo", x: 345, y: 25.2, z: 246 },
            { id: "gb10", label: "Caja Dorada · Villa Taller de Santa", x: -405, y: 55.2, z: 285 },
            { id: "gb11", label: "Caja Dorada · Villa Nevada del Oriente", x: 416, y: 41.0, z: 18 },
            { id: "gb12", label: "Caja Dorada · Meseta Real del Cacao", x: 435, y: 59.2, z: -135 }
        ];

        this.guidedTour = [
            {
                title: "1. Metrópoli de 34 Mesetas Alpinas",
                caption: "Altitudes de 24m a 74m entre glaciares, ciudadelas y 16 picos alpinos.",
                position: { x: 165, y: 350, z: 450 },
                target: { x: -20, y: 46, z: -40 },
                duration: 5.0
            },
            {
                title: "2. Ciudadela Suprema Titán (y = 74m)",
                caption: "La fábrica más gigantesca de toda la cordillera (156m × 104m) con 6 líneas y corona dorada.",
                position: { x: -175, y: 145, z: -255 },
                target: { x: -295, y: 84, z: -385 },
                duration: 5.5
            },
            {
                title: "3. Trineo de Santa y Lluvia de Regalos",
                caption: "Santa recorre las cumbres repartiendo panetones y cajas de regalo 3D por cada meseta.",
                position: { x: 46, y: 88, z: 42 },
                target: { x: 12, y: 74, z: 6 },
                duration: 5.0
            },
            {
                title: "4. Árboles GLB y Regalos Navideños",
                caption: "Plaza con árbol iluminado, árboles navideños escaneados, cajas con lazo y guirnaldas.",
                position: { x: 40, y: 54, z: 44 },
                target: { x: 24, y: 48, z: 24 },
                duration: 5.0
            },
            {
                title: "5. Complejo Criogénico y Puerto Glaciar",
                caption: "Contrastes extremos: reactores árticos a 64m y el Gran Puerto Ferroviario a 24m sobre el hielo.",
                position: { x: 430, y: 105, z: 335 },
                target: { x: 345, y: 32, z: 255 },
                duration: 5.0
            },
            {
                title: "6. Villa Taller Real de Santa Claus",
                caption: "10 cabañas de troncos reales, taller de envolturas, fogatas y árboles navideños.",
                position: { x: -340, y: 92, z: 350 },
                target: { x: -405, y: 56, z: 285 },
                duration: 5.0
            }
        ];

        // Rutas de camiones 100% terrestres sobre carreteras de asfalto y puentes reales, con portales cerrados
        this.trucks = {
            outgoingRoutes: [
                // 1: Nave Despacho Este -> Viaducto -> Túnel Niebla SE
                [
                    { x: 104, y: 40, z: -20 }, { x: 112, y: 40, z: -4 }, { x: 118, y: 40, z: 12 }, { x: 124, y: 40.1, z: 24 },
                    { x: 146, y: 30, z: 52 }, { x: 170, y: 18, z: 82 }, { x: 194, y: 4, z: 114 }, { x: 218, y: -11, z: 144 }
                ],
                // 2: Mega 1 -> Puente Este -> Túnel Niebla SE
                [
                    { x: 6, y: 42, z: -6 }, { x: 40, y: 42, z: -6 }, { x: 54, y: 42, z: -6 }, { x: 74, y: 40, z: -6 },
                    { x: 98, y: 40, z: -6 }, { x: 124, y: 40.1, z: 24 }, { x: 146, y: 30, z: 52 },
                    { x: 170, y: 18, z: 82 }, { x: 194, y: 4, z: 114 }, { x: 218, y: -11, z: 144 }
                ],
                // 3: Garaje Mega 4 Oriental -> Puente Sureste -> Puerto Glaciar -> Túnel Sur
                [
                    { x: 265, y: 41, z: -12 }, { x: 256, y: 41, z: 44 }, { x: 238, y: 38, z: 112 },
                    { x: 225, y: 38, z: 158 }, { x: 266, y: 38, z: 188 }, { x: 286, y: 24, z: 204 },
                    { x: 345, y: 24, z: 288 }, { x: 378, y: 24.1, z: 325 }, { x: 418, y: 14, z: 365 },
                    { x: 458, y: 2, z: 404 }, { x: 498, y: -11, z: 442 }
                ],
                // 4: Garaje Mega 6 NE -> Puente Mega 4 -> Puente Sureste -> Puerto Glaciar -> Túnel Sur
                [
                    { x: 325, y: 43, z: -194 }, { x: 310, y: 43, z: -148 }, { x: 288, y: 41, z: -72 },
                    { x: 265, y: 41, z: -2 }, { x: 256, y: 41, z: 44 }, { x: 238, y: 38, z: 112 },
                    { x: 225, y: 38, z: 158 }, { x: 266, y: 38, z: 188 }, { x: 286, y: 24, z: 204 },
                    { x: 378, y: 24.1, z: 325 }, { x: 458, y: 2, z: 404 }, { x: 498, y: -11, z: 442 }
                ],
                // 5: Bóveda Central de Reservas -> Puente Villa -> Centro -> Palacio Exhibición
                [
                    { x: -175, y: 40, z: 118 }, { x: -140, y: 40, z: 102 }, { x: -120, y: 38, z: 90 },
                    { x: -88, y: 38, z: 68 }, { x: -58, y: 38, z: 52 }, { x: -42, y: 42, z: 38 },
                    { x: 6, y: 42, z: -6 }, { x: 54, y: 42, z: -6 }, { x: 74, y: 40, z: -6 },
                    { x: 144, y: 40, z: 22 }, { x: 162, y: 40, z: 36 }, { x: 185, y: 40, z: 48 }
                ]
            ],
            incomingRoutes: [
                // 6: Túnel Niebla NE -> Muelle Despacho Este
                [
                    { x: 204, y: -11, z: -124 }, { x: 176, y: 6, z: -94 }, { x: 150, y: 22, z: -64 },
                    { x: 128, y: 36, z: -38 }, { x: 116, y: 40.1, z: -28 }, { x: 104, y: 40, z: -20 }
                ],
                // 7: Hangar Logístico Este <-> Palacio Exhibición <-> Garaje Mega 4
                [
                    { x: 116, y: 40, z: -20 }, { x: 144, y: 40, z: 22 }, { x: 162, y: 40, z: 36 },
                    { x: 185, y: 40, z: 48 }, { x: 226, y: 40, z: 32 }, { x: 244, y: 41, z: 16 },
                    { x: 265, y: 41, z: -12 }
                ],
                // 8: Túnel Puerto Glaciar -> Puente Dulcero -> Mega 5 Sur -> Bóveda Reservas
                [
                    { x: 345, y: 24, z: 252 }, { x: 278, y: 24, z: 285 }, { x: 230, y: 39, z: 318 },
                    { x: 180, y: 39, z: 345 }, { x: 142, y: 39, z: 308 }, { x: 96, y: 38, z: 264 },
                    { x: 48, y: 38, z: 222 }
                ],
                // 9: Garaje Ciudadela Suprema Titán -> Puente Norte -> Silos Árticos -> Ciudadela Estrella
                [
                    { x: -295, y: 74, z: -382 }, { x: -208, y: 74, z: -372 }, { x: -186, y: 52, z: -360 },
                    { x: -138, y: 52, z: -348 }, { x: -94, y: 52, z: -318 }, { x: -58, y: 46, z: -292 },
                    { x: 26, y: 46, z: -306 }, { x: 46, y: 26, z: -336 }, { x: 68, y: 26, z: -414 },
                    { x: 66, y: 60, z: -440 }, { x: 65, y: 60, z: -475 }
                ]
            ],
            // Portales y túneles opacos que ocultan nacimiento y llegada de los camiones
            portals: [
                { id: "portal_mega1", label: "DESPACHO CENTRAL", x: 6, y: 42, z: -6, yaw: Math.PI / 2, kind: "garage" },
                { id: "portal_east_depot", label: "TERMINAL LOGÍSTICA", x: 104, y: 40, z: -20, yaw: 0.4, kind: "garage" },
                { id: "portal_exhibition", label: "PALACIO EXHIBICIÓN", x: 185, y: 40, z: 48, yaw: -0.6, kind: "garage" },
                { id: "portal_vault", label: "BÓVEDA RESERVAS", x: -175, y: 40, z: 118, yaw: 0.6, kind: "garage" },
                { id: "portal_mega4", label: "BAHIAS ORIENTE", x: 265, y: 41, z: -12, yaw: -0.4, kind: "garage" },
                { id: "portal_mega6", label: "MUELLE EXPORTACIÓN", x: 325, y: 43, z: -194, yaw: 2.7, kind: "garage" },
                { id: "portal_mega5", label: "NAVE CARGA SUR", x: 48, y: 38, z: 222, yaw: 0.7, kind: "garage" },
                { id: "portal_harbor", label: "TÚNEL PUERTO GLACIAR", x: 345, y: 24, z: 252, yaw: 2.3, kind: "garage" },
                { id: "portal_citadel", label: "COMPUERTA TITÁN", x: -295, y: 74, z: -382, yaw: 1.5, kind: "garage" },
                { id: "portal_northstar", label: "DESPACHO ESTRELLA", x: 65, y: 60, z: -475, yaw: 0.0, kind: "garage" },
                { id: "tunnel_fog_se", label: "TÚNEL VALLE NIEBLA", x: 218, y: -11, z: 144, yaw: -0.7, kind: "tunnel" },
                { id: "tunnel_fog_ne", label: "TÚNEL RUTA NORTE", x: 204, y: -11, z: -124, yaw: 2.4, kind: "tunnel" },
                { id: "tunnel_fog_outer", label: "TÚNEL AUTOPISTA SUR", x: 498, y: -11, z: 442, yaw: -0.8, kind: "tunnel" }
            ]
        };

        // 26+ Robots Trabajadores e Inspectores Navideños + Drones Repartidores
        this.robots = {
            fleet: [
                { id: "mega1-empaque", role: "loader", speed: 3.6, accentColor: 0xeab308, waypoints: [{ x: -2, y: 42.3, z: -10 }, { x: 6, y: 42.3, z: -10 }, { x: 6, y: 42.3, z: -4 }, { x: -2, y: 42.3, z: -4 }] },
                { id: "mega1-taller", role: "technician", speed: 3.2, accentColor: 0xf97316, waypoints: [{ x: -32, y: 42.3, z: -5 }, { x: -22, y: 42.3, z: -5 }, { x: -22, y: 42.3, z: -11 }, { x: -32, y: 42.3, z: -11 }] },
                { id: "mega2-hornos", role: "loader", speed: 3.8, accentColor: 0xdc2626, waypoints: [{ x: 0, y: 44.3, z: -118 }, { x: 22, y: 44.3, z: -118 }, { x: 22, y: 44.3, z: -128 }, { x: 0, y: 44.3, z: -128 }] },
                { id: "mega4-oriente", role: "loader", speed: 4.0, accentColor: 0x22c55e, waypoints: [{ x: 252, y: 41.3, z: -10 }, { x: 278, y: 41.3, z: -10 }, { x: 278, y: 41.3, z: 6 }, { x: 252, y: 41.3, z: 6 }] },
                { id: "mega5-sur", role: "technician", speed: 3.9, accentColor: 0x38bdf8, waypoints: [{ x: 34, y: 38.3, z: 210 }, { x: 62, y: 38.3, z: 210 }, { x: 62, y: 38.3, z: 230 }, { x: 34, y: 38.3, z: 230 }] },
                { id: "mega6-ne", role: "loader", speed: 4.2, accentColor: 0xeab308, waypoints: [{ x: 312, y: 43.3, z: -194 }, { x: 338, y: 43.3, z: -194 }, { x: 338, y: 43.3, z: -214 }, { x: 312, y: 43.3, z: -214 }] },
                { id: "puente-norte", role: "inspector", speed: 5.0, accentColor: 0x38bdf8, waypoints: [{ x: 8, y: 42, z: -42 }, { x: 8, y: 42, z: -56 }, { x: 8, y: 44, z: -76 }, { x: 8, y: 44, z: -98 }, { x: 8, y: 44, z: -76 }, { x: 8, y: 42, z: -56 }] },
                { id: "puente-silos", role: "inspector", speed: 4.5, accentColor: 0x38bdf8, waypoints: [{ x: -36, y: 42, z: -34 }, { x: -44, y: 42, z: -38 }, { x: -68, y: 46, z: -54 }, { x: -82, y: 46, z: -64 }, { x: -68, y: 46, z: -54 }, { x: -44, y: 42, z: -38 }] },
                { id: "puente-este", role: "loader", speed: 5.2, accentColor: 0xdc2626, waypoints: [{ x: 46, y: 42, z: -3 }, { x: 54, y: 42, z: -3 }, { x: 74, y: 40, z: -3 }, { x: 94, y: 40, z: -3 }, { x: 74, y: 40, z: -3 }, { x: 54, y: 42, z: -3 }] },
                { id: "plaza-patrulla", role: "inspector", speed: 4.6, accentColor: 0x22c55e, waypoints: [{ x: 10, y: 42, z: 12 }, { x: 38, y: 42, z: 12 }, { x: 38, y: 42, z: 36 }, { x: 10, y: 42, z: 36 }] },
                { id: "mensajero-villa", role: "loader", speed: 4.4, accentColor: 0xdc2626, waypoints: [{ x: -34, y: 42, z: 32 }, { x: -42, y: 42, z: 38 }, { x: -58, y: 38, z: 52 }, { x: -78, y: 38, z: 62 }, { x: -58, y: 38, z: 52 }, { x: -42, y: 42, z: 38 }] },
                { id: "villa-sur-patrulla", role: "inspector", speed: 4.2, accentColor: 0xf97316, waypoints: [{ x: -128, y: 36, z: 210 }, { x: -96, y: 36, z: 210 }, { x: -96, y: 36, z: 236 }, { x: -128, y: 36, z: 236 }] },
                { id: "villa-oriente", role: "loader", speed: 4.0, accentColor: 0xdc2626, waypoints: [{ x: 402, y: 40, z: 8 }, { x: 430, y: 40, z: 8 }, { x: 430, y: 40, z: 28 }, { x: 402, y: 40, z: 28 }] },
                { id: "chocolateria-carga", role: "loader", speed: 4.1, accentColor: 0xeab308, waypoints: [{ x: 74, y: 39, z: 88 }, { x: 96, y: 39, z: 88 }, { x: 96, y: 39, z: 104 }, { x: 74, y: 39, z: 104 }] },
                { id: "dulcero-austral", role: "technician", speed: 3.8, accentColor: 0x38bdf8, waypoints: [{ x: 164, y: 39, z: 332 }, { x: 194, y: 39, z: 332 }, { x: 194, y: 39, z: 356 }, { x: 164, y: 39, z: 356 }] },
                { id: "empaque-occidente", role: "loader", speed: 4.0, accentColor: 0x22c55e, waypoints: [{ x: -372, y: 41, z: 106 }, { x: -396, y: 41, z: 106 }, { x: -396, y: 41, z: 128 }, { x: -372, y: 41, z: 128 }] },
                { id: "aldea-norte", role: "inspector", speed: 3.9, accentColor: 0xf97316, waypoints: [{ x: -408, y: 50, z: -292 }, { x: -378, y: 50, z: -292 }, { x: -378, y: 50, z: -266 }, { x: -408, y: 50, z: -266 }] },
                { id: "corona-patio", role: "inspector", speed: 4.8, accentColor: 0xeab308, waypoints: [{ x: -190, y: 45, z: -112 }, { x: -95, y: 45, z: -112 }, { x: -95, y: 45, z: -210 }, { x: -190, y: 45, z: -210 }] },
                // Nuevas entidades en Anillo 4
                { id: "citadel-guard-1", role: "inspector", speed: 5.2, accentColor: 0xfbbf24, waypoints: [{ x: -348, y: 74, z: -332 }, { x: -242, y: 74, z: -332 }, { x: -242, y: 74, z: -435 }, { x: -348, y: 74, z: -435 }] },
                { id: "citadel-loader-2", role: "loader", speed: 4.5, accentColor: 0xdc2626, waypoints: [{ x: -325, y: 74, z: -345 }, { x: -265, y: 74, z: -345 }, { x: -265, y: 74, z: -365 }, { x: -325, y: 74, z: -365 }] },
                { id: "cryo-tech-1", role: "technician", speed: 4.3, accentColor: 0x38bdf8, waypoints: [{ x: 185, y: 64, z: -330 }, { x: 265, y: 64, z: -330 }, { x: 265, y: 64, z: -415 }, { x: 185, y: 64, z: -415 }] },
                { id: "harbor-loader-1", role: "loader", speed: 4.8, accentColor: 0x22c55e, waypoints: [{ x: 305, y: 24, z: 210 }, { x: 385, y: 24, z: 210 }, { x: 385, y: 24, z: 295 }, { x: 305, y: 24, z: 295 }] },
                { id: "santa-workshop-bot", role: "loader", speed: 4.2, accentColor: 0xdc2626, waypoints: [{ x: -425, y: 54, z: 260 }, { x: -380, y: 54, z: 260 }, { x: -380, y: 54, z: 306 }, { x: -425, y: 54, z: 306 }] },
                { id: "cocoa-bot", role: "technician", speed: 3.9, accentColor: 0xf59e0b, waypoints: [{ x: 416, y: 58, z: -162 }, { x: 454, y: 58, z: -162 }, { x: 454, y: 58, z: -130 }, { x: 416, y: 58, z: -130 }] },
                { id: "emerald-ranger", role: "inspector", speed: 4.1, accentColor: 0x22c55e, waypoints: [{ x: -64, y: 30, z: 376 }, { x: -24, y: 30, z: 376 }, { x: -24, y: 30, z: 414 }, { x: -64, y: 30, z: 414 }] },
                { id: "sentinel-patrol", role: "inspector", speed: 4.4, accentColor: 0x38bdf8, waypoints: [{ x: -475, y: 62, z: -96 }, { x: -435, y: 62, z: -96 }, { x: -435, y: 62, z: -56 }, { x: -475, y: 62, z: -56 }] }
            ]
        };

        this.cameras = {
            fov: 55,
            near: 0.3,
            far: 7000,
            presets: {
                overview: {
                    position: { x: 175, y: 390, z: 495 },
                    target: { x: -20, y: 46, z: -30 }
                },
                mega1: {
                    position: { x: 10, y: 50, z: 8 },
                    target: { x: -16, y: 45, z: -16 }
                },
                mega2: {
                    position: { x: 16, y: 52, z: -96 },
                    target: { x: 10, y: 48, z: -124 }
                },
                mega3: {
                    position: { x: -185, y: 138, z: -260 },
                    target: { x: -295, y: 84, z: -385 }
                },
                silos: {
                    position: { x: -56, y: 76, z: -30 },
                    target: { x: -96, y: 48, z: -74 }
                },
                logistics: {
                    position: { x: 265, y: 74, z: 335 },
                    target: { x: 345, y: 32, z: 255 }
                },
                village: {
                    position: { x: -340, y: 90, z: 350 },
                    target: { x: -405, y: 58, z: 285 }
                },
                sweets: {
                    position: { x: 46, y: 62, z: 128 },
                    target: { x: 84, y: 41, z: 94 }
                },
                sleigh: {
                    position: { x: 46, y: 86, z: 38 },
                    target: { x: 20, y: 74, z: 12 }
                }
            }
        };
    }
}
