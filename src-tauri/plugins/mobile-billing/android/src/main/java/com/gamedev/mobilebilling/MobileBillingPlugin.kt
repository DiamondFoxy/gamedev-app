package com.gamedev.mobilebilling

import android.app.Activity
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import com.revenuecat.purchases.PurchaseParams
import com.revenuecat.purchases.Purchases
import com.revenuecat.purchases.PurchasesConfiguration
import com.revenuecat.purchases.PurchasesErrorCode
import com.revenuecat.purchases.PurchasesException
import com.revenuecat.purchases.awaitCustomerInfo
import com.revenuecat.purchases.awaitLogIn
import com.revenuecat.purchases.awaitOfferings
import com.revenuecat.purchases.awaitPurchase
import com.revenuecat.purchases.awaitRestore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

@InvokeArg
internal class StoreRequest {
    lateinit var action: String
    lateinit var key: String
    lateinit var userId: String
    lateinit var interval: String
}

@InvokeArg
internal class SessionRequest {
    lateinit var action: String
    var token: String? = null
}
@TauriPlugin
class MobileBillingPlugin(private val activity: Activity): Plugin(activity) {
    private val gate = Mutex()

    @Command
    fun localSession(invoke: Invoke) {
        try {
            val request = invoke.parseArgs(SessionRequest::class.java)
            val prefs = activity.getSharedPreferences("local-session-v1", android.content.Context.MODE_PRIVATE)
            val alias = "game-learning-session-v1"
            val result = JSObject()
            val keys = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
            when (request.action) {
                "delete" -> {
                    check(prefs.edit().clear().commit())
                    if (keys.containsAlias(alias)) keys.deleteEntry(alias)
                }
                "get" -> {
                    val encoded = prefs.getString("encrypted", null)
                    val iv = prefs.getString("iv", null)
                    val key = keys.getKey(alias, null) as? SecretKey
                    if (encoded != null && iv != null && key != null) {
                        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                        cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)))
                        result.put("token", cipher.doFinal(Base64.decode(encoded, Base64.NO_WRAP)).toString(Charsets.UTF_8))
                    }
                }
                "set" -> {
                    val existing = keys.getKey(alias, null) as? SecretKey
                    val key = existing ?: KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
                        init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                            .setKeySize(256)
                            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                            .build())
                    }.generateKey()
                    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                    cipher.init(Cipher.ENCRYPT_MODE, key)
                    val ciphertext = cipher.doFinal(requireNotNull(request.token).toByteArray(Charsets.UTF_8))
                    check(prefs.edit()
                        .putString("encrypted", Base64.encodeToString(ciphertext, Base64.NO_WRAP))
                        .putString("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP)).commit())
                }
                else -> error("Unknown secure storage operation.")
            }
            invoke.resolve(result)
        } catch (_: Exception) {
            invoke.reject("Could not access Android secure storage.")
        }
    }
    @Command
    fun store(invoke: Invoke) {
        val request = invoke.parseArgs(StoreRequest::class.java)
        CoroutineScope(Dispatchers.Main).launch {
            gate.withLock {
                try {
                    if (!Purchases.isConfigured) {
                        Purchases.configure(PurchasesConfiguration.Builder(activity, request.key).appUserID(request.userId).build())
                    }
                    val purchases = Purchases.sharedInstance
                    if (purchases.appUserID != request.userId) purchases.awaitLogIn(request.userId)
                    val result = JSObject()
                    when (request.action) {
                        "prices" -> {
                            val offering = purchases.awaitOfferings().current ?: error("No store offering is configured.")
                            offering.monthly?.let { result.put("monthly", it.product.price.formatted) }
                            offering.annual?.let { result.put("yearly", it.product.price.formatted) }
                            offering.weekly?.let { result.put("weekly", it.product.price.formatted) }
                        }
                        "purchase" -> {
                            val offering = purchases.awaitOfferings().current ?: error("No store offering is configured.")
                            val selected = (when (request.interval) {
                                "yearly" -> offering.annual
                                "weekly" -> offering.weekly
                                else -> offering.monthly
                            })
                                ?: error("This subscription is unavailable in the store.")
                            purchases.awaitPurchase(PurchaseParams.Builder(activity, selected).build())
                        }
                        "restore" -> purchases.awaitRestore()
                        "manage" -> result.put("url", purchases.awaitCustomerInfo().managementURL?.toString()
                            ?: "https://play.google.com/store/account/subscriptions")
                        else -> error("Unknown billing action.")
                    }
                    invoke.resolve(result)
                } catch (error: PurchasesException) {
                    if (error.code == PurchasesErrorCode.PurchaseCancelledError) {
                        invoke.resolve(JSObject().apply { put("cancelled", true) })
                    } else {
                        invoke.reject(error.message ?: "Store billing failed.")
                    }
                } catch (error: Exception) {
                    invoke.reject(error.message ?: "Store billing failed.")
                }
            }
        }
    }
}
