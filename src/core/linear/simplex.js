// MÓDULO SIMPLEX: MÉTODO DE TABLERO PARA PROGRAMACIÓN LINEAL
// =====================================================
// BLOQUE 1: DOM, ESTADO Y LISTENERS
// =====================================================
const DOM = {
    variableCount: document.getElementById('variable-count'),
    constraintCount: document.getElementById('constraint-count'),
    optimizationType: document.getElementById('optimization-type'),
    btnGenerateModel: document.getElementById('btn-generate-model'),
    btnResetSimplex: document.getElementById('btn-reset-simplex'),
    
    matrixSection: document.getElementById('matrix-section'),
    simplexModelWrapper: document.getElementById('simplex-model-wrapper'),
    btnCalculateSimplex: document.getElementById('btn-calculate-simplex'),
    
    equationFormPreview: document.getElementById('equation-form-preview'),
    equationFormContent: document.getElementById('equation-form-content'),

    resultsPanel: document.getElementById('results-panel'),
    optimalZValue: document.getElementById('optimal-z-value'),
    modelStatus: document.getElementById('model-status'),
    
    optimalSolutionTableWrapper: document.getElementById('optimal-solution-table-wrapper'),
    resourceStatusTableWrapper: document.getElementById('resource-status-table-wrapper'),
    simplexTablesContainer: document.getElementById('simplex-tables-container'),
    
    errorModal: document.getElementById('error-modal'),
    errorMessage: document.getElementById('error-message'),
    btnCloseModal: document.getElementById('btn-close-modal'),

    // BOTONES DE NAVEGACIÓN DEL PASO A PASO
    btnPrevStep: document.getElementById('btn-prev-step'),
    btnNextStep: document.getElementById('btn-next-step'),
    iterationCounter: document.getElementById('iteration-counter')
};

let numVars = 0;
let numConstraints = 0;
let simplexSteps = []; 
let currentStepIndex = 0;

// INVALIDA LAS TABLAS Y PREVISUALIZACIONES; NO RECIBE NI DEVUELVE VALORES.
function invalidarResultados() {
    // OCULTA RESULTADOS Y RESTABLECE EL HISTORIAL DE ITERACIONES.
    if (DOM.resultsPanel) DOM.resultsPanel.style.display = 'none';
    if (DOM.equationFormPreview) DOM.equationFormPreview.style.display = 'none';
    simplexSteps = [];
    currentStepIndex = 0;
}

// REGISTRA LOS EVENTOS DE GENERACIÓN, CÁLCULO, NAVEGACIÓN, LIMPIEZA Y VALIDACIÓN.
if (DOM.btnGenerateModel) DOM.btnGenerateModel.addEventListener('click', generarMatrizFormulario);
if (DOM.btnResetSimplex) DOM.btnResetSimplex.addEventListener('click', reiniciarMóduloCompleto);
if (DOM.btnCloseModal) DOM.btnCloseModal.addEventListener('click', () => DOM.errorModal.style.display = 'none');
if (DOM.simplexModelWrapper) {
    DOM.simplexModelWrapper.addEventListener('input', invalidarResultados);
    DOM.simplexModelWrapper.addEventListener('change', invalidarResultados);
}
if (DOM.optimizationType) DOM.optimizationType.addEventListener('change', invalidarResultados);
if (DOM.variableCount) DOM.variableCount.addEventListener('input', invalidarResultados);
if (DOM.constraintCount) DOM.constraintCount.addEventListener('input', invalidarResultados);

if (DOM.btnPrevStep) {
    // RETROCEDE UNA TABLA CUANDO EXISTE UN PASO ANTERIOR.
    DOM.btnPrevStep.addEventListener('click', () => {
        if (currentStepIndex > 0) {
            currentStepIndex--;
            renderPasoActual();
        }
    });
}
if (DOM.btnNextStep) {
    // AVANZA UNA TABLA SIN SUPERAR LA ÚLTIMA ITERACIÓN DISPONIBLE.
    DOM.btnNextStep.addEventListener('click', () => {
        if (currentStepIndex < simplexSteps.length - 1) {
            currentStepIndex++;
            renderPasoActual();
        }
    });
}

