// MÓDULO GRAN M: SIMPLEX CON PENALIZACIÓN DE VARIABLES ARTIFICIALES
// =====================================================
// BLOQUE 1: DOM, CONSTANTE BIG_M Y ESTADO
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
    
    resultsPanel: document.getElementById('results-panel'),
    optimalZValue: document.getElementById('optimal-z-value'),
    modelStatus: document.getElementById('model-status'),
    simplexTablesContainer: document.getElementById('simplex-tables-container'),
    
    errorModal: document.getElementById('error-modal'),
    errorMessage: document.getElementById('error-message'),
    btnCloseModal: document.getElementById('btn-close-modal'),

    btnPrevStep: document.getElementById('btn-prev-step'),
    btnNextStep: document.getElementById('btn-next-step'),
    iterationCounter: document.getElementById('iteration-counter')
};

// CONSTANTE NUMÉRICA QUE REPRESENTA LA PENALIZACIÓN BIG M EN LOS CÁLCULOS.
const BIG_M = 100000;

let numVars = 0;
let numConstraints = 0;
let simplexSteps = []; 
let currentStepIndex = 0;

// OCULTA RESULTADOS Y REINICIA EL HISTORIAL; NO RECIBE NI DEVUELVE VALORES.
function invalidarResultados() {
    // DESCARTA LOS PASOS QUE YA NO CORRESPONDEN AL MODELO ACTUAL.
    if (DOM.resultsPanel) DOM.resultsPanel.style.display = 'none';
    simplexSteps = [];
    currentStepIndex = 0;
}

// REGISTRA LOS EVENTOS DE GENERACIÓN, CÁLCULO, NAVEGACIÓN, LIMPIEZA Y VALIDACIÓN.
if (DOM.btnGenerateModel) DOM.btnGenerateModel.addEventListener('click', generarMatrizGranM);
if (DOM.btnResetSimplex) DOM.btnResetSimplex.addEventListener('click', reiniciarModulo);
if (DOM.btnCloseModal) DOM.btnCloseModal.addEventListener('click', () => DOM.errorModal.style.display = 'none');
if (DOM.simplexModelWrapper) {
    DOM.simplexModelWrapper.addEventListener('input', invalidarResultados);
    DOM.simplexModelWrapper.addEventListener('change', invalidarResultados);
}
if (DOM.optimizationType) DOM.optimizationType.addEventListener('change', invalidarResultados);
if (DOM.variableCount) DOM.variableCount.addEventListener('input', invalidarResultados);
if (DOM.constraintCount) DOM.constraintCount.addEventListener('input', invalidarResultados);

if (DOM.btnPrevStep) {
    // RETROCEDE SI HAY UN PASO ANTERIOR DISPONIBLE.
    DOM.btnPrevStep.addEventListener('click', () => {
        if (currentStepIndex > 0) {
            currentStepIndex--;
            renderPasoActual();
        }
    });
}

