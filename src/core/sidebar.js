// src/core/sidebar.js

// ESPERAMOS A QUE TODO EL HTML ESTÉ CARGADO EN MEMORIA.
document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById('sidebar-container');
    
    // SI EL CONTENEDOR NO EXISTE EN ESTA PÁGINA, SALIMOS SIN MODIFICAR EL DOM.
    if (!container) return;

    // RESUELVE LOS ENLACES SEGÚN SI EL SIDEBAR SE CARGA DESDE UNA PÁGINA DE ALGORITMO.
    const isAlgorithmPage = window.location.pathname.includes('/algorithm_html/');
    const rootPath = isAlgorithmPage ? '../../' : './';
    const modulesPath = isAlgorithmPage ? './' : './src/algorithm_html/';

    // GUARDA EL MARCADO DEL MENÚ LATERAL.
    const sidebarHTML = `
        <aside class="sidebar" id="app-sidebar">
            <div class="sidebar-header">
                <div class="logo-container">
                    <i class="ph-fill ph-chart-polar logo-icon"></i>
                    <h2 class="logo-text">TORA<span class="logo-highlight">Advanced</span></h2>
                </div>
            </div>
            
            <nav class="sidebar-nav">
                <span class="nav-label">Navegación General</span>
                <a href="${rootPath}index.html" class="nav-item">
                    <i class="ph ph-squares-four nav-icon"></i>
                    Dashboard Principal
                </a>

                <span class="nav-label">Módulos de Algoritmos</span>
                
                <div class="nav-group">
                    <span class="nav-item-static">
                        <i class="ph ph-graph nav-icon"></i> Optimización de Redes
                    </span>
                    <div class="sub-nav">
                        <a href="${modulesPath}dijkstra.html" class="sub-nav-item">Algoritmo de Dijkstra</a>
                        <a href="${modulesPath}Minima_Expancion.html" class="sub-nav-item">Árbol de Expansión Mínima</a>
                        <a href="${modulesPath}FlujoMaximo.html" class="sub-nav-item">Flujo Máximo</a>
                        <a href="${modulesPath}CPM.html" class="sub-nav-item">CPM</a>
                    </div>
                </div>

                <div class="nav-group">
                    <span class="nav-item-static">
                        <i class="ph ph-line-segments nav-icon"></i> Programación Lineal
                    </span>
                    <div class="sub-nav">
                        <a href="${modulesPath}simplex.html" class="sub-nav-item">Método Simplex</a>
                        <a href="${modulesPath}metodogranM.html" class="sub-nav-item">Método de la Gran M</a>
                        <a href="${modulesPath}dosfases.html" class="sub-nav-item">Método de Dos Fases</a>
                        <a href="${modulesPath}metodografico.html" class="sub-nav-item">Método Gráfico</a>
                    </div>
                </div>

                <div class="nav-group">
                    <span class="nav-item-static">
                        <i class="ph ph-truck nav-icon"></i> Transporte y Asignación
                    </span>
                    <div class="sub-nav">
                        <a href="${modulesPath}transporte.html" class="sub-nav-item">Transporte</a>
                        <a href="${modulesPath}hungaro.html" class="sub-nav-item">Método Húngaro</a>
                        <a href="${modulesPath}MAV.html" class="sub-nav-item">Aproximación de Vogel</a>
                        <a href="${modulesPath}CostoMinimo.html" class="sub-nav-item">Costo Mínimo</a>
                    </div>
                </div>
            </nav>
        </aside>
    `;

    // INYECTA EL MENÚ EN EL CONTENEDOR DISPONIBLE.
    container.innerHTML = sidebarHTML;
});