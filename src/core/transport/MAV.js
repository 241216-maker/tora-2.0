// MÓDULO MAV: MÉTODO DE APROXIMACIÓN DE VOGEL PARA TRANSPORTE
// =====================================================
// BLOQUE 1: DOM, LECTURA Y VALIDACIÓN DE DATOS
// =====================================================
// INICIALIZA REFERENCIAS Y CONTROLADORES CUANDO EL DOM ESTÁ DISPONIBLE.
document.addEventListener('DOMContentLoaded', () => {
    // CAPTURA CAMPOS, BOTONES Y CONTENEDORES DE ENTRADA Y RESULTADOS.
    const inputs = {
        numOrigins: document.getElementById('num-origins'),
        numDests: document.getElementById('num-destinations'),
        btnGenerate: document.getElementById('btn-generate-grid'),
        matrixContainer: document.getElementById('matrix-container'),
        btnCalculate: document.getElementById('btn-calculate-mav'),
        resultsPanel: document.getElementById('results-panel'),
        costOutput: document.getElementById('min-cost-output'),
        iterationsContainer: document.getElementById('iterations-container')
    };

    // LEE Y VALIDA UN CAMPO NUMÉRICO; RECIBE ID Y ETIQUETA Y DEVUELVE EL VALOR.
    function leerValor(id, etiqueta) {
        const input = document.getElementById(id);
        const texto = input.value.trim();
        const valor = Number(texto);
        if (texto === '' || !Number.isFinite(valor) || valor < 0) {
            throw new Error(`Completa ${etiqueta} con valores numéricos iguales o mayores que cero.`);
        }
        return valor;
    }

    // OCULTA RESULTADOS Y RESTABLECE LA MÉTRICA CUANDO CAMBIAN LOS DATOS.
    function invalidarResultados() {
        inputs.resultsPanel.style.display = 'none';
        inputs.costOutput.textContent = '—';
    }

    inputs.matrixContainer.addEventListener('input', invalidarResultados);
    inputs.numOrigins.addEventListener('input', invalidarResultados);
    inputs.numDests.addEventListener('input', invalidarResultados);

    // =====================================================
    // BLOQUE 2: GENERACIÓN DE LA MATRIZ
    // =====================================================
    // VALIDA DIMENSIONES Y GENERA CAMPOS VACÍOS DE COSTOS, OFERTA Y DEMANDA.
    inputs.btnGenerate.addEventListener('click', () => {
        const rows = Number(inputs.numOrigins.value);
        const cols = Number(inputs.numDests.value);
        invalidarResultados();
        inputs.btnCalculate.style.display = 'none';
        if (!Number.isInteger(rows) || !Number.isInteger(cols) ||
            rows < 1 || rows > 10 || cols < 1 || cols > 10) {
            inputs.matrixContainer.textContent = 'Indica entre 1 y 10 orígenes y destinos.';
            return alert('Indica entre 1 y 10 orígenes y destinos.');
        }

        // CREA CABECERAS Y CAMPOS DE COSTO PARA LAS DIMENSIONES SELECCIONADAS.
        let tableHTML = '<table class="cost-matrix"><thead><tr><th></th>';
        for (let j = 0; j < cols; j++) tableHTML += `<th>${j + 1}</th>`;
        tableHTML += '<th>OFERTA</th></tr></thead><tbody>';

        // AÑADE UNA FILA DE COSTOS Y OFERTA PARA CADA ORIGEN.
        for (let i = 0; i < rows; i++) {
            tableHTML += `<tr><th>${i + 1}</th>`;
            for (let j = 0; j < cols; j++) {
                tableHTML += `<td><input type="number" class="cell-cost" id="cost-${i}-${j}" min="0"></td>`;
            }
            tableHTML += `<td><input type="number" class="cell-supply" id="sup-${i}" min="0"></td></tr>`;
        }

        // AÑADE LA FILA DE DEMANDA Y CIERRA LA TABLA.
        tableHTML += `<tr><th>DEMANDA</th>`;
        for (let j = 0; j < cols; j++) {
            tableHTML += `<td><input type="number" class="cell-demand" id="dem-${j}" min="0"></td>`;
        }
        tableHTML += '<td></td></tr></tbody></table>';

        inputs.matrixContainer.innerHTML = tableHTML;
        inputs.btnCalculate.style.display = 'block';
    });

    // =====================================================
    // BLOQUE 3: CÓDIGO PRINCIPAL DEL ALGORITMO
    // =====================================================
    // LEE DATOS Y EJECUTA LAS ASIGNACIONES DE VOGEL; ACTUALIZA RESULTADOS E ITERACIONES.
    inputs.btnCalculate.addEventListener('click', () => {
        // EXIGE DIMENSIONES Y UNA MATRIZ GENERADA QUE COINCIDAN.
        const rows = Number(inputs.numOrigins.value);
        const cols = Number(inputs.numDests.value);
        invalidarResultados();
        if (!Number.isInteger(rows) || !Number.isInteger(cols) ||
            rows < 1 || rows > 10 || cols < 1 || cols > 10 ||
            inputs.matrixContainer.querySelectorAll('.cell-cost').length !== rows * cols ||
            inputs.matrixContainer.querySelectorAll('.cell-supply').length !== rows ||
            inputs.matrixContainer.querySelectorAll('.cell-demand').length !== cols) {
            return alert('Genera la matriz con dimensiones válidas antes de calcular.');
        }

        // LEE COSTOS, OFERTAS Y DEMANDAS, RECHAZANDO CAMPOS VACÍOS.
        let costs = [];
        let supply = [];
        let demand = [];

        try {
            for (let i = 0; i < rows; i++) {
                let rowCosts = [];
                for (let j = 0; j < cols; j++) {
                    const cVal = leerValor(`cost-${i}-${j}`, 'todos los costos');
                    rowCosts.push({ cost: cVal, r: i, c: j });
                }
                costs.push(rowCosts);
                supply.push(leerValor(`sup-${i}`, 'todas las ofertas'));
            }
            for (let j = 0; j < cols; j++) {
                demand.push(leerValor(`dem-${j}`, 'todas las demandas'));
            }
        } catch (error) {
            return alert(error.message);
        }

        // VERIFICA BALANCE Y TOTALES POSITIVOS ANTES DE INICIAR.
        let totalSupply = supply.reduce((a, b) => a + b, 0);
        let totalDemand = demand.reduce((a, b) => a + b, 0);
        if (!Number.isFinite(totalSupply) || !Number.isFinite(totalDemand) || totalSupply <= 0 || totalDemand <= 0) {
            return alert('La oferta y la demanda totales deben ser mayores que cero.');
        }
        if (Math.abs(totalSupply - totalDemand) > 1e-9) {
            return alert(`Problema No Balanceado. Oferta: ${totalSupply} | Demanda: ${totalDemand}. Balancea agregando ficticios.`);
        }

        // INICIALIZA ASIGNACIONES, FILAS Y COLUMNAS ACTIVAS E HISTORIAL.
        let allocation = Array(rows).fill(0).map(() => Array(cols).fill(null));
        let activeRows = Array.from({length: rows}, (_, i) => i);
        let activeCols = Array.from({length: cols}, (_, i) => i);
        let totalCost = 0;
        let iterationHistory = [];
        let stepCount = 1;

        // CALCULA LA DIFERENCIA ENTRE LOS DOS COSTOS MENORES DE UNA FILA O COLUMNA.
        function getPenalty(elements) {
            if (elements.length === 0) return null;
            if (elements.length === 1) return null;
            let sorted = [...elements].sort((a, b) => a.cost - b.cost);
            return sorted[1].cost - sorted[0].cost;
        }

        // ITERA MIENTRAS QUEDEN ORÍGENES Y DESTINOS ACTIVOS.
        while (activeRows.length > 0 && activeCols.length > 0) {
            // PREPARA LAS PENALIZACIONES Y EL DESTINO CON LA MAYOR PENALIZACIÓN.
            let rowPens = {};
            let colPens = {};
            let maxPenalty = -1;
            let targetType = '';
            let targetIndex = -1;
            let isMinCostMode = false;

            // CAMBIA A COSTO MÍNIMO CUANDO SOLO QUEDA UNA FILA O COLUMNA.
            if (activeRows.length === 1 || activeCols.length === 1) {
                isMinCostMode = true;
            } else {
                // CALCULA PENALIZACIONES PARA FILAS Y COLUMNAS ACTIVAS.
                for (let r of activeRows) {
                    let activeCells = activeCols.map(c => costs[r][c]);
                    let pen = getPenalty(activeCells);
                    rowPens[r] = pen;
                    if (pen !== null && pen > maxPenalty) { maxPenalty = pen; targetType = 'row'; targetIndex = r; }
                }
                for (let c of activeCols) {
                    let activeCells = activeRows.map(r => costs[r][c]);
                    let pen = getPenalty(activeCells);
                    colPens[c] = pen;
                    if (pen !== null && pen > maxPenalty) { maxPenalty = pen; targetType = 'col'; targetIndex = c; }
                }
            }

            // ELIGE LA CELDA DE MENOR COSTO EN LA FILA/COLUMNA ELEGIDA O EN TODA LA MATRIZ RESTANTE.
            let minC = Infinity;
            let selR = -1, selC = -1;

            if (isMinCostMode) {
                // BUSCA EL COSTO MÍNIMO ENTRE TODAS LAS CELDAS ACTIVAS.
                for (let r of activeRows) {
                    for (let c of activeCols) {
                        if (costs[r][c].cost < minC) {
                            minC = costs[r][c].cost; selR = r; selC = c;
                        }
                    }
                }
            } else {
                // BUSCA EL COSTO MÍNIMO DENTRO DE LA FILA O COLUMNA SELECCIONADA.
                if (targetType === 'row') {
                    for (let c of activeCols) {
                        if (costs[targetIndex][c].cost < minC) { minC = costs[targetIndex][c].cost; selR = targetIndex; selC = c; }
                    }
                } else {
                    for (let r of activeRows) {
                        if (costs[r][targetIndex].cost < minC) { minC = costs[r][targetIndex].cost; selR = r; selC = targetIndex; }
                    }
                }
            }

            // ASIGNA EL MÍNIMO ENTRE OFERTA Y DEMANDA DISPONIBLES.
            let quantity = Math.min(supply[selR], demand[selC]);
            allocation[selR][selC] = quantity;
            totalCost += (quantity * minC);
            
            // GUARDA LOS VALORES ANTERIORES Y LA ASIGNACIÓN DE ESTA ITERACIÓN.
            let snapshot = {
                step: stepCount++,
                isMinCostMode,
                activeR: [...activeRows], activeC: [...activeCols],
                rowPens, colPens, targetType, targetIndex, maxPenalty,
                selR, selC, minC, quantity,
                sBefore: [...supply], dBefore: [...demand],
                eliminated: '', currentAllocations: JSON.parse(JSON.stringify(allocation))
            };

            // DEDUCE LA ASIGNACIÓN DE LA OFERTA Y LA DEMANDA RESTANTES.
            supply[selR] -= quantity;
            demand[selC] -= quantity;
            if (Math.abs(supply[selR]) <= 1e-9) supply[selR] = 0;
            if (Math.abs(demand[selC]) <= 1e-9) demand[selC] = 0;

            // TACHA UNA FILA O COLUMNA AGOTADA Y REGISTRA CUÁL SE ELIMINA.
            if (supply[selR] === 0 && demand[selC] === 0) {
                // EN CASO DE EMPATE, ELIMINA LA FILA.
                activeRows = activeRows.filter(r => r !== selR);
                snapshot.eliminated = `Fila ${selR + 1}`;
                
                // FUERZA EL FIN CUANDO SOLO QUEDABA LA COLUMNA YA SATISFECHA.
                if (activeRows.length === 0 && activeCols.length === 1) {
                    activeCols = []; // FORZAR PARADA
                }
            } else if (supply[selR] === 0) {
                activeRows = activeRows.filter(r => r !== selR);
                snapshot.eliminated = `Fila ${selR + 1}`;
            } else {
                activeCols = activeCols.filter(c => c !== selC);
                snapshot.eliminated = `Columna ${selC + 1}`;
            }

            // AGREGA LA ITERACIÓN COMPLETA AL HISTORIAL.
            iterationHistory.push(snapshot);
        }

        // PUBLICA EL COSTO Y RENDERIZA EL HISTORIAL DE ASIGNACIONES.
        inputs.costOutput.textContent = `$${totalCost.toLocaleString()}`;
        renderTextbookIterations(iterationHistory, rows, cols, costs);
        
        inputs.resultsPanel.style.display = 'block';
        inputs.resultsPanel.scrollIntoView({ behavior: 'smooth' });
    });

    // =====================================================
    // BLOQUE 4: RENDERIZADO DE ITERACIONES
    // =====================================================
    // CONSTRUYE LAS TABLAS DE CADA ITERACIÓN; RECIBE HISTORIAL, DIMENSIONES Y COSTOS.
    function renderTextbookIterations(history, rows, cols, costs) {
        let html = '';

        // RENDERIZA LA PENALIZACIÓN, CELDA ELEGIDA, ASIGNACIÓN Y TACHADO DE CADA PASO.
        history.forEach(iter => {
            let desc = iter.isMinCostMode
                ? `Costo mínimo | Celda (${iter.selR + 1}, ${iter.selC + 1}) | Asignación: ${iter.quantity} | Tacha: ${iter.eliminated}`
                : `Penalización: ${iter.maxPenalty} | ${iter.targetType === 'row' ? 'Fila' : 'Columna'} ${iter.targetIndex + 1} | Celda (${iter.selR + 1}, ${iter.selC + 1}) | Asignación: ${iter.quantity} | Tacha: ${iter.eliminated}`;

            let tableHTML = `<div class="iter-step-card">
                <div class="iter-header">Iteración ${iter.step}</div>
                <div class="iter-desc">${desc}</div>
                <div class="table-responsive"><table class="textbook-table">
                <thead><tr><th></th>`;
            
            for (let j = 0; j < cols; j++) tableHTML += `<th class="header-cell">${j+1}</th>`;
            tableHTML += `<th class="header-cell"></th><th class="header-cell" style="text-align:left; padding-left:15px;">Penalización en las filas</th></tr></thead><tbody>`;

            for (let i = 0; i < rows; i++) {
                tableHTML += `<tr><th class="header-cell">${i+1}</th>`;
                for (let j = 0; j < cols; j++) {
                    let isEliminatedPrev = !iter.activeR.includes(i) || !iter.activeC.includes(j);
                    // PARA SOMBREAR LA QUE SE ACABA DE ELIMINAR EN ESTE PASO
                    let isEliminatedNow = (iter.eliminated.includes('Fila') && i === iter.selR) || (iter.eliminated.includes('Columna') && j === iter.selC);
                    let shadedClass = (isEliminatedPrev || isEliminatedNow) ? 'shaded-cell' : '';
                    
                    let allocVal = iter.currentAllocations[i][j] !== null ? iter.currentAllocations[i][j] : '';
                    let costVal = costs[i][j].cost;
                    
                    tableHTML += `<td class="matrix-cell ${shadedClass}">
                                    <span class="cost-val">${costVal}</span>
                                    <span class="assign-val">${allocVal}</span>
                                  </td>`;
                }
                
                // OFERTA
                tableHTML += `<td class="sup-dem-cell">${iter.sBefore[i]}</td>`;
                
                // PENALIZACIÓN FILA
                let p = iter.rowPens[i] !== undefined && iter.rowPens[i] !== null ? iter.rowPens[i] : (iter.activeR.includes(i) && !iter.isMinCostMode ? '-' : '');
                let isMax = (!iter.isMinCostMode && iter.targetType === 'row' && iter.targetIndex === i);
                tableHTML += `<td class="pen-cell" style="text-align:left; padding-left:15px;"><span class="${isMax ? 'pen-highlight' : ''}">${p}</span></td></tr>`;
            }

            // FILA DE DEMANDA
            tableHTML += `<tr><th class="header-cell" style="text-align:left;">Penalización<br>en las columnas</th>`;
            for (let j = 0; j < cols; j++) {
                tableHTML += `<td class="sup-dem-cell">${iter.dBefore[j]}</td>`;
            }
            tableHTML += `<td></td><td></td></tr>`;

            // FILA DE PENALIZACIÓN DE COLUMNAS
            tableHTML += `<tr><th></th>`;
            for (let j = 0; j < cols; j++) {
                let p = iter.colPens[j] !== undefined && iter.colPens[j] !== null ? iter.colPens[j] : (iter.activeC.includes(j) && !iter.isMinCostMode ? '-' : '');
                let isMax = (!iter.isMinCostMode && iter.targetType === 'col' && iter.targetIndex === j);
                tableHTML += `<td class="pen-cell"><span class="${isMax ? 'pen-highlight' : ''}">${p}</span></td>`;
            }
            tableHTML += `<td></td><td></td></tr>`;

            tableHTML += `</tbody></table></div></div>`;
            html += tableHTML;
        });

        inputs.iterationsContainer.innerHTML = html;
    }
});