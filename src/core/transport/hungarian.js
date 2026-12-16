// @ts-nocheck -- DESACTIVA LA VERIFICACIÓN ESTRICTA DE TIPOS DE TYPESCRIPT PARA EVITAR ADVERTENCIAS EN VS CODE

// MÓDULO HÚNGARO: ASIGNACIÓN ÓPTIMA MEDIANTE REDUCCIÓN DE MATRIZ
// =====================================================
// BLOQUE 1: INTERFAZ DEL MÓDULO
// =====================================================
// CREA LA INTERFAZ DEL MÓDULO Y REGISTRA EL EVENTO PARA GENERAR LA MATRIZ.
export function cargarModuloHungaro() {
  // LOCALIZA EL CONTENEDOR PRINCIPAL Y SALE SI NO ESTÁ DISPONIBLE.
  const appContent = document.getElementById('main-app-content');
  if (!appContent) return;

  appContent.innerHTML = `
    <div class="bg-slate-50 min-h-screen p-6 font-sans antialiased text-slate-800">
      
      <!-- BANNER SUPERIOR MORADO: Contiene el título y el selector de dimensión -->
      <div class="bg-gradient-to-r from-purple-800 to-indigo-900 rounded-2xl p-6 shadow-md mb-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 class="text-2xl font-bold tracking-tight">Modelos de Asignación</h2>
        </div>
        
        <div class="flex flex-wrap items-center gap-3 bg-white/10 p-2.5 rounded-xl backdrop-blur-sm border border-white/10 text-xs">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-purple-100 uppercase tracking-wider">Dimensión (N x N):</span>
            <input type="number" id="input-dimension" min="2" max="6" class="w-14 bg-white text-purple-950 font-bold border border-purple-300 rounded-lg p-1.5 text-center focus:outline-none focus:ring-2 focus:ring-purple-400">
          </div>
          <button id="btn-generar-matriz-hungaro" class="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2 rounded-xl uppercase tracking-wider transition-all shadow-md cursor-pointer text-xs">Generar Matriz</button>
        </div>
      </div>

      <!-- CUERPO DE LA APP: Dos paneles. Izquierdo para entrada, Derecho para el paso a paso visual -->
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        <div class="xl:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm self-start">
          <div class="flex items-center gap-2 pb-2 border-b border-slate-100 mb-4">
            <span class="bg-purple-100 text-purple-700 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">1</span>
            <h3 class="text-xs font-bold text-slate-700 uppercase tracking-wider">Matriz de Costos Inicial</h3>
          </div>
          <div id="contenedor-matriz-hungaro" class="w-full overflow-x-auto p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 min-h-[180px] flex items-center justify-center">
          </div>
        </div>

        <div class="xl:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div class="flex items-center gap-2 pb-2 border-b border-slate-100 mb-4">
            <span class="bg-purple-100 text-purple-700 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">2</span>
            <h3 class="text-xs font-bold text-slate-700 uppercase tracking-wider">Flujo del Proceso de Optimización (Taha)</h3>
          </div>
          <div id="secuencia-pasos-hungaro" class="space-y-8 text-slate-600 text-xs">
            <div class="text-center py-12 text-slate-400"></div>
          </div>
        </div>

      </div>
    </div>
  `;

  // CONECTA EL BOTÓN CON LA GENERACIÓN DE LA MATRIZ.
  document.getElementById('btn-generar-matriz-hungaro')?.addEventListener('click', generarMatrizAsignacion);
}

