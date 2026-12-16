// MÓDULO DOS FASES: SIMPLEX CON FASE DE FACTIBILIDAD Y FASE DE OPTIMIZACIÓN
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
    twoPhaseModelWrapper: document.getElementById('two-phase-model-wrapper'),
    btnCalculateTwoPhase: document.getElementById('btn-calculate-twophase'),
    
    resultsPanel: document.getElementById('results-panel'),
    modelStatus: document.getElementById('model-status'),
    phase1RValue: document.getElementById('phase1-r-value'),
    optimalZValue: document.getElementById('optimal-z-value'),
    
    tabPhase1: document.getElementById('tab-phase-1'),
    tabPhase2: document.getElementById('tab-phase-2'),
    phaseTransitionBanner: document.getElementById('phase-transition-banner'),
    
    simplexTablesContainer: document.getElementById('simplex-tables-container'),
    btnPrevStep: document.getElementById('btn-prev-step'),
    btnNextStep: document.getElementById('btn-next-step'),
    iterationCounter: document.getElementById('iteration-counter'),
    
    errorModal: document.getElementById('error-modal'),
    errorMessage: document.getElementById('error-message'),
    btnCloseModal: document.getElementById('btn-close-modal')
};

// ESTADO GLOBAL DEL ALGORITMO
let numVars = 0;
let numConstraints = 0;
let phase1Steps = [];
let phase2Steps = [];
let activePhase = 1; // 1 O 2
let currentStepIndex = 0;

// OCULTA RESULTADOS Y RESTABLECE LAS ITERACIONES DE AMBAS FASES.
function invalidarResultados() {
    // LIMPIA LOS PASOS Y RETORNA EL SELECTOR DE FASE AL ESTADO INICIAL.
    setVisibility(DOM.resultsPanel, false);
    setVisibility(DOM.phaseTransitionBanner, false);
    phase1Steps = [];
    phase2Steps = [];
    activePhase = 1;
    currentStepIndex = 0;
}

// REGISTRA EVENTOS DE FORMULARIO, CÁLCULO, NAVEGACIÓN, PESTAÑAS Y REINICIO.
function initEventListeners() {
    // CONECTA LOS BOTONES PRINCIPALES CON SUS CONTROLADORES.
    if (DOM.btnGenerateModel) DOM.btnGenerateModel.addEventListener('click', generarMatrizDosFases);
    if (DOM.btnResetSimplex) DOM.btnResetSimplex.addEventListener('click', reiniciarModulo);
    if (DOM.btnCloseModal) DOM.btnCloseModal.addEventListener('click', () => setVisibility(DOM.errorModal, false));
    if (DOM.btnCalculateTwoPhase) DOM.btnCalculateTwoPhase.addEventListener('click', ejecutarDosFases);
    if (DOM.twoPhaseModelWrapper) {
        DOM.twoPhaseModelWrapper.addEventListener('input', invalidarResultados);
        DOM.twoPhaseModelWrapper.addEventListener('change', invalidarResultados);
    }
    if (DOM.optimizationType) DOM.optimizationType.addEventListener('change', invalidarResultados);
    if (DOM.variableCount) DOM.variableCount.addEventListener('input', invalidarResultados);
    if (DOM.constraintCount) DOM.constraintCount.addEventListener('input', invalidarResultados);

    // CAMBIA A FASE I SOLO CUANDO EXISTEN TABLAS DE ESA FASE.
    if (DOM.tabPhase1) {
        DOM.tabPhase1.addEventListener('click', () => {
            if (phase1Steps.length > 0) {
                activePhase = 1;
                currentStepIndex = 0;
                actualizarPestañasUX();
                renderPasoActual();
            }
        });
    }

    // CAMBIA A FASE II SOLO CUANDO EXISTEN TABLAS DE ESA FASE.
    if (DOM.tabPhase2) {
        DOM.tabPhase2.addEventListener('click', () => {
            if (phase2Steps.length > 0) {
                activePhase = 2;
                currentStepIndex = 0;
                actualizarPestañasUX();
                renderPasoActual();
            }
        });
    }

    // NAVEGA A LA ITERACIÓN ANTERIOR SI ESTÁ DISPONIBLE.
    if (DOM.btnPrevStep) {
        DOM.btnPrevStep.addEventListener('click', () => {
            if (currentStepIndex > 0) {
                currentStepIndex--;
                renderPasoActual();
            }
        });
    }

    // NAVEGA A LA SIGUIENTE ITERACIÓN DE LA FASE ACTIVA.
    if (DOM.btnNextStep) {
        DOM.btnNextStep.addEventListener('click', () => {
            const currentStepsList = (activePhase === 1) ? phase1Steps : phase2Steps;
            if (currentStepIndex < currentStepsList.length - 1) {
                currentStepIndex++;
                renderPasoActual();
            }
        });
    }
}

