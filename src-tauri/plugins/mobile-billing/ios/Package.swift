// swift-tools-version:5.9
import PackageDescription
let package = Package(
    name: "tauri-plugin-mobile-billing",
    platforms: [.iOS(.v15)],
    products: [.library(name: "tauri-plugin-mobile-billing", type: .static, targets: ["MobileBilling"])],
    dependencies: [
        .package(name: "Tauri", path: "../.tauri/tauri-api"),
        .package(url: "https://github.com/RevenueCat/purchases-ios-spm.git", from: "5.40.0"),
    ],
    targets: [
        .target(name: "MobileBilling", dependencies: ["Tauri", .product(name: "RevenueCat", package: "purchases-ios-spm")], path: "Sources")
    ]
)

