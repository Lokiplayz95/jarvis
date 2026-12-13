# JARVIS architecture (finalized for Milestone 1)

Browser (PWA, frontend/)  <--HTTPS/JSON-->  FastAPI (backend/)  -->  AI provider APIs
  UI, voice in/out, visualizer                 brain, memory, tools     (keys live only here)
  local settings + chat                         SQLite database

## Modules and when they are built
| # | Module                      | Lives in                | Milestone |
|---|-----------------------------|-------------------------|-----------|
| 1 | Interface + visualizer      | frontend/               | 1 (done)  |
| 2 | Voice recognition / TTS     | frontend/js/voice.js    | 1 basic, upgraded later |
| 3 | Core intelligence engine    | backend/brain/          | 2         |
| 4 | Context management          | backend/context/        | 2         |
| 5 | Long-term memory (SQLite)   | backend/memory/         | 3         |
| 6 | Reasoning and planning      | backend/planning/       | 4         |
| 7 | Tool execution + permissions| backend/tools/          | 4-5       |
| 8 | Internet research           | backend/research/       | 5         |
| 9 | Android integration         | frontend + native later | 6         |

## Rules
- API keys only in backend environment variables, never in frontend code.
- Every consequential action needs explicit user confirmation.
- The microphone only listens after the user taps the mic.
- Memory is opt-in: the user can view, edit and delete everything stored.
- Each module sits behind a small interface so it can be swapped without rewrites.