// ESPERA A QUE EL DOCUMENTO ESTÉ LISTO ANTES DE REGISTRAR LOS EVENTOS.
document.addEventListener('DOMContentLoaded', initEventListeners);

// =====================================================
// BLOQUE 2: GENERACIÓN DEL FORMULARIO
// =====================================================
// GENERA LOS CAMPOS DEL MODELO; NO RECIBE VALORES Y ACTUALIZA LA INTERFAZ.
function generarMatrizDosFases() {
    // INVALIDA LOS RESULTADOS ANTERIORES Y LEE LAS DIMENSIONES SOLICITADAS.
    invalidarResultados();
    numVars = parseInt(DOM.variableCount.value, 10);
    numConstraints = parseInt(DOM.constraintCount.value, 10);

    if (isNaN(numVars) || numVars < 1 || isNaN(numConstraints) || numConstraints < 1) {
        showError("Ingresa un número válido de variables y restricciones (mínimo 1).");
        return;
    }

    // INICIA LA ESTRUCTURA DEL FORMULARIO PARA OBJETIVO Y RESTRICCIONES.
    let html = `
        <div class="objective-function-setup">
            <h4>Función Objetivo Original ($Z$)</h4>
            <div class="matrix-row-simplex">
                <span class="z-label">Z = </span>`;
    
    // CREA UN COEFICIENTE DE OBJETIVO PARA CADA VARIABLE.
    for (let j = 1; j <= numVars; j++) {
        html += `
            <input type="number" id="z-c${j}" class="input-simplex-coeff" step="any">
            <span class="var-label">X<sub>${j}</sub> ${j < numVars ? '+' : ''}</span>`;
    }
    
    html += `
            </div>
        </div>
        <div class="constraints-setup">
            <h4>Restricciones del Sistema</h4>`;

    // CREA COEFICIENTES, SELECTOR DE SIGNO Y RHS PARA CADA RESTRICCIÓN.
    for (let i = 1; i <= numConstraints; i++) {
        html += `
            <div class="matrix-row-simplex">
                <span class="row-label">R${i}:</span>`;
        for (let j = 1; j <= numVars; j++) {
            html += `
                <input type="number" id="r${i}-c${j}" class="input-simplex-coeff" step="any">
                <span class="var-label">X<sub>${j}</sub> ${j < numVars ? '+' : ''}</span>`;
        }
        html += `
                <select id="r${i}-sign" class="simplex-sign-select">
                    <option value="" selected disabled>Selecciona</option>
                    <option value="=">=</option>
                    <option value=">=">&ge;</option>
                    <option value="<=">&le;</option>
                </select>
                <input type="number" id="r${i}-rhs" class="input-simplex-coeff rhs-input" step="any">
            </div>`;
    }
    html += `</div>`;

    DOM.twoPhaseModelWrapper.innerHTML = html;
    setVisibility(DOM.matrixSection, true);
    setVisibility(DOM.resultsPanel, false);
}

