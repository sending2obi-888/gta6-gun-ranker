@file:Suppress("DEPRECATION")

package com.gta6armory.gta6_gun_ranker

import android.accounts.Account
import android.accounts.AccountManager
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import com.google.android.gms.auth.GoogleAuthUtil
import com.google.android.gms.auth.UserRecoverableAuthException
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInClient
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {
    companion object {
        private const val CHANNEL = "com.gta6armory.app/native"
        private const val PREFS_NAME = "gta6_gun_ranker_prefs"
        private const val KEY_EMAIL = "signed_in_email"

        private const val REQ_CHOOSE_ACCOUNT = 8101
        private const val REQ_GOOGLE_SIGN_IN = 8102
        private const val REQ_GOOGLE_CONSENT = 8103

        private const val DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file"
        private const val DRIVE_OAUTH_SCOPES =
            "oauth2:$DRIVE_FILE_SCOPE https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile"
    }

    private var nativeChannel: MethodChannel? = null
    private var pendingSignInResult: MethodChannel.Result? = null
    private var pendingEmail: String = ""
    private var pendingDeepLinkUri: String = ""

    override fun onCreate(savedInstanceState: android.os.Bundle?) {
        super.onCreate(savedInstanceState)
        val initialUri = intent?.data?.toString() ?: ""
        if (initialUri.startsWith("gta6gunranker://")) {
            pendingDeepLinkUri = initialUri
        }
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
        nativeChannel = channel
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "signInWithGoogle" -> startNativeGoogleSso(result)
                "restoreGoogleSession" -> {
                    val invalidateToken = call.argument<String>("invalidateToken")
                    restoreSavedSession(invalidateToken, result)
                }
                "consumePendingDeepLink" -> {
                    val uri = pendingDeepLinkUri
                    pendingDeepLinkUri = ""
                    result.success(uri)
                }
                "signOut" -> {
                    saveEmail("")
                    pendingDeepLinkUri = ""
                    buildGoogleSignInClient().signOut().addOnCompleteListener {
                        result.success(mapOf("signedIn" to false))
                    }
                }
                "readLocalStore" -> {
                    val name = sanitizeFileName(call.argument<String>("name") ?: "default.json")
                    val f = File(filesDir, name)
                    result.success(if (f.exists()) f.readText() else "")
                }
                "writeLocalStore" -> {
                    val name = sanitizeFileName(call.argument<String>("name") ?: "default.json")
                    val json = call.argument<String>("json")
                    val f = File(filesDir, name)
                    if (json == null) {
                        if (f.exists()) f.delete()
                    } else {
                        f.writeText(json)
                    }
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val uriStr = intent.data?.toString() ?: ""
        if (uriStr.startsWith("gta6gunranker://")) {
            pendingDeepLinkUri = uriStr
            nativeChannel?.invokeMethod("onOAuthDeepLink", uriStr)
        }
    }

    private fun sanitizeFileName(raw: String): String {
        val cleaned = raw.replace(Regex("[^a-zA-Z0-9._-]"), "_")
        return cleaned.ifEmpty { "default.json" }
    }

    private fun buildGoogleSignInClient(): GoogleSignInClient {
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestEmail()
            .requestProfile()
            .requestScopes(Scope(DRIVE_FILE_SCOPE))
            .build()
        return GoogleSignIn.getClient(this, gso)
    }

    private fun getSavedEmail(): String {
        return getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_EMAIL, "")?.trim() ?: ""
    }

    private fun saveEmail(email: String) {
        val edit = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
        if (email.isBlank()) edit.remove(KEY_EMAIL) else edit.putString(KEY_EMAIL, email.trim())
        edit.apply()
    }

    private fun startNativeGoogleSso(result: MethodChannel.Result) {
        if (pendingSignInResult != null) {
            result.error("BUSY", "Sign-in already in progress", null)
            return
        }
        pendingSignInResult = result
        try {
            val intent = AccountManager.newChooseAccountIntent(
                null,
                null,
                arrayOf("com.google"),
                null,
                null,
                null,
                null
            )
            startActivityForResult(intent, REQ_CHOOSE_ACCOUNT)
        } catch (_: ActivityNotFoundException) {
            startActivityForResult(buildGoogleSignInClient().signInIntent, REQ_GOOGLE_SIGN_IN)
        } catch (e: Exception) {
            val res = pendingSignInResult
            pendingSignInResult = null
            res?.success(
                mapOf(
                    "signedIn" to false,
                    "fallbackToLoopbackGis" to true,
                    "selectedEmail" to ""
                )
            )
        }
    }

    private fun restoreSavedSession(invalidateToken: String?, result: MethodChannel.Result) {
        val savedEmail = getSavedEmail()
        if (savedEmail.isEmpty()) {
            result.success(mapOf("signedIn" to false))
            return
        }
        mintDriveTokenForAccount(
            email = savedEmail,
            invalidateToken = invalidateToken,
            allowInteractiveConsent = false,
            callback = result
        )
    }

    private fun mintDriveTokenForAccount(
        email: String,
        invalidateToken: String?,
        allowInteractiveConsent: Boolean,
        callback: MethodChannel.Result
    ) {
        val cleanEmail = email.trim()
        pendingEmail = cleanEmail
        Thread {
            try {
                if (!invalidateToken.isNullOrBlank()) {
                    try {
                        GoogleAuthUtil.clearToken(applicationContext, invalidateToken)
                    } catch (_: Exception) {
                    }
                }
                val account = Account(cleanEmail, "com.google")
                val driveToken = GoogleAuthUtil.getToken(
                    applicationContext,
                    account,
                    DRIVE_OAUTH_SCOPES
                )
                saveEmail(cleanEmail)
                runOnUiThread {
                    callback.success(
                        mapOf(
                            "signedIn" to true,
                            "email" to cleanEmail,
                            "displayName" to cleanEmail,
                            "accessToken" to driveToken,
                            "authMethod" to "native_google_sso"
                        )
                    )
                }
            } catch (recoverable: UserRecoverableAuthException) {
                val consentIntent = recoverable.intent
                if (allowInteractiveConsent && consentIntent != null) {
                    runOnUiThread {
                        pendingSignInResult = callback
                        startActivityForResult(consentIntent, REQ_GOOGLE_CONSENT)
                    }
                } else {
                    runOnUiThread {
                        callback.success(
                            mapOf(
                                "signedIn" to false,
                                "selectedEmail" to cleanEmail,
                                "needsConsent" to true
                            )
                        )
                    }
                }
            } catch (_: Exception) {
                // Seamlessly trigger zero-key GIS loopback SSO with the selected Google account
                runOnUiThread {
                    callback.success(
                        mapOf(
                            "signedIn" to false,
                            "fallbackToLoopbackGis" to true,
                            "selectedEmail" to cleanEmail
                        )
                    )
                }
            }
        }.start()
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)

        if (requestCode == REQ_CHOOSE_ACCOUNT) {
            val res = pendingSignInResult ?: return
            pendingSignInResult = null
            if (resultCode == Activity.RESULT_OK && data != null) {
                val email = data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME)?.trim() ?: ""
                if (email.isNotEmpty()) {
                    mintDriveTokenForAccount(
                        email = email,
                        invalidateToken = null,
                        allowInteractiveConsent = true,
                        callback = res
                    )
                    return
                }
            }
            res.success(mapOf("signedIn" to false, "canceled" to true))
            return
        }

        if (requestCode == REQ_GOOGLE_SIGN_IN) {
            val res = pendingSignInResult ?: return
            pendingSignInResult = null
            try {
                val acct = GoogleSignIn.getSignedInAccountFromIntent(data)
                    .getResult(ApiException::class.java)
                val email = acct?.email?.trim() ?: ""
                if (email.isNotEmpty()) {
                    mintDriveTokenForAccount(
                        email = email,
                        invalidateToken = null,
                        allowInteractiveConsent = true,
                        callback = res
                    )
                    return
                }
            } catch (_: Exception) {
            }
            res.success(
                mapOf(
                    "signedIn" to false,
                    "fallbackToLoopbackGis" to true,
                    "selectedEmail" to ""
                )
            )
            return
        }

        if (requestCode == REQ_GOOGLE_CONSENT) {
            val res = pendingSignInResult ?: return
            pendingSignInResult = null
            if (resultCode == Activity.RESULT_OK && pendingEmail.isNotEmpty()) {
                mintDriveTokenForAccount(
                    email = pendingEmail,
                    invalidateToken = null,
                    allowInteractiveConsent = false,
                    callback = res
                )
            } else {
                res.success(mapOf("signedIn" to false, "canceled" to true))
            }
            return
        }
    }
}
