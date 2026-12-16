// MÓDULO CPM: MÉTODO DE LA RUTA CRÍTICA PARA PLANIFICACIÓN DE PROYECTOS
// =====================================================
// BLOQUE 1: DOM Y ESTADO
// =====================================================
// ESPERA A QUE EL DOM ESTÉ DISPONIBLE PARA INICIALIZAR EL MÓDULO.
document.addEventListener('DOMContentLoaded', () => {
    // CONSERVA LAS ACTIVIDADES INGRESADAS POR EL USUARIO.
    let listaActividades = [];

    // CAPTURA LOS CAMPOS, BOTONES Y CONTENEDORES DE RESULTADOS.
    const inputs = {
        id: document.getElementById('activity-id'),
        duration: document.getElementById('activity-duration'),
        predecessors: document.getElementById('activity-predecessors'),
        btnAñadir: document.getElementById('btn-add-activity'),
        btnCalcular: document.getElementById('btn-calculate-cpm'),
        liveList: document.getElementById('activities-live-list'),
        resultsPanel: document.getElementById('results-panel'),
        criticalOutput: document.getElementById('critical-path-output'),
        metricDuration: document.getElementById('metric-total-duration'),
        metricSlack: document.getElementById('metric-total-slack')
    };

    // OCULTA RESULTADOS Y LIMPIA EL GRAFO CUANDO SE MODIFICA EL MODELO.
    function invalidarResultados() {
        inputs.resultsPanel.style.display = 'none';
        document.getElementById('network-svg-container').innerHTML = '';
    }

    // =====================================================
    // BLOQUE 2: ENTRADA DE ACTIVIDADES Y VALIDACIONES
    // =====================================================
    // VALIDA Y AGREGA UNA ACTIVIDAD; LEE SUS PREDECESORES Y LIMPIA LOS CAMPOS.
    inputs.btnAñadir.addEventListener('click', () => {
        const id = inputs.id.value.trim().toUpperCase();
        const duracion = Number(inputs.duration.value);
        
        // RECHAZA IDENTIFICADORES VACÍOS, DURACIONES VACÍAS O INVÁLIDAS Y DUPLICADOS.
        if (!id) return alert('Error: Ingrese un identificador válido.');
        if (inputs.duration.value.trim() === '' || !Number.isFinite(duracion) || duracion < 0) return alert('Error: La duración debe ser un número mayor o igual a 0.');
        if (listaActividades.some(a => a.id === id)) return alert('Error: Esta actividad ya existe.');

        // CONVIERTE LA LISTA DE PREDECESORES SEPARADOS POR COMAS EN IDENTIFICADORES.
        const rawPred = inputs.predecessors.value.trim();
        const predecesores = rawPred ? rawPred.split(',').map(p => p.trim().toUpperCase()).filter(p => p !== '') : [];

        // AGREGA LA ACTIVIDAD Y INVALIDA LOS RESULTADOS ANTERIORES.
        listaActividades.push({ id, duracion, predecesores });
        invalidarResultados();

        // VACÍA LOS CAMPOS PARA PERMITIR EL INGRESO DE OTRA ACTIVIDAD.
        inputs.id.value = ''; inputs.duration.value = ''; inputs.predecessors.value = '';
        inputs.id.focus();
        actualizarListaLateral();
    });

    // RENDERIZA ACTIVIDADES Y ACCIONES DE BORRADO; ACTUALIZA LA LISTA LATERAL.
    function actualizarListaLateral() {
        // MUESTRA EL ESTADO VACÍO CUANDO TODAVÍA NO HAY ACTIVIDADES.
        if (listaActividades.length === 0) {
            inputs.liveList.innerHTML = `<p class="empty-notice">No hay actividades.</p>`;
            return;
        }
        inputs.liveList.innerHTML = '';
        listaActividades.forEach(act => {
            const cadenaPred = act.predecesores.length > 0 ? act.predecesores.join(', ') : 'Ninguno';
            const item = document.createElement('div');
            item.className = 'activity-item activity-item-log';

            const textSpan = document.createElement('span');
            textSpan.textContent = `• [${act.id}] | Duración: ${act.duracion} | Pred: [${cadenaPred}]`;
            item.appendChild(textSpan);

            // ELIMINA LA ACTIVIDAD SELECCIONADA Y DESCARTA RESULTADOS OBSOLETOS.
            const delBtn = document.createElement('button');
            delBtn.className = 'btn btn-small btn-red btn-delete';
            delBtn.textContent = 'borrar';
            delBtn.style.marginLeft = '10px';
            delBtn.addEventListener('click', () => {
                listaActividades = listaActividades.filter(a => a.id !== act.id);
                invalidarResultados();
                actualizarListaLateral();
            });

            item.appendChild(delBtn);
            inputs.liveList.appendChild(item);
        });
    }

    // =====================================================
    // BLOQUE 3: CÓDIGO PRINCIPAL DEL ALGORITMO
    // =====================================================
    // CALCULA TIEMPOS Y HOLGURAS; RECIBE ACTIVIDADES Y DEVUELVE NODOS, DURACIÓN Y RUTA CRÍTICA.
    function procesarCalculoCPM(actividades) {
        // CREA NODOS CON CAMPOS DE TIEMPO INICIALIZADOS Y MAPAS DE DEPENDENCIAS.
        const nodos = actividades.map(a => ({ ...a, es: 0, ef: 0, ls: 0, lf: 0, holgura: 0, critical: false }));
        const nodoPorId = new Map(nodos.map(nodo => [nodo.id, nodo]));
        const sucesores = new Map(nodos.map(nodo => [nodo.id, []]));
        const predecesoresPorNodo = new Map();
        const dependencias = new Map();

        // NORMALIZA PREDECESORES Y RECHAZA REFERENCIAS A ACTIVIDADES INEXISTENTES.
        nodos.forEach(act => {
            const predecesores = [...new Set(act.predecesores)];
            const desconocidos = predecesores.filter(id => !nodoPorId.has(id));
            if (desconocidos.length > 0) {
                throw new Error(`La actividad ${act.id} tiene predecesores inexistentes: ${desconocidos.join(', ')}.`);
            }
            predecesoresPorNodo.set(act.id, predecesores);
            dependencias.set(act.id, predecesores.length);
            predecesores.forEach(id => sucesores.get(id).push(act));
        });

        // INICIA EL ORDENAMIENTO TOPOLÓGICO CON LAS ACTIVIDADES SIN PREDECESORES.
        const pendientes = nodos.filter(nodo => dependencias.get(nodo.id) === 0);
        const ordenTopologico = [];
        // REALIZA EL ORDENAMIENTO Y LA PASADA HACIA ADELANTE PARA CALCULAR ES Y EF.
        for (let siguiente = 0; siguiente < pendientes.length; siguiente++) {
            const act = pendientes[siguiente];
            const predecesores = predecesoresPorNodo.get(act.id);
            act.es = Math.max(0, ...predecesores.map(id => nodoPorId.get(id).ef));
            act.ef = act.es + act.duracion;
            ordenTopologico.push(act);

            sucesores.get(act.id).forEach(sucesor => {
                dependencias.set(sucesor.id, dependencias.get(sucesor.id) - 1);
                if (dependencias.get(sucesor.id) === 0) pendientes.push(sucesor);
            });
        }

        // DETECTA CICLOS CUANDO EL ORDEN NO INCLUYE TODAS LAS ACTIVIDADES.
        if (ordenTopologico.length !== nodos.length) {
            throw new Error('Las dependencias contienen un ciclo. Revisa los predecesores.');
        }

        // OBTIENE LA DURACIÓN TOTAL Y REALIZA LA PASADA HACIA ATRÁS PARA LS Y LF.
        const tiempoTotal = Math.max(0, ...nodos.map(act => act.ef));
        [...ordenTopologico].reverse().forEach(act => {
            const siguientes = sucesores.get(act.id);
            act.lf = siguientes.length > 0
                ? Math.min(...siguientes.map(sucesor => sucesor.ls))
                : tiempoTotal;
            act.ls = act.lf - act.duracion;
        });

        // CALCULA HOLGURAS Y MARCA COMO CRÍTICAS LAS ACTIVIDADES SIN HOLGURA.
        let holguraAcumulada = 0;
        nodos.forEach(act => {
            act.holgura = act.ls - act.es;
            if (Math.abs(act.holgura) < 0.0001) {
                act.holgura = 0;
                act.critical = true;
            }
            holguraAcumulada += act.holgura;
        });

        // LOCALIZA EL FINAL CRÍTICO Y RECONSTRUYE LA RUTA CRÍTICA HACIA ATRÁS.
        const ultimoNodoCritico = nodos.find(act =>
            act.critical &&
            Math.abs(act.ef - tiempoTotal) < 0.0001 &&
            sucesores.get(act.id).every(sucesor => !sucesor.critical)
        );
        const rutaCritica = [];
        let actActual = ultimoNodoCritico;
        while (actActual) {
            rutaCritica.unshift(actActual.id);
            const inicioActual = actActual.es;
            actActual = predecesoresPorNodo.get(actActual.id)
                .map(id => nodoPorId.get(id))
                .find(predecesor => predecesor.critical && Math.abs(predecesor.ef - inicioActual) < 0.0001);
        }

        return { nodos, tiempoTotal, holguraAcumulada, rutaCritica };
    }

    // =====================================================
    // BLOQUE 4: DIBUJO D3
    // =====================================================
    // DIBUJA NODOS Y DEPENDENCIAS; RECIBE LOS NODOS CPM Y ACTUALIZA EL SVG.
    function dibujarGrafoCPM(nodosCpm) {
        const contenedor = document.getElementById('network-svg-container');
        contenedor.innerHTML = ''; 
        
        // HABILITA EL DESPLAZAMIENTO HORIZONTAL PARA REDES QUE SUPERAN EL CONTENEDOR.
        contenedor.parentElement.style.overflowX = 'auto';
        contenedor.parentElement.style.overflowY = 'hidden';

        if (typeof d3 === 'undefined') {
            contenedor.innerHTML = '<p style="color:red;">Error al cargar D3.js</p>';
            return;
        }

        const widthOriginal = contenedor.clientWidth || 800;
        const height = 500;

        // AGRUPA ACTIVIDADES POR TIEMPO DE INICIO PARA UBICARLAS EN NIVELES.
        const tiemposUnicos = [...new Set(nodosCpm.map(n => n.es))].sort((a, b) => a - b);
        const pasosTotales = tiemposUnicos.length;
        
        // CALCULA EL ANCHO DEL SVG SEGÚN EL NÚMERO DE NIVELES.
        const espaciadoHorizontal = 180; 
        const anchoNecesario = 160 + (pasosTotales - 1) * espaciadoHorizontal;
        
        // AJUSTA EL ANCHO PARA EVITAR SUPERPOSICIONES ENTRE NIVELES.
        const widthFinal = Math.max(widthOriginal, anchoNecesario);

        const svg = d3.select('#network-svg-container').append('svg')
            .attr('width', widthFinal).attr('height', height);

        // ASIGNA COORDENADAS HORIZONTALES POR NIVEL Y VERTICALES POR ACTIVIDAD.
        const conteoPorTiempo = {};
        const datasetNodos = nodosCpm.map(n => {
            conteoPorTiempo[n.es] = (conteoPorTiempo[n.es] || 0) + 1;
            return { ...n, indexEnLvl: conteoPorTiempo[n.es] };
        });

        datasetNodos.forEach(n => {
            const pasoActual = tiemposUnicos.indexOf(n.es);
            // CALCULA LA POSICIÓN X A PARTIR DEL NIVEL CPM.
            n.x = pasosTotales <= 1 ? widthFinal / 2 : 80 + (pasoActual * espaciadoHorizontal);
            
            // SEPARA EN VERTICAL LAS ACTIVIDADES DEL MISMO NIVEL.
            const totalEnTiempo = conteoPorTiempo[n.es];
            const espaciadoVertical = 120; 
            n.y = (height / 2) + (n.indexEnLvl - (totalEnTiempo + 1) / 2) * espaciadoVertical;
        });

        // CREA UN ENLACE POR CADA RELACIÓN DE PRECEDENCIA Y MARCA LA RUTA CRÍTICA.
        let datasetEnlaces = [];
        datasetNodos.forEach(u => {
            datasetNodos.forEach(v => {
                if (v.predecesores.includes(u.id)) {
                    datasetEnlaces.push({ source: u, target: v, isCritical: u.critical && v.critical });
                }
            });
        });

        // DEFINE MARCADORES DE FLECHA CON TAMAÑO FIJO PARA ENLACES NORMALES Y CRÍTICOS.
        svg.append('defs').append('marker').attr('id', 'arrow-normal')
            .attr('markerUnits', 'userSpaceOnUse')
            .attr('viewBox', '0 -5 10 10').attr('refX', 32).attr('refY', 0)
            .attr('markerWidth', 12).attr('markerHeight', 12).attr('orient', 'auto')
            .append('path').attr('d', 'M0,-4L10,0L0,4').attr('fill', '#bd5bf7');

        svg.append('defs').append('marker').attr('id', 'arrow-critical')
            .attr('markerUnits', 'userSpaceOnUse')
            .attr('viewBox', '0 -5 10 10').attr('refX', 32).attr('refY', 0)
            .attr('markerWidth', 15).attr('markerHeight', 15).attr('orient', 'auto')
            .append('path').attr('d', 'M0,-4L10,0L0,4').attr('fill', '#00f0ff');

        // DIBUJA LAS DEPENDENCIAS Y RESALTA LAS QUE UNEN ACTIVIDADES CRÍTICAS.
        svg.selectAll('.link').data(datasetEnlaces).enter().append('line')
            .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
            .attr('x2', d => d.target.x).attr('y2', d => d.target.y)
            .attr('stroke', d => d.isCritical ? '#00f0ff' : '#bd5bf7')
            .attr('stroke-width', d => d.isCritical ? 4.5 : 2.5) 
            .attr('marker-end', d => d.isCritical ? 'url(#arrow-critical)' : 'url(#arrow-normal)')
            .style('filter', d => d.isCritical ? 'drop-shadow(0px 0px 6px rgba(0,240,255,0.7))' : 'drop-shadow(0px 0px 4px rgba(189,91,247,0.5))');

        // DIBUJA LOS NODOS CON SUS ESTADOS Y MÉTRICAS CPM.
        const gruposNodos = svg.selectAll('.node').data(datasetNodos).enter().append('g')
            .attr('transform', d => `translate(${d.x},${d.y})`);

        gruposNodos.append('circle').attr('r', 22).attr('fill', '#12111c')
            .attr('stroke', d => d.critical ? '#00f0ff' : '#bd5bf7').attr('stroke-width', d => d.critical ? 3 : 2)
            .style('filter', d => d.critical ? 'drop-shadow(0px 0px 8px rgba(0,240,255,0.5))' : 'drop-shadow(0px 0px 5px rgba(189,91,247,0.4))');

        // PRESENTA IDENTIFICADOR, DURACIÓN, TIEMPOS Y HOLGURA DE CADA ACTIVIDAD.
        gruposNodos.append('text').attr('text-anchor', 'middle').attr('dy', -3)
            .attr('fill', '#ffffff').attr('font-weight', '700').attr('font-size', '11px').text(d => d.id);
        
        gruposNodos.append('text').attr('text-anchor', 'middle').attr('dy', 9)
            .attr('fill', d => d.critical ? '#00f0ff' : '#8b8a9f').attr('font-size', '9px').text(d => `${d.duracion}d`);

        gruposNodos.append('text').attr('x', -26).attr('y', -14).attr('text-anchor', 'end').attr('fill', '#8b8a9f').attr('font-size', '9px').text(d => `ES:${d.es}`);
        gruposNodos.append('text').attr('x', 26).attr('y', -14).attr('text-anchor', 'start').attr('fill', '#8b8a9f').attr('font-size', '9px').text(d => `EF:${d.ef}`);
        gruposNodos.append('text').attr('x', -26).attr('y', 16).attr('text-anchor', 'end').attr('fill', '#bc66ff').attr('font-size', '9px').text(d => `LS:${d.ls}`);
        gruposNodos.append('text').attr('x', 26).attr('y', 16).attr('text-anchor', 'start').attr('fill', '#bc66ff').attr('font-size', '9px').text(d => `LF:${d.lf}`);
        gruposNodos.append('text').attr('text-anchor', 'middle').attr('y', -26).attr('fill', d => d.critical ? '#00f0ff' : '#e0a8ff').attr('font-size', '9px').attr('font-weight', '600').text(d => `H:${d.holgura}`);
    }

    // =====================================================
    // BLOQUE 5: EVENTO DE CÁLCULO Y RESULTADOS
    // =====================================================
    // EJECUTA CPM, MUESTRA LA RUTA CRÍTICA, MÉTRICAS Y GRAFO.
    inputs.btnCalcular.addEventListener('click', () => {
        // RECHAZA EL CÁLCULO SI NO HAY ACTIVIDADES REGISTRADAS.
        if (listaActividades.length === 0) return alert('Error: No hay actividades registradas.');
        
        try {
            // CALCULA EL MODELO, ACTUALIZA LOS RESULTADOS Y DIBUJA LA RED.
            const { nodos, tiempoTotal, holguraAcumulada, rutaCritica } = procesarCalculoCPM(listaActividades);
            const secuenciaCritica = rutaCritica.join(' ➔ ');

            const rutaOutput = document.createElement('p');
            rutaOutput.style.cssText = 'color: #00f0ff; font-weight: 700; margin: 0; font-size:1.15rem;';
            rutaOutput.textContent = secuenciaCritica || 'Ninguna';
            inputs.criticalOutput.replaceChildren(rutaOutput);
            inputs.metricDuration.textContent = `${tiempoTotal} días`;
            inputs.metricSlack.textContent = `${holguraAcumulada} días`;

            dibujarGrafoCPM(nodos);
            
            inputs.resultsPanel.style.display = 'block';
            inputs.resultsPanel.scrollIntoView({ behavior: 'smooth' });
        } catch (error) {
            alert(error.message);
        }
    });
});