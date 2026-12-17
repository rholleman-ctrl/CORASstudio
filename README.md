# CORAS Studio (Modular ES6 Architecture)

A 100% client-side, modular **CORAS Modeling Tool** built with native ES6 modules (`HTML / CSS / JS + SVG`), with no external build step or runtime dependencies.

Based on the CORAS language and methodology (*Solhaug & Stølen, ICOSSAR 2013* & ISO 31000).

## Running Locally

Browsers block native ES Modules (`<script type="module">`) over the `file://` protocol due to CORS. Start a local web server in this directory:

```bash
# Option 1: Python
python -m http.server 8000

# Option 2: Node.js
npx serve .

# Option 3: VS Code
# Right-click index.html -> "Open with Live Server"
```

Then open `http://localhost:8000` in your browser.

## Running Unit Tests (Zero Dependencies)

The pure domain logic (`LikelihoodParser` and `CalculusEngine`) has zero DOM dependencies and can be tested directly with Node.js (v18+):

```bash
node --test tests/calculus.test.mjs
```

## Directory Structure

```text
coras-studio/
├── index.html                  # Semantic HTML shell (no inline JS/CSS)
├── css/
│   ├── tokens.css              # Design tokens (colors, typography, spacing, light/dark theme)
│   ├── layout.css              # App shell, 3-column workspace, status bar
│   └── components.css          # Reusable UI components, modals, badges
├── assets/icons/               # Official CORAS PNG icons (optional PNG mode)
├── js/
│   ├── main.js                 # Composition Root (instantiates and wires all layers)
│   ├── config/
│   │   ├── corasSpec.js        # CORAS metamodel (diagram types, nodes, relation rules)
│   │   └── sampleProject.js    # ICOSSAR 2013 "Online Store" sample project
│   ├── core/
│   │   ├── EventBus.js         # Decoupled Publish/Subscribe communication
│   │   ├── HistoryManager.js   # Memento Undo/Redo stack (Ctrl+Z / Ctrl+Y)
│   │   └── Store.js            # Central application state & mutation API
│   ├── models/
│   │   ├── CorasNode.js        # Domain object for a CORAS node
│   │   ├── CorasEdge.js        # Domain object for a relation (+ vulnerability)
│   │   └── CorasDiagram.js     # Diagram container with syntax validation
│   ├── domain/                 # 100% pure domain logic (no DOM)
│   │   ├── LikelihoodParser.js # Frequency, probability, and interval parser
│   │   ├── CalculusEngine.js   # CORAS Calculus consistency checker
│   │   └── SemanticsGenerator.js # Schematic translation to EN/NL prose
│   ├── rendering/
│   │   ├── IconRegistry.js     # Vector SVG icons, PNG icons & Change Modes
│   │   └── SvgRenderer.js      # SVG canvas renderer with boundary intersections
│   ├── controllers/
│   │   ├── CanvasController.js # Drag/drop, connecting, pan/zoom, keyboard shortcuts
│   │   └── AppController.js    # Topbar, diagram tabs, modals & status bar
│   ├── views/
│   │   ├── PaletteView.js      # Context-sensitive element palette
│   │   ├── InspectorView.js    # Properties, vulnerabilities & Change Mode
│   │   └── AnalysisView.js     # Calculus results, risk table & semantics
│   └── services/
│       └── ExportService.js    # Export to Vector SVG, 2× PNG, and project JSON
└── tests/
    └── calculus.test.mjs       # Node.js unit tests for the CORAS Calculus
```