// =====================================================
// BLOQUE 2: GENERACIÓN DEL FORMULARIO
// =====================================================
// GENERA LOS CAMPOS SEGÚN LAS DIMENSIONES INGRESADAS; NO RECIBE VALORES Y ACTUALIZA EL DOM.
function generarMatrizFormulario() {
    // INVALIDA RESULTADOS Y LEE LAS DIMENSIONES ANTES DE CREAR LA MATRIZ.
    invalidarResultados();
    numVars = parseInt(DOM.variableCount.value);
    numConstraints = parseInt(DOM.constraintCount.value);

    if (isNaN(numVars) || numVars < 1 || numVars > 10 || isNaN(numConstraints) || numConstraints < 1 || numConstraints > 10) {
        showError("Por favor, ingresa entre 1 y 10 para variables y restricciones.");
        return;
    }

    // INICIA LA ESTRUCTURA DEL FORMULARIO CON LA FUNCIÓN OBJETIVO.
    let html = `<div class="objective-function-setup" style="margin-bottom:25px;">
                    <h4 style="color:var(--cyan-primary); margin-bottom:10px; font-size:14px;">Función Objetivo (Z)</h4>
                    <div class="matrix-row-simplex">
                        <span style="color:var(--text-main); font-weight:700; margin-right:5px;">Z = </span>`;
    
    // AGREGA UN COEFICIENTE DE OBJETIVO POR VARIABLE DE DECISIÓN.
    for (let j = 1; j <= numVars; j++) {
        html += `        <input type="number" id="z-c${j}" class="input-simplex-coeff">
                 <span style="color:var(--text-muted); margin-right:10px;">x<sub>${j}</sub> ${j < numVars ? '+' : ''}</span>`;
    }
    html += `   </div>
             </div>
             <div class="constraints-setup">
                <h4 style="color:var(--magenta-primary); margin-bottom:10px; font-size:14px;">Restricciones del Sistema</h4>`;

    // AGREGA UNA FILA DE COEFICIENTES, HOLGURA Y RHS POR RESTRICCIÓN.
    for (let i = 1; i <= numConstraints; i++) {
        html += `<div class="matrix-row-simplex">
                    <span style="color:var(--text-muted); font-size:12px; min-width:30px;">R${i}:</span>`;
        for (let j = 1; j <= numVars; j++) {
            html += `<input type="number" id="r${i}-c${j}" class="input-simplex-coeff">
                     <span style="color:var(--text-muted); margin-right:10px;">x<sub>${j}</sub> ${j < numVars ? '+' : ''}</span>`;
        }
        html += `   <select id="r${i}-sign" class="simplex-sign-select">
                        <option value="<=">&le;</option>
                    </select>
                    <input type="number" id="r${i}-rhs" class="input-simplex-coeff" style="margin-left:10px; text-align:left; padding-left:8px; width:85px;">
                 </div>`;
    }
    html += `</div>`;

    DOM.simplexModelWrapper.innerHTML = html;
    DOM.matrixSection.style.display = 'block';
    DOM.resultsPanel.style.display = 'none';
    if (DOM.equationFormPreview) DOM.equationFormPreview.style.display = 'none';
}

