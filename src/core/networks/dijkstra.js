// ==========================================================
// MÓDULO DIJKSTRA: ALGORITMO DE ETIQUETADO PARA LA RUTA MÁS CORTA
// ==========================================================

// =====================================================
// BLOQUE 1: DOM Y ESTADO GLOBAL
// =====================================================
// ESPERA A QUE EL DOM ESTÉ DISPONIBLE ANTES DE INICIALIZAR EL MÓDULO.
document.addEventListener('DOMContentLoaded', () => {
    // CAPTURA LOS ELEMENTOS QUE RECIBEN ENTRADAS Y MUESTRAN LOS RESULTADOS.
    const DOM = {
        nodeCountInput: document.getElementById('node-count'),
        weightTypeSelect: document.getElementById('matrix-weight-type'),
        
        btnGenerateMatrix: document.getElementById('btn-generate-matrix'),

        nodeNamesContainer: document.getElementById('node-names-container'),
        matrixSection: document.getElementById('matrix-section'),
        matrixWrapper: document.getElementById('matrix-wrapper'),

        executionSection: document.getElementById('execution-section'),
        startNodeSelect: document.getElementById('dijkstra-start-node'),
        endNodeSelect: document.getElementById('dijkstra-end-node'),
        btnCalculate: document.getElementById('btn-calculate'),
        btnResetAll: document.getElementById('btn-reset-all'),

        resultsPanel: document.getElementById('results-panel'),
        totalCostSpan: document.getElementById('total-minimum-cost'),
        svgContainer: document.getElementById('graph-svg-container'),
        pathSummaryBox: document.getElementById('path-summary-box'),

        tableHeader: document.getElementById('dijkstra-table-header'),
        tableBody: document.getElementById('dijkstra-table-body'),
        iterationsDetailContainer: document.getElementById('iterations-detail-container'),

        errorModal: document.getElementById('error-modal'),
        errorMessage: document.getElementById('error-message'),
        btnCloseModal: document.getElementById('btn-close-modal')
    };

    // CONSERVA LA RED, SUS ETIQUETAS PERSONALIZADAS Y LA UNIDAD DE PESO SELECCIONADA.
    let numNodes = 0;
    let adjMatrix = [];
    let nodeCustomNames = [];
    let currentUnit = "KM";

    // DEVUELVE EL NOMBRE DEL NODO INDICADO; RECIBE SU ÍNDICE Y RETORNA UNA CADENA.
    function getNodeName(index) {
        // USA EL NOMBRE INGRESADO Y QUITA ESPACIOS EXTERIORES.
        if (nodeCustomNames[index] && nodeCustomNames[index].trim() !== '') {
            return nodeCustomNames[index].trim();
        }
        return '';
    }

    // ESCAPA CARACTERES HTML; RECIBE UN VALOR Y RETORNA SU REPRESENTACIÓN SEGURA.
    function escapeHTML(value) {
        // REEMPLAZA CADA CARÁCTER CON SU ENTIDAD HTML EQUIVALENTE.
        return String(value).replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[character]);
    }

    // OCULTA Y LIMPIA LOS RESULTADOS ANTERIORES; NO RECIBE NI DEVUELVE VALORES.
    function invalidarResultados() {
        // RESTABLECE LOS CONTENEDORES DE SALIDA PARA EVITAR DATOS DESACTUALIZADOS.
        DOM.resultsPanel.style.display = 'none';
        DOM.totalCostSpan.textContent = '0';
        DOM.pathSummaryBox.textContent = '';
        DOM.tableHeader.textContent = '';
        DOM.tableBody.textContent = '';
        DOM.iterationsDetailContainer.textContent = '';
        DOM.svgContainer.textContent = '';
    }

    // ACTUALIZA LA UNIDAD SEGÚN EL TIPO DE PONDERACIÓN; NO RECIBE NI DEVUELVE VALORES.
    function updateUnit() {
        // SI NO EXISTE EL SELECTOR, MANTIENE LA UNIDAD ACTUAL.
        if (!DOM.weightTypeSelect) return;
        const val = DOM.weightTypeSelect.value;
        currentUnit = (val === 'tiempo' || val === 'tiempo_emergencia') ? "MIN" : "KM";
    }

    // =====================================================
    // BLOQUE 2: GENERACIÓN DE INTERFAZ Y EVENTOS
    // =====================================================

    // VALIDA LA CANTIDAD DE NODOS Y PREPARA LOS FORMULARIOS DE LA RED.
    if (DOM.btnGenerateMatrix) {
        DOM.btnGenerateMatrix.addEventListener('click', () => {
            invalidarResultados();
            numNodes = parseInt(DOM.nodeCountInput.value);

            // RECHAZA DIMENSIONES FUERA DEL RANGO SOPORTADO.
            if (isNaN(numNodes) || numNodes < 2 || numNodes > 15) {
                showError("Por favor, ingrese un número de nodos válido (entre 2 y 15).");
                return;
            }

            // INICIALIZA SIN NOMBRES PRECARGADOS Y CONSTRUYE LOS COMPONENTES DE LA RED.
            nodeCustomNames = Array.from({ length: numNodes }, () => '');
            updateUnit();

            generateNodeNamesUI();
            generateMatrixUI();
            updateSelectDropdowns();

            DOM.matrixSection.style.display = 'block';
            DOM.executionSection.style.display = 'block';
            DOM.resultsPanel.style.display = 'none';
        });
    }

    // ACTUALIZA LA UNIDAD DE LA MATRIZ CUANDO CAMBIA LA PONDERACIÓN.
    if (DOM.weightTypeSelect) {
        DOM.weightTypeSelect.addEventListener('change', () => {
            updateUnit();
            invalidarResultados();
            const heading = DOM.matrixWrapper.querySelector('thead th');
            if (heading) heading.textContent = `De \\ A (${currentUnit})`;
        });
    }

    // GENERACIÓN DE INTERFAZ: NOMBRES DE NODOS Y MATRIZ DE DISTANCIAS.
    // GENERA LOS CAMPOS DE NOMBRE; NO RECIBE VALORES Y ACTUALIZA EL ESTADO DE NODOS.
    function generateNodeNamesUI() {
        // CREA UN CAMPO VACÍO POR CADA NODO DE LA RED.
        let html = '';
        for (let i = 0; i < numNodes; i++) {
            html += `
                <div class="form-group">
                    <label class="group-label">Etiqueta Nodo ${i + 1}:</label>
                    <input type="text" class="form-select node-name-input" data-index="${i}">
                </div>
            `;
        }
        DOM.nodeNamesContainer.innerHTML = html;

        // SINCRONIZA CADA CAMBIO DE NOMBRE CON SELECTORES, ENCABEZADOS Y RESULTADOS.
        document.querySelectorAll('.node-name-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                nodeCustomNames[idx] = e.target.value;
                updateSelectDropdowns();
                updateMatrixHeaders();
                invalidarResultados();
            });
        });
    }

    // GENERA LA MATRIZ DE PESOS; NO RECIBE VALORES Y ACTUALIZA SU CONTENEDOR DOM.
    function generateMatrixUI() {
        // CONSTRUYE LOS ENCABEZADOS DE COLUMNAS CON LAS ETIQUETAS ACTUALES.
        let tableHTML = `<table class="matrix-table"><thead><tr><th>De \\ A (${currentUnit})</th>`;
        // CREA UNA CELDA POR CADA PAR ORDENADO Y FIJA EN CERO LA DIAGONAL.
        for (let i = 0; i < numNodes; i++) {
            tableHTML += `<th id="header-col-${i}">${escapeHTML(getNodeName(i))}</th>`;
        }
        tableHTML += '</tr></thead><tbody>';

        for (let i = 0; i < numNodes; i++) {
            tableHTML += `<tr><th id="header-row-${i}">${escapeHTML(getNodeName(i))}</th>`;
            for (let j = 0; j < numNodes; j++) {
                if (i === j) {
                    tableHTML += `<td><input type="text" class="matrix-input" disabled value="0"></td>`;
                } else {
                    tableHTML += `<td>
                        <input type="number" step="any" min="0" class="matrix-input" id="cell-${i}-${j}" placeholder="-" 
                               oninput="if(this.value < 0) this.value = '';">
                    </td>`;
                }
            }
            tableHTML += '</tr>';
        }
        tableHTML += '</tbody></table>';

        DOM.matrixWrapper.innerHTML = tableHTML;
    }

    // REFRESCA LOS ENCABEZADOS DE FILAS Y COLUMNAS; NO RECIBE NI DEVUELVE VALORES.
    function updateMatrixHeaders() {
        // SUSTITUYE LOS NOMBRES VISIBLES SIN REGENERAR LA MATRIZ.
        for (let i = 0; i < numNodes; i++) {
            const colHead = document.getElementById(`header-col-${i}`);
            const rowHead = document.getElementById(`header-row-${i}`);
            if (colHead) colHead.textContent = getNodeName(i);
            if (rowHead) rowHead.textContent = getNodeName(i);
        }
    }

    // REGENERA LOS SELECTORES DE ORIGEN Y DESTINO; RETORNA IMPLÍCITAMENTE UNDEFINED.
    function updateSelectDropdowns() {
        // CONSERVA LA SELECCIÓN SI SIGUE DISPONIBLE TRAS RECREAR LAS OPCIONES.
        const prevStart = DOM.startNodeSelect.value;
        const prevEnd = DOM.endNodeSelect.value;

        DOM.startNodeSelect.innerHTML = '';
        DOM.endNodeSelect.innerHTML = '';
        DOM.startNodeSelect.appendChild(new Option('Selecciona un nodo', ''));
        DOM.endNodeSelect.appendChild(new Option('Selecciona un nodo', ''));

        // CREA LAS OPCIONES DE NODO PARA AMBOS SELECTORES.
        for (let i = 0; i < numNodes; i++) {
            const option1 = document.createElement('option');
            option1.value = i;
            option1.text = getNodeName(i);
            DOM.startNodeSelect.appendChild(option1);

            const option2 = document.createElement('option');
            option2.value = i;
            option2.text = getNodeName(i);
            DOM.endNodeSelect.appendChild(option2);
        }

        DOM.startNodeSelect.value = prevStart !== "" && prevStart < numNodes ? prevStart : '';
        DOM.endNodeSelect.value = prevEnd !== "" && prevEnd < numNodes ? prevEnd : '';
    }

    // =====================================================
    // BLOQUE 3: EXTRACCIÓN DE LA MATRIZ DE ADYACENCIA
    // =====================================================
    // LEE LAS CELDAS DOM Y ALMACENA LA MATRIZ DE ADYACENCIA EN EL ESTADO DEL MÓDULO.
    function extractMatrix() {
        // RECORRE TODOS LOS PARES; LA DIAGONAL ES CERO Y LAS CELDAS VACÍAS SON ARCOS INEXISTENTES.
        adjMatrix = [];
        for (let i = 0; i < numNodes; i++) {
            let row = [];
            for (let j = 0; j < numNodes; j++) {
                if (i === j) {
                    row.push(0);
                } else {
                    const cell = document.getElementById(`cell-${i}-${j}`);
                    const cellValue = cell ? cell.value.trim() : "";
                    if (cellValue === "") {
                        row.push(Infinity);
                    } else {
                        // CONVIERTE EL PESO INGRESADO Y RECHAZA VALORES INVÁLIDOS O NEGATIVOS.
                        const val = parseFloat(cellValue);
                        if (isNaN(val) || val < 0) {
                            throw new Error(`Restricción: No se permiten distancias o costos negativos.`);
                        }
                        row.push(val);
                    }
                }
            }
            adjMatrix.push(row);
        }
    }

    // =====================================================
    // BLOQUE 4: CÓDIGO PRINCIPAL DEL ALGORITMO
    // =====================================================
    // SOLVEDIJKSTRA RECIBE LA MATRIZ, EL ORIGEN Y EL DESTINO; RETORNA DISTANCIA, RUTA E ITERACIONES.
    function solveDijkstra(matrix, start, end) {
        // INICIALIZA ETIQUETAS TEMPORALES, PREDECESORES Y ESTADOS PERMANENTES.
        let dist = Array(numNodes).fill(Infinity);
        let pred = Array(numNodes).fill(null);
        let perm = Array(numNodes).fill(false);
        let everLabeled = Array(numNodes).fill(false);

        // ASIGNA DISTANCIA CERO AL ORIGEN Y MARCA SU ETIQUETA COMO CONOCIDA.
        dist[start] = 0;
        everLabeled[start] = true;

        // ACUMULA UNA INSTANTÁNEA DEL PROCESO EN CADA SELECCIÓN PERMANENTE.
        let iterations = [];

        // EXAMINA COMO MÁXIMO UNA VEZ CADA NODO DE LA RED.
        for (let step = 1; step <= numNodes; step++) {
            // SELECCIONA LA ETIQUETA TEMPORAL NO PERMANENTE DE MENOR DISTANCIA.
            let minDist = Infinity;
            for (let i = 0; i < numNodes; i++) {
                if (!perm[i] && dist[i] < minDist) minDist = dist[i];
            }
            if (minDist === Infinity) break;

            // REÚNE CANDIDATOS CON LA MISMA DISTANCIA MÍNIMA PARA REGISTRAR EMPATES.
            const tieCandidates = [];
            for (let i = 0; i < numNodes; i++) {
                if (!perm[i] && dist[i] === minDist) tieCandidates.push(i);
            }
            // ELIGE EL PRIMER CANDIDATO SEGÚN EL ORDEN DE LOS NODOS Y DETECTA EMPATE.
            const u = tieCandidates[0];
            const wasTie = tieCandidates.length > 1;
            // FIJA PERMANENTEMENTE EL NODO SELECCIONADO.
            perm[u] = true;

            // RELAJA LOS ARCOS SALIENTES Y ACTUALIZA DISTANCIAS Y PREDECESORES.
            const relaxedNodes = [];
            // RELAJA CADA ARCO SALIENTE HACIA UN NODO AÚN NO PERMANENTE.
            for (let v = 0; v < numNodes; v++) {
                if (v === u) continue;
                const w = matrix[u][v];
                if (w !== Infinity && w >= 0 && !perm[v]) {
                    const candidate = dist[u] + w;
                    // ACTUALIZA ETIQUETA Y PREDECESOR SOLO SI SE ENCUENTRA UN CAMINO MÁS CORTO.
                    if (candidate < dist[v]) {
                        const wasNew = dist[v] === Infinity;
                        relaxedNodes.push({ node: v, oldDist: dist[v], newDist: candidate, wasNew });
                        dist[v] = candidate;
                        pred[v] = u;
                        everLabeled[v] = true;
                    }
                }
            }

            // GUARDA UNA INSTANTÁNEA DEL ESTADO DE LAS ETIQUETAS PARA ESTA ITERACIÓN.
            const labelsSnapshot = [];
            // CLASIFICA CADA ETIQUETA PARA GUARDAR EL ESTADO DE ESTA ITERACIÓN.
            for (let i = 0; i < numNodes; i++) {
                let state;
                if (i === u) state = 'new-permanent';
                else if (perm[i]) state = 'permanent';
                else if (everLabeled[i]) state = 'temporal';
                else state = 'none';

                labelsSnapshot.push({
                    node: i,
                    dist: dist[i],
                    pred: pred[i],
                    state,
                    justRelaxed: relaxedNodes.some(r => r.node === i)
                });
            }

            // REGISTRA LOS DETALLES DE LA ITERACIÓN PARA EL RENDERIZADO.
            iterations.push({
                number: step,
                selectedNode: u,
                wasTie,
                tieCandidates,
                relaxedNodes,
                labels: labelsSnapshot
            });

            // DETIENE EL PROCESO CUANDO EL DESTINO QUEDA PERMANENTE.
            if (u === end) break;
        }

        // RECONSTRUYE LA RUTA DESDE EL DESTINO USANDO LOS PREDECESORES.
        let path = [];
        let curr = end;
        // RETROCEDE POR LOS PREDECESORES HASTA EL ORIGEN PARA FORMAR LA RUTA.
        while (curr !== null && curr !== start) {
            path.unshift(curr);
            curr = pred[curr];
        }
        if (curr === start) {
            path.unshift(start);
        } else {
            path = [];
        }

        return {
            totalDistance: dist[end],
            path,
            iterations,
            finalLabels: dist.map((d, i) => ({ dist: d, pred: pred[i] }))
        };
    }

    // =====================================================
    // BLOQUE 5: RENDERIZADO DE TABLAS, ITERACIONES Y RUTA
    // =====================================================

    // RENDERIZA LA TABLA RESUMEN; RECIBE ITERACIONES Y ACTUALIZA EL DOM.
    function buildSummaryTable(iterations) {
        // CONSTRUYE LOS ENCABEZADOS DE NODO Y LIMPIA EL CUERPO PREVIO.
        DOM.tableHeader.innerHTML = '<th>Iteración (Nodo permanente)</th>';
        for (let i = 0; i < numNodes; i++) {
            DOM.tableHeader.innerHTML += `<th>${escapeHTML(getNodeName(i))}</th>`;
        }

        DOM.tableBody.innerHTML = '';

        // CREA UNA FILA POR ITERACIÓN Y UNA CELDA POR ETIQUETA DE NODO.
        iterations.forEach((iter) => {
            const tr = document.createElement('tr');

            const tdIter = document.createElement('td');
            tdIter.innerHTML = `<strong>Paso ${iter.number} (${escapeHTML(getNodeName(iter.selectedNode))})</strong>`;
            tr.appendChild(tdIter);

            iter.labels.forEach((label) => {
                const td = document.createElement('td');

                if (label.state === 'none') {
                    td.innerHTML = `<span class="label-unreached">—</span>`;
                    tr.appendChild(td);
                    return;
                }

                const distText = label.dist === Infinity ? '∞' : label.dist;
                const predText = label.pred === null ? '-' : getNodeName(label.pred);
                const cellContent = `[${distText}, ${escapeHTML(predText)}]`;

                if (label.state === 'new-permanent') {
                    td.innerHTML = `<span class="label-new-perm">${cellContent}</span>`;
                } else if (label.state === 'permanent') {
                    td.innerHTML = `<span class="label-perm">${cellContent}</span>`;
                } else if (label.justRelaxed) {
                    td.innerHTML = `<span class="label-tie">${cellContent}</span>`;
                } else {
                    td.innerHTML = `<span class="label-temp">${cellContent}</span>`;
                }

                tr.appendChild(td);
            });

            DOM.tableBody.appendChild(tr);
        });
    }

    // CREA TARJETAS DETALLADAS DE ITERACIÓN; RECIBE ITERACIONES Y ACTUALIZA EL CONTENEDOR.
    function buildIterationCards(iterations) {
        DOM.iterationsDetailContainer.innerHTML = '';

        // RENDERIZA LA ETIQUETA PERMANENTE Y EL ESTADO DE LAS ETIQUETAS DE ESA ITERACIÓN.
        iterations.forEach((iter) => {
            const card = document.createElement('div');
            card.className = 'iteration-card';

            const selLabel = iter.labels.find(l => l.node === iter.selectedNode);
            const selPredText = selLabel && selLabel.pred !== null ? getNodeName(selLabel.pred) : '-';
            const selDistText = selLabel ? selLabel.dist : 0;

            const header = document.createElement('div');
            header.className = 'iteration-card-header';
            header.innerHTML = `
                <span class="iteration-badge">Iteración ${iter.number}</span>
                <span class="iteration-selected-tag">Nodo permanente: <strong>${escapeHTML(getNodeName(iter.selectedNode))}</strong> — etiqueta [${selDistText}, ${escapeHTML(selPredText)}]</span>
            `;
            card.appendChild(header);

            const table = document.createElement('table');
            table.className = 'iteration-mini-table';
            table.innerHTML = `<thead><tr><th>Nodo</th><th>Etiqueta [distancia (${currentUnit}), predecesor]</th><th>Estado</th></tr></thead>`;
            const tbody = document.createElement('tbody');

            // OMITE NODOS SIN ETIQUETA Y AGREGA LOS RESTANTES A LA TABLA.
            iter.labels.forEach(label => {
                if (label.state === 'none') return;
                const tr = document.createElement('tr');

                let rowClass = (label.state === 'new-permanent') ? 'row-new-permanent' : 
                               (label.state === 'permanent') ? 'row-permanent' : 
                               (label.justRelaxed) ? 'row-tie' : '';
                               
                let statusHTML = (label.state === 'new-permanent' || label.state === 'permanent') 
                    ? `<span class="status-pill permanent">Permanente</span>`
                    : `<span class="status-pill temporal">Temporal</span>`;

                const distText = label.dist === Infinity ? '∞' : label.dist;
                const predText = label.pred === null ? '-' : getNodeName(label.pred);

                tr.className = rowClass;
                tr.innerHTML = `
                    <td><strong>${escapeHTML(getNodeName(label.node))}</strong></td>
                    <td>[${distText}, ${escapeHTML(predText)}]</td>
                    <td>${statusHTML}</td>
                `;
                tbody.appendChild(tr);
            });

            table.appendChild(tbody);
            card.appendChild(table);
            DOM.iterationsDetailContainer.appendChild(card);
        });
    }

    // RENDERIZA LA RUTA Y SU COSTO; RECIBE EL RESULTADO Y LOS ÍNDICES DE ORIGEN Y DESTINO.
    function buildPathSummary(result, start, end) {
        // INFORMA QUE NO HAY CAMINO CUANDO LA RECONSTRUCCIÓN NO PRODUJO NODOS.
        if (result.path.length === 0) {
            DOM.pathSummaryBox.innerHTML = '<div class="error-text">No existe una ruta posible entre el origen y destino seleccionados.</div>';
            return;
        }

        // PREPARA LA RUTA EN SENTIDO DIRECTO Y LA TRAZA INVERSA DE ETIQUETAS.
        let forwardChain = result.path.map(n => `
            <span class="path-chain-node">${escapeHTML(getNodeName(n))}</span>
        `).join('<span class="path-chain-arrow">→</span>');

        let backwardParts = [];
        let curr = end;
        while (curr !== null) {
            const info = result.finalLabels[curr];
            const predText = info.pred === null ? '-' : getNodeName(info.pred);
            backwardParts.push(`(${escapeHTML(getNodeName(curr))}) → [${info.dist}, ${escapeHTML(predText)}]`);
            curr = info.pred;
        }
        const backwardTrace = backwardParts.join(' → ');

        DOM.pathSummaryBox.innerHTML = `
            <div><strong>Trazado inverso de etiquetas permanentes:</strong></div>
            <div class="mt-10" style="font-family: monospace; font-size: 0.9rem; color: #8b8a9f;">
                ${backwardTrace}
            </div>
            <div class="path-chain mt-15">${forwardChain}</div>
            <div class="mt-10" style="font-size: 1.05rem;">Ruta Óptima: <strong>${result.path.map(node => escapeHTML(getNodeName(node))).join(' → ')}</strong> con un total de
            <strong>${result.totalDistance} ${currentUnit}</strong>.</div>
        `;
    }

    // =====================================================
    // BLOQUE 6: GRAFO D3, ARCOS, NODOS Y RUTA ÓPTIMA
    // =====================================================

    // DIBUJA LA RED; RECIBE MATRIZ, RESULTADO Y NODOS EXTREMOS, Y ACTUALIZA EL SVG.
    function drawGraph(matrix, result, startNode, endNode) {
        DOM.svgContainer.innerHTML = '';
        
        // DIMENSIONES ADAPTADAS PARA EL BANNER SUPERIOR
        const width = 1000;
        const height = 520;

        if (typeof d3 === 'undefined') {
            DOM.svgContainer.innerHTML = '<p style="color:#ff4d4d; padding: 20px;">Error: La librería D3.js no está disponible.</p>';
            return;
        }

        const svg = d3.select("#graph-svg-container")
            .append("svg")
            .attr("width", "100%")
            .attr("height", "100%")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("preserveAspectRatio", "xMidYMid meet");

        // DEFINE LOS MARCADORES DE FLECHA NORMAL Y DE RUTA ÓPTIMA.
        const defs = svg.append("defs");

        defs.append("marker")
            .attr("id", "arrow-normal")
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 32)
            .attr("refY", 0)
            .attr("markerWidth", 7)
            .attr("markerHeight", 7)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", "#64748b");

        defs.append("marker")
            .attr("id", "arrow-path")
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 34)
            .attr("refY", 0)
            .attr("markerWidth", 8)
            .attr("markerHeight", 8)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", "#ff4d4d");

        const centerX = width / 2;
        const centerY = height / 2;
        const radius = 200;

        // DISTRIBUYE LOS NODOS EN CÍRCULO DENTRO DEL VIEWBOX.
        let nodesData = [];
        for (let i = 0; i < numNodes; i++) {
            const angle = (2 * Math.PI * i) / numNodes - (Math.PI / 2);
            nodesData.push({
                id: i,
                name: getNodeName(i),
                x: centerX + radius * Math.cos(angle),
                y: centerY + radius * Math.sin(angle)
            });
        }

        // IDENTIFICA LAS ARISTAS QUE PERTENECEN A LA RUTA ÓPTIMA.
        const pathEdges = new Set();
        if (result.path && result.path.length > 0) {
            for (let i = 0; i < result.path.length - 1; i++) {
                pathEdges.add(`${result.path[i]}-${result.path[i + 1]}`);
            }
        }

        // CREA LOS DATOS DE ARCOS EXISTENTES Y MARCA LOS QUE PERTENECEN A LA RUTA.
        let linksData = [];
        for (let i = 0; i < numNodes; i++) {
            for (let j = 0; j < numNodes; j++) {
                if (matrix[i][j] !== Infinity && matrix[i][j] > 0) {
                    const isOptimal = pathEdges.has(`${i}-${j}`);
                    linksData.push({
                        source: nodesData[i],
                        target: nodesData[j],
                        weight: matrix[i][j],
                        isOptimal
                    });
                }
            }
        }

        const linkGroup = svg.append("g").attr("class", "links-layer");

        // DIBUJA ARCOS CURVOS, SUS MARCADORES Y EL PESO ASOCIADO.
        linksData.forEach(d => {
            const dx = d.target.x - d.source.x;
            const dy = d.target.y - d.source.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            const curveOffset = 32;
            const midX = (d.source.x + d.target.x) / 2 + (dy / dist) * curveOffset;
            const midY = (d.source.y + d.target.y) / 2 - (dx / dist) * curveOffset;

            const pathStr = `M${d.source.x},${d.source.y} Q${midX},${midY} ${d.target.x},${d.target.y}`;

            linkGroup.append("path")
                .attr("d", pathStr)
                .attr("fill", "none")
                .attr("class", d.isOptimal ? "graph-edge edge-optimal" : "graph-edge")
                .attr("marker-end", d.isOptimal ? "url(#arrow-path)" : "url(#arrow-normal)");

            const textBgX = (d.source.x + 2 * midX + d.target.x) / 4;
            const textBgY = (d.source.y + 2 * midY + d.target.y) / 4;

            const weightG = linkGroup.append("g")
                .attr("class", d.isOptimal ? "edge-weight-group optimal" : "edge-weight-group")
                .attr("transform", `translate(${textBgX}, ${textBgY})`);

            weightG.append("rect")
                .attr("class", "edge-weight-bg")
                .attr("x", -24)
                .attr("y", -11)
                .attr("width", 48)
                .attr("height", 22)
                .attr("rx", 5);

            weightG.append("text").text(`${d.weight}`);
        });

        // CREA LOS GRUPOS DE NODO Y APLICA CLASES VISUALES SEGÚN SU PAPEL EN LA RUTA.
        const nodeGroup = svg.append("g")
            .attr("class", "nodes-layer")
            .selectAll("g")
            .data(nodesData)
            .enter()
            .append("g")
            .attr("transform", d => `translate(${d.x},${d.y})`);

        nodeGroup.append("circle")
            .attr("r", 26)
            .attr("class", d => {
                if (d.id === startNode) return "graph-node node-start";
                if (d.id === endNode) return "graph-node node-end";
                if (result.path.includes(d.id)) return "graph-node node-optimal-path";
                return "graph-node node-regular";
            });

        nodeGroup.append("text")
            .attr("class", "node-title-text")
            .text(d => d.name.split(' ')[0]);

        nodeGroup.append("text")
            .attr("class", "node-taha-label")
            .attr("dy", -34)
            .text(d => {
                let info = result.finalLabels[d.id];
                if (!info || info.dist === Infinity) return "[∞, -]";
                let pName = info.pred === null ? "-" : getNodeName(info.pred).split(' ')[0];
                return `[${info.dist}, ${pName}]`;
            });
    }

    // =====================================================
    // BLOQUE 7: EVENTOS Y VALIDACIONES
    // =====================================================

    // VALIDA LA CONFIGURACIÓN, EJECUTA DIJKSTRA Y ENVÍA EL RESULTADO A LOS RENDERIZADORES.
    if (DOM.btnCalculate) {
        DOM.btnCalculate.addEventListener('click', () => {
            invalidarResultados();
            try {
                const requestedNodeCount = Number(DOM.nodeCountInput.value);
                // COMPRUEBA QUE LA DIMENSIÓN ACTUAL COINCIDA CON LA MATRIZ GENERADA.
                if (!Number.isInteger(requestedNodeCount) || requestedNodeCount < 2 || requestedNodeCount > 15 ||
                    requestedNodeCount !== numNodes) {
                    showError('La cantidad de nodos cambió. Genera nuevamente la matriz antes de calcular.');
                    return;
                }
                if (DOM.startNodeSelect.value === '' || DOM.endNodeSelect.value === '') {
                    showError('Selecciona los nodos de origen y destino antes de calcular.');
                    return;
                }
                if (nodeCustomNames.some(name => name.trim() === '')) {
                    showError('Completa la etiqueta de cada nodo antes de calcular.');
                    return;
                }
                if (!DOM.weightTypeSelect.value) {
                    showError('Selecciona el tipo de ponderación antes de calcular.');
                    return;
                }
                updateUnit();
                extractMatrix();
                const startNode = parseInt(DOM.startNodeSelect.value);
                const endNode = parseInt(DOM.endNodeSelect.value);

                if (startNode === endNode) {
                    showError("El nodo de origen y destino no pueden ser iguales.");
                    return;
                }

                // EJECUTA EL NÚCLEO DEL ALGORITMO CON LOS DATOS VALIDADOS.
                const result = solveDijkstra(adjMatrix, startNode, endNode);

                if (result.totalDistance === Infinity) {
                    showError("No existe una ruta o camino posible entre el origen y destino seleccionados.");
                    return;
                }

                DOM.totalCostSpan.textContent = `${result.totalDistance} ${currentUnit}`;
                
                // ACTUALIZA EL RESUMEN, LA TABLA ITERATIVA Y EL DETALLE POR TARJETA.
                buildPathSummary(result, startNode, endNode);
                buildSummaryTable(result.iterations);
                buildIterationCards(result.iterations);

                DOM.resultsPanel.style.display = 'block';
                DOM.resultsPanel.scrollIntoView({ behavior: 'smooth' });

                // DIBUJAR EL GRAFO EN LA SECCIÓN SUPERIOR
                drawGraph(adjMatrix, result, startNode, endNode);
            } catch (err) {
                showError(err.message);
            }
        });
    }

    // LIMPIA ESTADO Y FORMULARIOS AL REINICIAR EL MÓDULO.
    if (DOM.btnResetAll) {
        DOM.btnResetAll.addEventListener('click', () => {
            invalidarResultados();
            if (DOM.nodeCountInput) DOM.nodeCountInput.value = '';
            DOM.matrixSection.style.display = 'none';
            DOM.executionSection.style.display = 'none';
            DOM.resultsPanel.style.display = 'none';
            adjMatrix = [];
            nodeCustomNames = [];
            numNodes = 0;
        });
    }

    DOM.matrixWrapper.addEventListener('input', invalidarResultados);
    DOM.nodeCountInput.addEventListener('input', invalidarResultados);
    DOM.startNodeSelect.addEventListener('change', invalidarResultados);
    DOM.endNodeSelect.addEventListener('change', invalidarResultados);

    if (DOM.btnCloseModal) {
        DOM.btnCloseModal.addEventListener('click', () => {
            DOM.errorModal.style.display = 'none';
        });
    }

    // MUESTRA UN ERROR EN EL MODAL; RECIBE EL MENSAJE Y NO DEVUELVE VALOR.
    function showError(message) {
        if (DOM.errorMessage && DOM.errorModal) {
            DOM.errorMessage.textContent = message;
            DOM.errorModal.style.display = 'flex';
        } else {
            alert(message);
        }
    }
});
