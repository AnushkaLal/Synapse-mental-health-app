# Synapse

Synapse is an AI-powered mental wellness platform developed during a hackathon to help users better understand emotions, overthinking patterns, stress, and emotional well-being through intelligent interaction and self-reflection.

The platform combines emotional insights, conversational support, journaling, mood analysis, and wellness recommendations to create a supportive digital environment for mental well-being.

Unlike traditional wellness platforms, Synapse focuses on emotional understanding and personalized support by helping users reflect on thoughts, recognize emotional patterns, and receive guidance in a more interactive and accessible way.

---

## Problem Statement

Mental health challenges such as stress, anxiety, emotional confusion, and overthinking affect many individuals daily. Access to immediate emotional support and self-reflection tools is often limited or inconsistent.

Synapse was designed to create a safe and accessible digital space where users can better understand emotions, reflect on their thoughts, and receive meaningful emotional insights and recommendations.

---

## Project Objective

The primary objective of Synapse is to:

* Help users understand emotional patterns
* Detect overthinking and emotional distress indicators
* Provide conversational emotional assistance through **Echo**
* Encourage self-reflection and emotional journaling
* Promote mental wellness using personalized recommendations
* Make emotional support more accessible and interactive

---

## Key Features

* AI-powered emotional assistant (**Echo**)
* Emotion and mood analysis
* Overthinking pattern detection
* Personalized emotional insights
* Wellness recommendations and guidance
* Self-reflection and journaling support
* Interactive dashboard for emotional tracking
* Modern and responsive user interface

---

## How Synapse Works

```text
User Interaction
       │
       ▼
 Emotional Input / Journal Entry
       │
       ▼
 Emotion Analysis Engine
       │
 ┌─────┴───────────┐
 ▼                 ▼
Overthinking     Mood Analysis
Detection
 └─────┬───────────┘
       ▼
 Personalized Insights
       │
       ▼
 Echo Assistant Support
       │
       ▼
 Wellness Recommendations
```

---

## Tech Stack

* Next.js
* React.js
* TypeScript
* Tailwind CSS
* AI-powered conversational logic

---

## Project Structure

```text
Synapse/
│── assets/
│   ├── screenshots/
│   ├── diagrams/
│
│── presentation/
│
│── app/
│── components/
│── public/
│── README.md
```

---

## UI Preview

### Echo Assistant

![Echo Assistant](assets/screenshots/Echo.jpg)

### Dashboard

![Dashboard](assets/screenshots/Dashboard.jpg)

### Emotion Analysis

![Emotion Analysis](assets/screenshots/Emotional_Interpreter.jpg)

### Insights & Patterns

![Insights & Patterns](assets/screenshots/Insights&Patterns.jpg)

### Weekly Mood

![Weekly Mood](assets/screenshots/Weekly_Mood.jpg)

---

## Presentation

Hackathon presentation:

`presentation/HACKRUX.pdf`

---

## Installation & Setup

Clone the repository:

```bash
git clone https://github.com/rathoremahee21/Synapse-mental-heath-app.git
```

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## Echo Thought Map

`GET /api/echo/{session_id}/thought-map` returns the saved `nodes` and `edges`
or `404` if no map exists. Each edge references two nodes in the same map.
Nodes marked `provided` use the entry's words. For a single thought, `open`
nodes mark categories that the user has yet to describe.

The session schema (#2) and check-in route (#5) are pending. Once check-in
has saved a session, it can pass its ID and entry to the map helper.

```ts
import { saveThoughtMapForSession } from "@/lib/echo/thought-map-store";

saveThoughtMapForSession(String(session.id), { worry, pattern });
```

The helper accepts a worry, a pattern, or both. It stores only the session ID
and initial graph in `echo-thought-maps.sqlite` (override with
`ECHO_THOUGHT_MAP_DB`). Retrying a save preserves the original map.
Use Node.js 22.13+ or 24 LTS for built-in SQLite. Run `npm test` with
synthetic data in a temporary database. Anyone with a session ID can read
its map until the app adds access controls.

---

## Future Improvements

* Better emotional personalization
* AI-powered predictive mental wellness insights
* Improved emotional analytics and tracking
* Community support features
* Cross-platform deployment
* Smarter recommendation systems

---

## Learning Outcomes

Through this project, we explored:

* Building AI-assisted wellness systems
* Product development during a hackathon
* Frontend development using Next.js and TypeScript
* User-centered design for emotional well-being
* Rapid prototyping and team collaboration

---

## Team

Built during a Hackathon by **Team Synapse**.

**Anushka Lal**
**Mahee Singh Rathore**
**Suyash Gupta**