// =====================================================
// BLOQUE 3: CONSTRUCCIÓN DE LA FORMA ECUACIÓN
// =====================================================
// TRANSFORMA LOS VALORES INGRESADOS EN LA FORMA ESTÁNDAR Y LA MUESTRA EN LA PREVISUALIZACIÓN.
function construirFormaEcuacion(type) {
    // PREPARA LA FUNCIÓN OBJETIVO CON EL SENTIDO DE OPTIMIZACIÓN SELECCIONADO.
    let zStr = `${type === 'MAX' ? 'Maximizar' : 'Minimizar'} z = `;
    let zTerms = [];
    
    // INCORPORA LOS COEFICIENTES DE DECISIÓN Y LAS VARIABLES DE HOLGURA EN EL OBJETIVO.
    for (let j = 1; j <= numVars; j++) {
        let val = parseFloat(document.getElementById(`z-c${j}`).value);
        zTerms.push(`${val}x<sub>${j}</sub>`);
    }
    for (let j = 1; j <= numConstraints; j++) {
        zTerms.push(`0s<sub>${j}</sub>`);
    }
    zStr += zTerms.join(' + ') + '<br><br><strong>Sujeto a:</strong><br>';

    let reqs = [];
    // CONVIERTE CADA RESTRICCIÓN A IGUALDAD, INCLUYENDO SU LADO DERECHO.
    for (let i = 1; i <= numConstraints; i++) {
        let terms = [];
        for (let j = 1; j <= numVars; j++) {
            let val = parseFloat(document.getElementById(`r${i}-c${j}`).value);
            terms.push(`${val}x<sub>${j}</sub>`);
        }
        terms.push(`s<sub>${i}</sub>`);
        let rhs = parseFloat(document.getElementById(`r${i}-rhs`).value);
        reqs.push(terms.join(' + ') + ` = ${rhs}`);
    }

    zStr += reqs.join('<br>');
    
    let allVars = [];
    for (let j = 1; j <= numVars; j++) allVars.push(`x<sub>${j}</sub>`);
    for (let i = 1; i <= numConstraints; i++) allVars.push(`s<sub>${i}</sub>`);
    zStr += `<br><br>${allVars.join(', ')} &ge; 0`;

    if (DOM.equationFormContent) DOM.equationFormContent.innerHTML = zStr;
    if (DOM.equationFormPreview) DOM.equationFormPreview.style.display = 'block';
}

