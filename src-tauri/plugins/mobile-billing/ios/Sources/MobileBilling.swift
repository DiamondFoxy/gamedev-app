import Foundation
import RevenueCat
import SwiftRs
import Tauri

struct StoreRequest: Decodable {
    let action: String
    let userId: String
    let key: String
    let interval: String
}

final class MobileBillingPlugin: Plugin {
    private var working = false

    @objc func store(_ invoke: Invoke) {
        Task { @MainActor in
            guard !working else {
                invoke.reject("A store request is already running.")
                return
            }
            working = true
            defer { working = false }
            do {
                let request = try invoke.parseArgs(StoreRequest.self)
                if !Purchases.isConfigured {
                    Purchases.configure(withAPIKey: request.key, appUserID: request.userId)
                }
                let purchases = Purchases.shared
                if purchases.appUserID != request.userId {
                    _ = try await purchases.logIn(request.userId)
                }
                switch request.action {
                case "prices":
                    guard let offering = try await purchases.offerings().current else {
                        invoke.reject("No store offering is configured.")
                        return
                    }
                    var prices: [String: String] = [:]
                    prices["monthly"] = offering.monthly?.localizedPriceString
                    prices["yearly"] = offering.annual?.localizedPriceString
                    prices["weekly"] = offering.weekly?.localizedPriceString
                    invoke.resolve(prices)
                case "purchase":
                    let offering = try await purchases.offerings().current
                    guard let selected = request.interval == "yearly" ? offering?.annual : request.interval == "weekly" ? offering?.weekly : offering?.monthly else {
                        invoke.reject("This subscription is unavailable in the store.")
                        return
                    }
                    let result = try await purchases.purchase(package: selected)
                    invoke.resolve(["cancelled": result.userCancelled])
                case "restore":
                    _ = try await purchases.restorePurchases()
                    invoke.resolve()
                case "manage":
                    let info = try await purchases.customerInfo()
                    invoke.resolve(["url": info.managementURL?.absoluteString ?? "https://apps.apple.com/account/subscriptions"])
                default:
                    invoke.reject("Unknown billing action.")
                }
            } catch {
                invoke.reject(error.localizedDescription)
            }
        }
    }
}

@_cdecl("init_plugin_mobile_billing")
func initPlugin() -> Plugin {
    return MobileBillingPlugin()
}

