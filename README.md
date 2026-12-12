<div align="center">

# ⚡ Thor

**Your personal voice assistant — on web and Android.**

Talk to it, it remembers you, sets reminders, opens apps, and talks back in your vibe.

</div>

---

## ⬇️ Download the Android app

| | |
|---|---|
| **Direct APK** | **[Download thor.apk](https://github.com/gauravvv07x/Thor-ai-assistant/releases/latest/download/thor.apk)** (4.5 MB) |
| **All releases** | [github.com/gauravvv07x/Thor-ai-assistant/releases](https://github.com/gauravvv07x/Thor-ai-assistant/releases) |
| **From source** | [public/downloads/thor.apk](./public/downloads/thor.apk) |
| Package | `app.thor.assistant` |
| Requires | Android 6.0 (API 23) or newer |
| Build | Debug build — sideload only |

### Install on your phone

1. Download `thor.apk` on your Android phone from the link above.
2. Tap the file and choose **Install**.
3. If prompted, allow **Install unknown apps** for your browser or file manager.
4. Open **Thor** and grant microphone, camera, photos and notification permissions on the first screen.

> This is a debug build, so Android shows an "unknown source" warning. It is not distributed through the Play Store.

---

## ✨ What Thor does

- **Voice first** — push-to-talk input and spoken replies (native speech + TTS on Android, Web Speech in the browser).
- **Thor-style voice** — a deep, slow, commanding delivery (low pitch, slower rate) using your device's deepest voice.
- **17 languages** — Hindi, English, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu, Spanish, French, German, Arabic, Japanese and more, selectable in Settings.
- **Remembers you** — your name, likes, and facts you ask it to keep, stored on-device.
- **Commands** — `remind me to call mom at 6pm`, `set a timer for 10 minutes`, `open youtube`, `call mom`, `text Sam`, `draft a reply saying I'll be late`.
- **Reply vibes** — Gen Z, Chill, or Pro tone.
- **Hinglish commands** — `mujhe 6 baje yaad dilana`, `youtube kholo`, `10 minute ka timer`.
- **Photo input** — attach an image and ask about it (needs an AI key/server).
- **Phone feed (Android)** — a real notification listener shows recent notifications, plus battery, network, storage and device stats.
- **Voice unlock** — enroll your voice sample, with a PIN fallback. A convenience check, not real biometric security.

> The voice can sound deep and Thor-like, but it is not a clone of the Marvel character's voice. Reproducing an actor's voice needs a custom trained voice model; system TTS cannot do it.

---

## 🔒 Permissions Thor asks for

| Permission | Why |
|---|---|
| Microphone | Voice input and voice enrollment |
| Camera | Photos to send to Thor |
| Photos & media | Attaching images from the gallery |
| Notifications | Reminder alerts |
| Notification access (Android) | Reading the notification feed |

---

## 🧱 Tech stack

- **Next.js 16** (App Router, React 19, TypeScript)
- **Tailwind CSS + shadcn/ui**
- **Capacitor 7** Android shell (`android/`)
- Native Android plugin + `NotificationListenerService` in Java
- Optional AI backend via `/api/chat` (OpenAI-compatible); falls back to an offline brain

---

## 🛠️ Run locally

```bash
bun install
bun run dev          # http://localhost:4000
```

### Build the Android APK

Requires JDK 21 and the Android SDK (API 35).

```bash
bun run export:web    # static-export the web app into native/www
bun run android:sync  # copy assets + plugins into android/
bun run android:apk   # build app-debug.apk
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`.

### Optional AI backend

Add to `.env` to enable full AI answers:

```bash
AI_API_KEY=your-key
AI_MODEL=gpt-4o-mini
AI_BASE_URL=https://api.openai.com/v1
```

In the installed app, set the **AI server** URL in Settings → AI server to your deployed instance.

---

## 📁 Project layout

```
src/app/                 Next.js pages + /api/chat
src/components/assistant/ chat, activity, settings, lock & permissions screens
src/hooks/               assistant state, speech, device info, permissions
src/lib/assistant/       types, storage, offline brain, command parser
src/lib/native/          Capacitor bridge typings
android/                 Capacitor Android project + native plugin
scripts/export-web.mjs   static export for bundling into the APK
public/downloads/        thor.apk
```

---

## ⚠️ Honest limits

- Browser builds **cannot** read other apps' notifications, messages or calls, or control other apps. That is why the Android build exists.
- Even on Android, Thor **cannot** read SMS/WhatsApp message bodies directly or send a message without you tapping send — Android blocks that. It can read notification text and pre-fill a draft.
- Voice unlock compares a rough audio fingerprint. Anyone who sounds similar could get through — set a PIN.
- The included APK is a **debug** build. For distribution, sign a release build with your own keystore.