// =====================================================
// BLOQUE 4: CÓDIGO PRINCIPAL DEL ALGORITMO
// =====================================================
// EL LISTENER VALIDA EL MODELO, RESUELVE EL SIMPLEX Y ENVÍA LOS RESULTADOS AL RENDERIZADO.
if (DOM.btnCalculateSimplex) {
    DOM.btnCalculateSimplex.addEventListener('click', () => {
        // DESCARTA RESULTADOS ANTERIORES Y EXIGE UN FORMULARIO GENERADO CON DIMENSIONES VIGENTES.
        invalidarResultados();
        if (numVars < 1 || numConstraints < 1) {
            showError('Genera la matriz del modelo antes de calcular.');
            return;
        }
        if (Number(DOM.variableCount.value) !== numVars || Number(DOM.constraintCount.value) !== numConstraints) {
            showError('Las dimensiones cambiaron. Genera nuevamente la matriz antes de calcular.');
            return;
        }
        // ASEGURA QUE CADA COEFICIENTE Y LADO DERECHO TENGA UN VALOR NUMÉRICO.
        const numericInputs = Array.from(DOM.simplexModelWrapper.querySelectorAll('input[type="number"]'));
        if (numericInputs.some(input => input.value.trim() === '' || !Number.isFinite(Number(input.value)))) {
            showError('Completa todos los coeficientes y lados derechos antes de calcular.');
            return;
        }
        if (!DOM.optimizationType.value) {
            showError('Selecciona maximizar o minimizar antes de calcular.');
            return;
        }
        // ESTE SIMPLEX ESTÁNDAR REQUIERE RHS NO NEGATIVOS.
        for (let i = 1; i <= numConstraints; i++) {
            const rhs = parseFloat(document.getElementById(`r${i}-rhs`).value);
            if (Number.isFinite(rhs) && rhs < 0) {
                showError('Simplex requiere lados derechos no negativos. Para restricciones con lado derecho negativo, usa Gran M o Dos Fases.');
                return;
            }
        }
        let type = DOM.optimizationType.value;
        // CONVIERTE LAS RESTRICCIONES A IGUALDADES AGREGANDO UNA VARIABLE DE HOLGURA.
        construirFormaEcuacion(type);

        // RESERVA UNA FILA OBJETIVO, UNA FILA POR RESTRICCIÓN Y UNA COLUMNA RHS.
        let totalRows = numConstraints + 1; 
        let totalCols = numVars + numConstraints + 1; 

        // CREA EL TABLEAU Y LOS ARREGLOS QUE IDENTIFICAN ENCABEZADOS Y VARIABLES BÁSICAS.
        let tableau = Array(totalRows).fill(0).map(() => Array(totalCols).fill(0));
        let basis = [];
        let headers = [];

        // CONSTRUYE LOS ENCABEZADOS DE VARIABLES DE DECISIÓN Y HOLGURA.
        for (let j = 1; j <= numVars; j++) headers.push(`x${j}`);
        for (let j = 1; j <= numConstraints; j++) headers.push(`s${j}`);

        // INICIA LA BASE CON UNA VARIABLE DE HOLGURA POR FILA Y AÑADE LA FILA Z.
        for (let i = 1; i <= numConstraints; i++) {
            basis.push(`s${i}`);
        }
        basis.push("z");

        // COPIA COEFICIENTES, UNOS DE HOLGURA Y VALORES RHS PARA CONSTRUIR LA TABLA INICIAL.
        for (let i = 0; i < numConstraints; i++) {
            // COPIA LOS COEFICIENTES DE DECISIÓN A LA FILA DE RESTRICCIÓN.
            for (let j = 0; j < numVars; j++) {
                let val = parseFloat(document.getElementById(`r${i+1}-c${j+1}`).value);
                tableau[i][j] = val;
            }
            tableau[i][numVars + i] = 1; 

            let rhsVal = parseFloat(document.getElementById(`r${i+1}-rhs`).value);
            tableau[i][totalCols - 1] = rhsVal;
        }

        // INICIALIZA LA FILA DE LA FUNCIÓN OBJETIVO SEGÚN MAXIMIZACIÓN O MINIMIZACIÓN.
        for (let j = 0; j < numVars; j++) {
            let val = parseFloat(document.getElementById(`z-c${j+1}`).value);
            let coeff = val;
            tableau[totalRows - 1][j] = (type === "MAX") ? -coeff : coeff; 
        }
        tableau[totalRows - 1][totalCols - 1] = 0;

        // GUARDA LA TABLA INICIAL PARA MOSTRAR EL PROCEDIMIENTO PASO A PASO.
        simplexSteps = [{
            matrix: cloneMatrix(tableau),
            basis: [...basis],
            headers: [...headers],
            pivotColIndex: -1,
            pivotRowIndex: -1,
            ratios: Array(numConstraints).fill(null)
        }];

        let isOptimal = false;
        let currentIter = 0;
        let maxLoop = 30;

        // ITERA HASTA QUE NO HAYA COSTOS REDUCIDOS DE ENTRADA O SE ALCANCE EL LÍMITE.
        while (!isOptimal && currentIter < maxLoop) {
            let lastRow = tableau[totalRows - 1];
            let pivotCol = -1;
            // LA COLUMNA PIVOTE ES EL COEFICIENTE NEGATIVO MÁS PEQUEÑO DE LA FILA Z.
            let minVal = 0;
            for (let j = 0; j < totalCols - 1; j++) {
                if (lastRow[j] < minVal) {
                    minVal = lastRow[j];
                    pivotCol = j;
                }
            }

            // SIN COLUMNA ENTRANTE, SE CUMPLE LA CONDICIÓN DE OPTIMALIDAD.
            if (pivotCol === -1) {
                isOptimal = true;
                break;
            }

            // LA RAZÓN MÍNIMA DETERMINA LA FILA PIVOTE ENTRE COEFICIENTES POSITIVOS.
            let pivotRow = -1;
            let minRatio = Infinity;
            let currentRatios = Array(numConstraints).fill(null);

            // CALCULA RHS / COEFICIENTE POSITIVO Y CONSERVA LA MENOR RAZÓN NO NEGATIVA.
            for (let i = 0; i < numConstraints; i++) {
                let colVal = tableau[i][pivotCol];
                if (colVal > 0) {
                    let rhsVal = tableau[i][totalCols - 1];
                    let ratio = rhsVal / colVal;
                    currentRatios[i] = ratio;
                    if (ratio < minRatio) {
                        minRatio = ratio;
                        pivotRow = i;
                    }
                }
            }

            // SIN FILA FACTIBLE PARA SALIR, EL MODELO NO ESTÁ ACOTADO.
            if (pivotRow === -1) {
                showError("El modelo no está acotado. El espacio de soluciones viables es infinito.");
                return;
            }

            // GUARDA EL PIVOTE Y SUS RAZONES EN EL PASO ACTUAL PARA SU REPRESENTACIÓN.
            simplexSteps[simplexSteps.length - 1].pivotColIndex = pivotCol;
            simplexSteps[simplexSteps.length - 1].pivotRowIndex = pivotRow;
            simplexSteps[simplexSteps.length - 1].ratios = [...currentRatios];

            // CAMBIA LA BASE, NORMALIZA LA FILA PIVOTE Y ANULA LA COLUMNA PIVOTE EN LAS DEMÁS FILAS.
            basis[pivotRow] = pivotCol < numVars ? `x${pivotCol + 1}` : `s${pivotCol - numVars + 1}`;
            let pivotElement = tableau[pivotRow][pivotCol];

            // NORMALIZA LA FILA PIVOTE PARA QUE EL ELEMENTO PIVOTE SEA UNO.
            for (let j = 0; j < totalCols; j++) {
                tableau[pivotRow][j] /= pivotElement;
            }

            // ELIMINA LA COLUMNA PIVOTE DE TODAS LAS DEMÁS FILAS MEDIANTE GAUSS-JORDAN.
            for (let i = 0; i < totalRows; i++) {
                if (i !== pivotRow) {
                    let factor = tableau[i][pivotCol];
                    for (let j = 0; j < totalCols; j++) {
                        tableau[i][j] -= factor * tableau[pivotRow][j]; 
                    }
                }
            }
            currentIter++;

            // GUARDA EL TABLEAU RESULTANTE PARA LA SIGUIENTE ITERACIÓN.
            simplexSteps.push({
                matrix: cloneMatrix(tableau),
                basis: [...basis],
                headers: [...headers],
                pivotColIndex: -1,
                pivotRowIndex: -1,
                ratios: Array(numConstraints).fill(null)
            });
        }

        // LEE EL VALOR OBJETIVO FINAL, RENDERIZA SOLUCIÓN Y MUESTRA EL HISTORIAL.
        let finalZ = tableau[totalRows - 1][totalCols - 1];
        if (DOM.optimalZValue) DOM.optimalZValue.innerText = formatNum(finalZ);
        if (DOM.modelStatus) DOM.modelStatus.innerText = isOptimal ? "Óptimo Alcanzado" : "Límite Alcanzado";
        
        renderizarTablasResultado(tableau, basis);

        if (DOM.resultsPanel) DOM.resultsPanel.style.display = 'block';
        
        currentStepIndex = 0;
        renderPasoActual();
    });
}