// =====================================================
// BLOQUE 3: CÓDIGO PRINCIPAL FASE I
// =====================================================
// EJECUTA LAS DOS FASES; NO RECIBE ARGUMENTOS Y ACTUALIZA RESULTADOS E ITERACIONES EN EL DOM.
function ejecutarDosFases() {
    // EXIGE UNA MATRIZ GENERADA Y DIMENSIONES VIGENTES ANTES DE INICIAR.
    invalidarResultados();
    if (numVars < 1 || numConstraints < 1) {
        showError('Genera la matriz del modelo antes de calcular.');
        return;
    }
    if (Number(DOM.variableCount.value) !== numVars || Number(DOM.constraintCount.value) !== numConstraints) {
        showError('Las dimensiones cambiaron. Genera nuevamente la matriz antes de calcular.');
        return;
    }
    if (!DOM.optimizationType.value) {
        showError('Selecciona maximizar o minimizar antes de calcular.');
        return;
    }
    const numericInputs = Array.from(DOM.twoPhaseModelWrapper.querySelectorAll('input[type="number"]'));
    if (numericInputs.some(input => input.value.trim() === '' || !Number.isFinite(Number(input.value)))) {
        showError('Completa todos los coeficientes y lados derechos antes de calcular.');
        return;
    }
    const signInputs = Array.from(DOM.twoPhaseModelWrapper.querySelectorAll('.simplex-sign-select'));
    if (signInputs.some(input => input.value === '')) {
        showError('Selecciona el signo de cada restricción antes de calcular.');
        return;
    }
    // GUARDA EL SENTIDO DE OPTIMIZACIÓN Y PREPARA LAS ESTRUCTURAS DEL MODELO.
    const optType = DOM.optimizationType.value; // "MAX" O "MIN"
    phase1Steps = [];
    phase2Steps = [];

    let slackSurplusVars = [];
    let artificialVars = [];
    let constraintTypes = [];
    const constraints = [];

    // CLASIFICA VARIABLES ADICIONALES, NORMALIZA RHS NEGATIVO Y ALMACENA RESTRICCIONES.
    for (let i = 1; i <= numConstraints; i++) {
        let sign = document.getElementById(`r${i}-sign`).value;
        const coefficients = Array.from({ length: numVars }, (_, j) => {
            const value = parseFloat(document.getElementById(`r${i}-c${j + 1}`).value);
            return value;
        });
        let rhs = parseFloat(document.getElementById(`r${i}-rhs`).value);

        // MULTIPLICA LA FILA POR -1 Y REVIERTE EL SIGNO DE LA DESIGUALDAD SI RHS ES NEGATIVO.
        if (rhs < 0) {
            coefficients.forEach((value, j) => { coefficients[j] = -value; });
            rhs = -rhs;
            if (sign === '<=') sign = '>=';
            else if (sign === '>=') sign = '<=';
        }

        constraintTypes.push(sign);
        constraints.push({ coefficients, rhs });

        // CREA HOLGURA PARA <=; EXCESO Y ARTIFICIAL PARA >=; ARTIFICIAL PARA =.
        if (sign === '<=') {
            slackSurplusVars.push({ type: 'slack', constraintIndex: i });
        } else if (sign === '>=') {
            slackSurplusVars.push({ type: 'surplus', constraintIndex: i });
            artificialVars.push({ constraintIndex: i });
        } else if (sign === '=') {
            artificialVars.push({ constraintIndex: i });
        }
    }

    // DETERMINA SI ES NECESARIO EJECUTAR LA FASE AUXILIAR.
    const hasArtificials = artificialVars.length > 0;

    // CONSTRUYE CABECERAS Y ESTRUCTURA DE LA TABLA DE FASE I.
    let headersP1 = [];
    for (let j = 1; j <= numVars; j++) headersP1.push(`X${j}`);

    // ASIGNA NOMBRES A VARIABLES DE HOLGURA Y EXCESO.
    let sCounter = 1;
    slackSurplusVars.forEach(v => {
        v.name = `S${sCounter++}`;
        headersP1.push(v.name);
    });

    // AÑADE COLUMNAS PARA TODAS LAS VARIABLES ARTIFICIALES.
    let rCounter = 1;
    artificialVars.forEach(v => {
        v.name = `R${rCounter++}`;
        headersP1.push(v.name);
    });

    // RESERVA UNA COLUMNA RHS Y UNA FILA AUXILIAR R.
    const totalColsP1 = headersP1.length + 1; // +1 COLUMNA RHS (SOLUCIÓN)
    let totalRowsP1 = numConstraints + 1;     // +1 FILA R

    let tableauP1 = Array(totalRowsP1).fill(0).map(() => Array(totalColsP1).fill(0));
    let basisP1 = [];

    // CARGA COEFICIENTES, RHS, VARIABLES AUXILIARES Y BASE INICIAL.
    for (let i = 0; i < numConstraints; i++) {
        for (let j = 0; j < numVars; j++) {
            tableauP1[i][j] = constraints[i].coefficients[j];
        }

        tableauP1[i][totalColsP1 - 1] = constraints[i].rhs;

        const sign = constraintTypes[i];
        // INSERTA +1 DE HOLGURA, -1 DE EXCESO Y +1 ARTIFICIAL SEGÚN EL TIPO DE FILA.
        if (sign === '<=') {
            const sObj = slackSurplusVars.find(s => s.constraintIndex === i + 1);
            tableauP1[i][headersP1.indexOf(sObj.name)] = 1;
            basisP1.push(sObj.name);
        } else if (sign === '>=') {
            const sObj = slackSurplusVars.find(s => s.constraintIndex === i + 1);
            const rObj = artificialVars.find(r => r.constraintIndex === i + 1);
            tableauP1[i][headersP1.indexOf(sObj.name)] = -1;
            tableauP1[i][headersP1.indexOf(rObj.name)] = 1;
            basisP1.push(rObj.name);
        } else if (sign === '=') {
            const rObj = artificialVars.find(r => r.constraintIndex === i + 1);
            tableauP1[i][headersP1.indexOf(rObj.name)] = 1;
            basisP1.push(rObj.name);
        }
    }
    basisP1.push("r");

    // CONSTRUYE LA FILA R PARA MINIMIZAR LA SUMA DE VARIABLES ARTIFICIALES.
    if (hasArtificials) {
        // ASIGNA EL COEFICIENTE AUXILIAR A CADA VARIABLE ARTIFICIAL.
        artificialVars.forEach(r => {
            const colIdx = headersP1.indexOf(r.name);
            tableauP1[totalRowsP1 - 1][colIdx] = -1;
        });

        // ACONDICIONA LA FILA R SUMANDO LAS FILAS CON VARIABLES ARTIFICIALES BÁSICAS.
        for (let i = 0; i < numConstraints; i++) {
            if (basisP1[i].startsWith("R")) {
                for (let j = 0; j < totalColsP1; j++) {
                    tableauP1[totalRowsP1 - 1][j] += tableauP1[i][j];
                }
            }
        }
    }

    // GUARDA LA TABLA INICIAL ACONDICIONADA EN EL HISTORIAL DE FASE I.
    phase1Steps.push({
        matrix: cloneMatrix(tableauP1),
        basis: [...basisP1],
        headers: [...headersP1],
        pivotColIndex: -1,
        pivotRowIndex: -1,
        ratios: Array(numConstraints).fill(null),
        stepTitle: "Tabla Inicial Acondicionada (Fase I)"
    });

    // ITERA SIMPLEX FASE I HASTA OPTIMALIDAD O HASTA EL LÍMITE ESTABLECIDO.
    let isOptimalP1 = false;
    let iterP1 = 0;

    while (!isOptimalP1 && iterP1 < 50 && hasArtificials) {
        let lastRow = tableauP1[totalRowsP1 - 1];
        // SELECCIONA COMO ENTRANTE EL MAYOR COEFICIENTE POSITIVO DE LA FILA R.
        let pivotCol = -1;
        let maxVal = 1e-6;

        for (let j = 0; j < totalColsP1 - 1; j++) {
            if (lastRow[j] > maxVal) {
                maxVal = lastRow[j];
                pivotCol = j;
            }
        }

        // SIN COEFICIENTE ENTRANTE, LA FASE I ALCANZÓ SU ÓPTIMO.
        if (pivotCol === -1) {
            isOptimalP1 = true;
            break;
        }

        // CALCULA RHS / COEFICIENTE POSITIVO Y ELIGE LA RAZÓN MÍNIMA NO NEGATIVA.
        let pivotRow = -1;
        let minRatio = Infinity;
        let currentRatios = Array(numConstraints).fill(null);

        for (let i = 0; i < numConstraints; i++) {
            let colVal = tableauP1[i][pivotCol];
            if (colVal > 1e-9) {
                let rhsVal = tableauP1[i][totalColsP1 - 1];
                let ratio = rhsVal / colVal;
                currentRatios[i] = ratio;
                if (ratio >= 0 && ratio < minRatio) {
                    minRatio = ratio;
                    pivotRow = i;
                }
            }
        }

        // ABORTA SI NINGUNA RESTRICCIÓN PUEDE LIMITAR EL AUMENTO DE LA VARIABLE ENTRANTE.
        if (pivotRow === -1) {
            showError("Fase I no acotada. Verifica las restricciones ingresadas.");
            return;
        }

        // REGISTRA EL PIVOTE Y LAS RAZONES EN LA TABLA ACTUAL.
        phase1Steps[phase1Steps.length - 1].pivotColIndex = pivotCol;
        phase1Steps[phase1Steps.length - 1].pivotRowIndex = pivotRow;
        phase1Steps[phase1Steps.length - 1].ratios = [...currentRatios];

        // CAMBIA LA VARIABLE BÁSICA Y NORMALIZA LA FILA PIVOTE.
        basisP1[pivotRow] = headersP1[pivotCol];
        let pivotElement = tableauP1[pivotRow][pivotCol];

        for (let j = 0; j < totalColsP1; j++) {
            tableauP1[pivotRow][j] /= pivotElement;
        }

        // ELIMINA LA COLUMNA PIVOTE DE LAS DEMÁS FILAS MEDIANTE GAUSS-JORDAN.
        for (let i = 0; i < totalRowsP1; i++) {
            if (i !== pivotRow) {
                let factor = tableauP1[i][pivotCol];
                for (let j = 0; j < totalColsP1; j++) {
                    tableauP1[i][j] -= factor * tableauP1[pivotRow][j];
                }
            }
        }

        iterP1++;

        // ALMACENA EL TABLEAU RESULTANTE PARA EL SIGUIENTE PASO.
        phase1Steps.push({
            matrix: cloneMatrix(tableauP1),
            basis: [...basisP1],
            headers: [...headersP1],
            pivotColIndex: -1,
            pivotRowIndex: -1,
            ratios: Array(numConstraints).fill(null),
            stepTitle: `Iteración ${iterP1} (Fase I)`
        });
    }

    // LEE EL VALOR MÍNIMO DE R PARA DETERMINAR LA FACTIBILIDAD DEL MODELO.
    const minRValue = Math.abs(tableauP1[totalRowsP1 - 1][totalColsP1 - 1]);
    if (DOM.phase1RValue) DOM.phase1RValue.innerText = formatNum(minRValue);

    // EVALÚA LA FACTIBILIDAD: UN MÍNIMO R POSITIVO INDICA QUE EL MODELO ES INFACTIBLE.
    if (hasArtificials && minRValue > 1e-4) {
        showError(`El problema NO tiene solución factible (Infactible). El valor de r_min = ${formatNum(minRValue)} > 0.`);
        if (DOM.modelStatus) {
            DOM.modelStatus.innerText = "Infactible";
            DOM.modelStatus.className = "badge-status online badge-error";
        }
        setVisibility(DOM.resultsPanel, true);
        activePhase = 1;
        actualizarPestañasUX();
        renderPasoActual();
        return;
    }

    // =====================================================
    // BLOQUE 4: TRANSICIÓN Y PREPARACIÓN DE FASE II
    // =====================================================
    // RETIRA ARTIFICIALES DE LA BASE, ELIMINA SUS COLUMNAS Y RESTAURA LA FUNCIÓN Z ORIGINAL.
    
    // SI UNA ARTIFICIAL SIGUE EN LA BASE CON VALOR CERO, BUSCA UNA COLUMNA LEGÍTIMA PARA REEMPLAZARLA.
    for (let i = 0; i < numConstraints; i++) {
        if (basisP1[i].startsWith("R")) {
            // BUSCA UNA VARIABLE NO ARTIFICIAL QUE PUEDA ENTRAR A LA BASE.
            let candidateCol = -1;
            for (let j = 0; j < headersP1.length; j++) {
                if (!headersP1[j].startsWith("R") && Math.abs(tableauP1[i][j]) > 1e-6) {
                    candidateCol = j;
                    break;
                }
            }
            // PIVOTEA LA VARIABLE NO ARTIFICIAL EN LA BASE CUANDO SE ENCUENTRA UNA CANDIDATA.
            if (candidateCol !== -1) {
                basisP1[i] = headersP1[candidateCol];
                let pivotElement = tableauP1[i][candidateCol];
                for (let j = 0; j < totalColsP1; j++) tableauP1[i][j] /= pivotElement;
                for (let k = 0; k < totalRowsP1; k++) {
                    if (k !== i) {
                        let factor = tableauP1[k][candidateCol];
                        for (let j = 0; j < totalColsP1; j++) tableauP1[k][j] -= factor * tableauP1[i][j];
                    }
                }
            }
        }
    }

    // DESCARTA LAS COLUMNAS DE VARIABLES ARTIFICIALES R_I Y REDIMENSIONA EL TABLEAU.
    let headersP2 = headersP1.filter(h => !h.startsWith("R"));
    const totalColsP2 = headersP2.length + 1; // +1 COLUMNA RHS
    const totalRowsP2 = numConstraints + 1;   // +1 FILA Z

    let tableauP2 = Array(totalRowsP2).fill(0).map(() => Array(totalColsP2).fill(0));
    let basisP2 = basisP1.slice(0, numConstraints);
    basisP2.push("Z");

    // COPIA RESTRICCIONES Y RHS A LA TABLA DE FASE II SIN COLUMNAS ARTIFICIALES.
    for (let i = 0; i < numConstraints; i++) {
        for (let j = 0; j < headersP2.length; j++) {
            let origColIdx = headersP1.indexOf(headersP2[j]);
            tableauP2[i][j] = tableauP1[i][origColIdx];
        }
        tableauP2[i][totalColsP2 - 1] = tableauP1[i][totalColsP1 - 1]; // RHS
    }

    // INSERTA LOS COEFICIENTES DE LA FUNCIÓN OBJETIVO ORIGINAL EN LA FILA Z.
    for (let j = 0; j < numVars; j++) {
        let val = parseFloat(document.getElementById(`z-c${j+1}`).value);
        let coeff = val;
        // REPRESENTA LA FUNCIÓN OBJETIVO EN FORMA ESTÁNDAR.
        tableauP2[totalRowsP2 - 1][j] = (optType === "MAX") ? -coeff : coeff;
    }

    // ACONDICIONA LA FILA Z MEDIANTE GAUSS-JORDAN SEGÚN LA BASE HEREDADA DE FASE I.
    for (let i = 0; i < numConstraints; i++) {
        const basicVarName = basisP2[i];
        const colIdxInP2 = headersP2.indexOf(basicVarName);

        if (colIdxInP2 !== -1) {
            const factor = tableauP2[totalRowsP2 - 1][colIdxInP2];
            if (Math.abs(factor) > 1e-9) {
                for (let j = 0; j < totalColsP2; j++) {
                    tableauP2[totalRowsP2 - 1][j] -= factor * tableauP2[i][j];
                }
            }
        }
    }

    phase2Steps.push({
        matrix: cloneMatrix(tableauP2),
        basis: [...basisP2],
        headers: [...headersP2],
        pivotColIndex: -1,
        pivotRowIndex: -1,
        ratios: Array(numConstraints).fill(null),
        stepTitle: "Tabla Inicial Acondicionada (Fase II)"
    });

    // =====================================================
    // BLOQUE 5: CÓDIGO PRINCIPAL FASE II
    // =====================================================
    // EJECUTA SIMPLEX PARA OPTIMIZAR EL MODELO ORIGINAL DESDE LA BASE FACTIBLE.
    let isOptimalP2 = false;
    let iterP2 = 0;

    while (!isOptimalP2 && iterP2 < 50) {
        let lastRow = tableauP2[totalRowsP2 - 1];
        // SELECCIONA LA COLUMNA PIVOTE CON EL COEFICIENTE MÁS NEGATIVO DE LA FILA Z.
        let pivotCol = -1;

        let minVal = -1e-6;
        for (let j = 0; j < totalColsP2 - 1; j++) {
            if (lastRow[j] < minVal) {
                minVal = lastRow[j];
                pivotCol = j;
            }
        }

        // SI NO HAY COSTO REDUCIDO NEGATIVO, NO SE REQUIEREN MÁS PIVOTEOS.
        if (pivotCol === -1) {
            isOptimalP2 = true;
            break;
        }

        // CALCULA LA RAZÓN MÍNIMA ENTRE RHS Y COEFICIENTES POSITIVOS DE LA COLUMNA PIVOTE.
        let pivotRow = -1;
        let minRatio = Infinity;
        let currentRatios = Array(numConstraints).fill(null);

        for (let i = 0; i < numConstraints; i++) {
            let colVal = tableauP2[i][pivotCol];
            if (colVal > 1e-9) {
                let rhsVal = tableauP2[i][totalColsP2 - 1];
                let ratio = rhsVal / colVal;
                currentRatios[i] = ratio;
                if (ratio >= 0 && ratio < minRatio) {
                    minRatio = ratio;
                    pivotRow = i;
                }
            }
        }

        // SIN FILA SALIENTE, EL MODELO ORIGINAL NO ESTÁ ACOTADO.
        if (pivotRow === -1) {
            showError("El problema no está acotado (solución no acotada en Fase II).");
            return;
        }

        // REGISTRA EL PIVOTE Y SUS RAZONES EN LA TABLA ACTUAL.
        phase2Steps[phase2Steps.length - 1].pivotColIndex = pivotCol;
        phase2Steps[phase2Steps.length - 1].pivotRowIndex = pivotRow;
        phase2Steps[phase2Steps.length - 1].ratios = [...currentRatios];

        // CAMBIA LA BASE Y NORMALIZA LA FILA PIVOTE.
        basisP2[pivotRow] = headersP2[pivotCol];
        let pivotElement = tableauP2[pivotRow][pivotCol];

        for (let j = 0; j < totalColsP2; j++) {
            tableauP2[pivotRow][j] /= pivotElement;
        }

        // APLICA ELIMINACIÓN GAUSS-JORDAN PARA ANULAR LA COLUMNA PIVOTE.
        for (let i = 0; i < totalRowsP2; i++) {
            if (i !== pivotRow) {
                let factor = tableauP2[i][pivotCol];
                for (let j = 0; j < totalColsP2; j++) {
                    tableauP2[i][j] -= factor * tableauP2[pivotRow][j];
                }
            }
        }

        iterP2++;

        // GUARDA LA TABLA RESULTANTE PARA EL HISTORIAL DE FASE II.
        phase2Steps.push({
            matrix: cloneMatrix(tableauP2),
            basis: [...basisP2],
            headers: [...headersP2],
            pivotColIndex: -1,
            pivotRowIndex: -1,
            ratios: Array(numConstraints).fill(null),
            stepTitle: `Iteración ${iterP2} (Fase II)`
        });
    }

    // EXTRAE Y PRESENTA EL VALOR OBJETIVO FINAL.
    let finalZ = tableauP2[totalRowsP2 - 1][totalColsP2 - 1];
    if (optType === "MAX") finalZ = -finalZ;

    if (DOM.optimalZValue) DOM.optimalZValue.innerText = formatNum(Math.abs(finalZ));
    if (DOM.modelStatus) {
        DOM.modelStatus.innerText = "Óptimo Alcanzado";
        DOM.modelStatus.className = "badge-status online badge-cyan";
    }

    setVisibility(DOM.resultsPanel, true);
    
    // INICIAR DESPLEGANDO POR DEFECTO LA FASE II
    activePhase = 2;
    currentStepIndex = 0;
    actualizarPestañasUX();
    renderPasoActual();
}

