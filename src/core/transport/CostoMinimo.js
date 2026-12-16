// MÓDULO COSTO MÍNIMO: ASIGNACIÓN INICIAL PARA EL PROBLEMA DE TRANSPORTE
// =====================================================
// BLOQUE 1: DOM, LECTURA Y VALIDACIÓN DE DATOS
// =====================================================
// INICIALIZA REFERENCIAS Y EVENTOS CUANDO EL DOM ESTÁ DISPONIBLE.
document.addEventListener('DOMContentLoaded', () => {
    // CAPTURA CAMPOS, BOTONES Y CONTENEDORES DE RESULTADOS. // ESPERA A QUE LA PÁGINA CARGUE COMPLETAMENTE ANTES DE EJECUTAR EL CÓDIGO
    const inputs = { // DICCIONARIO QUE ALMACENA LAS REFERENCIAS A LOS CONTROLES DE LA INTERFAZ DE USUARIO
        numOrigins: document.getElementById('num-origins'), // INPUT QUE DEFINE LA CANTIDAD DE FILAS (FÁBRICAS/ORÍGENES)
        numDests: document.getElementById('num-destinations'), // INPUT QUE DEFINE LA CANTIDAD DE COLUMNAS (CLIENTES/DESTINOS)
        btnGenerate: document.getElementById('btn-generate-grid'), // BOTÓN PARA DIBUJAR LA TABLA EN PANTALLA
        matrixContainer: document.getElementById('matrix-container'), // CONTENEDOR HTML DONDE SE INYECTARÁ LA TABLA
        btnCalculate: document.getElementById('btn-calculate-cost'), // BOTÓN DISPARADOR DEL ALGORITMO MATEMÁTICO
        resultsPanel: document.getElementById('results-panel'), // PANEL INFERIOR DONDE SE MUESTRAN LAS MÉTRICAS FINALES
        costOutput: document.getElementById('min-cost-output'), // ETIQUETA DONDE SE IMPRIMIRÁ EL COSTO TOTAL (Z)
        metricBalance: document.getElementById('metric-balance'), // ETIQUETA QUE INFORMARÁ SI EL SISTEMA REQUIRIÓ BALANCEO FICTICIO
        iterationsTableBody: document.getElementById('iterations-table-body'), // CUERPO DE LA TABLA DE PASOS DEL ALGORITMO
        solutionGrid: document.getElementById('solution-grid'), // CONTENEDOR DE LA MATRIZ DE SOLUCIÓN INICIAL
        resultSummaryLine: document.getElementById('result-summary-line'), // LÍNEA PRINCIPAL DE RESUMEN DEL CÁLCULO
        assignmentSummary: document.getElementById('assignment-summary') // LISTA TEXTUAL DE RUTAS RESUELTAS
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
    // VALIDA DIMENSIONES Y GENERA LOS CAMPOS VACÍOS DE COSTO, OFERTA Y DEMANDA.
    inputs.btnGenerate.addEventListener('click', () => { // EVENTO QUE SE DISPARA AL HACER CLIC EN "GENERAR MATRIZ"
        const rows = Number(inputs.numOrigins.value); // OBTIENE EL NÚMERO DE ORÍGENES DESEADOS POR EL USUARIO
        const cols = Number(inputs.numDests.value); // OBTIENE EL NÚMERO DE DESTINOS DESEADOS

        invalidarResultados();
        inputs.btnCalculate.style.display = 'none';
        if (!Number.isInteger(rows) || !Number.isInteger(cols) ||
            rows < 1 || rows > 10 || cols < 1 || cols > 10) {
            inputs.matrixContainer.textContent = 'Indica entre 1 y 10 orígenes y destinos.';
            return alert('Indica entre 1 y 10 orígenes y destinos.');
        }

        let tableHTML = '<table class="cost-matrix"><thead><tr><th>Orígenes \\ Destinos</th>'; // INICIA LA CONSTRUCCIÓN DE LA CADENA HTML DE LA TABLA
        
        // GENERA LOS ENCABEZADOS SUPERIORES DE LA TABLA (D1, D2, D3...)
        for (let j = 0; j < cols; j++) tableHTML += `<th>D${j + 1}</th>`;
        tableHTML += '<th>OFERTA</th></tr></thead><tbody>'; // AÑADE LA ÚLTIMA COLUMNA RESERVADA PARA LA OFERTA DE CADA ORIGEN

        // GENERA UNA FILA DE COSTOS Y OFERTA PARA CADA ORIGEN.
        for (let i = 0; i < rows; i++) {
            tableHTML += `<tr><th>O${i + 1}</th>`; // CABECERA LATERAL IZQUIERDA DE LA FILA ACTUAL
            for (let j = 0; j < cols; j++) {
                // CREA LOS INPUTS (CUADROS DE TEXTO) GRISES PARA CAPTURAR LOS COSTOS UNITARIOS DE ENVÍO (CIJ)
                tableHTML += `<td><input type="number" class="cell-cost" id="cost-${i}-${j}" min="0"></td>`;
            }
            // CREA EL INPUT CIAN AL FINAL DE LA FILA PARA CAPTURAR LA OFERTA TOTAL DISPONIBLE EN ESE ORIGEN
            tableHTML += `<td><input type="number" class="cell-supply" id="sup-${i}" min="0"></td></tr>`;
        }

        // GENERA LA FILA DE DEMANDA Y CIERRA LA MATRIZ.
        tableHTML += `<tr><th>DEMANDA</th>`;
        for (let j = 0; j < cols; j++) {
            // CREA LOS INPUTS CIAN EN LA BASE PARA CAPTURAR EL REQUERIMIENTO (DEMANDA) DE CADA DESTINO
            tableHTML += `<td><input type="number" class="cell-demand" id="dem-${j}" min="0"></td>`;
        }
        tableHTML += '<td></td></tr></tbody></table>'; // CIERRA LA ESTRUCTURA DE LA TABLA HTML

        inputs.matrixContainer.innerHTML = tableHTML; // INYECTA EL CÓDIGO HTML CONSTRUIDO DIRECTAMENTE EN EL DOCUMENTO
        inputs.btnCalculate.style.display = 'block'; // HACE VISIBLE EL BOTÓN DE CÁLCULO AHORA QUE EXISTE UNA TABLA PARA PROCESAR
    });

    // =====================================================
    // BLOQUE 3: CÓDIGO PRINCIPAL DEL ALGORITMO
    // =====================================================
    // LEE DATOS, ASIGNA COSTOS MÍNIMOS Y ACTUALIZA EL COSTO Y LOS RESULTADOS.
    inputs.btnCalculate.addEventListener('click', () => { // EVENTO QUE INICIA EL PROCESAMIENTO ANALÍTICO DE LOS DATOS
        // EXIGE DIMENSIONES VÁLIDAS Y UNA MATRIZ GENERADA QUE COINCIDA.
        const rows = Number(inputs.numOrigins.value); // LEE LA CANTIDAD DE FILAS ACTUALES
        const cols = Number(inputs.numDests.value); // LEE LA CANTIDAD DE COLUMNAS ACTUALES
        invalidarResultados();
        if (!Number.isInteger(rows) || !Number.isInteger(cols) ||
            rows < 1 || rows > 10 || cols < 1 || cols > 10 ||
            inputs.matrixContainer.querySelectorAll('.cell-cost').length !== rows * cols ||
            inputs.matrixContainer.querySelectorAll('.cell-supply').length !== rows ||
            inputs.matrixContainer.querySelectorAll('.cell-demand').length !== cols) {
            return alert('Genera la matriz con dimensiones válidas antes de calcular.');
        }

        // PREPARA LAS ESTRUCTURAS PARA COSTOS, OFERTA Y DEMANDA.
        let costs = []; // MATRIZ BIDIMENSIONAL PARA ALMACENAR LOS COSTOS UNITARIOS DE TRANSPORTE
        let supply = []; // ARREGLO PARA ALMACENAR LA OFERTA DISPONIBLE EN CADA ORIGEN
        let demand = []; // ARREGLO PARA ALMACENAR LA DEMANDA REQUERIDA POR CADA DESTINO

        // LEE TODOS LOS COSTOS, OFERTAS Y DEMANDAS; RECHAZA CAMPOS VACÍOS.
        try {
            for (let i = 0; i < rows; i++) {
                let rowCosts = [];
                for (let j = 0; j < cols; j++) {
                    const cVal = leerValor(`cost-${i}-${j}`, 'todos los costos'); // LEE EL COSTO UNITARIO
                    rowCosts.push({ cost: cVal, r: i, c: j }); // EMPAQUETA EL COSTO JUNTO A SUS COORDENADAS ORIGINALES
                }
                costs.push(rowCosts); // AÑADE LA FILA A LA MATRIZ GENERAL DE COSTOS
                supply.push(leerValor(`sup-${i}`, 'todas las ofertas')); // CAPTURA LA OFERTA DE LA FILA I
            }
            for (let j = 0; j < cols; j++) {
                demand.push(leerValor(`dem-${j}`, 'todas las demandas')); // CAPTURA LA DEMANDA DE LA COLUMNA J
            }
        } catch (error) {
            return alert(error.message);
        }

        const initialSupply = [...supply];
        const initialDemand = [...demand];

        // COMPRUEBA QUE LA OFERTA Y LA DEMANDA SEAN POSITIVAS Y ESTÉN BALANCEADAS.
        let totalSupply = supply.reduce((a, b) => a + b, 0); // SUMA TODOS LOS ELEMENTOS DEL ARREGLO DE OFERTAS
        let totalDemand = demand.reduce((a, b) => a + b, 0); // SUMA TODOS LOS ELEMENTOS DEL ARREGLO DE DEMANDAS

        let isBalanced = true; // BANDERA PARA INDICAR A LA INTERFAZ SI EL PROBLEMA INGRESADO ERA IDEAL
        if (!Number.isFinite(totalSupply) || !Number.isFinite(totalDemand) || totalSupply <= 0 || totalDemand <= 0) {
            return alert('La oferta y la demanda totales deben ser mayores que cero.');
        }
        if (Math.abs(totalSupply - totalDemand) > 1e-9) { // SI EXISTE DISCREPANCIA, ALERTA AL USUARIO Y ABORTA PARA MANTENER RIGOR ACADÉMICO
            return alert(`Problema No Balanceado.\nOferta Total: ${totalSupply}\nDemanda Total: ${totalDemand}\n\nPor favor, balancea manualmente agregando un origen o destino ficticio con costo 0 antes de calcular.`);
        }
        inputs.metricBalance.textContent = isBalanced ? "Balanceado" : "Ficticio Añadido"; // MUESTRA EL ESTATUS EN EL PANEL DE MÉTRICAS

        // INICIALIZA MATRIZ DE ASIGNACIONES, FILAS Y COLUMNAS ACTIVAS E HISTORIAL.
        let allocation = Array(rows).fill(0).map(() => Array(cols).fill(0)); // CREA UNA MATRIZ VACÍA LLENA DE CEROS PARA GUARDAR LAS ASIGNACIONES DE MERCANCÍA
        let activeRows = Array.from({length: rows}, (_, i) => i); // LISTA DE ÍNDICES DE ORÍGENES QUE AÚN TIENEN MERCANCÍA PARA ENVIAR
        let activeCols = Array.from({length: cols}, (_, i) => i); // LISTA DE ÍNDICES DE DESTINOS QUE AÚN NECESITAN RECIBIR MERCANCÍA
        
        let totalCost = 0; // ACUMULADOR MAESTRO PARA EL COSTO TOTAL OPTIMIZADO (Z) DE LA RED
        const iterations = []; // ARREGLO PARA GUARDAR EL SEGUIMIENTO DE CADA PASO DEL ALGORITMO

        // RECORRE LAS CELDAS ACTIVAS HASTA AGOTAR FILAS O COLUMNAS.
        while (activeRows.length > 0 && activeCols.length > 0) { // CONTINÚA MIENTRAS EXISTAN ORÍGENES CON OFERTA Y DESTINOS CON DEMANDA
            
            let minCost = Infinity; // INICIALIZA LA BÚSQUEDA DEL COSTO MÁS BARATO EN UN VALOR INALCANZABLE
            let minR = -1, minC = -1; // VARIABLES PARA ALMACENAR LAS COORDENADAS DE LA CELDA ELEGIDA
            
            // BUSCA LA CELDA DE MENOR COSTO ENTRE ORÍGENES Y DESTINOS ACTIVOS.
            for (let i of activeRows) {
                for (let j of activeCols) {
                    if (costs[i][j].cost < minCost) { // SI ENCUENTRA UNA RUTA MÁS BARATA QUE LA ACTUAL
                        minCost = costs[i][j].cost; // ACTUALIZA EL RÉCORD DEL COSTO MÍNIMO
                        minR = i; // GUARDA LA FILA GANADORA
                        minC = j; // GUARDA LA COLUMNA GANADORA
                    }
                }
            }

            // ASIGNA EL MÍNIMO ENTRE LA OFERTA Y LA DEMANDA RESTANTES.
            let quantity = Math.min(supply[minR], demand[minC]); // REGLA MATEMÁTICA: ASIGNA EL VALOR MÍNIMO ENTRE LA OFERTA Y LA DEMANDA DISPONIBLE
            allocation[minR][minC] = quantity; // REGISTRA LA CANTIDAD ENVIADA EN LA MATRIZ DE ASIGNACIÓN FINAL
            
            // DEDUCE LA ASIGNACIÓN DE AMBOS SALDOS Y ACUMULA SU COSTO.
            supply[minR] -= quantity; // RESTA LA MERCANCÍA ENVIADA AL ALMACÉN DEL ORIGEN
            demand[minC] -= quantity; // RESTA LA MERCANCÍA RECIBIDA A LA NECESIDAD DEL DESTINO
            totalCost += (quantity * minCost); // SUMA EL IMPACTO FINANCIERO DE ESTE ENVÍO AL COSTO TOTAL (CANTIDAD * COSTO UNITARIO)

            iterations.push({
                step: iterations.length + 1,
                origin: `O${minR + 1}`,
                destination: `D${minC + 1}`,
                unitCost: minCost,
                quantity,
                remainingSupply: supply[minR],
                remainingDemand: demand[minC],
                accumulatedCost: totalCost
            });

            // TACHADO: ELIMINA UNA FILA O COLUMNA CUANDO SU SALDO LLEGA A CERO.
            if (supply[minR] === 0) {
                activeRows = activeRows.filter(r => r !== minR); // SI EL ORIGEN SE QUEDÓ SIN MERCANCÍA, SE TACHA (ELIMINA) DE LA LISTA DE FILAS ACTIVAS
            } else if (demand[minC] === 0) {
                activeCols = activeCols.filter(c => c !== minC); // SI EL CLIENTE SE SATURÓ, SE TACHA DE LA LISTA DE COLUMNAS ACTIVAS
            }
            // SI AMBOS SALDOS SON CERO, EL ELSE IF ELIMINA SOLO UNA DIMENSIÓN POR ITERACIÓN.
        }

        // PUBLICA EL COSTO Y RENDERIZA LOS PASOS, LA MATRIZ Y EL RESUMEN.
        inputs.costOutput.textContent = `$${totalCost.toLocaleString()}`; // INYECTA EL COSTO TOTAL (Z) FORMATEADO CON COMAS EN LA TARJETA DE RESULTADOS
        renderIterations(iterations); // GENERA LA TABLA CON LA SECUENCIA DE ASIGNACIONES
        renderSolutionMatrix(allocation, rows, cols, initialSupply, initialDemand); // MUESTRA EL CUADRO FINAL DE ASIGNACIÓN INICIAL
        renderCalculationSummary(iterations, totalCost); // MUESTRA EL RESUMEN DE CÁLCULO FINAL EN TEXTO

        inputs.resultsPanel.style.display = 'block'; // QUITA LA OCULTACIÓN CSS DEL PANEL DE CONCLUSIONES
        inputs.resultsPanel.scrollIntoView({ behavior: 'smooth' }); // DESPLAZA LA PANTALLA AUTOMÁTICAMENTE HACIA LOS RESULTADOS
    });

    // =====================================================
    // BLOQUE 4: RENDERIZADO Y AUXILIARES
    // =====================================================
    // RENDERIZA LAS ITERACIONES; RECIBE PASOS Y ACTUALIZA EL CUERPO DE LA TABLA.
    function renderIterations(iterations) {
        inputs.iterationsTableBody.innerHTML = iterations.map(step => {
            return `
                <tr>
                    <td>${step.step}</td>
                    <td>${step.origin}</td>
                    <td>${step.destination}</td>
                    <td>$${step.unitCost.toLocaleString()}</td>
                    <td>${step.quantity}</td>
                    <td>${step.remainingSupply}</td>
                    <td>${step.remainingDemand}</td>
                    <td>$${step.accumulatedCost.toLocaleString()}</td>
                </tr>
            `;
        }).join('');
    }

    // RENDERIZA ASIGNACIONES Y SALDOS; RECIBE MATRIZ Y DIMENSIONES.
    function renderSolutionMatrix(allocation, rows, cols, supply, demand) {
        let tableHTML = '<table><thead><tr><th>Origen \ Destino</th>';

        for (let j = 0; j < cols; j++) {
            tableHTML += `<th>D${j + 1}</th>`;
        }
        tableHTML += '<th>Oferta</th></tr></thead><tbody>';

        for (let i = 0; i < rows; i++) {
            tableHTML += `<tr><th>O${i + 1}</th>`;
            for (let j = 0; j < cols; j++) {
                tableHTML += `<td class="solution-cell">${allocation[i][j] || 0}</td>`;
            }
            tableHTML += `<td class="solution-cell">${supply[i]}</td></tr>`;
        }

        tableHTML += '<tr><th>Demanda</th>';
        for (let j = 0; j < cols; j++) {
            tableHTML += `<td class="solution-cell">${demand[j]}</td>`;
        }
        tableHTML += '<td></td></tr></tbody></table>';

        inputs.solutionGrid.innerHTML = tableHTML;
    }

    // CONSTRUYE EL RESUMEN DE Z Y ASIGNACIONES; ACTUALIZA EL DOM.
    function renderCalculationSummary(iterations, totalCost) {
        const parts = iterations.map(step => `${step.origin}${step.destination} = ${step.quantity} · ${step.unitCost}`);
        const formula = `Z = ${parts.join(' + ')} = $${totalCost.toLocaleString()}`;

        inputs.resultSummaryLine.textContent = formula;
        inputs.assignmentSummary.innerHTML = iterations.map(step => {
            return `<li>${step.origin} → ${step.destination}: cantidad asignada ${step.quantity}, costo unitario $${step.unitCost.toLocaleString()}, costo parcial $${(step.quantity * step.unitCost).toLocaleString()}</li>`;
        }).join('');
    }
});