// =====================================================
// BLOQUE 5: LECTURA DE SOLUCIÓN ÓPTIMA Y HOLGURAS
// =====================================================
// RECIBE EL TABLEAU FINAL Y LA BASE; GENERA LAS TABLAS DE VARIABLES Y HOLGURAS.
function renderizarTablasResultado(tableau, basis) {
    let totalCols = numVars + numConstraints + 1;

    // MAPA DE VALORES FINALES
    let varValues = {};
    for (let j = 1; j <= numVars; j++) varValues[`x${j}`] = 0;
    for (let i = 1; i <= numConstraints; i++) varValues[`s${i}`] = 0;

    // ASIGNA A CADA VARIABLE BÁSICA EL RHS DE SU FILA Y DEJA CERO LAS NO BÁSICAS.
    for (let i = 0; i < numConstraints; i++) {
        let varName = basis[i];
        let val = tableau[i][totalCols - 1];
        varValues[varName] = val;
    }

    // RENDERIZA ÚNICAMENTE IDENTIFICADORES Y VALORES DE LA SOLUCIÓN ÓPTIMA.
    let htmlOpt = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Variable</th>
                    <th>Valor</th>
                </tr>
            </thead>
            <tbody>`;
    
    // LISTA LOS VALORES DE LAS VARIABLES DE DECISIÓN Y EL VALOR DEL OBJETIVO.
    for (let j = 1; j <= numVars; j++) {
        let val = varValues[`x${j}`];
        htmlOpt += `
            <tr>
                <td><strong>x<sub>${j}</sub></strong></td>
                <td><span class="value-highlight">${formatNum(val)}</span></td>
            </tr>`;
    }
    
    let finalZ = tableau[numConstraints][totalCols - 1];
    htmlOpt += `
            <tr class="highlight-row">
                <td><strong>Z (Objetivo)</strong></td>
                <td><span class="value-highlight">${formatNum(finalZ)}</span></td>
            </tr>
        </tbody>
    </table>`;

    if (DOM.optimalSolutionTableWrapper) DOM.optimalSolutionTableWrapper.innerHTML = htmlOpt;

    // RENDERIZA LOS VALORES DE HOLGURA SIN INTERPRETACIONES TEXTUALES.
    let htmlRes = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Restricción</th>
                    <th>Holgura</th>
                </tr>
            </thead>
            <tbody>`;

    // LISTA LA HOLGURA FINAL ASOCIADA A CADA RESTRICCIÓN.
    for (let i = 1; i <= numConstraints; i++) {
        let slackVal = varValues[`s${i}`];

        htmlRes += `
            <tr>
                <td><strong>Restricción ${i} (R${i})</strong></td>
                <td>s<sub>${i}</sub> = ${formatNum(slackVal)}</td>
            </tr>`;
    }
    htmlRes += `</tbody></table>`;

    if (DOM.resourceStatusTableWrapper) DOM.resourceStatusTableWrapper.innerHTML = htmlRes;
}

