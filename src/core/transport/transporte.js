// @ts-nocheck

// MÓDULO DE TRANSPORTE: SOLUCIONES INICIALES Y OPTIMIZACIÓN MODI
// =====================================================
// BLOQUE 1: INTERFAZ DEL MÓDULO
// =====================================================
// MONTA LA INTERFAZ EN EL CONTENEDOR PRINCIPAL Y REGISTRA EL EVENTO DE GENERACIÓN.
export function cargarModuloTransporte() {
  // LOCALIZA EL CONTENEDOR Y TERMINA SI LA PANTALLA NO ESTÁ DISPONIBLE.
  const appContent = document.getElementById('main-app-content');
  if (!appContent) return;

  appContent.innerHTML = `
    <div class="bg-slate-50 min-h-screen p-6 font-sans antialiased text-slate-800 animate-fade-in">
      <div class="bg-gradient-to-r from-purple-800 to-indigo-900 rounded-2xl p-6 shadow-md mb-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">Modelos de Transporte</h2>
        </div>
        <div class="flex flex-wrap items-center gap-3 bg-white/10 p-2.5 rounded-xl backdrop-blur-sm border border-white/10 text-xs">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-purple-100 uppercase tracking-wider">Fuentes:</span>
            <input type="number" id="input-fuentes" min="2" max="5" class="w-14 bg-white text-purple-950 font-bold border border-purple-300 rounded-lg p-1.5 text-center focus:outline-none focus:ring-2 focus:ring-purple-400">
          </div>
          <div class="flex items-center gap-2">
            <span class="font-semibold text-purple-100 uppercase tracking-wider">Destinos:</span>
            <input type="number" id="input-destinos" min="2" max="5" class="w-14 bg-white text-purple-950 font-bold border border-purple-300 rounded-lg p-1.5 text-center focus:outline-none focus:ring-2 focus:ring-purple-400">
          </div>
          <button id="btn-generar-matriz" class="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2 rounded-xl uppercase tracking-wider transition-all shadow-md cursor-pointer text-xs">Generar Tablero</button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center gap-2 pb-2 border-b border-slate-100">
            <span class="bg-purple-100 text-purple-700 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">1</span>
            <h3 class="text-xs font-bold text-slate-700 uppercase tracking-wider">Matriz de Costos, Oferta y Demanda</h3>
          </div>
          <div id="contenedor-matriz" class="w-full overflow-x-auto p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 min-h-[200px] flex items-center justify-center">
          </div>
        </div>

        <div class="lg:col-span-5 space-y-4">
          <div class="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm min-h-[300px]">
            <div class="flex items-center gap-2 pb-2 border-b border-slate-100 mb-4">
              <span class="bg-purple-100 text-purple-700 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">2</span>
              <h3 class="text-xs font-bold text-slate-700 uppercase tracking-wider">Resultados</h3>
            </div>
            <div id="secuencia-pasos" class="space-y-4 text-slate-600 text-xs">
              <div class="text-center py-12 text-slate-400"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('btn-generar-matriz')?.addEventListener('click', generarMatrizTransporte);
}

// =====================================================
// BLOQUE 2: GENERACIÓN DE LA MATRIZ DE COSTOS, OFERTA Y DEMANDA
// =====================================================
// VALIDA DIMENSIONES Y GENERA LA MATRIZ; NO RECIBE ARGUMENTOS Y ACTUALIZA EL CONTENEDOR.
function generarMatrizTransporte() {
  // LEE LAS DIMENSIONES INGRESADAS Y OBTIENE EL DESTINO DEL HTML GENERADO.
  const fuenteInput = document.getElementById('input-fuentes');
  const destinoInput = document.getElementById('input-destinos');
  const f = parseInt(fuenteInput.value, 10);
  const d = parseInt(destinoInput.value, 10);
  const contenedor = document.getElementById('contenedor-matriz');
  if (!contenedor) return;
  // RECHAZA DIMENSIONES NO ENTERAS O FUERA DEL RANGO PERMITIDO.
  if (!Number.isInteger(f) || f < 2 || f > 5 || !Number.isInteger(d) || d < 2 || d > 5) {
    contenedor.innerHTML = `<div class="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 font-medium">Error: Ingresa de 2 a 5 fuentes y destinos.</div>`;
    return;
  }

  // INICIA EL HTML DE LA TABLA DE COSTOS.
  let htmlTable = `
    <div class="w-full space-y-4 animate-fade-in">
      <table class="w-full border-collapse text-left text-xs bg-white rounded-xl overflow-hidden border border-slate-200">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b border-slate-200">
            <th class="p-3 font-bold uppercase text-slate-500">Orígenes \\ Destinos</th>
  `;
  // CREA UNA COLUMNA POR CADA DESTINO Y UNA COLUMNA ADICIONAL DE OFERTA.
  for (let j = 1; j <= d; j++) htmlTable += `<th class="p-3 font-bold text-center text-purple-700">Destino ${j}</th>`;
  htmlTable += `<th class="p-3 font-bold text-center bg-purple-50 text-purple-800">Oferta</th></tr></thead><tbody>`;

  // AGREGA UNA FILA DE COSTOS Y OFERTA PARA CADA FUENTE.
  for (let i = 1; i <= f; i++) {
    htmlTable += `<tr class="border-b border-slate-100 hover:bg-slate-50/50 transition-colors"><td class="p-3 font-bold text-slate-700">Fuente ${i}</td>`;
    for (let j = 1; j <= d; j++) {
      htmlTable += `
        <td class="p-2 text-center">
          <input type="number" min="0" data-row="${i-1}" data-col="${j-1}" class="input-costo w-20 bg-slate-50 border border-slate-200 rounded-lg p-2 text-center focus:ring-2 focus:ring-purple-400 focus:bg-white font-semibold text-xs">
        </td>`;
    }
    htmlTable += `
      <td class="p-2 bg-purple-50/30">
        <input type="number" min="0" data-oferta="${i-1}" class="input-oferta w-20 bg-white border border-purple-200 rounded-lg p-2 text-center text-purple-900 font-bold focus:ring-2 focus:ring-purple-500 text-xs">
      </td></tr>`;
  }

  htmlTable += `<tr class="bg-purple-50/20 font-bold"><td class="p-3 text-purple-800">Demanda</td>`;
  // AGREGA LA FILA DE DEMANDA Y EL SELECTOR DEL MÉTODO DE SOLUCIÓN INICIAL.
  for (let j = 0; j < d; j++) {
    htmlTable += `
      <td class="p-2 text-center">
        <input type="number" min="0" data-demanda="${j}" class="input-demanda w-20 bg-white border border-purple-200 rounded-lg p-2 text-center text-purple-900 font-bold focus:ring-2 focus:ring-purple-500 text-xs">
      </td>`;
  }
  htmlTable += `
      <td class="bg-purple-100/40 p-2 text-center text-purple-900 font-mono text-[11px] flex items-center justify-center h-12">Σ Balance</td>
    </tr></tbody></table>

    <div class="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-100/60 p-4 rounded-xl border border-slate-200">
      <div class="flex items-center gap-3">
        <span class="text-xs font-bold text-slate-600 uppercase tracking-wider">Algoritmo:</span>
        <select id="select-metodo" class="bg-white border border-slate-200 text-slate-700 text-xs rounded-xl p-2 font-semibold focus:ring-2 focus:ring-purple-400">
          <option value="" selected disabled>Selecciona</option>
          <option value="esquina-noroeste">Esquina Noroeste</option>
          <option value="costo-minimo">Costo Mínimo</option>
          <option value="vogel">Aproximación de Vogel (VAM)</option>
        </select>
      </div>
      <button id="btn-resolver" class="bg-purple-600 hover:bg-purple-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md cursor-pointer w-full sm:w-auto">Calcular Solución Inicial</button>
    </div>
  </div>`;

  contenedor.innerHTML = htmlTable;
  contenedor.className = "w-full p-0 bg-transparent border-none text-left block";
  document.getElementById('btn-resolver')?.addEventListener('click', ejecutarProcesamientoTaha);
}

// VALIDA Y RESUELVE EL PROBLEMA DE TRANSPORTE CON EL MÉTODO SELECCIONADO.
function ejecutarProcesamientoTaha() {
  // OBTIENE LOS CONTENEDORES, LAS ENTRADAS Y EL MÉTODO SOLICITADO.
  const pasosContainer = document.getElementById('secuencia-pasos');
  if (!pasosContainer) return;

  const inputsCosto = Array.from(document.querySelectorAll('.input-costo'));
  const inputsOferta = Array.from(document.querySelectorAll('.input-oferta'));
  const inputsDemanda = Array.from(document.querySelectorAll('.input-demanda'));
  const metodo = document.getElementById('select-metodo').value;
  // IMPIDE CALCULAR SIN SELECCIÓN DE MÉTODO O CON CAMPOS NUMÉRICOS VACÍOS.
  if (!metodo) {
    pasosContainer.innerHTML = `<div class="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 font-medium">Error: Selecciona un método de transporte.</div>`;
    return;
  }
  const numericInputs = [...inputsCosto, ...inputsOferta, ...inputsDemanda];
  if (numericInputs.some(input => input.value.trim() === '' || !Number.isFinite(Number(input.value)) || Number(input.value) < 0)) {
    pasosContainer.innerHTML = `<div class="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 font-medium">Error: Completa todos los costos, ofertas y demandas con valores no negativos.</div>`;
    return;
  }

  // DETERMINA DIMENSIONES Y CONSTRUYE MATRICES Y VECTORES DESDE LAS ENTRADAS.
  let fOriginal = inputsOferta.length;
  let dOriginal = inputsDemanda.length;

  let costosBase = Array(fOriginal).fill(0).map(() => Array(dOriginal).fill(0));
  let ofertaBase = inputsOferta.map(i => parseInt(i.value, 10));
  let demandaBase = inputsDemanda.map(i => parseInt(i.value, 10));

  // COPIA LOS COSTOS EN LA MATRIZ RESPETANDO LOS ÍNDICES DE FILA Y COLUMNA.
  inputsCosto.forEach(inp => {
    costosBase[parseInt(inp.dataset.row, 10)][parseInt(inp.dataset.col, 10)] = parseInt(inp.value, 10);
  });

  let totalOferta = ofertaBase.reduce((a, b) => a + b, 0);
  let totalDemanda = demandaBase.reduce((a, b) => a + b, 0);

  // EXIGE TOTALES POSITIVOS PARA PODER DISTRIBUIR UNIDADES.
  if (totalOferta === 0 || totalDemanda === 0) {
    pasosContainer.innerHTML = `<div class="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 font-medium">⚠️ Error: La oferta y la demanda deben ser mayores a cero.</div>`;
    return;
  }

  // =====================================================
  // BLOQUE 3: AUTO-BALANCEO
  // =====================================================
  // AGREGA UNA FUENTE O DESTINO FICTICIO PARA IGUALAR OFERTA Y DEMANDA.
  let costos = costosBase.map(row => [...row]);
  let oferta = [...ofertaBase];
  let demanda = [...demandaBase];
  let f = fOriginal;
  let d = dOriginal;
  // SI LA OFERTA EXCEDE LA DEMANDA, AÑADE UN DESTINO FICTICIO CON COSTO CERO.
  if (totalOferta > totalDemanda) {
    let diff = totalOferta - totalDemanda;
    d = dOriginal + 1;
    demanda.push(diff);
    for (let i = 0; i < f; i++) costos[i].push(0);
  } else if (totalDemanda > totalOferta) {
    // SI LA DEMANDA EXCEDE LA OFERTA, AÑADE UNA FUENTE FICTICIA DE COSTO CERO.
    let diff = totalDemanda - totalOferta;
    f = fOriginal + 1;
    oferta.push(diff);
    let nuevaFila = Array(dOriginal).fill(0);
    costos.push(nuevaFila);
  }

  // INICIALIZA LA MATRIZ DE ASIGNACIONES Y LOS VECTORES RESTANTES.
  let asignaciones = Array(f).fill(0).map(() => Array(d).fill(0));
  let ofRestante = [...oferta];
  let demRestante = [...demanda];

  // =====================================================
  // BLOQUE 4: CÓDIGO PRINCIPAL DEL ALGORITMO
  // =====================================================
  // ESQUINA NOROESTE: COMIENZA EN LA CELDA SUPERIOR IZQUIERDA Y SATISFACE OFERTA O DEMANDA.
  if (metodo === 'esquina-noroeste') {
    let i = 0, j = 0;
    // RECORRE LA MATRIZ, ASIGNA EL MÍNIMO RESTANTE Y AVANZA POR LA FILA O COLUMNA SATISFECHA.
    while (i < f && j < d) {
      let cant = Math.min(ofRestante[i], demRestante[j]);
      asignaciones[i][j] = cant;
      ofRestante[i] -= cant; demRestante[j] -= cant;
      if (ofRestante[i] === 0) i++; else j++;
    }
  // COSTO MÍNIMO: SELECCIONA LA CELDA DISPONIBLE DE MENOR COSTO EN CADA ITERACIÓN.
  } else if (metodo === 'costo-minimo') {
    // CONTINÚA HASTA AGOTAR LA OFERTA RESTANTE.
    while (ofRestante.reduce((a, b) => a + b, 0) > 0) {
      let minCosto = Infinity, rSel = -1, cSel = -1;
      // BUSCA EL COSTO MÁS BAJO ENTRE FUENTES Y DESTINOS CON DISPONIBILIDAD.
      for (let i = 0; i < f; i++) {
        if (ofRestante[i] === 0) continue;
        for (let j = 0; j < d; j++) {
          if (demRestante[j] === 0) continue;
          if (costos[i][j] < minCosto) { minCosto = costos[i][j]; rSel = i; cSel = j; }
        }
      }
      if (rSel === -1) break;
      // ASIGNA LA CANTIDAD MÁXIMA FACTIBLE Y ACTUALIZA AMBOS RESTANTES.
      let cant = Math.min(ofRestante[rSel], demRestante[cSel]);
      asignaciones[rSel][cSel] = cant;
      ofRestante[rSel] -= cant; demRestante[cSel] -= cant;
    }
  // VOGEL: ELIGE LA FILA O COLUMNA CON MAYOR PENALIZACIÓN Y ASIGNA A SU MENOR COSTO.
  } else if (metodo === 'vogel') {
    // CONTINÚA HASTA SATISFACER TODA LA OFERTA Y DEMANDA DISPONIBLES.
    while (ofRestante.reduce((a, b) => a + b, 0) > 0 && demRestante.reduce((a, b) => a + b, 0) > 0) {
      let maxPenalizacion = -1, filaOSegmentos = true, indiceSel = -1;

      // CALCULA LA PENALIZACIÓN DE CADA FILA COMO DIFERENCIA ENTRE SUS DOS MENORES COSTOS.
      for (let i = 0; i < f; i++) {
        if (ofRestante[i] === 0) continue;
        let cFila = [];
        for (let j = 0; j < d; j++) if (demRestante[j] > 0) cFila.push(costos[i][j]);
        cFila.sort((a, b) => a - b);
        let pen = cFila.length > 1 ? cFila[1] - cFila[0] : cFila[0];
        if (pen > maxPenalizacion) { maxPenalizacion = pen; filaOSegmentos = true; indiceSel = i; }
      }

      // CALCULA LA PENALIZACIÓN DE CADA COLUMNA DISPONIBLE CON EL MISMO CRITERIO.
      for (let j = 0; j < d; j++) {
        if (demRestante[j] === 0) continue;
        let cCol = [];
        for (let i = 0; i < f; i++) if (ofRestante[i] > 0) cCol.push(costos[i][j]);
        cCol.sort((a, b) => a - b);
        let pen = cCol.length > 1 ? cCol[1] - cCol[0] : cCol[0];
        if (pen > maxPenalizacion) { maxPenalizacion = pen; filaOSegmentos = false; indiceSel = j; }
      }

      // TERMINA SI NO QUEDAN FILAS O COLUMNAS CANDIDATAS.
      if (indiceSel === -1) break;

      // SELECCIONA LA CELDA DE MENOR COSTO DENTRO DE LA FILA O COLUMNA ELEGIDA.
      let rSel = -1, cSel = -1;
      if (filaOSegmentos) {
        rSel = indiceSel; let minC = Infinity;
        for (let j = 0; j < d; j++) {
          if (demRestante[j] > 0 && costos[rSel][j] < minC) { minC = costos[rSel][j]; cSel = j; }
        }
      } else {
        cSel = indiceSel; let minC = Infinity;
        for (let i = 0; i < f; i++) {
          if (ofRestante[i] > 0 && costos[i][cSel] < minC) { minC = costos[i][cSel]; rSel = i; }
        }
      }

      // ASIGNA EL MÍNIMO ENTRE OFERTA Y DEMANDA RESTANTES DE LA CELDA SELECCIONADA.
      let cant = Math.min(ofRestante[rSel], demRestante[cSel]);
      asignaciones[rSel][cSel] = cant;
      ofRestante[rSel] -= cant; demRestante[cSel] -= cant;
    }
  }

  // =====================================================
  // BLOQUE 5: CÁLCULO DEL COSTO TOTAL Z
  // =====================================================
  // RECORRE ASIGNACIONES POSITIVAS Y ACUMULA COSTOS Y DETALLE POR CELDA.
  let z = 0, desglose = [];
  for (let i = 0; i < f; i++) {
    for (let j = 0; j < d; j++) {
      if (asignaciones[i][j] > 0) {
        let p = asignaciones[i][j] * costos[i][j]; z += p;
        let labelF = (i >= fOriginal) ? `Ficticia ${i+1}` : `Fuente ${i+1}`;
        let labelD = (j >= dOriginal) ? `Ficticio ${j+1}` : `Destino ${j+1}`;
        desglose.push(`${labelF} ➔ ${labelD}: ${asignaciones[i][j]} uds × $${costos[i][j]} = $${p}`);
      }
    }
  }

  // MUESTRA LAS ASIGNACIONES, EL COSTO TOTAL Y EL CONTROL PARA SOLICITAR MODI.
  pasosContainer.innerHTML = `
    <div class="space-y-4 animate-fade-in">
      <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-600 space-y-1">
        ${desglose.map(line => `<p>• ${line}</p>`).join('')}
      </div>
      <div class="flex justify-between items-center bg-purple-50 p-4 rounded-xl border border-purple-100">
        <div>
          <span class="text-2xl font-extrabold text-purple-900 font-mono">Z = $${z}</span>
        </div>
        <button id="btn-optimizar-modi" class="bg-purple-600 hover:bg-purple-700 text-white font-bold px-4 py-2 rounded-xl text-xs uppercase tracking-wider transition-all">Optimizar MODI</button>
      </div>
      <div id="contenedor-modi-resultados" class="mt-4 hidden"></div>
    </div>
  `;

  document.getElementById('btn-optimizar-modi')?.addEventListener('click', () => {
    calcularMetodoMODI(f, d, costos, asignaciones);
  });
}

// CALCULA MULTIPLICADORES Y MARGINALES MODI; RECIBE DIMENSIONES, COSTOS Y ASIGNACIONES.
function calcularMetodoMODI(f, d, costos, asignaciones) {
  // LOCALIZA EL CONTENEDOR DE RESULTADOS Y LO HACE VISIBLE.
  const modiContainer = document.getElementById('contenedor-modi-resultados');
  if (!modiContainer) return;
  modiContainer.classList.remove('hidden');

  // =====================================================
  // BLOQUE 6: CÓDIGO PRINCIPAL MODI
  // =====================================================
  // DETERMINA MULTIPLICADORES U Y V A PARTIR DE COSTOS EN CELDAS BÁSICAS.
  let u = Array(f).fill(0), v = Array(d).fill(0);
  let uAsp = Array(f).fill(false), vAsp = Array(d).fill(false);
  u[0] = 0; uAsp[0] = true;

  // PROPAGA MULTIPLICADORES ENTRE FUENTES Y DESTINOS CON ASIGNACIONES POSITIVAS.
  for (let it = 0; it < f + d; it++) {
    for (let i = 0; i < f; i++) {
      for (let j = 0; j < d; j++) {
        if (asignaciones[i][j] > 0) {
          if (uAsp[i] && !vAsp[j]) { v[j] = costos[i][j] - u[i]; vAsp[j] = true; }
          else if (!uAsp[i] && vAsp[j]) { u[i] = costos[i][j] - v[j]; uAsp[i] = true; }
        }
      }
    }
  }

  // CALCULA ÍNDICES MARGINALES U_I + V_J - C_IJ EN CELDAS NO BÁSICAS.
  // PARA MINIMIZAR, TODOS LOS ÍNDICES MENORES O IGUALES A CERO INDICAN OPTIMALIDAD; AQUÍ SOLO SE LISTAN.
  let indicesMarginales = [];
  for (let i = 0; i < f; i++) {
    for (let j = 0; j < d; j++) {
      if (asignaciones[i][j] === 0) {
        let cm = u[i] + v[j] - costos[i][j];
        indicesMarginales.push({ fila: i + 1, columna: j + 1, valor: cm });
      }
    }
  }

  // PREPARA LA SALIDA NUMÉRICA DE MULTIPLICADORES E ÍNDICES MARGINALES.
  let htmlMODI = `
    <div class="border-t border-slate-200 pt-4 space-y-4 animate-fade-in">
      <div class="p-4 bg-slate-900 text-white rounded-xl font-mono text-[11px]">
        <div class="grid grid-cols-2 gap-2 text-slate-300">
          <div>${u.map((val, idx) => `<p>u<sub>${idx+1}</sub> = ${val}</p>`).join('')}</div>
          <div>${v.map((val, idx) => `<p>v<sub>${idx+1}</sub> = ${val}</p>`).join('')}</div>
        </div>
      </div>
  `;

  htmlMODI += `<div class="grid grid-cols-2 gap-2 text-slate-300">${indicesMarginales.map(index => `<p>Δ<sub>${index.fila},${index.columna}</sub> = ${index.valor}</p>`).join('')}</div>`;

  htmlMODI += `</div>`;
  modiContainer.innerHTML = htmlMODI;
}