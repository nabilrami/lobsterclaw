# 🦞 LobsterClaw

**A visual drag-and-drop editor for [lobster](https://github.com/openclaw/lobster) workflows.**

LobsterClaw lets you build, edit, and export lobster YAML workflows without writing a single line of YAML by hand. Design multi-step AI pipelines visually — connect steps, configure agents, set approval gates, and download a workflow file ready to run in [openclaw](https://github.com/openclaw/openclaw).

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Built with React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev/)
[![Built with Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite)](https://vite.dev/)

![LobsterClaw UI](docs/screenshot.png)

---

## What is lobster?

[Lobster](https://github.com/openclaw/lobster) is a sequential workflow runner for [openclaw](https://github.com/openclaw/openclaw). Workflows are YAML files that define a series of steps — each step runs a shell command, calls an AI agent, invokes a tool, or requests human approval. Steps pass output to each other using `$stepId.stdout` variable references.

LobsterClaw is a graphical editor for those YAML files.

---

## Features

### Visual canvas
Drag and reposition step nodes on an infinite canvas. Connected steps are automatically arranged in a vertical chain. Edges are drawn automatically whenever one step references another's output via `$stepId.stdout`, `$stepId.json`, or `$stepId.approved`.

### Connection rules
The graph enforces a clean linear pipeline:
- Each node has **at most one input and one output** — drawing a new connection replaces the old one
- **No cycles** — ReactFlow blocks the connection in real time if it would create a loop
- **Lone nodes** (not connected to anything) are excluded from the exported YAML
- The **YAML step order** always reflects the connection chain, not insertion order
- New steps are **automatically connected** to the last unconnected node

### Connecting and deleting edges
- **Draw** — drag from the bottom handle of one node to the top handle of another
- **Select** — click an edge to select it (it turns amber)
- **Delete** — press `Delete` or `Backspace` to remove a selected edge

Two visual styles distinguish edge types:
- **Cyan solid** — data reference edge (step uses `$stepId.stdout` from another step's command)
- **Slate dashed** — ordering-only connection (visual link with no data reference)

### Guided command forms
Instead of memorising CLI flags, choose a command type from a dropdown and fill in labelled fields:

| Type | Command | Fields |
|---|---|---|
| 🤖 Agent | `openclaw agent` | Agent ID, Message, Session ID |
| 🔧 Tool invoke | `openclaw.invoke` | Tool name, Action, Args JSON |
| 🧠 LLM task | `llm_task.invoke` | Prompt |
| ✋ Approval gate | `approve` | Approval prompt |
| `$` Shell script | Raw shell | Free-form textarea |

Every field has a **?** help tooltip explaining what it does and when to use it.

### Live YAML sync
A Monaco editor panel shows the generated YAML in real time. Toggle **Edit** to modify the YAML directly — the canvas updates as you type. If the YAML is invalid the canvas is preserved and the editor shows a red border.

### Smart dropdowns
Fields that accept enumerable values are selects, not free-text inputs:
- **Approval gate** — None / true / required
- **Run condition** — picker populated from existing step IDs (`$stepId.approved`, `$stepId.skipped`)
- **Stdin input** — picker for `$stepId.stdout` and `$stepId.json` from other steps
- **Working directory** — text input with autocomplete from recently used paths (saved in `localStorage`)

### Import / Export
- Import any `.yaml` lobster workflow file from disk
- Download as `<workflow-name>.yaml`
- Copy YAML to clipboard in one click

### Resizable panels
Drag the dividers between the canvas, sidebar, and YAML panel to fit your screen.

### Step visual badges
- **APPROVAL** badge (orange) — step has an approval gate
- **COND** badge (purple) — step has a run condition
- Command-type icon on every node

---

## Quick Start

### Local development

```bash
git clone https://github.com/nabilrami/lobsterclaw.git
cd lobsterclaw
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

### Docker (recommended for self-hosting)

```bash
docker build -t lobsterclaw .
docker run -p 8080:8080 lobsterclaw
```

Open [http://localhost:8080](http://localhost:8080).

### Docker Compose

```bash
docker compose up
```

Open [http://localhost:8080](http://localhost:8080).

### Static hosting

LobsterClaw has no backend. Build and deploy the `dist/` folder anywhere:

```bash
pnpm build
# deploy dist/ to Vercel, GitHub Pages, S3, Nginx, etc.
```

---

## How to build a workflow

1. **Start fresh or import** — click **New** to start from the example, or **↑ Import** to open an existing `.yaml` file.

2. **Edit workflow metadata** — click the canvas background (no step selected) to set the workflow name and description in the sidebar.

3. **Add steps** — click **+ Add Step** in the toolbar. Each new step is automatically connected to the last unconnected node and arranged below it.

4. **Configure each step** — click a node to open its editor in the sidebar:
   - Set a unique **ID** — this becomes the `$stepId` reference other steps use
   - Give it a **Name** for the canvas label
   - Choose a **Command type** and fill in the guided form
   - Set an **Approval gate** if you want human sign-off before the next step runs
   - Set a **Run condition** to make this step conditional on a previous step's outcome

5. **Manage connections** — drag from the bottom handle of one node to the top handle of another to connect them. Click an edge to select it (turns amber), then press `Delete` or `Backspace` to remove it. Cycles are prevented automatically.

6. **Export** — click **⬇ Save** to download the YAML, or **📋 Copy** to copy it to the clipboard. Only connected steps appear in the output, in chain order.

7. **Run it** — pass the downloaded file to lobster:
   ```bash
   lobster run my_workflow.yaml
   ```

---

## Lobster YAML reference

### Workflow fields

| Field | Type | Description |
|---|---|---|
| `name` | string | Workflow identifier — also used as the downloaded filename |
| `description` | string | Human-readable description |
| `cwd` | string | Default working directory for all steps |
| `env` | object | Environment variables available to all steps |
| `args` | object | Declared workflow arguments with optional defaults |
| `steps` | array | Ordered list of steps (executed sequentially) |

### Step fields

| Field | Type | Description |
|---|---|---|
| `id` | string | **Required.** Unique identifier (`[a-zA-Z_][a-zA-Z0-9_-]*`) |
| `command` | string | **Required.** Shell command, run via `/bin/sh -lc` |
| `name` | string | Optional display label |
| `cwd` | string | Working directory override for this step |
| `env` | object | Environment variable overrides for this step |
| `stdin` | string | Variable reference piped to this step's stdin |
| `approval` | bool / `'required'` | Pauses for human approval before the workflow continues |
| `condition` / `when` | string / bool | Skip this step unless the condition is met |

### Variable references

These are resolved by lobster before the shell command runs:

| Reference | Resolves to |
|---|---|
| `$stepId.stdout` | Text output (stdout) of a previous step |
| `$stepId.json` | JSON output of a previous step (stringified) |
| `$stepId.approved` | `'true'` or `'false'` — whether a step's approval was granted |
| `$stepId.skipped` | `'true'` or `'false'` — whether a step was skipped |
| `${argName}` | Value of a workflow-level argument |

### Condition syntax

The `condition` / `when` field accepts:

```yaml
condition: '$research.approved'   # run only if the research step was approved
condition: '$review.skipped'      # run only if the review step was skipped
condition: true                   # always run (default behaviour)
condition: false                  # never run (useful for temporarily disabling a step)
```

---

## Layout

```
┌─────────────────────────────────────────────────────────────────────┐
│  🦞 LobsterClaw  [workflow name]   [New] [+Add Step] [↑Import] [⚙] │
├──────────────────────────┬─────────────────────┬────────────────────┤
│                          │                     │                    │
│   CANVAS                 │   SIDEBAR           │   YAML PANEL       │
│                          │                     │                    │
│   Linear chain layout    │  Step editor when   │  Monaco editor     │
│   auto-arranged on       │  a node is selected │  (read-only or     │
│   connect                │                     │   editable toggle) │
│   ┌──────────────┐       │  Workflow metadata  │                    │
│   │ 🤖 research  │       │  when nothing is    │  name: ...         │
│   └──────┬───────┘       │  selected           │  steps:            │
│    ══════╪══════         │                     │    - id: research  │
│   ┌──────▼───────┐       │                     │      command: ...  │
│   │ ✍  write     │       │                     │                    │
│   └──────────────┘       │                     │  [📋 Copy] [⬇ Save]│
│                          │                     │  [✏ Edit]          │
└──────────────────────────┴─────────────────────┴────────────────────┘
                           ↕ drag to resize panels
```

---

## Tech stack

| | |
|---|---|
| [React 19](https://react.dev/) | UI framework |
| [TypeScript 5](https://www.typescriptlang.org/) | Language (strict throughout) |
| [Vite 6](https://vite.dev/) | Build tool and dev server |
| [@xyflow/react 12](https://reactflow.dev/) | Node-graph canvas |
| [Zustand 5](https://zustand-demo.pmnd.rs/) | State management |
| [@monaco-editor/react](https://github.com/suren-atoyan/monaco-react) | YAML editor panel |
| [js-yaml 4](https://github.com/nodeca/js-yaml) | YAML serialization |
| [Tailwind CSS 4](https://tailwindcss.com/) | Styling (dark theme) |
| [pnpm](https://pnpm.io/) | Package manager |

---

## Project structure

```
src/
├── App.tsx                         # Root layout with resizable panels
├── types/workflow.ts               # WorkflowFile, WorkflowStep, CommandType types
├── store/workflowStore.ts          # Zustand store — single source of truth
├── lib/
│   ├── yaml.ts                     # serialize() / deserialize()
│   ├── graph.ts                    # Edge detection, chain ordering, cycle detection, linear layout
│   ├── commandParser.ts            # Parse / serialize each command type
│   └── defaultWorkflow.ts          # Example workflow shown on startup
├── hooks/
│   ├── useYAMLSync.ts              # Bidirectional canvas ↔ Monaco sync
│   ├── useFileImport.ts            # YAML file import handler
│   └── useRecentPaths.ts           # localStorage-backed path suggestions
└── components/
    ├── canvas/
    │   ├── WorkflowCanvas.tsx      # ReactFlow wrapper with connection/deletion logic
    │   ├── StepNode.tsx            # Custom node card
    │   └── DataEdge.tsx            # Animated edge with selected/explicit styles
    ├── sidebar/
    │   ├── StepEditor.tsx          # Step field editor
    │   ├── WorkflowMeta.tsx        # Workflow-level field editor
    │   ├── AgentCommandForm.tsx    # openclaw agent guided form
    │   ├── InvokeCommandForm.tsx   # openclaw.invoke guided form
    │   ├── LlmCommandForm.tsx      # llm_task.invoke guided form
    │   └── ApproveCommandForm.tsx  # approve guided form
    ├── yaml-panel/YAMLPanel.tsx    # Monaco editor panel
    ├── toolbar/Toolbar.tsx         # Toolbar actions
    ├── settings/SettingsPanel.tsx  # openclaw server URL + auth token
    └── ui/
        ├── FieldLabel.tsx          # Label + ? help tooltip (portal-rendered)
        └── PathInput.tsx           # Path input with recent-paths autocomplete
```

---

## Contributing

Issues and pull requests are welcome.

```bash
# Clone and install
git clone https://github.com/nabilrami/lobsterclaw.git
cd lobsterclaw
pnpm install

# Start dev server
pnpm dev        # http://localhost:5173

# Production build
pnpm build      # output → dist/
```

Please open an issue before starting significant changes so we can discuss the approach.

---

## License

[MIT](./LICENSE) © LobsterClaw contributors