// =====================================================
// BLOQUE 6: RENDERIZADO DEL TABLEAU Y AUXILIARES
// =====================================================
// RENDERIZA EL PASO ACTIVO; NO RECIBE NI DEVUELVE VALORES Y ACTUALIZA LOS CONTROLES DOM.
function renderPasoActual() {
    // NO RENDERIZA SI TODAVÍA NO EXISTEN TABLAS DE ITERACIÓN.
    if (simplexSteps.length === 0) return;

    const iter = simplexSteps[currentStepIndex];
    const totalSteps = simplexSteps.length - 1;

    if (DOM.iterationCounter) {
        DOM.iterationCounter.innerText = `TABLA: ${currentStepIndex} de ${totalSteps} ${currentStepIndex === totalSteps ? '(FINAL)' : ''}`;
    }

    // HABILITA O DESHABILITA LA NAVEGACIÓN SEGÚN EL ÍNDICE DEL PASO.
    if (DOM.btnPrevStep) {
        DOM.btnPrevStep.style.opacity = currentStepIndex === 0 ? "0.3" : "1";
        DOM.btnPrevStep.style.pointerEvents = currentStepIndex === 0 ? "none" : "auto";
    }
    if (DOM.btnNextStep) {
        DOM.btnNextStep.style.opacity = currentStepIndex === totalSteps ? "0.3" : "1";
        DOM.btnNextStep.style.pointerEvents = currentStepIndex === totalSteps ? "none" : "auto";
    }

    let html = `
        <div class="matrix-table-wrapper" style="overflow-x: auto; background: rgba(9,5,20,0.4); border: 1px solid rgba(255,255,255,0.05); border-radius: 8px; padding: 15px;">
            <table class="data-table" style="width: 100%; border-collapse: collapse; text-align: center;">
                <thead>
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.02);">
                        <th style="padding: 12px; color: var(--text-muted); font-size:13px;">Base</th>`;
    
    // RENDERIZA CABECERAS Y FILAS, RESALTANDO LA POSICIÓN PIVOTE REGISTRADA.
    iter.headers.forEach(h => {
        html += `<th style="padding: 12px; color: var(--text-main); font-weight: 600; font-size:13px;">${h}</th>`;
    });
    
    html += `           <th style="padding: 12px; color: var(--cyan-primary); font-size:13px;">RHS</th>
                        <th style="padding: 12px; color: var(--magenta-primary); font-size:13px;">Razón</th>
                    </tr>
                </thead>
                <tbody>`;

    // RECORRE FILAS DE RESTRICCIÓN Y OBJETIVO PARA GENERAR LAS CELDAS DEL TABLEAU.
    for (let i = 0; i < iter.matrix.length; i++) {
        const isZRow = (i === iter.matrix.length - 1);
        const isPivotRow = (i === iter.pivotRowIndex);
        let rowClass = isPivotRow ? 'class="pivot-row"' : '';

        html += `<tr ${rowClass} style="border-bottom: 1px solid rgba(255,255,255,0.02); transition: background 0.2s;">
                    <td style="padding: 12px; font-weight: 700; color: ${isZRow ? 'var(--cyan-primary)' : 'var(--text-muted)'}; background: rgba(255,255,255,0.01);">
                        ${iter.basis[i]}
                    </td>`;

        // MARCA EL ELEMENTO Y LA COLUMNA PIVOTE CUANDO EL PASO LOS DEFINE.
        for (let j = 0; j < iter.matrix[i].length; j++) {
            const isPivotCol = (j === iter.pivotColIndex);
            let cellClass = '';

            if (isPivotRow && isPivotCol) {
                cellClass = 'class="pivot-element"';
            } else if (isPivotCol) {
                cellClass = 'class="pivot-col"';
            }

            html += `<td ${cellClass} style="padding: 12px;">${formatNum(iter.matrix[i][j])}</td>`;
        }

        // MUESTRA LA RAZÓN SOLO EN FILAS DE RESTRICCIÓN.
        if (!isZRow) {
            let ratioVal = (iter.ratios && iter.ratios[i] !== undefined && iter.ratios[i] !== null)
                ? (isFinite(iter.ratios[i]) && iter.ratios[i] >= 0 ? formatNum(iter.ratios[i]) : '&infin;')
                : '-';
            html += `<td style="color: #ff4d6d; font-weight: 600; padding: 12px;">${ratioVal}</td>`;
        } else {
            html += `<td style="color: var(--text-muted); padding: 12px;">-</td>`;
        }

        html += `</tr>`;
    }

    html += `   </tbody>
            </table>
        </div>`;

    if (DOM.simplexTablesContainer) {
        DOM.simplexTablesContainer.innerHTML = html;
    }
}