// =====================================================
// BLOQUE 2: GENERACIÓN DE LA MATRIZ
// =====================================================
// VALIDA LA DIMENSIÓN Y GENERA LOS CAMPOS DE COSTO; ACTUALIZA EL CONTENEDOR DOM.
function generarMatrizAsignacion() {
  // LEE LA DIMENSIÓN Y RECHAZA VALORES VACÍOS O FUERA DEL RANGO.
  const inputElement = document.getElementById('input-dimension');
  const dimensionTexto = inputElement.value.trim();
  const n = Number(dimensionTexto);
  if (dimensionTexto === '' || !Number.isInteger(n) || n < 2 || n > 10) {
    alert("Ingresa una dimensión entera entre 2 y 10.");
    inputElement.focus();
    return;
  }

  // LOCALIZA EL CONTENEDOR DONDE SE CONSTRUIRÁ LA MATRIZ.
  const contenedor = document.getElementById('contenedor-matriz-hungaro');
  if (!contenedor) return;

  // INICIA LA TABLA Y CREA SUS CABECERAS Y FILAS DE COSTOS.
  let htmlTable = `
    <div class="w-full space-y-4">
      <table class="w-full border-collapse text-left text-xs bg-white rounded-xl overflow-hidden border border-slate-200">
        <thead>
          <tr class="bg-slate-100 text-slate-600 border-b border-slate-200">
            <!-- Esta es la celda de la esquina superior izquierda que queda vacía o sirve de guía cruzada -->
            <th class="p-3 font-bold uppercase text-slate-500">Operarios \\ Tareas</th>
  `;
  
  // CREA UNA COLUMNA POR CADA TAREA.
  for (let j = 1; j <= n; j++) {
    htmlTable += `<th class="p-3 font-bold text-center text-purple-700">Tarea ${j}</th>`;
  }
  
  // FINALIZA LAS CABECERAS Y ABRE EL CUERPO DE LA TABLA.
  htmlTable += `</tr></thead><tbody>`;

  // CREA UNA FILA POR CADA OPERARIO.
  for (let i = 1; i <= n; i++) {
    // ESCRIBE LA CABECERA DE LA FILA Y AÑADE SUS CAMPOS DE COSTO.
    htmlTable += `<tr class="border-b border-slate-100 hover:bg-slate-50/50"><td class="p-3 font-bold text-slate-700">Ope ${i}</td>`;
    for (let j = 1; j <= n; j++) {
      htmlTable += `
        <td class="p-2 text-center">
          <input type="number" min="0" data-row="${i-1}" data-col="${j-1}" class="input-costo-hungaro w-16 bg-slate-50 border border-slate-200 rounded-lg p-2 text-center focus:ring-2 focus:ring-purple-400 focus:bg-white font-semibold text-xs">
        </td>`;
    }
    htmlTable += `</tr>`;
  }

  // CIERRA LA TABLA Y AÑADE EL BOTÓN PARA RESOLVER.
  htmlTable += `
        </tbody></table>
    <button id="btn-resolver-hungaro" class="bg-purple-600 hover:bg-purple-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md cursor-pointer w-full">Resolver por Método Húngaro</button>
  </div>`;

  // INSERTA LA MATRIZ EN EL CONTENEDOR Y AJUSTA SU CLASE DE PRESENTACIÓN.
  contenedor.innerHTML = htmlTable;
  contenedor.className = "w-full p-0 bg-transparent border-none text-left block";
  document.getElementById('btn-resolver-hungaro')?.addEventListener('click', ejecutarMetodoHungaro);
}

