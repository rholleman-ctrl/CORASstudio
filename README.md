# CORAS Studio (Modulaire ES6-architectuur)

Een 100% client-side, modulaire **CORAS Modeling Tool** gebouwd met native ES6-modules (`HTML / CSS / JS + SVG`), zonder externe build-stap of runtime-dependencies.

Gebaseerd op de CORAS-taal en methodiek (*Solhaug & Stølen, ICOSSAR 2013* & ISO 31000).

## Starten (lokaal)

Browsers blokkeren native ES Modules (`<script type="module">`) over het `file://`-protocol vanwege CORS. Start daarom een lokale webserver in deze map:

```bash
# Optie 1: Python
python -m http.server 8000

# Optie 2: Node.js
npx serve .

# Optie 3: VS Code
# Rechtsklik op index.html -> "Open with Live Server"
```

Open daarna `http://localhost:8000` in de browser.

## Unit tests draaien (zonder dependencies)

De pure domeinlogica (`LikelihoodParser` en `CalculusEngine`) heeft nul DOM-afhankelijkheden en is direct testbaar met Node.js (v18+):

```bash
node --test tests/calculus.test.mjs
```

## Mappenstructuur

```text
coras-studio/
├── index.html                  # Semantische HTML-shell (geen inline JS/CSS)
├── css/
│   ├── tokens.css              # Design tokens (kleuren, typografie, spacing)
│   ├── layout.css              # App-shell, 3-koloms workspace, statusbar
│   └── components.css          # Herbruikbare UI-componenten, modals, badges
├── assets/icons/               # Officiële CORAS PNG-iconen (optionele PNG-modus)
├── js/
│   ├── main.js                 # Composition Root (instantieert en koppelt alle lagen)
│   ├── config/
│   │   ├── corasSpec.js        # CORAS metamodel (diagramtypen, nodes, relatieregels)
│   │   └── sampleProject.js    # ICOSSAR 2013 "Online Store" voorbeeldproject
│   ├── core/
│   │   ├── EventBus.js         # Losgekoppelde Publish/Subscribe communicatie
│   │   ├── HistoryManager.js   # Memento Undo/Redo stack (Ctrl+Z / Ctrl+Y)
│   │   └── Store.js            # Centrale applicatiestate & mutatie-API
│   ├── models/
│   │   ├── CorasNode.js        # Domeinobject voor een CORAS-node
│   │   ├── CorasEdge.js        # Domeinobject voor een relatie (+ kwetsbaarheid)
│   │   └── CorasDiagram.js     # Diagramcontainer met syntaxisvalidatie
│   ├── domain/                 # 100% pure domeinlogica (geen DOM)
│   │   ├── LikelihoodParser.js # Frequentie-, kans- en interval-parser
│   │   ├── CalculusEngine.js   # CORAS Calculus consistentiecontrole
│   │   └── SemanticsGenerator.js # Schematische vertaling naar NL/EN proza
│   ├── rendering/
│   │   ├── IconRegistry.js     # Vector SVG-iconen, PNG-iconen & Change Modes
│   │   └── SvgRenderer.js      # SVG-canvas renderer met rand-snijpunten
│   ├── controllers/
│   │   ├── CanvasController.js # Drag/drop, verbinden, pan/zoom, sneltoetsen
│   │   └── AppController.js    # Topbar, diagram-tabs, modals & statusbalk
│   ├── views/
│   │   ├── PaletteView.js      # Contextgevoelig elementenpalet
│   │   ├── InspectorView.js    # Eigenschappen, kwetsbaarheden & Change Mode
│   │   └── AnalysisView.js     # Calculus-resultaten, risicotabel & semantiek
│   └── services/
│       └── ExportService.js    # Export naar Vector SVG, 2× PNG en project JSON
└── tests/
    └── calculus.test.mjs       # Node.js unit tests voor de CORAS Calculus
```