// FUNCIONES AUXILIARES PARA COPIA DE MATRICES, FORMATO, ERRORES Y REINICIO.
// CLONA UNA MATRIZ POR FILAS; RECIBE UNA MATRIZ Y RETORNA UNA COPIA INDEPENDIENTE.
function cloneMatrix(matrix) {
    return matrix.map(row => [...row]);
}

// FORMATEA UN NÚMERO PARA SU PRESENTACIÓN; RECIBE Y DEVUELVE UNA CADENA.
function formatNum(num) {
    if (num === 0 || Math.abs(num) < 1e-9) return "0";
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
}

// MUESTRA UN ERROR EN EL MODAL O EN ALERT; RECIBE EL MENSAJE Y NO DEVUELVE VALOR.
function showError(msg) {
    if (DOM.errorMessage && DOM.errorModal) {
        DOM.errorMessage.innerText = msg;
        DOM.errorModal.style.display = 'flex';
    } else {
        alert(msg);
    }
}

// REINICIA CAMPOS, PANELES E ITERACIONES; NO RECIBE NI DEVUELVE VALORES.
function reiniciarMóduloCompleto() {
    if (DOM.variableCount) DOM.variableCount.value = '';
    if (DOM.constraintCount) DOM.constraintCount.value = '';
    if (DOM.matrixSection) DOM.matrixSection.style.display = 'none';
    if (DOM.resultsPanel) DOM.resultsPanel.style.display = 'none';
    if (DOM.equationFormPreview) DOM.equationFormPreview.style.display = 'none';
    if (DOM.simplexModelWrapper) DOM.simplexModelWrapper.innerHTML = '';
    simplexSteps = [];
    currentStepIndex = 0;
}