// =====================================================
// BLOQUE 6: RENDERIZADO, PESTAÑAS Y AUXILIARES
// =====================================================
// ACTUALIZA LA PESTAÑA ACTIVA Y LA VISIBILIDAD DEL BANNER; NO RECIBE NI DEVUELVE VALORES.
function actualizarPestañasUX() {
    // SINCRONIZA LAS CLASES ACTIVAS CON LA FASE SELECCIONADA.
    if (activePhase === 1) {
        DOM.tabPhase1.classList.add('active');
        DOM.tabPhase2.classList.remove('active');
        setVisibility(DOM.phaseTransitionBanner, false);
    } else {
        DOM.tabPhase2.classList.add('active');
        DOM.tabPhase1.classList.remove('active');
        setVisibility(DOM.phaseTransitionBanner, true, 'flex');
    }
}

// RENDERIZA LA ITERACIÓN ACTIVA DE LA FASE SELECCIONADA Y ACTUALIZA LA NAVEGACIÓN.
function renderPasoActual() {
    // SELECCIONA EL HISTORIAL DE LA FASE Y SALE SI AÚN NO HAY TABLAS.
    const stepsList = (activePhase === 1) ? phase1Steps : phase2Steps;
    if (!stepsList || stepsList.length === 0) return;

    const iter = stepsList[currentStepIndex];
    const totalSteps = stepsList.length - 1;

    if (DOM.iterationCounter) {
        DOM.iterationCounter.innerText = `${iter.stepTitle.toUpperCase()} - [ PASO ${currentStepIndex} DE ${totalSteps} ]`;
    }

    // ACTUALIZA EL ESTADO DE LOS BOTONES SEGÚN EL ÍNDICE DE ITERACIÓN.
    if (DOM.btnPrevStep) {
        DOM.btnPrevStep.style.opacity = currentStepIndex === 0 ? "0.3" : "1";
        DOM.btnPrevStep.style.pointerEvents = currentStepIndex === 0 ? "none" : "auto";
    }
    if (DOM.btnNextStep) {
        DOM.btnNextStep.style.opacity = currentStepIndex === totalSteps ? "0.3" : "1";
        DOM.btnNextStep.style.pointerEvents = currentStepIndex === totalSteps ? "none" : "auto";
    }

    let html = `
        <div class="matrix-table-wrapper">
            <table class="data-table">
                <thead>
                    <tr>
                        <th class="th-base">Base</th>`;
    
    // GENERA ENCABEZADOS Y RECORRE EL TABLEAU PARA RESALTAR PIVOTES Y RAZONES.
    iter.headers.forEach(h => {
        let colorClass = "header-var-default";
        if (h.startsWith("R")) colorClass = "header-var-artificial";
        if (h.startsWith("S")) colorClass = "header-var-slack";
        
        html += `<th class="${colorClass}">${h}</th>`;
    });
    
    html += `           <th class="th-sol">Solución</th>
                        <th class="th-ratio">Razón</th>
                    </tr>
                </thead>
                <tbody>`;

    // CREA UNA FILA HTML PARA CADA RESTRICCIÓN Y PARA LA FILA OBJETIVO.
    for (let i = 0; i < iter.matrix.length; i++) {
        const isObjRow = (i === iter.matrix.length - 1);
        const isPivotRow = (i === iter.pivotRowIndex);
        let rowClass = isPivotRow ? 'class="pivot-row"' : '';

        html += `<tr ${rowClass}>
                    <td class="td-base ${isObjRow ? 'text-cyan' : ''}">
                        ${iter.basis[i]}
                    </td>`;

        // RESALTA EL ELEMENTO PIVOTE Y FORMATEA LOS VALORES DE CADA CELDA.
        for (let j = 0; j < iter.matrix[i].length; j++) {
            const isPivotCol = (j === iter.pivotColIndex);
            let cellClass = '';

            if (isPivotRow && isPivotCol) {
                cellClass = 'class="pivot-element"';
            } else if (isPivotCol) {
                cellClass = 'class="pivot-col"';
            }

            html += `<td ${cellClass}>${formatNum(iter.matrix[i][j])}</td>`;
        }

        // AGREGA RAZÓN EN LAS FILAS DE RESTRICCIÓN Y DEJA VACÍA LA FILA OBJETIVO.
        if (!isObjRow) {
            let ratioVal = (iter.ratios && iter.ratios[i] !== undefined && iter.ratios[i] !== null)
                ? (isFinite(iter.ratios[i]) && iter.ratios[i] >= 0 ? formatNum(iter.ratios[i]) : '&infin;')
                : '-';
            html += `<td class="td-ratio">${ratioVal}</td>`;
        } else {
            html += `<td class="td-ratio-empty">-</td>`;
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

// FORMATEA UN NÚMERO PARA SU PRESENTACIÓN; RECIBE UN NÚMERO Y RETORNA UNA CADENA.
function formatNum(num) {
    if (Math.abs(num) < 1e-5) return "0";
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
}

// MUESTRA UN ERROR EN EL MODAL O EN ALERT; RECIBE EL MENSAJE Y NO DEVUELVE VALOR.
function showError(msg) {
    if (DOM.errorMessage && DOM.errorModal) {
        DOM.errorMessage.innerText = msg;
        setVisibility(DOM.errorModal, true, 'flex');
    } else {
        alert(msg);
    }
}

// CONTROLA LA VISIBILIDAD DE UN ELEMENTO; RECIBE EL ELEMENTO, ESTADO Y DISPLAY.
function setVisibility(element, visible, display = 'block') {
    // IGNORA ELEMENTOS INEXISTENTES Y APLICA CLASE Y DISPLAY SEGÚN EL ESTADO.
    if (!element) return;
    element.classList.toggle('display-none', !visible);
    element.style.display = visible ? display : 'none';
}

// REINICIA CONTADORES, FORMULARIO, RESULTADOS Y PASOS; NO RECIBE NI DEVUELVE VALORES.
function reiniciarModulo() {
    // VACÍA LOS CAMPOS CONFIGURABLES Y OCULTA LOS PANELES DEL PROCESO.
    if (DOM.variableCount) DOM.variableCount.value = '';
    if (DOM.constraintCount) DOM.constraintCount.value = '';
    setVisibility(DOM.matrixSection, false);
    setVisibility(DOM.resultsPanel, false);
    setVisibility(DOM.phaseTransitionBanner, false);
    setVisibility(DOM.errorModal, false);
    if (DOM.twoPhaseModelWrapper) DOM.twoPhaseModelWrapper.innerHTML = '';
    phase1Steps = [];
    phase2Steps = [];
    activePhase = 1;
    currentStepIndex = 0;
}
