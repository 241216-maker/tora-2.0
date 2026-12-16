// MÓDULO ÁRBOL DE EXPANSIÓN MÍNIMA: ALGORITMO DE PRIM
// =====================================================
// BLOQUE 1: REFERENCIAS DEL DOM Y ESTADO
// =====================================================
// INICIALIZA EL MÓDULO CUANDO EL DOM ESTÁ DISPONIBLE.
document.addEventListener('DOMContentLoaded', () => {
    // GUARDA LAS ARISTAS, LOS NODOS, LOS PASOS Y LA SIMULACIÓN DEL GRAFO.
    let listaEnlaces = [];
    let conjuntoNodos = new Set();
    
    let pasosAlgoritmo = [];
    let pasoActual = 0;
    let simulacionD3 = null; 

    const inputs = {
        origen: document.getElementById('edge-source'),
        destino: document.getElementById('edge-target'),
        peso: document.getElementById('edge-weight'),
        btnAñadir: document.getElementById('btn-add-edge'),
        btnCalcular: document.getElementById('btn-calculate-mst'),
        btnSiguiente: document.getElementById('btn-next-step'),
        btnAnterior: document.getElementById('btn-prev-step'),
        btnClear: document.getElementById('btn-clear-network'),
        controlsIter: document.getElementById('iteration-controls'),
        statusBox: document.getElementById('iteration-status'),
        liveList: document.getElementById('edges-live-list'),
        resultsPanel: document.getElementById('results-panel'),
        mstOutput: document.getElementById('mst-output'), 
        metricTotal: document.getElementById('metric-total-weight')
    };

    // ESCAPA TEXTO PARA INSERTARLO DE FORMA SEGURA EN HTML; RECIBE UN VALOR Y DEVUELVE UNA CADENA.
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[character]);
    }

    // DESCARTA RESULTADOS OBSOLETOS Y REINICIA LOS CONTROLES DEL ALGORITMO.
    function invalidarCalculo() {
        pasosAlgoritmo = [];
        pasoActual = 0;
        if (inputs.resultsPanel) inputs.resultsPanel.style.display = 'none';
        if (inputs.controlsIter) inputs.controlsIter.style.display = 'none';
        if (inputs.btnCalcular) {
            inputs.btnCalcular.style.display = 'block';
            inputs.btnCalcular.textContent = 'Iniciar Algoritmo';
        }
        if (inputs.mstOutput) inputs.mstOutput.innerHTML = '';
        if (inputs.metricTotal) inputs.metricTotal.textContent = '0';
        if (inputs.statusBox) inputs.statusBox.textContent = 'Red modificada. Inicia de nuevo el algoritmo.';
    }

    // =====================================================
    // BLOQUE 2: ENTRADA DE DATOS, VALIDACIONES Y LIMPIEZA
    // =====================================================
    // VALIDA Y AGREGA UNA ARISTA NO DIRIGIDA A PARTIR DE LOS CAMPOS DEL FORMULARIO.
    inputs.btnAñadir.addEventListener('click', () => {
        const u = inputs.origen.value.trim().toUpperCase();
        const v = inputs.destino.value.trim().toUpperCase();
        const peso = parseFloat(inputs.peso.value);
        
        // RECHAZA NODOS VACÍOS, IGUALES O PESOS VACÍOS, INVÁLIDOS Y NEGATIVOS.
        if (!u || !v || u === v) return alert('Nodos inválidos.');
        if (isNaN(peso) || peso < 0) return alert('Costo inválido.');
        
        if (listaEnlaces.some(e => (e.origen===u && e.destino===v) || (e.origen===v && e.destino===u))) {
            return alert('Ya existe una conexión entre estos nodos.');
        }

        listaEnlaces.push({ origen: u, destino: v, peso: peso, id: `e-${u}-${v}` });
        conjuntoNodos.add(u); 
        conjuntoNodos.add(v);
        invalidarCalculo();

        inputs.origen.value = ''; inputs.destino.value = ''; inputs.peso.value = '';
        inputs.origen.focus();
        
        actualizarLista();
        dibujarRedEstatica();
    });

    // BORRA LA RED COMPLETA Y LIMPIA SUS RESULTADOS SI EL USUARIO LO CONFIRMA.
    if(inputs.btnClear) {
        inputs.btnClear.addEventListener('click', () => {
            if(confirm("¿Estás seguro de que deseas borrar toda la red?")) {
                listaEnlaces = [];
                conjuntoNodos.clear();
                invalidarCalculo();
                actualizarLista();
                document.getElementById('network-svg-container').textContent = '';
                if(inputs.statusBox) inputs.statusBox.textContent = 'Red limpiada. Ingrese nuevos datos.';
            }
        });
    }

    // RENDERIZA LA LISTA DE ARISTAS Y SUS CONTROLES DE BORRADO; ACTUALIZA EL DOM.
    function actualizarLista() {
        if(!inputs.liveList) return;
        inputs.liveList.innerHTML = listaEnlaces.length === 0 ? '<p class="empty-notice">No hay conexiones en la red.</p>' : '';
        listaEnlaces.forEach((enlace, index) => {
            const div = document.createElement('div');
            div.className = 'edge-item-log';
            const label = document.createElement('span');
            label.textContent = `${enlace.origen} ➔ ${enlace.destino} (Costo: ${enlace.peso})`;
            div.appendChild(label);
            
            const btn = document.createElement('button');
            btn.className = 'btn-small-danger'; 
            btn.textContent = 'Borrar';
            btn.onclick = () => {
                listaEnlaces.splice(index, 1);
                conjuntoNodos.clear();
                listaEnlaces.forEach(e => { conjuntoNodos.add(e.origen); conjuntoNodos.add(e.destino); });
                invalidarCalculo();
                actualizarLista();
                dibujarRedEstatica();
            };
            div.appendChild(btn);
            inputs.liveList.appendChild(div);
        });
    }

    // =====================================================
    // BLOQUE 3: CÓDIGO PRINCIPAL DEL ALGORITMO
    // =====================================================
    // GENERA Y DEVUELVE LOS PASOS DE PRIM, EL COSTO Y LAS ARISTAS DEL ÁRBOL.
    function generarPasosPrim() {
        // ORDENA LOS NODOS Y EXIGE UNA RED CON AL MENOS UN NODO.
        let nodos = Array.from(conjuntoNodos).sort();
        if (nodos.length === 0) throw new Error("No hay nodos para calcular.");

        let pasos = [];
        // INICIALIZA C_K CON EL NODO RAÍZ Y C_K_COMPLEMENTO CON LOS NODOS RESTANTES.
        let Ck = new Set([nodos[0]]); 
        let Ck_bar = new Set(nodos.slice(1));
        let mstActual = [];
        let costoAcumulado = 0;

        // REGISTRA EL ESTADO INICIAL SIN ARISTAS SELECCIONADAS.
        pasos.push({
            iteracion: 0,
            conectados: new Set(Ck),
            aristasMST: [...mstActual],
            aristaEvaluada: null,
            mensaje: `Paso 0 | Nodo inicial: ${escapeHTML(nodos[0])}`
        });

        let iteracion = 1;

        // REPITE HASTA QUE TODOS LOS NODOS PERTENEZCAN AL ÁRBOL.
        while (Ck_bar.size > 0) {
            // PREPARA LA BÚSQUEDA DE LA ARISTA DE MENOR PESO ENTRE AMBOS CONJUNTOS.
            let aristaMinima = null;
            let pesoMinimo = Infinity;
            let nodoOrigenReal = null;
            let nodoDestinoReal = null;

            // EXAMINA LAS ARISTAS Y CONSERVA LA DE MENOR PESO QUE CRUZA EL CORTE.
            for (let e of listaEnlaces) {
                let uEnCk = Ck.has(e.origen), vEnCk = Ck.has(e.destino);
                let uEnBar = Ck_bar.has(e.origen), vEnBar = Ck_bar.has(e.destino);

                if ((uEnCk && vEnBar) || (vEnCk && uEnBar)) {
                    if (e.peso < pesoMinimo) {
                        pesoMinimo = e.peso;
                        aristaMinima = e;
                        nodoOrigenReal = uEnCk ? e.origen : e.destino;
                        nodoDestinoReal = uEnCk ? e.destino : e.origen;
                    }
                }
            }

            // TERMINA CON ERROR SI NO EXISTE UNA ARISTA QUE CONECTE LOS DOS CONJUNTOS.
            if (!aristaMinima) throw new Error("Red desconectada. Faltan enlaces para unir todos los nodos.");

            // AGREGA LA ARISTA MÍNIMA AL ÁRBOL Y ACTUALIZA EL COSTO ACUMULADO.
            mstActual.push(aristaMinima);
            costoAcumulado += pesoMinimo;
            
            // MUEVE EL NODO NUEVO AL CONJUNTO CONECTADO.
            Ck.add(nodoDestinoReal);
            Ck_bar.delete(nodoDestinoReal);

            // GUARDA EL ESTADO ACTUAL PARA LA NAVEGACIÓN PASO A PASO.
            pasos.push({
                iteracion: iteracion,
                conectados: new Set(Ck),
                aristasMST: [...mstActual],
                aristaEvaluada: aristaMinima,
                direccion: { de: nodoOrigenReal, a: nodoDestinoReal },
                mensaje: `Iteración ${iteracion} | ${escapeHTML(nodoOrigenReal)} → ${escapeHTML(nodoDestinoReal)} | Costo: ${pesoMinimo}`
            });
            iteracion++;
        }
        
        return { pasos, costoFinal: costoAcumulado, mstFinal: mstActual };
    }

    // =====================================================
    // BLOQUE 4: DIBUJO DE LA RED CON D3
    // =====================================================
    // DIBUJA NODOS Y ARISTAS; CALCULA POSICIONES MEDIANTE UNA SIMULACIÓN DE FUERZAS.
    function dibujarRedEstatica() {
        const contenedor = document.getElementById('network-svg-container');
        if(!contenedor) return;
        contenedor.innerHTML = '';
        if (conjuntoNodos.size === 0) return;

        const width = contenedor.clientWidth;
        const height = contenedor.clientHeight;
        const svg = d3.select('#network-svg-container').append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${width} ${height}`);

        svg.append("defs").selectAll("marker")
            .data(["normal", "active", "mst"])
            .enter().append("marker")
            .attr("id", d => `arrow-${d}`)
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 28)
            .attr("refY", 0)
            .attr("markerWidth", 6)
            .attr("markerHeight", 6)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", d => d === "active" ? "#bd5bf7" : (d === "mst" ? "#00f0ff" : "#4a485c"));

        // PREPARA LOS DATOS DEL GRAFO Y LOS MARCADORES DIRECCIONALES.
        const nodosData = Array.from(conjuntoNodos).map(id => ({ id }));
        const enlacesData = listaEnlaces.map(e => ({ source: e.origen, target: e.destino, peso: e.peso, id: e.id }));

        // --- AJUSTES FÍSICOS EXTREMOS PARA MAYOR SEPARACIÓN ---
        // EJECUTA LA SIMULACIÓN DE FUERZAS PARA SEPARAR Y UBICAR LOS NODOS.
        simulacionD3 = d3.forceSimulation(nodosData)
            .force("link", d3.forceLink(enlacesData).id(d => d.id).distance(300)) // AUMENTADO A 300PX
            .force("charge", d3.forceManyBody().strength(-4500)) // FUERZA DE REPULSIÓN MASIVA
            .force("center", d3.forceCenter(width / 2, height / 2))
            .force("x", d3.forceX(width / 2).strength(0.02)) // GRAVEDAD CENTRAL MUY DÉBIL
            .force("y", d3.forceY(height / 2).strength(0.02)) // GRAVEDAD CENTRAL MUY DÉBIL
            .stop(); 

        // AVANZA LA SIMULACIÓN UN NÚMERO FIJO DE TICKS ANTES DE DIBUJAR.
        for (let i = 0; i < 300; ++i) {
            simulacionD3.tick();
        }

        const padding = 40; 
        nodosData.forEach(d => {
            d.x = Math.max(padding, Math.min(width - padding, d.x));
            d.y = Math.max(padding, Math.min(height - padding, d.y));
        });

        // DIBUJA LAS ARISTAS, SUS COSTOS Y LOS NODOS EN LAS POSICIONES CALCULADAS.
        const lineas = svg.selectAll(".link").data(enlacesData).enter().append("line")
            .attr("class", "link")
            .attr("stroke", "#2b2a3b")
            .attr("stroke-width", 2)
            .attr("id", d => `line-${d.id}`)
            .attr("marker-end", "url(#arrow-normal)"); 

        const textosL = svg.selectAll(".link-text").data(enlacesData).enter().append("text")
            .attr("class", "link-text")
            .attr("id", d => `text-${d.id}`)
            .text(d => d.peso).attr("fill", "#6a6880").attr("font-size", "14px").attr("font-weight", "bold");

        const nodos = svg.selectAll(".node").data(nodosData).enter().append("g");

        nodos.append("circle").attr("r", 20).attr("id", d => `circle-${d.id}`)
            .attr("fill", "#12111c").attr("stroke", "#3f3d56").attr("stroke-width", 2);

        nodos.append("text").text(d => d.id).attr("text-anchor", "middle").attr("dy", 4)
            .attr("fill", "#ffffff").attr("font-weight", "bold");

        lineas.attr("x1", d => d.source.x).attr("y1", d => d.source.y)
              .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
        
        textosL.attr("x", d => (d.source.x + d.target.x) / 2)
               .attr("y", d => (d.source.y + d.target.y) / 2 - 8);
        
        nodos.attr("transform", d => `translate(${d.x},${d.y})`);
    }

    // =====================================================
    // BLOQUE 5: ESTILOS DEL PASO ACTUAL
    // =====================================================
    // ACTUALIZA EL ESTADO VISUAL DE NODOS, ARISTAS DEL ÁRBOL Y ARISTA EVALUADA.
    function aplicarEstilosPaso(paso) {
        // MUESTRA SOLO LOS DATOS CORTOS DEL PASO Y RESTAURA LOS ESTILOS BASE.
        if(inputs.statusBox) inputs.statusBox.innerHTML = paso.mensaje;

        d3.selectAll("circle").attr("stroke", "#3f3d56").style("filter", "none");
        d3.selectAll(".link")
            .attr("stroke", "#2b2a3b").attr("stroke-width", 1.5).attr("stroke-dasharray", "none")
            .attr("marker-end", "url(#arrow-normal)").style("filter", "none");
        d3.selectAll(".link-text").attr("fill", "#4a485c").attr("font-weight", "normal");

        // RESALTA LOS NODOS QUE YA FORMAN PARTE DEL CONJUNTO CONECTADO.
        paso.conectados.forEach(nodoId => {
            d3.selectAll("circle").filter(d => d && d.id === nodoId).attr("stroke", "#00f0ff").attr("stroke-width", 3)
              .style("filter", "drop-shadow(0px 0px 8px rgba(0,240,255,0.6))");
        });

        // RESALTA TODAS LAS ARISTAS INCORPORADAS AL ÁRBOL.
        paso.aristasMST.forEach(e => {
            d3.selectAll(".link").filter(d => d && d.id === e.id).attr("stroke", "#00f0ff").attr("stroke-width", 4)
              .attr("marker-end", "url(#arrow-mst)");
            d3.selectAll(".link-text").filter(d => d && d.id === e.id).attr("fill", "#00f0ff").attr("font-weight", "bold");
        });

        // DESTACA LA ARISTA QUE SE EVALUÓ EN LA ITERACIÓN ACTUAL.
        if (paso.aristaEvaluada) {
            let linea = d3.selectAll(".link").filter(d => d && d.id === paso.aristaEvaluada.id);
            linea.attr("stroke", "#bd5bf7").attr("stroke-width", 5)
                 .attr("stroke-dasharray", "6,4")
                 .attr("marker-end", "url(#arrow-active)")
                 .style("filter", "drop-shadow(0px 0px 8px rgba(189,91,247,0.8))");
                 
            let dataLinea = linea.datum();
            if(dataLinea.source.id !== paso.direccion.de) {
                linea.attr("marker-end", null).attr("marker-start", "url(#arrow-active)");
            }
        }
    }

    // =====================================================
    // BLOQUE 6: CONTROLES Y RESULTADO FINAL
    // =====================================================
    // INICIA PRIM, GUARDA LAS ITERACIONES Y PREPARA EL RESUMEN FINAL.
    if(inputs.btnCalcular) {
        inputs.btnCalcular.addEventListener('click', () => {
            try {
                // EJECUTA EL ALGORITMO Y GUARDA SU HISTORIAL Y COSTO FINAL.
                const resultado = generarPasosPrim();
                pasosAlgoritmo = resultado.pasos;
                pasoActual = 0;

                inputs.btnCalcular.style.display = 'none';
                
                if(inputs.controlsIter) inputs.controlsIter.style.display = 'block';
                if(inputs.resultsPanel) inputs.resultsPanel.style.display = 'none';

                if(inputs.btnAnterior) inputs.btnAnterior.disabled = true;
                if(inputs.btnSiguiente) inputs.btnSiguiente.textContent = 'Siguiente ➔';

                if(inputs.mstOutput) {
                    inputs.mstOutput.innerHTML = resultado.mstFinal.map(e => 
                        `<span>Nodo <strong>${escapeHTML(e.origen)}</strong> ➔ Nodo <strong>${escapeHTML(e.destino)}</strong> (Costo: ${e.peso})</span><br>`
                    ).join('');
                }
                
                if(inputs.metricTotal) {
                    inputs.metricTotal.textContent = resultado.costoFinal;
                }

                // PRESENTA EL PRIMER PASO Y LAS ARISTAS FINALES DEL ÁRBOL.
                aplicarEstilosPaso(pasosAlgoritmo[pasoActual]);
            } catch (err) {
                alert(err instanceof Error ? err.message : 'No se pudo calcular el árbol de mínima expansión.');
            }
        });
    }

    // AVANZA ENTRE ITERACIONES Y MUESTRA EL RESULTADO CUANDO TERMINAN.
    if(inputs.btnSiguiente) {
        inputs.btnSiguiente.addEventListener('click', () => {
            pasoActual++;
            if (pasoActual < pasosAlgoritmo.length) {
                aplicarEstilosPaso(pasosAlgoritmo[pasoActual]);
                if(inputs.btnAnterior) inputs.btnAnterior.disabled = false;
                
                if (pasoActual === pasosAlgoritmo.length - 1) {
                    inputs.btnSiguiente.textContent = "Ver Resultado Final";
                }
            } else {
                if(inputs.controlsIter) inputs.controlsIter.style.display = 'none';
                if(inputs.btnCalcular) {
                    inputs.btnCalcular.style.display = 'block';
                    inputs.btnCalcular.textContent = 'Reiniciar Algoritmo';
                }
                if(inputs.resultsPanel) {
                    inputs.resultsPanel.style.display = 'block';
                    inputs.resultsPanel.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    }

    // RETROCEDE ENTRE ITERACIONES SIN PASAR DEL ESTADO INICIAL.
    if(inputs.btnAnterior) {
        inputs.btnAnterior.addEventListener('click', () => {
            if (pasoActual > 0) {
                pasoActual--;
                aplicarEstilosPaso(pasosAlgoritmo[pasoActual]);
                
                if(inputs.btnSiguiente) inputs.btnSiguiente.textContent = "Siguiente ➔";
                
                if (pasoActual === 0 && inputs.btnAnterior) {
                    inputs.btnAnterior.disabled = true;
                }
            }
        });
    }
});