if (DOM.btnNextStep) {
    // AVANZA SIN SOBREPASAR LA ÚLTIMA ITERACIÓN.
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
// CREA LOS CAMPOS DEL MODELO SEGÚN SUS DIMENSIONES; NO RECIBE VALORES Y ACTUALIZA EL DOM.
function generarMatrizGranM() {
    // INVALIDA LOS RESULTADOS ANTERIORES Y LEE EL TAMAÑO DEL MODELO.
    invalidarResultados();
    numVars = parseInt(DOM.variableCount.value);
    numConstraints = parseInt(DOM.constraintCount.value);

    if (isNaN(numVars) || numVars < 1 || isNaN(numConstraints) || numConstraints < 1) {
        showError("Ingresa números válidos de variables y restricciones (mínimo 1).");
        return;
    }

    // INICIA EL FORMULARIO CON LA FUNCIÓN OBJETIVO.
    let html = `<div class="objective-function-setup" style="margin-bottom:25px;">
                    <h4 style="color:var(--cyan-primary); margin-bottom:10px; font-size:14px;">Función Objetivo (Z)</h4>
                    <div class="matrix-row-simplex">
                        <span style="color:var(--text-main); font-weight:700; margin-right:5px;">Z = </span>`;
    
    // GENERA UN COEFICIENTE OBJETIVO PARA CADA VARIABLE DE DECISIÓN.
    for (let j = 1; j <= numVars; j++) {
        html += `<input type="number" id="z-c${j}" class="input-simplex-coeff">
                 <span style="color:var(--text-muted); margin-right:10px;">X<sub>${j}</sub> ${j < numVars ? '+' : ''}</span>`;
    }
    html += `   </div>
             </div>
             <div class="constraints-setup">
                <h4 style="color:var(--magenta-primary); margin-bottom:10px; font-size:14px;">Restricciones del Sistema</h4>`;

    // GENERA COEFICIENTES, SIGNO Y RHS PARA CADA RESTRICCIÓN.
    for (let i = 1; i <= numConstraints; i++) {
        html += `<div class="matrix-row-simplex">
                    <span style="color:var(--text-muted); font-size:12px; min-width:30px;">R${i}:</span>`;
        for (let j = 1; j <= numVars; j++) {
            html += `<input type="number" id="r${i}-c${j}" class="input-simplex-coeff">
                     <span style="color:var(--text-muted); margin-right:10px;">X<sub>${j}</sub> ${j < numVars ? '+' : ''}</span>`;
        }
        html += `           <select id="r${i}-sign" class="simplex-sign-select">
            <option value="" selected disabled>Selecciona</option>
                        <option value="<=">&le;</option>
                        <option value=">=">&ge;</option>
                        <option value="=">=</option>
                    </select>
                    <input type="number" id="r${i}-rhs" class="input-simplex-coeff" style="margin-left:10px; text-align:center; width:85px;">
                 </div>`;
    }
    html += `</div>`;

    DOM.simplexModelWrapper.innerHTML = html;
    DOM.matrixSection.style.display = 'block';
    DOM.resultsPanel.style.display = 'none';
}

// =====================================================
// BLOQUE 3: CÓDIGO PRINCIPAL DEL ALGORITMO
// =====================================================
// EL LISTENER VALIDA EL MODELO, EJECUTA GRAN M Y ACTUALIZA RESULTADOS E ITERACIONES.
if (DOM.btnCalculateSimplex) {
    DOM.btnCalculateSimplex.addEventListener('click', () => {
        // DESCARTA RESULTADOS PREVIOS Y COMPRUEBA QUE LA MATRIZ ESTÉ GENERADA Y VIGENTE.
        invalidarResultados();
        if (numVars < 1 || numConstraints < 1) {
            showError('Genera la matriz del modelo antes de calcular.');
            return;
        }
        if (Number(DOM.variableCount.value) !== numVars || Number(DOM.constraintCount.value) !== numConstraints) {
            showError('Las dimensiones cambiaron. Genera nuevamente la matriz antes de calcular.');
            return;
        }
        // REQUIERE COEFICIENTES Y LADOS DERECHOS NUMÉRICOS, SIGNOS Y SENTIDO DE OPTIMIZACIÓN.
        const numericInputs = Array.from(DOM.simplexModelWrapper.querySelectorAll('input[type="number"]'));
        if (numericInputs.some(input => input.value.trim() === '' || !Number.isFinite(Number(input.value)))) {
            showError('Completa todos los coeficientes y lados derechos antes de calcular.');
            return;
        }
        const signInputs = Array.from(DOM.simplexModelWrapper.querySelectorAll('.simplex-sign-select'));
        if (signInputs.some(input => input.value === '')) {
            showError('Selecciona el signo de cada restricción antes de calcular.');
            return;
        }
        if (!DOM.optimizationType.value) {
            showError('Selecciona maximizar o minimizar antes de calcular.');
            return;
        }
        const type = DOM.optimizationType.value;
        
        // PREPARA LAS LISTAS DE VARIABLES, SIGNOS Y DATOS DE RESTRICCIONES.
        let slackSurplusVars = [];
        let artificialVars = [];
        let constraintTypes = [];
        const constraints = [];
        
        // CLASIFICA CADA RESTRICCIÓN, NORMALIZA RHS NEGATIVO Y DETERMINA VARIABLES AUXILIARES.
        for (let i = 1; i <= numConstraints; i++) {
            const signSelect = document.getElementById(`r${i}-sign`);
            let sign = signSelect.value;
            const coefficients = Array.from({ length: numVars }, (_, j) => {
                const value = parseFloat(document.getElementById(`r${i}-c${j + 1}`).value);
                return value;
            });
            let rhs = parseFloat(document.getElementById(`r${i}-rhs`).value);

            // CAMBIA EL SIGNO DE LA FILA Y REVIERTE LA DESIGUALDAD SI RHS ES NEGATIVO.
            if (rhs < 0) {
                coefficients.forEach((value, j) => { coefficients[j] = -value; });
                rhs = -rhs;
                if (sign === '<=') sign = '>=';
                else if (sign === '>=') sign = '<=';
            }

            constraintTypes.push(sign);
            constraints.push({ coefficients, rhs });

            // ASIGNA VARIABLES DE HOLGURA, EXCESO Y ARTIFICIALES SEGÚN EL SIGNO.
            if (sign === '<=') {
                slackSurplusVars.push({ type: 'slack', constraintIndex: i });
            } else if (sign === '>=') {
                slackSurplusVars.push({ type: 'surplus', constraintIndex: i });
                artificialVars.push({ constraintIndex: i });
            } else if (sign === '=') {
                artificialVars.push({ constraintIndex: i });
            }
        }

        // CREA LOS ENCABEZADOS PARA DECISIÓN, HOLGURA/EXCESO Y ARTIFICIALES.
        let headers = [];
        for (let j = 1; j <= numVars; j++) headers.push(`X${j}`);
        
        let sCounter = 1;
        slackSurplusVars.forEach(v => {
            v.name = `S${sCounter++}`;
            headers.push(v.name);
        });

        let rCounter = 1;
        artificialVars.forEach(v => {
            v.name = `R${rCounter++}`;
            headers.push(v.name);
        });

        const totalCols = headers.length + 1; // +1 PARA COLUMNA RHS
        const totalRows = numConstraints + 1; // +1 PARA FILA Z

        let tableau = Array(totalRows).fill(0).map(() => Array(totalCols).fill(0));
        let basis = [];

        // ARMA LAS FILAS DEL TABLEAU Y ESTABLECE UNA BASE INICIAL CON VARIABLES AUXILIARES.
        for (let i = 0; i < numConstraints; i++) {
            for (let j = 0; j < numVars; j++) {
                tableau[i][j] = constraints[i].coefficients[j];
            }

            tableau[i][totalCols - 1] = constraints[i].rhs;

            const sign = constraintTypes[i];

            // INSERTA LAS COLUMNAS AUXILIARES QUE CORRESPONDEN A LA RESTRICCIÓN.
            if (sign === '<=') {
                const sObj = slackSurplusVars.find(s => s.constraintIndex === i + 1);
                const colIdx = headers.indexOf(sObj.name);
                tableau[i][colIdx] = 1;
                basis.push(sObj.name);
            } else if (sign === '>=') {
                const sObj = slackSurplusVars.find(s => s.constraintIndex === i + 1);
                const rObj = artificialVars.find(r => r.constraintIndex === i + 1);
                
                tableau[i][headers.indexOf(sObj.name)] = -1;
                tableau[i][headers.indexOf(rObj.name)] = 1;
                basis.push(rObj.name);
            } else if (sign === '=') {
                const rObj = artificialVars.find(r => r.constraintIndex === i + 1);
                tableau[i][headers.indexOf(rObj.name)] = 1;
                basis.push(rObj.name);
            }
        }
        basis.push("Z");

        // CODIFICA LA FUNCIÓN OBJETIVO EN LA FILA Z SEGÚN SU SENTIDO DE OPTIMIZACIÓN.
        for (let j = 0; j < numVars; j++) {
            let val = parseFloat(document.getElementById(`z-c${j+1}`).value);
            let coeff = val;
            tableau[totalRows - 1][j] = (type === "MAX") ? -coeff : coeff;
        }

        // APLICA LA PENALIZACIÓN BIG_M A CADA VARIABLE ARTIFICIAL EN LA FILA Z.
        artificialVars.forEach(r => {
            const colIdx = headers.indexOf(r.name);
            tableau[totalRows - 1][colIdx] = BIG_M;
        });

        // ELIMINA DE LA FILA Z LOS COEFICIENTES DE ARTIFICIALES BÁSICAS MEDIANTE GAUSS-JORDAN.
        for (let i = 0; i < numConstraints; i++) {
            const currentBasisVar = basis[i];
            if (currentBasisVar.startsWith("R")) {
                const factor = tableau[totalRows - 1][headers.indexOf(currentBasisVar)];
                for (let j = 0; j < totalCols; j++) {
                    tableau[totalRows - 1][j] -= factor * tableau[i][j];
                }
            }
        }

        // GUARDA LA TABLA INICIAL Y LA BASE PARA EL RENDERIZADO PASO A PASO.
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
        const maxLoop = 50;

        // REPITE PIVOTEOS HASTA OPTIMALIDAD O HASTA LLEGAR AL MÁXIMO DE ITERACIONES.
        while (!isOptimal && currentIter < maxLoop) {
            let lastRow = tableau[totalRows - 1];
            let pivotCol = -1;

            // ELIGE LA COLUMNA PIVOTE CON EL COSTO REDUCIDO MÁS NEGATIVO DE LA FILA Z.
            let minVal = -1e-6;
            for (let j = 0; j < totalCols - 1; j++) {
                if (lastRow[j] < minVal) {
                    minVal = lastRow[j];
                    pivotCol = j;
                }
            }

            // SIN COSTOS REDUCIDOS NEGATIVOS, LA SOLUCIÓN ACTUAL ES ÓPTIMA.
            if (pivotCol === -1) {
                isOptimal = true;
                break;
            }

            // APLICA LA PRUEBA DE RAZÓN MÍNIMA USANDO SOLO COEFICIENTES POSITIVOS.
            let pivotRow = -1;
            let minRatio = Infinity;
            let currentRatios = Array(numConstraints).fill(null);

            for (let i = 0; i < numConstraints; i++) {
                let colVal = tableau[i][pivotCol];
                if (colVal > 1e-9) {
                    let rhsVal = tableau[i][totalCols - 1];
                    let ratio = rhsVal / colVal;
                    currentRatios[i] = ratio;
                    if (ratio >= 0 && ratio < minRatio) {
                        minRatio = ratio;
                        pivotRow = i;
                    }
                }
            }

            // SI NO EXISTE FILA PIVOTE, LA FUNCIÓN OBJETIVO NO ESTÁ ACOTADA.
            if (pivotRow === -1) {
                showError("El modelo no está acotado. La solución óptima tiende al infinito.");
                return;
            }

            // REGISTRA EL PIVOTE Y SUS RAZONES EN LA TABLA QUE SE MOSTRARÁ.
            simplexSteps[simplexSteps.length - 1].pivotColIndex = pivotCol;
            simplexSteps[simplexSteps.length - 1].pivotRowIndex = pivotRow;
            simplexSteps[simplexSteps.length - 1].ratios = [...currentRatios];

            // SUSTITUYE LA VARIABLE SALIENTE EN LA BASE POR LA VARIABLE ENTRANTE.
            basis[pivotRow] = headers[pivotCol];

            // NORMALIZA LA FILA PIVOTE ANTES DE LAS OPERACIONES GAUSS-JORDAN.
            let pivotElement = tableau[pivotRow][pivotCol];
            for (let j = 0; j < totalCols; j++) {
                tableau[pivotRow][j] /= pivotElement;
            }

            // APLICA OPERACIONES GAUSS-JORDAN A TODAS LAS FILAS EXCEPTO LA FILA PIVOTE.
            for (let i = 0; i < totalRows; i++) {
                if (i !== pivotRow) {
                    let factor = tableau[i][pivotCol];
                    for (let j = 0; j < totalCols; j++) {
                        tableau[i][j] -= factor * tableau[pivotRow][j];
                    }
                }
            }

            currentIter++;

            // ALMACENA EL TABLEAU OBTENIDO PARA EL SIGUIENTE PASO DEL ALGORITMO.
            simplexSteps.push({
                matrix: cloneMatrix(tableau),
                basis: [...basis],
                headers: [...headers],
                pivotColIndex: -1,
                pivotRowIndex: -1,
                ratios: Array(numConstraints).fill(null)
            });
        }

        // VERIFICA INFACTIBILIDAD SI UNA ARTIFICIAL PERMANECE BÁSICA CON RHS NO CERO.
        let isInfeasible = false;
        for (let i = 0; i < numConstraints; i++) {
            if (basis[i].startsWith("R") && Math.abs(tableau[i][totalCols - 1]) > 1e-4) {
                isInfeasible = true;
                break;
            }
        }

        // AJUSTA EL SIGNO DE Z EN MAXIMIZACIÓN Y PUBLICA EL ESTADO FINAL.
        let finalZ = tableau[totalRows - 1][totalCols - 1];
        if (type === "MAX") finalZ = -finalZ;

        if (isInfeasible) {
            showError("El problema NO tiene solución factible. Permanece al menos una variable artificial en la base.");
            if (DOM.modelStatus) DOM.modelStatus.innerText = "Infactible";
            if (DOM.optimalZValue) DOM.optimalZValue.innerText = "N/A";
        } else {
            if (DOM.optimalZValue) DOM.optimalZValue.innerText = formatNum(Math.abs(finalZ));
            if (DOM.modelStatus) DOM.modelStatus.innerText = isOptimal ? "Óptimo Alcanzado" : "Límite Excedido";
        }

        if (DOM.resultsPanel) DOM.resultsPanel.style.display = 'block';

        currentStepIndex = 0;
        renderPasoActual();
    });
}

// =====================================================
// BLOQUE 4: RENDERIZADO Y AUXILIARES
// =====================================================
// RENDERIZA LA TABLA SELECCIONADA; NO RECIBE NI DEVUELVE VALORES Y ACTUALIZA EL DOM.
function renderPasoActual() {
    // TERMINA SI NO EXISTEN ITERACIONES QUE MOSTRAR.
    if (simplexSteps.length === 0) return;

    const iter = simplexSteps[currentStepIndex];
    const totalSteps = simplexSteps.length - 1;

    if (DOM.iterationCounter) {
        DOM.iterationCounter.innerText = `TABLA: ${currentStepIndex} de ${totalSteps} ${currentStepIndex === totalSteps ? '(FINAL)' : ''}`;
    }

    // ACTUALIZA LOS CONTROLES DE NAVEGACIÓN SEGÚN LA POSICIÓN ACTUAL.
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
    
    // RENDERIZA ENCABEZADOS Y CUERPO, INCLUYENDO BASE, RHS Y RAZONES.
    iter.headers.forEach(h => {
        let color = h.startsWith("R") ? "var(--magenta-primary)" : "var(--text-main)";
        html += `<th style="padding: 12px; color: ${color}; font-weight: 600; font-size:13px;">${h}</th>`;
    });
    
    html += `           <th style="padding: 12px; color: var(--cyan-primary); font-size:13px;">RHS</th>
                        <th style="padding: 12px; color: #ff4d6d; font-size:13px;">Razón</th>
                    </tr>
                </thead>
                <tbody>`;

    // RECORRE TODAS LAS FILAS PARA MOSTRAR SUS VALORES Y RESALTAR EL PIVOTE.
    for (let i = 0; i < iter.matrix.length; i++) {
        const isZRow = (i === iter.matrix.length - 1);
        const isPivotRow = (i === iter.pivotRowIndex);
        let rowClass = isPivotRow ? 'class="pivot-row"' : '';

        html += `<tr ${rowClass} style="border-bottom: 1px solid rgba(255,255,255,0.02);">
                    <td style="padding: 12px; font-weight: 700; color: ${isZRow ? 'var(--cyan-primary)' : 'var(--text-muted)'};">
                        ${iter.basis[i]}
                    </td>`;

        // ASIGNA ESTILOS DE PIVOTE Y FORMATEA CADA CELDA NUMÉRICA.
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

// COPIA UNA MATRIZ POR FILAS; RECIBE UNA MATRIZ Y RETORNA UNA COPIA INDEPENDIENTE.
function cloneMatrix(matrix) {
    return matrix.map(row => [...row]);
}

// FORMATEA NÚMEROS Y REPRESENTA LA CONSTANTE PENALIZADORA COMO M; RETORNA UNA CADENA.
function formatNum(num) {
    if (Math.abs(num) < 1e-5) return "0";
    if (Math.abs(num - BIG_M) < 1000) return "M";
    if (Math.abs(num + BIG_M) < 1000) return "-M";
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
}

// MUESTRA EL MENSAJE EN EL MODAL O EN ALERT; RECIBE EL TEXTO Y NO DEVUELVE VALOR.
function showError(msg) {
    if (DOM.errorMessage && DOM.errorModal) {
        DOM.errorMessage.innerText = msg;
        DOM.errorModal.style.display = 'flex';
    } else {
        alert(msg);
    }
}

// REINICIA FORMULARIO, PANELES Y PASOS; NO RECIBE NI DEVUELVE VALORES.
function reiniciarModulo() {
    if (DOM.variableCount) DOM.variableCount.value = '';
    if (DOM.constraintCount) DOM.constraintCount.value = '';
    if (DOM.matrixSection) DOM.matrixSection.style.display = 'none';
    if (DOM.resultsPanel) DOM.resultsPanel.style.display = 'none';
    if (DOM.simplexModelWrapper) DOM.simplexModelWrapper.innerHTML = '';
    simplexSteps = [];
    currentStepIndex = 0;
}
