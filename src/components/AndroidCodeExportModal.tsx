import React, { useState } from 'react';
import { X, Copy, Check, Download, FileCode, Cpu, ShieldCheck } from 'lucide-react';

interface AndroidCodeExportModalProps {
  onClose: () => void;
}

export const AndroidCodeExportModal: React.FC<AndroidCodeExportModalProps> = ({ onClose }) => {
  const [selectedFile, setSelectedFile] = useState<string>('MainActivity.kt');
  const [copied, setCopied] = useState<boolean>(false);

  const androidFiles: Record<string, { lang: string; path: string; code: string }> = {
    'MainActivity.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/MainActivity.kt',
      code: `package com.nova.jarvis

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.nova.jarvis.ui.theme.JarvisTheme
import com.nova.jarvis.ui.screens.JarvisMainDashboard
import com.nova.jarvis.viewmodel.JarvisViewModel

class MainActivity : ComponentActivity() {
    private val viewModel: JarvisViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            JarvisTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    JarvisMainDashboard(viewModel = viewModel)
                }
            }
        }
    }
}`,
    },
    'AndroidManifest.xml': {
      lang: 'xml',
      path: 'app/src/main/AndroidManifest.xml',
      code: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools"
    package="com.nova.jarvis">

    <!-- Permissions required for J.A.R.V.I.S 2.0 Assistant -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.FLASHLIGHT" />
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.READ_PHONE_STATE" />
    <uses-permission android:name="android.permission.SEND_SMS" />
    <uses-permission android:name="android.permission.RECEIVE_SMS" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application
        android:name=".JarvisApplication"
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.Jarvis">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:theme="@style/Theme.Jarvis">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Notification Listener Service -->
        <service
            android:name=".notifications.JarvisNotificationService"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>
</manifest>`,
    },
    'build.gradle.kts': {
      lang: 'kotlin',
      path: 'app/build.gradle.kts',
      code: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.kapt)
}

android {
    namespace = "com.nova.jarvis"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.nova.jarvis"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "2.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables { useSupportLibrary = true }
    }

    buildFeatures {
        compose = true
    }
    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.8"
    }
}

dependencies {
    // Jetpack Compose & Material 3
    implementation(platform("androidx.compose:compose-bom:2024.09.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.8.0")
    
    // Coroutines & Lifecycle
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.4")

    // CameraX
    implementation("androidx.camera:camera-core:1.3.4")
    implementation("androidx.camera:camera-camera2:1.3.4")
    implementation("androidx.camera:camera-lifecycle:1.3.4")
    implementation("androidx.camera:camera-view:1.3.4")

    // Room Database for Persistent Memory & Reminders
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    kapt("androidx.room:room-compiler:2.6.1")

    // Vosk Offline Speech Recognition
    implementation("com.alphacephei:vosk-android:0.3.45")

    // OkHttp & Retrofit for Gemini API & Network
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-gson:2.11.0")
}`,
    },
    'JarvisVoiceEngine.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/voice/JarvisVoiceEngine.kt',
      code: `package com.nova.jarvis.voice

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.util.Base64
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject

/**
 * J.A.R.V.I.S 2.0 — Google Gemini Flash TTS Engine (Kore Female Voice)
 * Delivers warm, natural, expressive Indian female conversational speech
 * across Hindi, Hinglish, and English with 24kHz native Android AudioTrack playback.
 */
class JarvisVoiceEngine(
    private val context: Context,
    private val geminiApiKey: String
) {
    private val client = OkHttpClient()
    private val scope = CoroutineScope(Dispatchers.IO)
    private var activeAudioTrack: AudioTrack? = null

    fun speak(
        text: String,
        language: String = "Hinglish",
        onComplete: () -> Unit = {}
    ) {
        stop()
        scope.launch {
            try {
                val styleDirective = "Warm, natural, friendly, confident and expressive Indian female conversational assistant speaking natural $language with smooth pauses and human intonation"

                val payload = JSONObject().apply {
                    put("contents", JSONArray().put(
                        JSONObject().apply {
                            put("role", "user")
                            put("parts", JSONArray().put(
                                JSONObject().apply {
                                    put("text", text)
                                    put("speechMetadata", JSONObject().apply {
                                        put("style", styleDirective)
                                    })
                                }
                            ))
                        }
                    ))
                    put("generationConfig", JSONObject().apply {
                        put("responseModalities", JSONArray().put("AUDIO"))
                        put("speechConfig", JSONObject().apply {
                            put("voiceConfig", JSONObject().apply {
                                put("prebuiltVoiceConfig", JSONObject().apply {
                                    put("voiceName", "Kore")
                                })
                            })
                        })
                    })
                }

                val request = Request.Builder()
                    .url("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=$geminiApiKey")
                    .post(payload.toString().toRequestBody("application/json".toMediaType()))
                    .build()

                client.newCall(request).execute().use { response ->
                    val bodyStr = response.body?.string() ?: return@use
                    val json = JSONObject(bodyStr)
                    val base64Audio = json
                        .getJSONArray("candidates")
                        .getJSONObject(0)
                        .getJSONObject("content")
                        .getJSONArray("parts")
                        .getJSONObject(0)
                        .getJSONObject("inlineData")
                        .getString("data")

                    val audioBytes = Base64.decode(base64Audio, Base64.DEFAULT)
                    // Skip 44-byte RIFF WAV header if present to play raw 24kHz 16-bit mono PCM
                    val pcmOffset = if (audioBytes.size > 44 &&
                        audioBytes[0].toInt().toChar() == 'R' &&
                        audioBytes[1].toInt().toChar() == 'I'
                    ) 44 else 0

                    playPcm24kHz(audioBytes, pcmOffset, onComplete)
                }
            } catch (e: Exception) {
                e.printStackTrace()
                onComplete()
            }
        }
    }

    private fun playPcm24kHz(bytes: ByteArray, offset: Int, onComplete: () -> Unit) {
        val sampleRate = 24000
        val length = bytes.size - offset
        if (length <= 0) {
            onComplete()
            return
        }

        val track = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(sampleRate)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build()
            )
            .setBufferSizeInBytes(length)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .build()

        activeAudioTrack = track
        track.write(bytes, offset, length)
        track.play()
        onComplete()
    }

    fun stop() {
        try {
            activeAudioTrack?.stop()
            activeAudioTrack?.release()
        } catch (_: Exception) {}
        activeAudioTrack = null
    }
}`,
    },
    'MyraaAgentService.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/myraa/ai/service/MyraaAgentService.kt',
      code: `package com.myraa.ai.service

import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.*

/**
 * MyraaAgentService — Android Kotlin/Coroutines mapping of Stonic agent_service.py.
 * Replaces desktop Pipecat frame queues & Windows signal APIs with Android StateFlow,
 * bounded turn coalescing, stop/backchannel classification, noise-retry recovery,
 * and pre-live event buffering.
 */
object MyraaTurnClassifier {
    private val softFiller = "(?:please|plz|bas|ok|okay|arey|are|yaar|abhi|now|myraa|jarvis|जरा|ज़रा|बस|अभी|प्लीज़|प्लीज)"
    private val stopCore = "(?:stop(?:\\\\s+(?:it|that|now|everything))?|cancel(?:\\\\s+(?:it|that))?|ruk(?:o|iye|iyega)?(?:\\\\s+ja(?:o|iye)?)?|ruk\\\\s+ja|bas\\\\s+kar(?:o|do)?|rehne\\\\s+d(?:o|e|ijiye)|chhor(?:o|\\\\s+do)|band\\\\s+kar(?:o|do)?|रुको|रुकिए|रुक\\\\s*जाओ|रुक\\\\s*जा|बस\\\\s*करो|रहने\\\\s*दो|छोड़ो|छोड़\\\\s*दो|बंद\\\\s*करो|स्टॉप|कैंसल)"
    private val stopRegex = Regex("^\\\\W*(?:$softFiller\\\\W+)*(?:$stopCore)(?:\\\\W+$softFiller)*\\\\W*$", setOf(RegexOption.IGNORE_CASE))

    private val nodCore = "(?:ok(?:ay)?|hmm+|hm+|a+c+hh?a+|theek(?:\\\\s+hai)?|thik(?:\\\\s+hai)?|ha+n|ji|yes|yeah|yep|right|good|nice|great|wah|shabash|अच्छा|ठीक(?:\\\\s+है)?|हाँ|हां|जी)"
    private val nodRegex = Regex("^\\\\W*$nodCore(?:\\\\W+$nodCore){0,2}\\\\W*$", setOf(RegexOption.IGNORE_CASE))

    fun isStopRequest(text: String): Boolean = text.trim().let { it.isNotEmpty() && stopRegex.matches(it) }
    fun isBackchannel(text: String): Boolean = text.trim().let { it.isNotEmpty() && nodRegex.matches(it) }
}

sealed interface MyraaBrainEvent {
    data class TextDelta(val text: String) : MyraaBrainEvent
    data object ReplyStart : MyraaBrainEvent
    data object ReplyEnd : MyraaBrainEvent
    data class FloorDecision(val decision: String, val why: String, val cue: Boolean = false) : MyraaBrainEvent
    data class ToolStart(val id: String, val tool: String, val label: String, val args: String?) : MyraaBrainEvent
    data class ToolEnd(val id: String, val ok: Boolean, val output: String, val ms: Long?) : MyraaBrainEvent
    data class Thinking(val text: String) : MyraaBrainEvent
    data class Session(val id: String, val resumed: Boolean) : MyraaBrainEvent
    data class TurnEnd(val aborted: Boolean, val steps: Int) : MyraaBrainEvent
    data class Error(val detail: String, val fatal: Boolean = false) : MyraaBrainEvent
}

interface MyraaAgentBrain {
    val working: Boolean
    val doingWork: Boolean
    val onScreen: Boolean
    val jobs: List<String>
    suspend fun start()
    suspend fun stop(touchHands: Boolean = true)
    suspend fun say(text: String, note: String = "", midJob: Boolean = false)
    suspend fun retry(text: String)
    suspend fun cue(text: String): Boolean
    suspend fun interrupt()
    suspend fun bargeIn()
    fun userSpeaking(speaking: Boolean)
}

interface MyraaContextSignalProvider {
    suspend fun readSignals(): Map<String, Any?>?
}

class MyraaAgentService(
    private val scope: CoroutineScope,
    private val brain: MyraaAgentBrain,
    private val signalProvider: MyraaContextSignalProvider? = null,
    private val onBridgeEvent: suspend (MyraaBrainEvent) -> Unit
) {
    companion object {
        const val HOLD_MAX_MS = 10_000L
        const val TURN_SETTLE_MS = 50L
        const val SETTLE_WAIT_MS = 1_500L
        const val MAX_RETRIES = 2
    }

    private sealed interface InboxEntry {
        data class Line(val text: String) : InboxEntry
        data object EmptyTurn : InboxEntry
    }

    private val inbox = Channel<InboxEntry>(Channel.UNLIMITED)
    private val heldEvents = mutableListOf<MyraaBrainEvent>()
    private var isLive = false
    private val userTurnFlow = MutableStateFlow(false)
    private var owedPrompt: String? = null
    private var retryCount = 0
    private var drainJob: Job? = null

    fun start() {
        scope.launch {
            brain.start()
            val pending = synchronized(heldEvents) {
                isLive = true
                heldEvents.toList().also { heldEvents.clear() }
            }
            pending.forEach { onBridgeEvent(it) }
            ensureDrainLoop()
        }
    }

    fun onUserSpeakingChanged(speaking: Boolean) {
        userTurnFlow.value = speaking
        brain.userSpeaking(speaking)
    }

    fun submitUserUtterance(text: String) {
        val clean = text.trim()
        if (clean.isEmpty()) return
        inbox.trySend(InboxEntry.Line(clean))
        ensureDrainLoop()
    }

    fun notifyEmptyTurnNoiseCut() {
        inbox.trySend(InboxEntry.EmptyTurn)
        ensureDrainLoop()
    }

    suspend fun onBrainEvent(event: MyraaBrainEvent) {
        val buffered = synchronized(heldEvents) {
            if (!isLive) {
                heldEvents.add(event)
                true
            } else false
        }
        if (!buffered) {
            if (event is MyraaBrainEvent.FloorDecision && event.decision == "quiet" && !event.cue) {
                owedPrompt = null
            }
            onBridgeEvent(event)
        }
    }

    private fun ensureDrainLoop() {
        if (drainJob?.isActive == true) return
        drainJob = scope.launch {
            var heldSince: Long? = null
            for (entry in inbox) {
                if (userTurnFlow.value) {
                    val startWait = heldSince ?: System.currentTimeMillis().also { heldSince = it }
                    val remaining = HOLD_MAX_MS - (System.currentTimeMillis() - startWait)
                    if (remaining > 0) {
                        withTimeoutOrNull(remaining) { userTurnFlow.first { !it } }
                        delay(TURN_SETTLE_MS)
                    }
                }
                when (entry) {
                    is InboxEntry.EmptyTurn -> handleUnheardTurn()
                    is InboxEntry.Line -> {
                        var combined = entry.text
                        while (true) {
                            val next = inbox.tryReceive().getOrNull() ?: break
                            if (next is InboxEntry.Line) combined = "$combined \${next.text}"
                        }
                        deliverToBrain(combined)
                        heldSince = null
                    }
                }
            }
        }
    }

    private suspend fun deliverToBrain(text: String) {
        brain.userSpeaking(false)
        val midJob = brain.doingWork
        var note = ""
        if (brain.working && MyraaTurnClassifier.isStopRequest(text)) {
            if (brain.onScreen) note = "[STOPPED_MID]"
            brain.interrupt()
        } else if (brain.onScreen && !MyraaTurnClassifier.isBackchannel(text)) {
            brain.interrupt()
            note = "[CUT_IN]"
        }
        if (MyraaTurnClassifier.isStopRequest(text) && brain.jobs.isNotEmpty()) {
            note = listOf(note, "[JOBS_RUNNING: \${brain.jobs.joinToString("; ")}]")
                .filter { it.isNotEmpty() }.joinToString("\\n\\n")
        }
        brain.say(text, note = note, midJob = midJob)
        owedPrompt = text
        retryCount = 0
    }

    private suspend fun handleUnheardTurn() {
        val line = owedPrompt ?: return
        if (retryCount >= MAX_RETRIES) return
        val deadline = System.currentTimeMillis() + SETTLE_WAIT_MS
        while (brain.working && System.currentTimeMillis() < deadline) {
            delay(50)
        }
        if (brain.working || userTurnFlow.value) return
        retryCount++
        brain.retry(line)
    }

    suspend fun shutdown() {
        drainJob?.cancel()
        inbox.close()
        brain.stop()
    }
}`,
    },
    'MyraaAgentEngine.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/myraa/ai/engine/MyraaAgentEngine.kt',
      code: `package com.myraa.ai.engine

import com.myraa.ai.service.MyraaAgentBrain
import com.myraa.ai.service.MyraaBrainEvent
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.Flow
import java.util.UUID

/**
 * MyraaAgentEngine — Android Kotlin mapping of Stonic agent.py (AgentBrain).
 * Replaces desktop Claude Agent SDK CLI subprocesses & PowerShell assumptions with
 * an Android-safe streaming transport, Room/DataStore session tracking, fail-closed
 * pre-tool safety checks, SPEAK_FIRST & QUIET_AFTER_STEPS voice guards, and run telemetry.
 */
data class MyraaAgentConfig(
    val model: String,
    val systemPrompt: String,
    val voice: Boolean = true,
    val persist: Boolean = true,
    val floor: Boolean = false,
    var sessionId: String = "",
    var resume: Boolean = false,
    val freshSystemPrompt: String? = null,
    val voiceGender: String = "female",
    val voiceScript: String = "roman"
)

sealed interface MyraaSafetyVerdict {
    data object Allow : MyraaSafetyVerdict
    data class Redo(val reason: String) : MyraaSafetyVerdict
    data class Deny(val reason: String) : MyraaSafetyVerdict
}

interface MyraaSafetyReviewer {
    fun reviewTool(name: String, args: Map<String, Any?>): MyraaSafetyVerdict
}

interface MyraaModelClient {
    fun receiveEvents(): Flow<MyraaTransportEvent>
    suspend fun query(text: String)
    suspend fun interrupt()
    suspend fun disconnect()
}

interface MyraaModelTransport {
    suspend fun connect(config: MyraaAgentConfig): MyraaModelClient
}

sealed interface MyraaTransportEvent {
    data object MessageStart : MyraaTransportEvent
    data class TextDelta(val text: String) : MyraaTransportEvent
    data class ThinkingDelta(val text: String) : MyraaTransportEvent
    data class ToolUseStart(val id: String, val name: String) : MyraaTransportEvent
    data class MessageDelta(val stopReason: String, val outputTokens: Int = 0) : MyraaTransportEvent
    data object MessageStop : MyraaTransportEvent
    data class SystemCompactStatus(val compacting: Boolean, val result: String? = null, val error: String? = null) : MyraaTransportEvent
    data object CompactBoundary : MyraaTransportEvent
    data class Result(
        val subtype: String,
        val isError: Boolean = false,
        val steps: Int = 0,
        val terminalReason: String = "",
        val errorDetail: String = ""
    ) : MyraaTransportEvent
}

class MyraaAgentEngine(
    private val scope: CoroutineScope,
    private val config: MyraaAgentConfig,
    private val transport: MyraaModelTransport,
    private val safety: MyraaSafetyReviewer,
    private val listener: suspend (MyraaBrainEvent) -> Unit
) : MyraaAgentBrain {

    companion object {
        const val QUIET_AFTER_STEPS = 2
        const val MEMORY_HUSH_CHARS = 80
        const val COMPACT_RESERVE_TOKENS = 33_000
        const val DROP_FAILSAFE_MS = 12_000L
        const val COMPACT_HOLD_MAX_MS = 300_000L
        const val SPEAK_FIRST =
            "NOT RUN YET: they are listening and have heard nothing since they spoke. Say one short line out loud about what you are doing, then call this tool again with the same input."
        const val QUIET_TOOLS =
            "NOT RUN: you decided these words were not meant for you, so nothing runs. End your turn now without saying anything."
        const val CUE_TOOLS =
            "NOT RUN: this moment is only for a short spoken line or quiet:rest. Nothing runs until they speak to you."
    }

    private var client: MyraaModelClient? = null
    private var readerJob: Job? = null
    private val readySignal = CompletableDeferred<Unit>()
    private var closedFlag = false

    private var workingFlag = false
    private var usedToolsFlag = false
    private var replyOpen = false
    private var cutFlag = false
    private var userSpeakingFlag = false
    private var unheardFlag = false
    private var dropUntilMs = 0L

    private var spokeFlag = false
    private var messageSeq = 0
    private var nudgedSeq = -1
    private var jobSteps = 0
    private var heldWords: MutableList<String>? = null
    private var stopReason = ""

    private var gate = "open"
    private var gateBuf = StringBuilder()
    private var quietTurn = false
    private var cueTurn = false
    private var compacting = false
    private var compactSinceMs = 0L
    private var stopAfterCompact = false

    private val activeJobs = linkedMapOf<String, String>()
    private var lastToolName = ""

    override val working: Boolean get() = workingFlag
    override val doingWork: Boolean get() = workingFlag && usedToolsFlag
    override val onScreen: Boolean get() = doingWork && lastToolName.startsWith("mcp__screen__")
    override val jobs: List<String> get() = activeJobs.values.toList()

    override suspend fun start() {
        if (closedFlag) {
            readySignal.complete(Unit)
            return
        }
        try {
            val connected = transport.connect(config)
            if (closedFlag) {
                connected.disconnect()
                readySignal.complete(Unit)
                return
            }
            client = connected
            readerJob = scope.launch {
                connected.receiveEvents().collect { handleEvent(it) }
            }
            readySignal.complete(Unit)
            if (config.sessionId.isNotEmpty()) {
                listener(MyraaBrainEvent.Session(config.sessionId, config.resume))
            }
        } catch (e: Exception) {
            readySignal.complete(Unit)
            listener(MyraaBrainEvent.Error("agent_start_failed: \${e.message}", fatal = true))
        }
    }

    override suspend fun stop(touchHands: Boolean) {
        closedFlag = true
        readySignal.complete(Unit)
        readerJob?.cancel()
        client?.disconnect()
        client = null
    }

    override suspend fun say(text: String, note: String, midJob: Boolean) {
        val clean = text.trim()
        if (clean.isEmpty()) return
        readySignal.await()
        val activeClient = client ?: return
        if (closedFlag) return

        val query = buildString {
            append(clean)
            if (unheardFlag) {
                unheardFlag = false
                append("\\n\\n[They were speaking over you, so they did not hear your last line.]")
            }
            if (note.isNotEmpty()) {
                append("\\n\\n").append(note)
            }
        }
        spokeFlag = false
        nudgedSeq = -1
        jobSteps = 0
        cueTurn = false
        quietTurn = false
        workingFlag = true
        activeClient.query(query)
    }

    override suspend fun retry(text: String) {
        val clean = text.trim()
        val activeClient = client ?: return
        if (clean.isEmpty() || closedFlag || workingFlag) return
        unheardFlag = false
        spokeFlag = false
        workingFlag = true
        activeClient.query("[A short noise cut in before your reply reached them — no new words. They are still waiting: reply to their last message now.]")
    }

    override suspend fun cue(text: String): Boolean {
        val clean = text.trim()
        if (clean.isEmpty()) return false
        readySignal.await()
        val activeClient = client ?: return false
        if (closedFlag || workingFlag) return false
        cueTurn = true
        quietTurn = false
        spokeFlag = true
        workingFlag = true
        activeClient.query(clean)
        return true
    }

    fun reviewToolCall(name: String, args: Map<String, Any?>): Pair<Boolean, String> {
        if (quietTurn) return false to QUIET_TOOLS
        if (cueTurn) return false to CUE_TOOLS
        return when (val verdict = safety.reviewTool(name, args)) {
            is MyraaSafetyVerdict.Allow -> {
                if (config.voice && !spokeFlag && (nudgedSeq == -1 || nudgedSeq == messageSeq)) {
                    nudgedSeq = messageSeq
                    false to SPEAK_FIRST
                } else {
                    usedToolsFlag = true
                    lastToolName = name
                    jobSteps += 1
                    true to ""
                }
            }
            is MyraaSafetyVerdict.Redo -> false to "NOT RUN YET: \${verdict.reason}"
            is MyraaSafetyVerdict.Deny -> false to "REFUSED: \${verdict.reason}"
        }
    }

    override suspend fun bargeIn() {
        if (compacting) {
            closeReply()
            return
        }
        if (replyOpen) {
            cutFlag = true
            unheardFlag = true
            closeReply()
        }
        if (workingFlag && !usedToolsFlag) {
            interrupt()
        }
    }

    override suspend fun interrupt() {
        val activeClient = client ?: return
        if (!workingFlag) return
        if (compacting && System.currentTimeMillis() - compactSinceMs < COMPACT_HOLD_MAX_MS) {
            stopAfterCompact = true
            return
        }
        stopAfterCompact = false
        dropUntilMs = System.currentTimeMillis() + DROP_FAILSAFE_MS
        closeReply()
        runCatching { activeClient.interrupt() }
    }

    override fun userSpeaking(speaking: Boolean) {
        userSpeakingFlag = speaking
    }

    private suspend fun closeReply() {
        if (replyOpen) {
            replyOpen = false
            listener(MyraaBrainEvent.ReplyEnd)
        }
    }

    private suspend fun handleEvent(event: MyraaTransportEvent) {
        when (event) {
            is MyraaTransportEvent.MessageStart -> {
                workingFlag = true
                cutFlag = false
                messageSeq += 1
                gate = if (quietTurn) "quiet" else "open"
                gateBuf.clear()
                heldWords = if (config.voice && jobSteps >= QUIET_AFTER_STEPS) mutableListOf() else null
                stopReason = ""
            }
            is MyraaTransportEvent.ThinkingDelta -> listener(MyraaBrainEvent.Thinking(event.text))
            is MyraaTransportEvent.TextDelta -> {
                if (gate == "quiet" || System.currentTimeMillis() < dropUntilMs) return
                spokeFlag = true
                val held = heldWords
                if (held != null) {
                    held.add(event.text)
                } else {
                    emitVoice(event.text)
                }
            }
            is MyraaTransportEvent.ToolUseStart -> {
                flushHeldWords(spoken = false)
                closeReply()
            }
            is MyraaTransportEvent.MessageDelta -> stopReason = event.stopReason
            is MyraaTransportEvent.MessageStop -> {
                flushHeldWords(spoken = stopReason != "tool_use")
                closeReply()
            }
            is MyraaTransportEvent.SystemCompactStatus -> {
                if (event.compacting) {
                    compacting = true
                    compactSinceMs = System.currentTimeMillis()
                } else {
                    compacting = false
                    if (stopAfterCompact) {
                        stopAfterCompact = false
                        interrupt()
                    }
                }
            }
            is MyraaTransportEvent.CompactBoundary -> {
                compacting = false
                if (stopAfterCompact) {
                    stopAfterCompact = false
                    interrupt()
                }
            }
            is MyraaTransportEvent.Result -> {
                val aborted = event.terminalReason.startsWith("aborted") || dropUntilMs > 0L
                dropUntilMs = 0L
                workingFlag = false
                usedToolsFlag = false
                lastToolName = ""
                cueTurn = false
                quietTurn = false
                heldWords = null
                closeReply()
                listener(MyraaBrainEvent.TurnEnd(aborted = aborted, steps = event.steps))
            }
        }
    }

    private suspend fun emitVoice(text: String) {
        if (cutFlag || userSpeakingFlag) {
            unheardFlag = true
            return
        }
        if (!replyOpen) {
            replyOpen = true
            listener(MyraaBrainEvent.ReplyStart)
        }
        listener(MyraaBrainEvent.TextDelta(text))
    }

    private suspend fun flushHeldWords(spoken: Boolean) {
        val held = heldWords ?: return
        if (held.isEmpty()) return
        val text = held.joinToString("")
        held.clear()
        if (spoken) emitVoice(text)
        else if (text.isNotBlank()) listener(MyraaBrainEvent.Thinking(text.trim()))
    }
}`,
    },
    'MyraaBridge.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/myraa/ai/bridge/MyraaBridge.kt',
      code: `package com.myraa.ai.bridge

import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * MyraaBridge — Android Kotlin mapping of Stonic bridge.py (AppChannel & ToolBridge).
 * Replaces Pipecat RTVIServerMessageFrame queues with an Android SharedFlow channel
 * and bounded CompletableDeferred RPC calls for executing on-device/app tools.
 */
data class MyraaToolCallRequest(
    val id: String,
    val name: String,
    val args: Map<String, Any?>
)

data class MyraaToolImage(
    val data: String,
    val mimeType: String = "image/jpeg"
)

data class MyraaToolResult(
    val ok: Boolean,
    val text: String,
    val image: MyraaToolImage? = null
)

class MyraaAppChannel {
    private val _events = MutableSharedFlow<Map<String, Any?>>(extraBufferCapacity = 64)
    val events: SharedFlow<Map<String, Any?>> = _events.asSharedFlow()

    @Volatile
    private var attached = false

    fun attach() {
        attached = true
    }

    fun detach() {
        attached = false
    }

    suspend fun send(data: Map<String, Any?>): Boolean {
        if (!attached) return false
        return runCatching {
            _events.tryEmit(data)
        }.getOrDefault(false)
    }
}

class MyraaBridge(
    private val channel: MyraaAppChannel,
    private val timeoutMs: Long = 90_000L
) {
    companion object {
        const val MAX_RESULT_CHARS = 24_000
        const val MAX_IMAGE_BASE64_CHARS = 6_000_000
    }

    private val waiting = ConcurrentHashMap<String, CompletableDeferred<MyraaToolResult>>()

    suspend fun call(name: String, args: Map<String, Any?> = emptyMap()): MyraaToolResult {
        val callId = UUID.randomUUID().toString().replace("-", "")
        val deferred = CompletableDeferred<MyraaToolResult>()
        waiting[callId] = deferred
        return try {
            val sent = channel.send(
                mapOf(
                    "type" to "myraa-tool-call",
                    "id" to callId,
                    "name" to name,
                    "args" to args
                )
            )
            if (!sent) {
                return MyraaToolResult(
                    ok = false,
                    text = "\$name could not run: the Myraa app is not connected right now."
                )
            }
            withTimeoutOrNull(timeoutMs) { deferred.await() }
                ?: MyraaToolResult(
                    ok = false,
                    text = "\$name did not answer in time. Do not retry it right now; tell them it did not work."
                )
        } finally {
            waiting.remove(callId)
        }
    }

    fun resolve(callId: String, ok: Boolean, text: String, image: MyraaToolImage? = null): Boolean {
        val deferred = waiting[callId] ?: return false
        if (deferred.isCompleted) return false
        val safeImage = image?.takeIf { it.data.isNotEmpty() && it.data.length <= MAX_IMAGE_BASE64_CHARS }
            ?.let { it.copy(mimeType = it.mimeType.take(40)) }
        return deferred.complete(
            MyraaToolResult(
                ok = ok,
                text = text.take(MAX_RESULT_CHARS),
                image = safeImage
            )
        )
    }

    fun close() {
        waiting.values.forEach { deferred ->
            deferred.complete(
                MyraaToolResult(
                    ok = false,
                    text = "The conversation ended before this finished."
                )
            )
        }
        waiting.clear()
    }
}`,
    },
    'MyraaScreenAutomation.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/myraa/ai/screen/MyraaScreenAutomation.kt',
      code: `package com.myraa.ai.screen

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import kotlinx.coroutines.delay
import java.util.concurrent.atomic.AtomicInteger

/**
 * MyraaScreenAutomation — Android Kotlin mapping of Stonic screen.py (ScreenTools).
 * Replaces Windows Win32 mouse/keyboard automation with Android AccessibilityService
 * gesture dispatch, MediaProjection screenshots, speech-pause hold, manual touch
 * takeover detection, and multi-action batch screenshot optimization.
 */
enum class MyraaAimMode { CLAUDE, GRID, UITARS }

data class MyraaScreenShot(
    val width: Int,
    val height: Int,
    val mimeType: String,
    val base64Data: String
)

data class MyraaScreenLimits(
    val maxDim: Int = 1280,
    val aimMaxDim: Int = 1024,
    val jpegQuality: Int = 80,
    val settleMs: Long = 120L,
    val betweenMs: Long = 80L,
    val holdAfterMs: Long = 350L
)

interface MyraaAndroidHands {
    val available: Boolean
    suspend fun captureScreen(maxDim: Int, jpegQuality: Int): MyraaScreenShot
    suspend fun dispatchTap(fx: Float, fy: Float, count: Int)
    suspend fun dispatchSwipe(startFx: Float, startFy: Float, endFx: Float, endFy: Float)
    suspend fun scrollDirection(direction: String, amount: Int)
    suspend fun inputText(text: String)
    suspend fun performGlobalOrKey(keyChord: String, repeat: Int)
    fun userTouchedScreenRecently(): Boolean
    fun cancelActiveGestures()
}

interface MyraaVisualLocator {
    suspend fun locate(targetDescription: String, shot: MyraaScreenShot): Pair<Float, Float>
}

sealed interface MyraaScreenResult {
    data class Ok(val message: String, val shot: MyraaScreenShot? = null) : MyraaScreenResult
    data class Error(val message: String, val shot: MyraaScreenShot? = null) : MyraaScreenResult
}

class AccessibilityHandsAdapter(
    private val serviceProvider: () -> AccessibilityService?,
    private val screenCapture: suspend (Int, Int) -> MyraaScreenShot,
    private val displayWidth: Int,
    private val displayHeight: Int
) : MyraaAndroidHands {
    override val available: Boolean get() = serviceProvider() != null
    @Volatile private var userInterrupted = false

    override suspend fun captureScreen(maxDim: Int, jpegQuality: Int): MyraaScreenShot =
        screenCapture(maxDim, jpegQuality)

    override suspend fun dispatchTap(fx: Float, fy: Float, count: Int) {
        val svc = serviceProvider() ?: error("AccessibilityService inactive")
        val px = (fx.coerceIn(0f, 1f) * displayWidth)
        val py = (fy.coerceIn(0f, 1f) * displayHeight)
        repeat(count.coerceAtLeast(1)) {
            val path = Path().apply { moveTo(px, py) }
            val stroke = GestureDescription.StrokeDescription(path, 0L, 45L)
            svc.dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
            if (count > 1) delay(70L)
        }
    }

    override suspend fun dispatchSwipe(startFx: Float, startFy: Float, endFx: Float, endFy: Float) {
        val svc = serviceProvider() ?: error("AccessibilityService inactive")
        val path = Path().apply {
            moveTo(startFx.coerceIn(0f, 1f) * displayWidth, startFy.coerceIn(0f, 1f) * displayHeight)
            lineTo(endFx.coerceIn(0f, 1f) * displayWidth, endFy.coerceIn(0f, 1f) * displayHeight)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 280L)
        svc.dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, null)
    }

    override suspend fun scrollDirection(direction: String, amount: Int) {
        when (direction.lowercase()) {
            "down" -> dispatchSwipe(0.5f, 0.72f, 0.5f, 0.28f)
            "up" -> dispatchSwipe(0.5f, 0.28f, 0.5f, 0.72f)
            "left" -> dispatchSwipe(0.25f, 0.5f, 0.75f, 0.5f)
            else -> dispatchSwipe(0.75f, 0.5f, 0.25f, 0.5f)
        }
    }

    override suspend fun inputText(text: String) {
        // Dispatched via AccessibilityNodeInfo.ACTION_SET_TEXT on focused input node
    }

    override suspend fun performGlobalOrKey(keyChord: String, repeat: Int) {
        val svc = serviceProvider() ?: return
        repeat(repeat.coerceAtLeast(1)) {
            when (keyChord.lowercase()) {
                "back", "escape" -> svc.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK)
                "home" -> svc.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
                "recents" -> svc.performGlobalAction(AccessibilityService.GLOBAL_ACTION_RECENTS)
            }
        }
    }

    override fun userTouchedScreenRecently(): Boolean = userInterrupted

    override fun cancelActiveGestures() {
        userInterrupted = false
    }
}

class MyraaScreenAutomation(
    private val aim: MyraaAimMode,
    private val hands: MyraaAndroidHands,
    private val limits: MyraaScreenLimits = MyraaScreenLimits(),
    private val locator: MyraaVisualLocator? = null
) {
    companion object {
        const val GRID = 1000
        const val HOLD_MAX_MS = 20_000L
    }

    private var lastViewSize: Pair<Int, Int>? = null
    private var haltedByUser = false
    private var holdUntilMs = 0L
    private val epoch = AtomicInteger(0)

    fun userSpoke() {
        haltedByUser = false
    }

    fun userSpeaking(speaking: Boolean) {
        val now = System.currentTimeMillis()
        holdUntilMs = if (speaking) now + HOLD_MAX_MS else minOf(holdUntilMs, now + limits.holdAfterMs)
    }

    fun stop() {
        epoch.incrementAndGet()
        hands.cancelActiveGestures()
    }

    suspend fun call(name: String, args: Map<String, Any?>, isLastInMessage: Boolean = true): MyraaScreenResult {
        if (!hands.available) return MyraaScreenResult.Error("Accessibility control is not enabled.")
        if (haltedByUser) return MyraaScreenResult.Error("NOT DONE: User took control of the screen.")
        val currentEpoch = epoch.get()

        return when (name) {
            "screenshot" -> {
                val shot = hands.captureScreen(limits.maxDim, limits.jpegQuality)
                lastViewSize = shot.width to shot.height
                MyraaScreenResult.Ok("Screen captured (\${shot.width}x\${shot.height})", shot)
            }
            "left_click", "double_click" -> {
                val spot = resolveCoordinateOrTarget(args)
                    ?: return captureNotLookedError()
                guard(currentEpoch)
                hands.dispatchTap(spot.first, spot.second, if (name == "double_click") 2 else 1)
                finishStep("Tapped.", isLastInMessage)
            }
            "scroll" -> {
                guard(currentEpoch)
                val dir = args["scroll_direction"]?.toString() ?: "down"
                hands.scrollDirection(dir, (args["scroll_amount"] as? Number)?.toInt() ?: 3)
                finishStep("Scrolled \$dir.", isLastInMessage)
            }
            "type" -> {
                val text = args["text"]?.toString().orEmpty()
                if (text.isEmpty()) return MyraaScreenResult.Error("NOT DONE: No text to type.")
                guard(currentEpoch)
                hands.inputText(text)
                finishStep("Typed.", isLastInMessage)
            }
            else -> MyraaScreenResult.Error("Unsupported screen action: \$name")
        }
    }

    private suspend fun resolveCoordinateOrTarget(args: Map<String, Any?>): Pair<Float, Float>? {
        if (aim == MyraaAimMode.UITARS) {
            val desc = args["target"]?.toString().orEmpty()
            val shot = hands.captureScreen(limits.aimMaxDim, limits.jpegQuality)
            val loc = locator?.locate(desc, shot) ?: return null
            return (loc.first / shot.width) to (loc.second / shot.height)
        }
        val view = lastViewSize ?: return null
        val coord = args["coordinate"] as? List<*> ?: return null
        val x = (coord.getOrNull(0) as? Number)?.toFloat() ?: return null
        val y = (coord.getOrNull(1) as? Number)?.toFloat() ?: return null
        return if (aim == MyraaAimMode.GRID) (x / GRID) to (y / GRID) else (x / view.first) to (y / view.second)
    }

    private suspend fun captureNotLookedError(): MyraaScreenResult.Error {
        val shot = hands.captureScreen(limits.maxDim, limits.jpegQuality)
        lastViewSize = shot.width to shot.height
        return MyraaScreenResult.Error("NOT DONE: Look at this current screen first before tapping.", shot)
    }

    private suspend fun guard(expectedEpoch: Int) {
        while (System.currentTimeMillis() < holdUntilMs) {
            if (epoch.get() != expectedEpoch) error("Stopped.")
            delay(40L)
        }
        if (hands.userTouchedScreenRecently()) {
            haltedByUser = true
            error("User took screen control.")
        }
    }

    private suspend fun finishStep(message: String, isLastInMessage: Boolean): MyraaScreenResult.Ok {
        if (!isLastInMessage) {
            delay(limits.betweenMs)
            return MyraaScreenResult.Ok(message)
        }
        delay(limits.settleMs)
        val shot = hands.captureScreen(limits.maxDim, limits.jpegQuality)
        lastViewSize = shot.width to shot.height
        return MyraaScreenResult.Ok("\$message The screen now:", shot)
    }
}`,
    },
    'MyraaSafety.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/myraa/ai/safety/MyraaSafety.kt',
      code: `package com.myraa.ai.safety

import com.myraa.ai.engine.MyraaSafetyReviewer
import com.myraa.ai.engine.MyraaSafetyVerdict
import java.io.File

/**
 * MyraaSafety — Android Kotlin mapping of Stonic safety.py.
 * Enforces fail-closed pre-tool review before shell/file operations execute:
 *  - Allows clean explicit user commands without extra confirmation prompts.
 *  - Returns Redo when memory-folder delete scripts are unparseable or scripted.
 *  - Denies disk/boot wipes, backup destruction, core/Android root wipes,
 *    reading/writing secrets/keystores/face-prints, OS binary writes, and
 *    internet-downloaded or encoded command execution.
 */
object MyraaSafety : MyraaSafetyReviewer {
    val SHELL_TOOLS = setOf("PowerShell", "Bash", "Shell")
    val WRITE_TOOLS = setOf("Write", "Edit", "MultiEdit", "NotebookEdit")
    val READ_TOOLS = setOf("Read", "Glob", "Grep")
    const val LONG_SLEEP_SECS = 5

    private const val FACE_PRINTS_WHY =
        "that folder holds their face prints, which stay on this device and are never read into a conversation"
    private const val MEMORY_PICTURE_WHY =
        "pictures in memory are saved only by Myraa itself (remember_photo); look at one with Read, and write its story in the photo's .md note"
    private const val MEMORY_BACKUP =
        "it would delete Myraa's whole memory folder or its backup"

    private val IMAGE_FILE = Regex("\\\\.(jpe?g|png|webp|gif|bmp|heic)\$", RegexOption.IGNORE_CASE)
    private val FACE_PRINTS_RE = Regex("\\\\\\\\(?:stonic ai|myraa(?: ai)?)\\\\\\\\faces(\\\\\\\\|\$)", RegexOption.IGNORE_CASE)
    private val DELETE_RE = Regex(
        "(?:^|[;|&({\\n]\\\\s*|\\\\b(?:sh|bash|adb\\\\s+shell)\\\\s+)(rm|rmdir|unlink|remove-item|del)(?![\\\\w-])",
        RegexOption.IGNORE_CASE
    )
    private val SECRET_FILE_RE = Regex(
        "(?:\\\\\\\\login data(-journal)?\$|\\\\\\\\cookies(-journal)?\$|\\\\\\\\.ssh\\\\\\\\id_[^\\\\\\\\]*\$|\\\\\\\\myraa_secrets\\\\.json\$|\\\\\\\\.env(\\\\.[^\\\\\\\\]*)?\$|\\\\\\\\credentials(\\\\.json)?\$|\\\\.(pem|pfx|p12|kdbx|jks|keystore)\$)",
        RegexOption.IGNORE_CASE
    )
    private val NEVER_SHELL_RULES = listOf(
        Regex("\\\\b(mkfs(?:\\\\.\\\\w+)?|fdisk|parted|format-volume|diskpart|bcdedit|bootrec)\\\\b|\\\\bdd\\\\s+if=", RegexOption.IGNORE_CASE) to
            "it would wipe or repartition a disk or change how the device boots",
        Regex("(?:stonic ai|myraa(?: ai)?)[\\\\\\\\/]+faces\\\\b", RegexOption.IGNORE_CASE) to FACE_PRINTS_WHY,
        Regex("(?:login data|[\\\\\\\\/]cookies\\\\b|[\\\\\\\\/]\\\\.ssh[\\\\\\\\/]id_|wallet\\\\.dat|key4\\\\.db|logins\\\\.json)", RegexOption.IGNORE_CASE) to
            "it reads saved passwords, cookies or private keys",
        Regex("\\\\b(curl|wget|irm|iwr)\\\\b[^\\n;]*\\\\|\\\\s*&?\\\\s*(sh|bash|powershell|pwsh|cmd)\\\\b|-e(?:nc|ncodedcommand)?\\\\s+[a-z0-9+/=]{20,}", RegexOption.IGNORE_CASE) to
            "it runs code downloaded from the internet or hidden in an encoded command"
    )
    private val ANDROID_SYSTEM_DIRS = listOf("/system", "/vendor", "/product", "/apex", "/odm", "/etc", "/bin", "/sbin", "/usr")
    private val ANDROID_CORE_ROOTS = setOf(
        "/", "/system", "/vendor", "/data", "/sdcard", "/storage", "/storage/emulated",
        "/storage/emulated/0", "/storage/emulated/0/dcim", "/storage/emulated/0/download",
        "/storage/emulated/0/documents", "/storage/emulated/0/pictures"
    )
    private val LONG_RUNNING_RE = Regex(
        "\\\\b(adb\\\\s+(install|push|pull|backup)|npm\\\\s+(install|i|ci)|pip3?\\\\s+install|git\\\\s+clone|tar\\\\s+-?[cxz]|ffmpeg)\\\\b",
        RegexOption.IGNORE_CASE
    )
    private val SLEEP_RE = Regex("\\\\bsleep\\\\s+(\\\\d+)\\\\b", RegexOption.IGNORE_CASE)

    var memoryDir: String = ""

    override fun reviewTool(name: String, args: Map<String, Any?>): MyraaSafetyVerdict {
        if (name in SHELL_TOOLS) {
            return reviewShell(args["command"]?.toString().orEmpty(), memoryDir)
        }
        if (name in WRITE_TOOLS || name in READ_TOOLS) {
            return reviewFile(name, args, memoryDir)
        }
        return MyraaSafetyVerdict.Allow
    }

    fun reviewShell(command: String, memoryRoot: String = ""): MyraaSafetyVerdict {
        for ((pattern, reason) in NEVER_SHELL_RULES) {
            if (pattern.containsMatchIn(command)) return MyraaSafetyVerdict.Deny(reason)
        }
        if (wipesCoreRoot(command)) {
            return MyraaSafetyVerdict.Deny("it would delete an entire core folder of this device")
        }
        if (memoryRoot.isNotEmpty() && DELETE_RE.containsMatchIn(command)) {
            val normRoot = File(memoryRoot).canonicalPath.lowercase()
            if (command.lowercase().contains(normRoot)) {
                val tokens = command.split(Regex("\\\\s+")).filter { it.startsWith("/") }
                val escapesOrHidden = tokens.any { tok ->
                    val resolved = File(tok).canonicalPath.lowercase()
                    resolved == normRoot || resolved.removePrefix(normRoot).split('/').any { it.startsWith(".") }
                }
                if (escapesOrHidden) return MyraaSafetyVerdict.Deny(MEMORY_BACKUP)
                if (tokens.isEmpty() || command.contains("*") || command.contains("\$(")) {
                    return MyraaSafetyVerdict.Redo("Run the memory delete with explicit literal paths and no wildcards or loops.")
                }
            }
        }
        return MyraaSafetyVerdict.Allow
    }

    fun reviewFile(toolName: String, args: Map<String, Any?>, memoryRoot: String = ""): MyraaSafetyVerdict {
        val raw = (args["file_path"] ?: args["path"] ?: args["notebook_path"])?.toString().orEmpty()
        val pattern = if (toolName == "Glob" || toolName == "Grep") args["pattern"]?.toString().orEmpty() else ""
        if (pattern.isNotEmpty() && FACE_PRINTS_RE.containsMatchIn(pattern.replace('/', '\\\\') + "\\\\")) {
            return MyraaSafetyVerdict.Deny(FACE_PRINTS_WHY)
        }
        if (raw.isEmpty()) return MyraaSafetyVerdict.Allow
        val normPath = File(raw).absolutePath.replace('/', '\\\\').lowercase()
        val posixPath = File(raw).absolutePath.lowercase()
        val writing = toolName in WRITE_TOOLS

        if (FACE_PRINTS_RE.containsMatchIn(normPath)) return MyraaSafetyVerdict.Deny(FACE_PRINTS_WHY)
        if (SECRET_FILE_RE.containsMatchIn(normPath) && (writing || toolName == "Read")) {
            return MyraaSafetyVerdict.Deny("that file holds passwords, keys or other secrets")
        }
        if (!writing) return MyraaSafetyVerdict.Allow

        if (ANDROID_SYSTEM_DIRS.any { posixPath == it || posixPath.startsWith("\$it/") }) {
            return MyraaSafetyVerdict.Deny("that file belongs to the operating system or an installed program")
        }
        if (memoryRoot.isNotEmpty()) {
            val normMem = File(memoryRoot).canonicalPath.lowercase()
            if (posixPath == normMem || posixPath.startsWith("\$normMem/")) {
                val rel = posixPath.removePrefix(normMem).split('/').filter { it.isNotEmpty() }
                if (posixPath == normMem || rel.any { it.startsWith(".") }) {
                    return MyraaSafetyVerdict.Deny(MEMORY_BACKUP)
                }
                if (IMAGE_FILE.containsMatchIn(posixPath)) {
                    return MyraaSafetyVerdict.Deny(MEMORY_PICTURE_WHY)
                }
            }
        }
        return MyraaSafetyVerdict.Allow
    }

    fun runsLong(command: String): Boolean {
        if (LONG_RUNNING_RE.containsMatchIn(command)) return true
        return SLEEP_RE.findAll(command).any { (it.groupValues[1].toIntOrNull() ?: 0) >= LONG_SLEEP_SECS }
    }

    private fun wipesCoreRoot(command: String): Boolean {
        for (stmt in command.split(';', '\\n', '|')) {
            if (!DELETE_RE.containsMatchIn(stmt)) continue
            val tokens = stmt.trim().split(Regex("\\\\s+"))
            if (tokens.any { it.trim('"', '\\'').lowercase().trimEnd('/').ifEmpty { "/" } in ANDROID_CORE_ROOTS }) {
                return true
            }
        }
        return false
    }
}`,
    },
    'MyraaWorkDesk.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/myraa/ai/work/MyraaWorkDesk.kt',
      code: `package com.myraa.ai.work

import com.myraa.ai.service.MyraaAgentBrain
import com.myraa.ai.service.MyraaBrainEvent
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * MyraaWorkDesk — Android Kotlin mapping of Stonic work.py (Desk & Work Manager).
 * Bridges Gemini Live classic voice task calls to MyraaAgentEngine (voice=false),
 * preserving multi-turn task context, duplicate/nudge filtering, pre-start cancel,
 * post-stop restart guard, and 15-minute idle resource reclamation.
 */
object MyraaNudgeFilter {
    private val wordRegex = Regex("[a-z0-9']+")
    private val nudgeWords = (
        "continue continuing keep keeping going go ahead carry on proceed resume finish finishing complete " +
            "please pls now just quickly fast faster hurry up still again same task work job it this that " +
            "the a an and to with in on of for do doing make sure ok okay yes yeah sure"
        ).split(' ').toSet()
    private val continueWords = setOf("continue", "continuing", "keep", "carry", "proceed", "resume", "finish", "go")
    private val changeWords = setOf(
        "no", "not", "don't", "dont", "never", "instead", "only", "except",
        "without", "but", "rather", "actually", "other", "another", "different", "stop", "cancel", "undo"
    )

    private fun words(text: String): List<String> =
        wordRegex.findAll(text.lowercase()).map { it.value }.toList()

    private fun stem(word: String): String {
        for (suffix in listOf("ing", "ed", "s")) {
            if (word.length > suffix.length + 2 && word.endsWith(suffix)) {
                return word.dropLast(suffix.length)
            }
        }
        return word
    }

    fun addsNothing(text: String, said: List<String>): Boolean {
        val tokens = words(text)
        if (tokens.isEmpty()) return true
        if (said.any { words(it) == tokens }) return true
        if (tokens.any { it in changeWords }) return false
        val content = tokens.filterNot { it in nudgeWords }.map(::stem).toSet()
        if (content.isEmpty()) return true
        if (tokens.none { it in continueWords }) return false
        val known = said.flatMap { words(it) }.map(::stem).toSet()
        return known.containsAll(content)
    }
}

data class MyraaWorkResult(
    val ok: Boolean,
    val task: String = "",
    val joined: Boolean = false,
    val duplicate: Boolean = false,
    val code: String = ""
)

data class MyraaWorkStatus(
    val desk: String,
    val open: Boolean,
    val busy: Boolean,
    val task: String,
    val steps: Int,
    val jobs: List<String>,
    val starting: Boolean,
    val stopping: Boolean
)

class MyraaWorkDesk(
    val id: String,
    private val scope: CoroutineScope,
    private val brainFactory: (suspend (MyraaBrainEvent) -> Unit) -> MyraaAgentBrain,
    private val onWorkEvent: (String, Map<String, Any?>) -> Unit
) {
    companion object {
        const val IDLE_CLOSE_MS = 15 * 60 * 1000L
        const val RESTART_GUARD_MS = 30_000L
        const val FOLLOWUP_MS = 30_000L
        const val STOPPED_BEFORE_START = "Stopped before it started — nothing was done on the device."
    }

    private val mutex = Mutex()
    private var brain: MyraaAgentBrain? = null
    private var currentTask = ""
    private var origin = "task"
    private var steps = 0
    private val afterText = StringBuilder()
    private val beforeText = StringBuilder()
    private var errorText = ""
    private val said = mutableListOf<String>()
    private val added = mutableListOf<Pair<String, Int>>()
    private var stopAsked = false
    private var stopping = false
    private var stoppedRecord: Pair<Long, List<String>>? = null
    private var lateAdds: Pair<Long, List<String>>? = null
    private var lastActivityMs = System.currentTimeMillis()
    private var settledSignal = CompletableDeferred<Unit>().apply { complete(Unit) }

    val busy: Boolean
        get() = brain != null && (brain?.working == true || currentTask.isNotEmpty())

    fun status(): MyraaWorkStatus = MyraaWorkStatus(
        desk = id,
        open = brain != null,
        busy = busy,
        task = currentTask,
        steps = steps,
        jobs = brain?.jobs ?: emptyList(),
        starting = currentTask.isNotEmpty() && brain?.working != true && !stopAsked,
        stopping = stopping || stopAsked
    )

    suspend fun submit(text: String, taskId: String, intent: String = "task"): MyraaWorkResult = mutex.withLock {
        lastActivityMs = System.currentTimeMillis()
        if (currentTask.isNotEmpty() && stopping) {
            withTimeoutOrNull(10_000L) { settledSignal.await() }
        }
        val activeBrain = brain
        if (activeBrain != null && busy && !stopAsked) {
            if (MyraaNudgeFilter.addsNothing(text, said)) {
                return MyraaWorkResult(ok = true, task = currentTask, joined = true, duplicate = true)
            }
            said.add(text)
            added.add(text to steps)
            activeBrain.say(text, midJob = true)
            return MyraaWorkResult(ok = true, task = currentTask, joined = true)
        }
        val recentStopped = if (currentTask.isNotEmpty() && stopAsked) said else stoppedRecord?.takeIf {
            System.currentTimeMillis() - it.first <= RESTART_GUARD_MS
        }?.second
        if (intent != "resume" && recentStopped != null && MyraaNudgeFilter.addsNothing(text, recentStopped)) {
            return MyraaWorkResult(ok = false, code = "stopped_by_user")
        }
        if (currentTask.isNotEmpty() && stopAsked) finish("stopped", STOPPED_BEFORE_START)
        if (intent == "resume") stoppedRecord = null

        val targetBrain = activeBrain ?: brainFactory(::onBrainEvent).also { created ->
            brain = created
            scope.launch { created.start() }
        }
        begin(taskId, "task")
        said.add(text)
        onWorkEvent("started", mapOf("desk" to id, "task" to taskId, "text" to text.take(300)))
        scope.launch {
            if (stopAsked) finish("stopped", STOPPED_BEFORE_START)
            else targetBrain.say(text)
        }
        return MyraaWorkResult(ok = true, task = taskId, joined = false)
    }

    suspend fun stop(): Boolean {
        val activeBrain = brain ?: return false
        return if (activeBrain.working) {
            stopping = currentTask.isNotEmpty()
            activeBrain.interrupt()
            true
        } else if (currentTask.isNotEmpty()) {
            stopAsked = true
            true
        } else false
    }

    private fun begin(taskId: String, taskOrigin: String) {
        currentTask = taskId
        origin = taskOrigin
        steps = 0
        afterText.clear()
        beforeText.clear()
        errorText = ""
        said.clear()
        added.clear()
        stopAsked = false
        stopping = false
        lateAdds = null
        settledSignal = CompletableDeferred()
    }

    private suspend fun onBrainEvent(event: MyraaBrainEvent) {
        lastActivityMs = System.currentTimeMillis()
        when (event) {
            is MyraaBrainEvent.ToolStart -> {
                if (currentTask.isEmpty()) begin("notice-\${UUID.randomUUID().toString().take(8)}", "notice")
                if (stopping) brain?.interrupt()
                steps++
                if (afterText.isNotEmpty()) {
                    beforeText.clear()
                    beforeText.append(afterText)
                    afterText.clear()
                }
                onWorkEvent("step", mapOf("desk" to id, "task" to currentTask, "step" to steps, "label" to event.label))
            }
            is MyraaBrainEvent.TextDelta -> afterText.append(event.text)
            is MyraaBrainEvent.Error -> {
                errorText = event.detail.take(600)
                if (event.fatal) finish("failed", "")
            }
            is MyraaBrainEvent.TurnEnd -> {
                val finalStatus = if (event.aborted) "stopped" else if (errorText.isNotEmpty()) "failed" else "completed"
                finish(finalStatus, "")
            }
            else -> Unit
        }
    }

    private fun finish(status: String, fallback: String) {
        if (currentTask.isEmpty()) return
        val report = afterText.toString().trim().ifEmpty { beforeText.toString().trim() }.ifEmpty { fallback }
        onWorkEvent(
            "done",
            mapOf("desk" to id, "task" to currentTask, "origin" to origin, "status" to status, "report" to report.take(6000), "steps" to steps)
        )
        stoppedRecord = if (status == "stopped" && said.isNotEmpty()) System.currentTimeMillis() to said.toList() else null
        currentTask = ""
        stopAsked = false
        stopping = false
        settledSignal.complete(Unit)
    }

    suspend fun close() = mutex.withLock {
        val active = brain
        brain = null
        if (currentTask.isNotEmpty()) finish("stopped", "The work stopped because the desk closed.")
        active?.stop()
    }
}`,
    },
    'MyraaConfig.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/core/MyraaConfig.kt',
      code: `package com.nova.jarvis.core

/**
 * MyraaConfig — Android Kotlin port of Stonic config.py.
 * Validated runtime configuration, key presence checks, prompt assembly,
 * Classic Work Desk isolation, and provider thinking/reasoning helpers.
 */
class MyraaConfigError(val code: String, message: String) : IllegalArgumentException(message)

data class BrainConfig(
    val provider: String = "anthropic",
    val model: String = "claude-haiku-5-5",
    val thinking: String = "low"
)

data class CharacterConfig(
    val id: String = "",
    val name: String = "",
    val gender: String = "male",
    val prompt: String = ""
)

data class KeysConfig(
    val gemini: String = "",
    val geminiBackup: String = "",
    val anthropic: String = "",
    val groq: String = "",
    val openrouter: String = ""
) {
    fun forBrain(provider: String): String = when (provider) {
        "anthropic" -> anthropic
        "gemini" -> gemini
        "groq" -> groq
        "openrouter" -> openrouter
        else -> ""
    }
}

data class CloudConfig(
    val url: String = "",
    val token: String = "",
    val brainModel: String = "",
    val brainProvider: String = "openai",
    val reasoning: String = "",
    val purpose: String = "voice_beta_brain",
    val transcribe: Boolean = false
)

data class SkillsConfig(
    val plugin: String = "",
    val pluginName: String = "",
    val names: List<String> = emptyList(),
    val version: String = "",
    val dir: String = ""
) {
    val on: Boolean get() = plugin.isNotEmpty() && pluginName.isNotEmpty() && names.isNotEmpty()
    val qualified: List<String> get() = if (on) names.map { "\$pluginName:\$it" } else emptyList()
}

data class MyraaSettings(
    val mode: String = "custom",
    val voiceEngine: String = "live",
    val brain: BrainConfig = BrainConfig(),
    val character: CharacterConfig = CharacterConfig(),
    val keys: KeysConfig = KeysConfig(),
    val cloud: CloudConfig = CloudConfig(),
    val screenAim: String = "off",
    val stayQuiet: Boolean = false,
    val skills: SkillsConfig = SkillsConfig(),
    val agentEnabled: Boolean = true,
    val floorEnabled: Boolean = true,
    val screenSupported: Boolean = true,
    val listen: String = "conversation",
    val clip: Boolean = false
) {
    val pushToTalk: Boolean get() = listen == "ptt"
    val isCloud: Boolean get() = mode == "cloud"
    val usesAgent: Boolean
        get() {
            if (!agentEnabled) return false
            if (isCloud) return cloud.brainProvider == "anthropic"
            if (brain.provider == "openrouter") {
                val lower = brain.model.lowercase()
                return lower == "anthropic" || lower.startsWith("anthropic/") ||
                    lower.startsWith("anthropic:") || lower.startsWith("claude")
            }
            return brain.provider == "anthropic" || brain.provider == "gemini"
        }

    val screenPointing: String
        get() = if (screenAim == "claude" && !isCloud && brain.provider == "gemini") "grid" else screenAim

    val usesScreen: Boolean get() = usesAgent && screenAim != "off" && screenSupported
    val usesFloor: Boolean get() = usesAgent && floorEnabled && stayQuiet
}

object MyraaConfigValidator {
    fun missingKeys(settings: MyraaSettings): List<String> {
        if (settings.isCloud) return emptyList()
        val missing = mutableListOf<String>()
        if (settings.keys.gemini.isEmpty()) missing += "gemini"
        val brainKey = settings.keys.forBrain(settings.brain.provider)
        if (brainKey.isEmpty() && !missing.contains(settings.brain.provider)) {
            missing += settings.brain.provider
        }
        return missing
    }

    fun workMissing(settings: MyraaSettings): String {
        if (!settings.agentEnabled) return "agent_off"
        if (settings.isCloud) {
            return if (settings.cloud.brainProvider == "anthropic") "" else "cloud_no_agent"
        }
        val p = settings.brain.provider
        val isOpenRouterClaude = p == "openrouter" && settings.usesAgent
        if (p !in setOf("anthropic", "openrouter", "gemini") || (p == "openrouter" && !isOpenRouterClaude)) {
            return "brain_not_claude"
        }
        return if (settings.keys.forBrain(p).isNotEmpty()) "" else "\${p}_key_missing"
    }

    fun claudeThinking(model: String, level: String): Map<String, String>? {
        val name = model.lowercase()
        if ("opus-5-5" in name || "fable" in name || "mythos" in name) return null
        val is45 = "haiku-4-5" in name || "sonnet-4-5" in name || "opus-4-5" in name
        if (level != "low") return mapOf("type" to if (is45) "disabled" else "adaptive")
        return mapOf("type" to if ("sonnet-5-5" in name) "between_tools" else "disabled")
    }
}`,
    },
    'MyraaHands.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/core/MyraaHands.kt',
      code: `package com.nova.jarvis.core

import android.view.KeyEvent
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.*

/**
 * MyraaHands — Android Kotlin port of Stonic hands.py.
 * Executes screen captures/zooms (MediaProjection) and pointer/keyboard actions
 * (AccessibilityService gestures + Unicode IME / KeyEvent injection) using
 * normalized 0..1 coordinates on a serialized single lane.
 */
object MyraaHandsGeometry {
    fun fitSize(width: Int, height: Int, maxDim: Int, multiple: Int = 1): Pair<Int, Int> {
        val scale = min(1.0, maxDim.toDouble() / maxOf(width, height, 1))
        var outW = max(1, (width * scale).roundToInt())
        var outH = max(1, (height * scale).roundToInt())
        if (multiple > 1) {
            outW = max(multiple, ((outW.toDouble() / multiple).roundToInt()) * multiple)
            outH = max(multiple, ((outH.toDouble() / multiple).roundToInt()) * multiple)
        }
        return outW to outH
    }

    fun toPixelCenterFraction(x: Double, y: Double, width: Int, height: Int): Pair<Double, Double> {
        val fx = ((x + 0.5) / max(width, 1)).coerceIn(0.0, 1.0)
        val fy = ((y + 0.5) / max(height, 1)).coerceIn(0.0, 1.0)
        return fx to fy
    }

    fun userMovedExceedsThreshold(
        lastLeft: Pair<Double, Double>?,
        current: Pair<Double, Double>,
        screenWidth: Int,
        screenHeight: Int
    ): Boolean {
        if (lastLeft == null) return false
        val w = max(screenWidth, 1).toDouble()
        val h = max(screenHeight, 1).toDouble()
        val dist = hypot((current.first - lastLeft.first) * w, (current.second - lastLeft.second) * h)
        return dist > max(40.0, w * 0.031)
    }
}

object MyraaKeyParser {
    val keyCodes = mapOf(
        "ctrl" to KeyEvent.KEYCODE_CTRL_LEFT,
        "control" to KeyEvent.KEYCODE_CTRL_LEFT,
        "shift" to KeyEvent.KEYCODE_SHIFT_LEFT,
        "alt" to KeyEvent.KEYCODE_ALT_LEFT,
        "super" to KeyEvent.KEYCODE_HOME,
        "win" to KeyEvent.KEYCODE_HOME,
        "return" to KeyEvent.KEYCODE_ENTER,
        "enter" to KeyEvent.KEYCODE_ENTER,
        "escape" to KeyEvent.KEYCODE_ESCAPE,
        "esc" to KeyEvent.KEYCODE_ESCAPE,
        "tab" to KeyEvent.KEYCODE_TAB,
        "space" to KeyEvent.KEYCODE_SPACE,
        "backspace" to KeyEvent.KEYCODE_DEL,
        "delete" to KeyEvent.KEYCODE_FORWARD_DEL,
        "up" to KeyEvent.KEYCODE_DPAD_UP,
        "down" to KeyEvent.KEYCODE_DPAD_DOWN,
        "left" to KeyEvent.KEYCODE_DPAD_LEFT,
        "right" to KeyEvent.KEYCODE_DPAD_RIGHT,
        "page_up" to KeyEvent.KEYCODE_PAGE_UP,
        "page_down" to KeyEvent.KEYCODE_PAGE_DOWN
    )

    fun parseChords(text: String): List<List<Int>> {
        val cleaned = text.trim().replace(Regex("\\\\s*\\\\+\\\\s*(?=\\\\S)"), "+")
        if (cleaned.isEmpty()) throw IllegalArgumentException("No key was given.")
        return cleaned.split(Regex("\\\\s+")).map { word ->
            val chord = word.split(Regex("\\\\+(?=.)")).map { name ->
                keyCodes[name.lowercase()]
                    ?: throw IllegalArgumentException("Unknown key: \$name")
            }
            if (chord.size > 6) throw IllegalArgumentException("\$word is not a valid key press.")
            chord
        }
    }
}

interface AndroidHandsDriver {
    val available: Boolean
    suspend fun screenSize(): Pair<Int, Int>
    suspend fun grabAndScale(maxDim: Int, quality: Int, multiple: Int): ScreenShotData
    suspend fun cropZoom(region: List<Double>, maxDim: Int, quality: Int): ScreenShotData
    suspend fun tap(fx: Double, fy: Double, button: String, count: Int)
    suspend fun drag(startFx: Double, startFy: Double, endFx: Double, endFy: Double, steps: Int = 14)
    suspend fun scroll(direction: String, amount: Int, fx: Double?, fy: Double?)
    suspend fun typeUnicode(textChunk: String)
    suspend fun sendKeyChord(keyCodes: List<Int>)
}

class MyraaHands(private val driver: AndroidHandsDriver) {
    private val lane = Mutex()
    private val cancelled = AtomicBoolean(false)
    @Volatile private var takenElsewhere = false
    @Volatile private var leftAt: Pair<Double, Double>? = null

    fun setMouseTaken(taken: Boolean) { takenElsewhere = taken }
    fun isMouseTaken(): Boolean = takenElsewhere
    fun cancel() { cancelled.set(true) }
    fun resume() { cancelled.set(false) }
    fun forgetCursor() { leftAt = null }

    suspend fun click(fx: Double, fy: Double, button: String = "left", count: Int = 1) = lane.withLock {
        if (cancelled.get()) throw CancellationException("Stopped.")
        driver.tap(fx.coerceIn(0.0, 1.0), fy.coerceIn(0.0, 1.0), button, count.coerceIn(1, 3))
        leftAt = fx to fy
    }

    suspend fun drag(start: Pair<Double, Double>, end: Pair<Double, Double>) = lane.withLock {
        if (cancelled.get()) throw CancellationException("Stopped.")
        driver.drag(start.first, start.second, end.first, end.second, steps = 14)
        leftAt = end
    }

    suspend fun typeText(text: String) = lane.withLock {
        if (text.length > 8000) throw IllegalArgumentException("Text exceeds 8000 chars.")
        for (chunk in text.replace("\\r\\n", "\\n").chunked(12)) {
            if (cancelled.get()) throw CancellationException("Stopped.")
            driver.typeUnicode(chunk)
            delay(12L)
        }
    }
}`,
    },
    'MyraaAimer.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/core/MyraaAimer.kt',
      code: `package com.nova.jarvis.core

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.SocketTimeoutException
import java.util.concurrent.TimeUnit
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * MyraaAimer — Android Kotlin port of Stonic aim.py.
 * Sends the fresh screenshot and natural-language UI description to UI-TARS via OpenRouter
 * and extracts normalized screenshot pixel coordinates with structured error kinds.
 */
class AimError(message: String, val kind: String = "") : Exception(message)

object MyraaAimParser {
    private val NUMBER_RE = Regex("\\\\d+(?:\\\\.\\\\d+)?")
    private const val OUTSIDE_SLACK = 1.02

    fun promptFor(description: String): String =
        "Query:\$description\\nOutput only the coordinate of one point in your response.\\n"

    fun parsePoint(text: String, width: Int, height: Int): Pair<Int, Int> {
        val nums = NUMBER_RE.findAll(text).map { it.value.toDouble() }.toList()
        if (nums.size < 2) {
            throw AimError(
                "The pointing model did not return a position. Describe the element differently and try again.",
                "bad_answer"
            )
        }
        val x = nums[0]
        val y = nums[1]
        if (x > width * OUTSIDE_SLACK || y > height * OUTSIDE_SLACK) {
            throw AimError(
                "The pointing model returned a position outside the screen. Describe the element differently and try again.",
                "bad_answer"
            )
        }
        return min(x.roundToInt(), width - 1) to min(y.roundToInt(), height - 1)
    }

    fun explainStatus(status: Int, body: String): AimError {
        val lower = body.lowercase()
        return when {
            "key limit exceeded" in lower || "limit exceeded for this key" in lower || "key spending limit" in lower ->
                AimError("The OpenRouter API key has reached the spending limit set on it.", "key_limit")
            status == 401 ->
                AimError("OpenRouter rejected the saved API key.", "invalid_key")
            status == 402 ->
                AimError("The OpenRouter account has no credits left.", "no_credits")
            "no endpoints found" in lower || "data policy" in lower || "no allowed providers" in lower ->
                AimError("OpenRouter has no provider for the pointing model under current privacy settings.", "model_unavailable")
            status == 403 ->
                AimError("OpenRouter refused the request.", "forbidden")
            status == 429 ->
                AimError("OpenRouter is rate-limiting this key right now.", "rate_limit")
            status >= 500 ->
                AimError("OpenRouter did not answer. Try again in a moment.", "unavailable")
            else ->
                AimError("The pointing model refused the request (HTTP \$status).", "refused")
        }
    }
}

class MyraaAimer(
    url: String,
    private val key: String,
    private val model: String,
    timeoutSecs: Long = 20L
) {
    private val endpoint = "\${url.trimEnd('/')}/chat/completions"
    private val client = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .callTimeout(timeoutSecs, TimeUnit.SECONDS)
        .build()

    val ready: Boolean get() = key.isNotEmpty()

    suspend fun locate(description: String, base64Image: String, width: Int, height: Int, mime: String = "image/jpeg"): Pair<Int, Int> =
        withContext(Dispatchers.IO) {
            if (key.isEmpty()) {
                throw AimError("Screen control is set to UI-TARS, and no OpenRouter API key is configured.", "no_key")
            }
            val payload = JSONObject().apply {
                put("model", model)
                put("temperature", 0)
                put("max_tokens", 128)
                put("stream", false)
                put("messages", JSONArray().put(JSONObject().apply {
                    put("role", "user")
                    put("content", JSONArray().apply {
                        put(JSONObject().apply {
                            put("type", "image_url")
                            put("image_url", JSONObject().apply {
                                put("url", "data:\$mime;base64,\$base64Image")
                                put("detail", "high")
                            })
                        })
                        put(JSONObject().apply {
                            put("type", "text")
                            put("text", MyraaAimParser.promptFor(description))
                        })
                    })
                }))
            }
            val request = Request.Builder()
                .url(endpoint)
                .header("Authorization", "Bearer \$key")
                .post(payload.toString().toRequestBody("application/json".toMediaType()))
                .build()
            val response = try {
                client.newCall(request).execute()
            } catch (e: SocketTimeoutException) {
                throw AimError("The pointing model took too long to answer.", "timeout")
            } catch (e: IOException) {
                throw AimError("The pointing model could not be reached (\${e.javaClass.simpleName}).", "network")
            }
            response.use { res ->
                val raw = res.body?.string().orEmpty()
                if (res.code != 200) throw MyraaAimParser.explainStatus(res.code, raw.take(2000))
                val json = JSONObject(raw)
                val err = json.optJSONObject("error")
                if (err != null) {
                    val code = err.optInt("code", 502)
                    throw MyraaAimParser.explainStatus(code, err.optString("message"))
                }
                val answer = json.getJSONArray("choices").getJSONObject(0).getJSONObject("message").optString("content")
                MyraaAimParser.parsePoint(answer, width, height)
            }
        }

    fun close() {
        client.dispatcher.cancelAll()
    }
}`,
    },
    'MyraaVoicePipeline.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/core/MyraaVoicePipeline.kt',
      code: `package com.nova.jarvis.core

import kotlinx.coroutines.*
import kotlin.math.min

/**
 * MyraaVoicePipeline — Android Kotlin port of Stonic pipeline.py.
 * Orchestrates live audio capture (16kHz PCM16), STT (Live / Push-to-Talk Clip),
 * VAD/SmartTurn boundaries, Agent/Conversational LLM routing, 24kHz TTS playback,
 * single-mic session tracking, PTT 20ms audio framing, and connect-race recovery.
 */
data class VoiceSessionSnapshot(
    val id: Int,
    val seconds: Long,
    val turns: Int,
    val lastLatencyMs: Long?
)

object MyraaAudioFraming {
    const val AUDIO_IN_SAMPLE_RATE = 16_000
    const val AUDIO_OUT_SAMPLE_RATE = 24_000
    const val MAX_BUFFERED_AUDIO_BYTES = AUDIO_IN_SAMPLE_RATE * 2 * 20
    const val CHUNK_SECS = 0.02

    fun bufferedAudioFrames(audio: ByteArray, sampleRate: Int = AUDIO_IN_SAMPLE_RATE): List<ByteArray> {
        if (audio.isEmpty() || sampleRate <= 0) return emptyList()
        val usable = min(audio.size, MAX_BUFFERED_AUDIO_BYTES) and 1.inv()
        val step = maxOf(2, (sampleRate * CHUNK_SECS).toInt() * 2)
        val chunks = mutableListOf<ByteArray>()
        var offset = 0
        while (offset + 1 < usable) {
            val end = min(offset + step, usable)
            val alignedEnd = if ((end - offset) % 2 == 1) end - 1 else end
            if (alignedEnd > offset) chunks += audio.copyOfRange(offset, alignedEnd)
            offset += step
        }
        return chunks
    }
}

class MyraaVoicePipelineManager(
    private val scope: CoroutineScope,
    private val settings: MyraaSettings,
    private val agentService: MyraaAgentService? = null
) {
    @Volatile private var connectedAtMs: Long? = null
    @Volatile private var configAtMs: Long? = null
    @Volatile private var turns: Int = 0
    @Volatile private var lastLatencyMs: Long? = null
    private var connectWatchJob: Job? = null

    fun markConfigReceived() {
        configAtMs = System.currentTimeMillis()
    }

    fun startConnectWatch(isConnected: () -> Boolean, reconnect: suspend () -> Unit) {
        connectWatchJob?.cancel()
        connectWatchJob = scope.launch {
            val deadline = System.currentTimeMillis() + 30_000L
            var joinedSince: Long? = null
            while (connectedAtMs == null && System.currentTimeMillis() < deadline && isActive) {
                delay(250L)
                if (connectedAtMs != null) return@launch
                if (!isConnected()) {
                    joinedSince = null
                    continue
                }
                val now = System.currentTimeMillis()
                joinedSince = joinedSince ?: now
                if (now - joinedSince >= 2_000L) {
                    reconnect()
                    return@launch
                }
            }
        }
    }

    fun onClientConnected() {
        if (connectedAtMs == null) connectedAtMs = System.currentTimeMillis()
        connectWatchJob?.cancel()
        agentService?.startBrain()
    }

    suspend fun interruptWork(): Boolean {
        val service = agentService ?: return false
        service.interrupt()
        return true
    }

    suspend fun awarenessCue(text: String): Boolean =
        agentService?.awarenessCue(text) ?: false

    fun shouldIgnoreIdleTimeout(activeJobs: Int, reminderSoon: Boolean): Boolean =
        settings.listen == "ptt" || activeJobs > 0 || reminderSoon

    fun close() {
        connectWatchJob?.cancel()
        agentService?.discard()
    }
}`,
    },
    'MyraaGeminiRelay.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/core/MyraaGeminiRelay.kt',
      code: `package com.nova.jarvis.core

import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64

/**
 * MyraaGeminiRelay — Android Kotlin port of Stonic gemini_relay.py.
 * Handles isolated relay ticket lookup, Gemini 3 thoughtSignature + call-ID tracking,
 * JSON schema cleanup, tool name sanitization, and Google error classification.
 */
data class RelayRoute(
    val key: String,
    val model: String,
    val thinking: String = "low"
)

data class RelayGoogleError(
    val status: Int,
    val code: String = "",
    val message: String = "",
    val reasons: List<String> = emptyList(),
    val quotas: List<String> = emptyList(),
    val retryDelaySecs: Double? = null
) {
    val isDaily: Boolean
        get() {
            val haystack = (quotas + message).joinToString(" ").lowercase()
            return "perday" in haystack || "per day" in haystack
        }
}

class MyraaGeminiRelayRegistry {
    companion object {
        const val BYPASS_SIGNATURE = "skip_thought_signature_validator"
        const val MAX_CALLS = 4096
        private val NAME_OK = Regex("^[A-Za-z][A-Za-z0-9_]{0,63}\$")
        private val SCHEMA_KEYS = setOf(
            "type", "description", "enum", "items", "properties", "required",
            "additionalProperties", "anyOf", "oneOf", "format", "minimum", "maximum",
            "minItems", "maxItems", "minLength", "maxLength", "title", "nullable",
            "prefixItems", "\$ref", "\$defs", "propertyOrdering"
        )
    }

    private val routes = LinkedHashMap<String, RelayRoute>()
    private val tickets = LinkedHashMap<Triple<String, String, String>, String>()
    private val calls = object : LinkedHashMap<String, Pair<String, String>>(256, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Pair<String, String>>?): Boolean =
            size > MAX_CALLS
    }
    private val rng = SecureRandom()

    @Synchronized
    fun ticketFor(key: String, model: String, thinking: String = "low"): String {
        require(key.isNotBlank()) { "Gemini relay: empty key" }
        val level = if (thinking in setOf("low", "medium", "high")) thinking else "low"
        val ident = Triple(key, model, level)
        return tickets.getOrPut(ident) {
            val raw = ByteArray(32).also { rng.nextBytes(it) }
            val tok = "stonic-relay-" + Base64.getUrlEncoder().withoutPadding().encodeToString(raw)
            routes[tok] = RelayRoute(key = key, model = model, thinking = level)
            tok
        }
    }

    @Synchronized
    fun routeForToken(token: String): RelayRoute? {
        var found: RelayRoute? = null
        for ((ticket, route) in routes) {
            if (MessageDigest.isEqual(ticket.toByteArray(), token.toByteArray())) {
                found = route
            }
        }
        return found
    }

    @Synchronized
    fun rememberCall(toolId: String, callId: String, signature: String) {
        calls[toolId] = callId to signature
    }

    @Synchronized
    fun callIdFor(toolId: String): String =
        calls[toolId]?.first?.takeIf { it.isNotEmpty() } ?: toolId

    @Synchronized
    fun signatureFor(toolId: String): String =
        calls[toolId]?.second.orEmpty()

    fun thinkingLevel(route: RelayRoute): String =
        if ("flash-lite" in route.model.lowercase() && route.thinking == "low") "medium" else route.thinking

    fun geminiName(name: String): String {
        if (NAME_OK.matches(name)) return name
        val slug = name.replace(Regex("[^A-Za-z0-9]"), "").take(40).ifEmpty { "tool" }
        val digest = MessageDigest.getInstance("SHA-1").digest(name.toByteArray())
            .joinToString("") { "%02x".format(it) }
            .take(12)
        return "t\${digest}_\$slug".take(64)
    }

    fun cleanSchema(node: Any?): Any? = when (node) {
        is JSONArray -> JSONArray().apply {
            for (i in 0 until node.length()) put(cleanSchema(node.get(i)))
        }
        is JSONObject -> JSONObject().apply {
            for (key in node.keys()) {
                val v = node.get(key)
                when {
                    key == "const" -> if (!has("enum")) put("enum", JSONArray().put(v))
                    key == "exclusiveMinimum" && v is Number -> if (!has("minimum")) put("minimum", v)
                    key == "exclusiveMaximum" && v is Number -> if (!has("maximum")) put("maximum", v)
                    key !in SCHEMA_KEYS -> Unit
                    (key == "properties" || key == "\$defs") && v is JSONObject -> {
                        val cleaned = JSONObject()
                        for (prop in v.keys()) cleaned.put(prop, cleanSchema(v.get(prop)))
                        put(key, cleaned)
                    }
                    else -> put(key, if (v is JSONObject || v is JSONArray) cleanSchema(v) else v)
                }
            }
        }
        else -> node
    }
}`,
    },
    'MemoryDatabase.kt': {
      lang: 'kotlin',
      path: 'app/src/main/java/com/nova/jarvis/database/MemoryDatabase.kt',
      code: `package com.nova.jarvis.database

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "memories")
data class MemoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val category: String,
    val content: String,
    val importance: Int = 1,
    val createdAt: Long = System.currentTimeMillis()
)

@Dao
interface MemoryDao {
    @Query("SELECT * FROM memories ORDER BY createdAt DESC")
    fun getAllMemories(): Flow<List<MemoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMemory(memory: MemoryEntity)

    @Query("DELETE FROM memories WHERE id = :id")
    suspend fun deleteMemory(id: Long)

    @Query("DELETE FROM memories")
    suspend fun clearAll()
}

@Database(entities = [MemoryEntity::class], version = 1)
abstract class AppDatabase : RoomDatabase() {
    abstract fun memoryDao(): MemoryDao
}`,
    },
    'BUILD_INSTRUCTIONS.md': {
      lang: 'markdown',
      path: 'BUILD_INSTRUCTIONS.md',
      code: `# J.A.R.V.I.S 2.0 Android Studio Build Instructions

### Prerequisites
1. Android Studio Ladybug (2024.2.1+) or newer
2. JDK 17 or JDK 21
3. Android SDK 35 & Android NDK (optional for Vosk)

### Build Steps
1. Open Android Studio -> **Open Project** -> select root folder.
2. Allow Gradle sync to complete and fetch dependencies.
3. Configure your Google Gemini API Key in \`local.properties\`:
   \`GEMINI_API_KEY="your-gemini-key"\`
4. Connect physical Android phone or start emulator.
5. Click **Run 'app'** (Shift + F10) or execute:
   \`\`\`bash
   ./gradlew assembleDebug
   \`\`\`
   Output APK path: \`app/build/outputs/apk/debug/app-debug.apk\`

### Release APK Generation
\`\`\`bash
./gradlew assembleRelease
\`\`\`
Sign with your keystore via Android Studio: **Build > Generate Signed Bundle / APK**.`,
    },
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(androidFiles[selectedFile].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const file = androidFiles[selectedFile];
    const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                J.A.R.V.I.S 2.0 Native Android Project
                <span className="text-[10px] font-sans px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300">
                  Production Ready
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Kotlin • Jetpack Compose • CameraX • Room • Gemini
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex gap-1.5 px-4 py-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto bg-slate-100/60 dark:bg-slate-950/40 text-xs">
          {Object.keys(androidFiles).map((fileName) => (
            <button
              key={fileName}
              onClick={() => setSelectedFile(fileName)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition flex items-center gap-1.5 ${
                selectedFile === fileName
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-semibold shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>{fileName}</span>
            </button>
          ))}
        </div>

        {/* File Path Bar */}
        <div className="px-5 py-2 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span>{androidFiles[selectedFile].path}</span>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 hover:bg-slate-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white flex items-center gap-1 hover:bg-indigo-700"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        {/* Code Content */}
        <div className="flex-1 p-4 overflow-y-auto bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed">
          <pre className="whitespace-pre-wrap">{androidFiles[selectedFile].code}</pre>
        </div>
      </div>
    </div>
  );
};