// =====================================================
// BLOQUE 3: RENDERIZADO DE TABLAS AUXILIARES
// =====================================================
// RENDERIZA UNA MATRIZ CON TÍTULO Y ASIGNACIONES OPCIONALES; DEVUELVE HTML.
function renderizarMiniMatrizHTML(matriz, titulo, resaltarIndices = null) {
  // OBTIENE LA DIMENSIÓN Y PREPARA LAS CABECERAS DE TAREAS.
  const n = matriz.length;
  let lineasCabecera = `<th class="p-2 bg-slate-100 border border-slate-200 font-bold text-[10px] uppercase text-slate-400">Ope \\ Tar</th>`;
  for (let j = 1; j <= n; j++) lineasCabecera += `<th class="p-2 bg-slate-100 border border-slate-200 text-center font-semibold text-purple-700 text-[10px]">T ${j}</th>`;

  // RECORRE LA MATRIZ Y GENERA SUS FILAS Y CELDAS.
  let filasHTML = "";
  for (let i = 0; i < n; i++) {
    filasHTML += `<tr class="border border-slate-200"><td class="p-2 border border-slate-200 font-bold bg-slate-50 text-[10px] text-slate-600">Ope ${i+1}</td>`;
    for (let j = 0; j < n; j++) {
      let claseCelda = "p-2 border border-slate-200 text-center font-mono font-medium text-xs";
      if (resaltarIndices && resaltarIndices[i] === j) 
        claseCelda += " bg-emerald-100 text-emerald-800 border-emerald-300 font-bold";
      else if (matriz[i][j] === 0) 
        claseCelda += " bg-purple-50 text-purple-700 font-semibold";
      else 
        claseCelda += " text-slate-600";

      filasHTML += `<td class="${claseCelda}">${matriz[i][j]}</td>`;
    }
    filasHTML += `</tr>`;
  }

  // DEVUELVE LA TARJETA CON EL TÍTULO Y LOS VALORES DE LA MATRIZ.
  return `
    <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 animate-fade-in">
      <div class="border-b border-slate-100 pb-2">
        <h4 class="font-bold text-slate-800 text-[11px] uppercase tracking-wider font-mono text-purple-700">${titulo}</h4>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full border-collapse border border-slate-200 text-xs">
          <thead><tr>${lineasCabecera}</tr></thead>
          <tbody>${filasHTML}</tbody>
        </table>
      </div>
    </div>
  `;
}
// =====================================================
// BLOQUE 4: CÓDIGO PRINCIPAL DEL ALGORITMO
// =====================================================
// VALIDA COSTOS, REDUCE FILAS Y COLUMNAS, EMPAREJA CEROS Y CALCULA EL COSTO ORIGINAL.
function ejecutarMetodoHungaro() {
  // LOCALIZA EL CONTENEDOR DE RESULTADOS Y SALE SI NO EXISTE.
  const pasosContainer = document.getElementById('secuencia-pasos-hungaro');
  if (!pasosContainer) return;
  // VALIDA LA DIMENSIÓN Y LA CANTIDAD DE CELDAS GENERADAS.
  const inputsCosto = Array.from(document.querySelectorAll('.input-costo-hungaro'));
  const inputDimension = document.getElementById('input-dimension');
  const dimensionTexto = inputDimension.value.trim();
  const n = Number(dimensionTexto);
  if (dimensionTexto === '' || !Number.isInteger(n) || n < 2 || n > 10 || inputsCosto.length !== n * n) {
    alert('Genera la matriz con una dimensión válida antes de calcular.');
    inputDimension.focus();
    return;
  }

  // RECHAZA COSTOS VACÍOS O NO NUMÉRICOS ANTES DE CREAR LA MATRIZ.
  const costoInvalido = inputsCosto.find(inp => inp.value.trim() === '' || !Number.isFinite(Number(inp.value)));
  if (costoInvalido) {
    alert('Completa todos los costos con valores numéricos válidos.');
    costoInvalido.focus();
    return;
  }

  // CONSTRUYE LA MATRIZ DE COSTOS ORIGINALES.
  let costosOriginales = Array(n).fill(0).map(() => Array(n).fill(0));
  
  // ASIGNA CADA COSTO SEGÚN SUS ÍNDICES DE FILA Y COLUMNA.
  inputsCosto.forEach(inp => {
    let r = parseInt(inp.dataset.row);
    let c = parseInt(inp.dataset.col);
    let val = parseInt(inp.value);
    costosOriginales[r][c] = val;
  });

  // REDUCE CADA FILA RESTANDO SU COSTO MÍNIMO.
  let matrizFilasReducidas = costosOriginales.map(row => {
    let minFila = Math.min(...row);
    return row.map(val => val - minFila);
  });

  // REDUCE CADA COLUMNA DE LA MATRIZ DE FILAS REDUCIDAS.
  let matrizColumnasReducidas = matrizFilasReducidas.map(row => [...row]);
  
  for (let j = 0; j < n; j++) {
    let minColumna = Infinity;
    
    // BUSCA EL MÍNIMO DE CADA COLUMNA Y LO RESTA A SUS ELEMENTOS.
    for (let i = 0; i < n; i++) {
      if (matrizColumnasReducidas[i][j] < minColumna) {
        minColumna = matrizColumnasReducidas[i][j];
      }
    }
    for (let i = 0; i < n; i++) {
      matrizColumnasReducidas[i][j] -= minColumna;
    }
  }

  // PREPARA LAS ASIGNACIONES Y EL CONTROL DE COLUMNAS OCUPADAS.
  let asignaciones = Array(n).fill(-1);
  let columnasOcupadas = Array(n).fill(false);

  // EMPAREJA CADA FILA CON UN CERO DISPONIBLE.
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (matrizColumnasReducidas[i][j] === 0 && !columnasOcupadas[j]) {
        asignaciones[i] = j;
        columnasOcupadas[j] = true;
        break;
      }
    }
  }

  // RENDERIZA LAS MATRICES DE CADA ETAPA SIN TEXTO EXPLICATIVO.
  const htmlPaso1 = renderizarMiniMatrizHTML(matrizFilasReducidas, "Paso 1: Reducción de Filas");
  const htmlPaso2 = renderizarMiniMatrizHTML(matrizColumnasReducidas, "Paso 2: Reducción de Columnas");
  const htmlPaso3 = renderizarMiniMatrizHTML(matrizColumnasReducidas, "Paso 3: Asignaciones", asignaciones);

  // RECHAZA LA SOLUCIÓN SI EL EMPAREJAMIENTO NO ASIGNÓ UNA TAREA A CADA OPERARIO.
  if (asignaciones.some(tarea => tarea < 0)) {
    alert('No se pudo completar la asignación de todas las tareas.');
    return;
  }

  // SUMA EL COSTO DE CADA ASIGNACIÓN CON LA MATRIZ ORIGINAL.
  let z = 0;
  let desgloseAsignacion = "";
  
  // RECORRE CADA ASIGNACIÓN Y LEE SU COSTO ORIGINAL.
  for (let i = 0; i < n; i++) {
    const jSeleccionada = asignaciones[i];
    let costoCeldaOriginal = costosOriginales[i][jSeleccionada];
    
    z += costoCeldaOriginal;
    
    desgloseAsignacion += `<p>• Operario ${i+1} ➔ Tarea ${jSeleccionada+1} <span class="text-emerald-700 font-bold">(Costo Original: $${costoCeldaOriginal})</span></p>`;
  }

  // MUESTRA LAS REDUCCIONES, ASIGNACIONES Y COSTO TOTAL.
  pasosContainer.innerHTML = `
    <div class="space-y-6">
      ${htmlPaso1}
      ${htmlPaso2}
      ${htmlPaso3}
      <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-600 space-y-1.5 animate-fade-in">
        <h5 class="font-bold text-slate-700 uppercase tracking-wider mb-1">Asignaciones</h5>
        ${desgloseAsignacion}
      </div>
      <div class="bg-gradient-to-br from-emerald-600 to-emerald-800 p-4 rounded-xl shadow-md text-white flex justify-between items-center animate-fade-in">
        <div>
          <span class="text-[9px] font-bold text-emerald-100 uppercase tracking-widest block">Costo total</span>
          <span class="text-2xl font-extrabold font-mono tracking-tight">Z = $${z}</span>
        </div>
        <svg class="w-8 h-8 text-emerald-200/40" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
      </div>
    </div>
  `;
}