# BaseCamp

BaseCamp is a student assistant that puts studying, money and a calendar behind one chat. You type a request in plain English, a router picks the right specialist, and the specialist acts on your notes, transactions or events.

**[Open the live app](https://basecamp.uroojaslam.me)** · **Top 10 of 100+ participants**, GDC RIT Dubai x +TWE Hackathon

[![BaseCamp home: a 3D island with a library, clock tower, vault and campfire](docs/images/home.jpg)](https://basecamp.uroojaslam.me)

## Who it is for

University students who currently split a semester across a notes app, a budget app and a calendar.

## What it does

| Part | What you can ask or do |
| --- | --- |
| **Router** | Reads each message and hands it to one specialist. You can also pick a specialist yourself. |
| **Study** | "Explain Lamport clocks", "Quiz me on Raft", "Make a study plan for my ECON210 quiz". Answers come from the lecture notes stored in the app. |
| **Finance** | "Log $12 lunch", "I paid rent", "Set dining budget to $150", "How much did I spend on groceries?" |
| **Calendar** | "When is my midterm?", "Add study group Thursday 4-6pm", "Am I free tomorrow?", "Move dentist to Friday at 3pm" |
| **Planner** | "Plan my week" combines deadlines, today's events and unpaid bills. |
| **Lecture intake** | Paste a transcript to get notes, key terms, practice questions and calendar deadlines, filed under a course. |

Actions such as adding a transaction or an event can be undone from the chat. The Study, Calendar and Finance pages show the same data the chat changes.

## How AI is used

BaseCamp has two engines. Each chat reply is labelled with the one that produced it.

**With a Gemini API key**, the app calls the Google Gemini API:

1. The model receives your message, a short summary of your data and a list of tools. It picks a specialist and returns the tool calls to make as JSON.
2. The app runs those tools (for example `addTransaction`, `createEvent` or `searchNotes`) and sends the results back.
3. The model asks for more tools or writes the reply. A message gets at most four model calls.

The model also writes lecture notes and practice questions. The default model is Gemma 4 31B IT, served through the Gemini API. You can switch to a Gemini model under **Settings › AI & transcription**. The router and specialists are roles within one prompt, not separate models.

**Without a key**, or if a model call fails, a local rule-based engine handles the request. It uses keyword scoring and text parsing, not a language model. When it steps in after a failed call, the chat shows a notice.

## Team

Built as a team. Urooj's work included the calendar (edit, delete, postpone and in-app alarms), the Study and Finance pages, the record-and-save flow and the header menus.

## Setup

You need Node.js 20.9 or newer and npm.

```bash
npm ci
```

```bash
npm run build
```

```bash
npm start
```

Open http://localhost:3000/login and choose **Log in**. The form can stay empty. For development with live reload, use `npm run dev` instead of the build and start steps.

### Add API keys (optional)

The app runs without keys. To use Gemini, open **Settings › AI & transcription**, paste a key and test the connection. The key is stored only in that browser.

For local development you can use an environment file instead. Copy the example, fill in the values, then restart or rebuild:

```bash
cp .env.example .env.local
```

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_GEMINI_API_KEY` | Google Gemini API |
| `NEXT_PUBLIC_ASSEMBLYAI_API_KEY` | Transcribing recorded and uploaded audio |

> **Do not set these variables on a public deployment.** The app calls both APIs from the browser, so the values are compiled into public JavaScript and any visitor can read them.

## Current limits

- **Demo account and data.** Login is a mock with no real authentication. Everyone starts as the same sample student with sample courses, events and transactions.
- **One browser only.** Data lives in the browser's local storage. There is no backend, database or sync between devices.
- **Audio needs a transcription source.** Uploaded audio needs an AssemblyAI key. Recording can also use live captions in browsers that support speech recognition. If neither produces text, the app files a canned lecture labelled "Demo transcript", which is not your audio.
- **The local engine is limited.** It handles one request per message, so "log $20 for books and add dentist tomorrow" only does the first part. It can also misread a sentence containing two deadlines. If your notes don't cover a quiz topic, it may quiz you on a different lecture.
- **The model can be unavailable.** Google sometimes returns "high demand" errors, and replies can be slow. The local engine then answers instead. On 28 December 2026 the Gemini 2.5 Flash and 2.5 Pro options returned "no longer available to new users" for our key.
- **Google Calendar sync is not built.** The button shows a "coming soon" message.

## Deployment

Pushes to `main` are built, tested and deployed to the live site by GitHub Actions. See [deploy/README.md](deploy/README.md).

## Project structure

| Path | Contents |
| --- | --- |
| `src/lib/agents.ts` | Router, Gemini tool loop and local specialists |
| `src/lib/tools.ts` | Tools shared by all agents |
| `src/lib/gemini.ts` | Gemini API client |
| `src/lib/lecture.ts` | Transcript to notes, questions and deadlines |
| `src/lib/db.ts`, `src/lib/seed.ts` | Browser storage and sample data |
| `src/app/` | Pages |

Built with TypeScript, Next.js 16, React 19, Tailwind CSS 4 and Three.js.
