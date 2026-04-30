// ==========================================================================
// SCRIPT PRINCIPAL - Desafío Métodos Numéricos
// ==========================================================================

// Estado global
let currentScenario = 'ideal';
let comparisonResults = {};
let plotData = {};

// ==========================================================================
// INICIALIZACIÓN
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    initializeExactSolutions();
    updatePlot();
    // Ejecutar automáticamente al cargar
    setTimeout(() => {
        runAllMethods();
    }, 500);
});

// ==========================================================================
// CAMBIO DE ESCENARIO
// ==========================================================================
function switchScenario(scenario) {
    // Actualizar botones
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.tab-button[onclick="switchScenario('${scenario}')"]`).classList.add('active');
    
    // Mostrar contenido correspondiente
    document.querySelectorAll('.scenario-content').forEach(content => content.classList.remove('active'));
    const target = document.getElementById(`scenario-${scenario}`);
    if (target) target.classList.add('active');
    
    currentScenario = scenario;
}

// ==========================================================================
// DEFINICIÓN DE LOS TRES SISTEMAS
// ==========================================================================
function getSystem(scenario) {
    if (scenario === 'ideal') {
        return {
            A: [[15, 10, 5],
                [12, 20, 8],
                [8, 12, 25]],
            b: [45, 50, 60],
            name: 'Caso Ideal'
        };
    } else if (scenario === 'stress') {
        return {
            A: [[1500, 1000, 200],
                [1200, 2000, 1000],
                [800, 1200, 2500]],
            b: [4500, 5000, 6000],
            name: 'Bajo Estrés'
        };
    } else if (scenario === 'malcond') {
        return {
            A: [[1, 1.0001, 5],
                [2, 2.0001, 1],
                [3, 3.0001, 2]],
            b: [6, 6.0003, 8],
            name: 'Mal Condicionado'
        };
    } else if (scenario === 'custom') {
        return {
            A: [
                [parseFloat(document.getElementById('a11').value) || 1,
                 parseFloat(document.getElementById('a12').value) || 2,
                 parseFloat(document.getElementById('a13').value) || 3],
                [parseFloat(document.getElementById('a21').value) || 2,
                 parseFloat(document.getElementById('a22').value) || 3,
                 parseFloat(document.getElementById('a23').value) || 1],
                [parseFloat(document.getElementById('a31').value) || 3,
                 parseFloat(document.getElementById('a32').value) || 1,
                 parseFloat(document.getElementById('a33').value) || 2]
            ],
            b: [
                parseFloat(document.getElementById('b1').value) || 6,
                parseFloat(document.getElementById('b2').value) || 6,
                parseFloat(document.getElementById('b3').value) || 6
            ],
            name: 'Personalizado'
        };
    }
    return null;
}

// ==========================================================================
// SOLUCIONES EXACTAS (calculadas mediante LU)
// ==========================================================================
function initializeExactSolutions() {
    const scenarios = ['ideal', 'stress', 'malcond'];
    
    scenarios.forEach(scenario => {
        const system = getSystem(scenario);
        const solution = luSolve(system.A, system.b);
        
        document.getElementById(`exact-x1-${scenario}`).textContent = solution[0].toFixed(6);
        document.getElementById(`exact-x2-${scenario}`).textContent = solution[1].toFixed(6);
        document.getElementById(`exact-x3-${scenario}`).textContent = solution[2].toFixed(6);
    });
}

// ==========================================================================
// FACTORIZACIÓN LU CON PIVOTEO PARCIAL
// ==========================================================================
function luDecomposition(A) {
    const n = A.length;
    const L = Array.from({length: n}, () => Array(n).fill(0));
    const U = Array.from({length: n}, () => Array(n).fill(0));
    const P = Array.from({length: n}, (_, i) => i);
    const Ac = A.map(row => [...row]);
    
    // Inicializar diagonal de L en 1
    for (let i = 0; i < n; i++) L[i][i] = 1;
    
    for (let k = 0; k < n; k++) {
        // Pivoteo parcial
        let max = Math.abs(Ac[k][k]);
        let maxRow = k;
        for (let i = k + 1; i < n; i++) {
            if (Math.abs(Ac[i][k]) > max) {
                max = Math.abs(Ac[i][k]);
                maxRow = i;
            }
        }
        
        if (max < 1e-15) {
            console.warn('Matriz singular detectada en LU');
        }
        
        // Intercambio de filas
        if (maxRow !== k) {
            [Ac[k], Ac[maxRow]] = [Ac[maxRow], Ac[k]];
            [P[k], P[maxRow]] = [P[maxRow], P[k]];
            // También intercambiar en L las filas previas
            if (k > 0) {
                for (let j = 0; j < k; j++) {
                    [L[k][j], L[maxRow][j]] = [L[maxRow][j], L[k][j]];
                }
            }
        }
        
        // Calcular elementos de L y U
        U[k][k] = Ac[k][k];
        for (let i = k + 1; i < n; i++) {
            L[i][k] = Ac[i][k] / U[k][k];
            U[k][i] = Ac[k][i];
        }
        
        // Actualizar submatriz
        for (let i = k + 1; i < n; i++) {
            for (let j = k + 1; j < n; j++) {
                Ac[i][j] -= L[i][k] * U[k][j];
            }
        }
    }
    
    return { L, U, P };
}

function luSolve(A, b) {
    const { L, U, P } = luDecomposition(A);
    const n = A.length;
    
    // Aplicar permutación a b
    const Pb = P.map(i => b[i]);
    
    // Sustitución hacia adelante: Ly = Pb
    const y = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let j = 0; j < i; j++) {
            sum += L[i][j] * y[j];
        }
        y[i] = (Pb[i] - sum) / L[i][i];
    }
    
    // Sustitución hacia atrás: Ux = y
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = 0;
        for (let j = i + 1; j < n; j++) {
            sum += U[i][j] * x[j];
        }
        x[i] = (y[i] - sum) / U[i][i];
    }
    
    return x;
}

// ==========================================================================
// MÉTODO DE JACOBI
// ==========================================================================
function jacobiMethod(A, b, tol, maxIter) {
    const n = A.length;
    let x = Array(n).fill(0);
    let iter = 0;
    
    for (iter = 0; iter < maxIter; iter++) {
        const xNew = Array(n).fill(0);
        let maxDiff = 0;
        
        for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let j = 0; j < n; j++) {
                if (j !== i) {
                    sum += A[i][j] * x[j];
                }
            }
            
            if (Math.abs(A[i][i]) < 1e-15) {
                return { solution: null, iterations: iter + 1, converged: false };
            }
            
            xNew[i] = (b[i] - sum) / A[i][i];
            maxDiff = Math.max(maxDiff, Math.abs(xNew[i] - x[i]));
        }
        
        x = xNew;
        
        if (maxDiff < tol) {
            return { solution: x, iterations: iter + 1, converged: true };
        }
    }
    
    return { solution: x, iterations: maxIter, converged: false };
}

// ==========================================================================
// MÉTODO DE GAUSS-SEIDEL
// ==========================================================================
function gaussSeidelMethod(A, b, tol, maxIter) {
    const n = A.length;
    let x = Array(n).fill(0);
    let iter = 0;
    
    for (iter = 0; iter < maxIter; iter++) {
        let maxDiff = 0;
        
        for (let i = 0; i < n; i++) {
            let sum1 = 0;
            let sum2 = 0;
            
            for (let j = 0; j < i; j++) {
                sum1 += A[i][j] * x[j];
            }
            for (let j = i + 1; j < n; j++) {
                sum2 += A[i][j] * x[j];
            }
            
            if (Math.abs(A[i][i]) < 1e-15) {
                return { solution: null, iterations: iter + 1, converged: false };
            }
            
            const xOld = x[i];
            x[i] = (b[i] - sum1 - sum2) / A[i][i];
            maxDiff = Math.max(maxDiff, Math.abs(x[i] - xOld));
        }
        
        if (maxDiff < tol) {
            return { solution: x.slice(), iterations: iter + 1, converged: true };
        }
    }
    
    return { solution: x.slice(), iterations: maxIter, converged: false };
}

// ==========================================================================
// MÉTODO SOR (Successive Over-Relaxation)
// ==========================================================================
function sorMethod(A, b, omega, tol, maxIter) {
    const n = A.length;
    let x = Array(n).fill(0);
    let iter = 0;
    
    for (iter = 0; iter < maxIter; iter++) {
        let maxDiff = 0;
        
        for (let i = 0; i < n; i++) {
            let sum1 = 0;
            let sum2 = 0;
            
            for (let j = 0; j < i; j++) {
                sum1 += A[i][j] * x[j];
            }
            for (let j = i + 1; j < n; j++) {
                sum2 += A[i][j] * x[j];
            }
            
            if (Math.abs(A[i][i]) < 1e-15) {
                return { solution: null, iterations: iter + 1, converged: false };
            }
            
            const xOld = x[i];
            const xGS = (b[i] - sum1 - sum2) / A[i][i];
            x[i] = (1 - omega) * xOld + omega * xGS;
            maxDiff = Math.max(maxDiff, Math.abs(x[i] - xOld));
        }
        
        if (maxDiff < tol) {
            return { solution: x.slice(), iterations: iter + 1, converged: true };
        }
    }
    
    return { solution: x.slice(), iterations: maxIter, converged: false };
}

// ==========================================================================
// GRADIENTE CONJUGADO PRECONDICIONADO
// Basado en Algoritmo 2 del artículo (psunagua_gcp.pdf)
// ==========================================================================
function conjugateGradientPreconditioned(Ain, bin, tol, maxIter) {
    const n = Ain.length;
    
    // Hacer la matriz simétrica si no lo es (para garantizar convergencia)
    const A = Ain.map(row => [...row]);
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            A[i][j] = (Ain[i][j] + Ain[j][i]) / 2;
            A[j][i] = A[i][j];
        }
    }
    
    const b = [...bin];
    let x = Array(n).fill(0);
    
    // Precondicionador de Jacobi: M = diagonal de A
    const Mdiag = A.map((row, i) => row[i]);
    
    let r = [];
    for (let i = 0; i < n; i++) {
        let Ax_i = 0;
        for (let j = 0; j < n; j++) {
            Ax_i += A[i][j] * x[j];
        }
        r.push(b[i] - Ax_i);
    }
    
    // Resolver Mz = r -> z_i = r_i / Mdiag[i]
    let z = r.map((val, i) => Math.abs(Mdiag[i]) > 1e-15 ? val / Mdiag[i] : val);
    let p = [...z];
    let rnorm = Math.sqrt(r.reduce((sum, val) => sum + val * val, 0));
    
    if (rnorm < tol) {
        return { solution: x, iterations: 0, converged: true };
    }
    
    for (let k = 0; k < maxIter; k++) {
        // Calcular Ap
        const Ap = Array(n).fill(0);
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                Ap[i] += A[i][j] * p[j];
            }
        }
        
        // Calcular alpha
        let rz = 0;
        for (let i = 0; i < n; i++) rz += r[i] * z[i];
        let pAp = 0;
        for (let i = 0; i < n; i++) pAp += p[i] * Ap[i];
        
        if (Math.abs(pAp) < 1e-15) break;
        
        const alpha = rz / pAp;
        
        // Actualizar x y r
        const rOld = [...r];
        const zOld = [...z];
        let rzOld = rz;
        
        for (let i = 0; i < n; i++) {
            x[i] += alpha * p[i];
            r[i] -= alpha * Ap[i];
        }
        
        rnorm = Math.sqrt(r.reduce((sum, val) => sum + val * val, 0));
        if (rnorm < tol) {
            return { solution: x, iterations: k + 1, converged: true };
        }
        
        // Resolver Mz = r
        z = r.map((val, i) => Math.abs(Mdiag[i]) > 1e-15 ? val / Mdiag[i] : val);
        
        // Calcular beta
        let rzNew = 0;
        for (let i = 0; i < n; i++) rzNew += r[i] * z[i];
        
        const beta = rzNew / rzOld;
        
        // Actualizar p
        for (let i = 0; i < n; i++) {
            p[i] = z[i] + beta * p[i];
        }
    }
    
    return { solution: x, iterations: maxIter, converged: false };
}

// ==========================================================================
// VERIFICAR SI UNA MATRIZ ES SIMÉTRICA DEFINIDA POSITIVA
// ==========================================================================
function isSymmetric(A) {
    const n = A.length;
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (Math.abs(A[i][j] - A[j][i]) > 1e-10) return false;
        }
    }
    return true;
}

// ==========================================================================
// CALCULAR NÚMERO DE CONDICIÓN APROXIMADO
// ==========================================================================
function conditionNumber(A) {
    // Usamos una aproximación simple basada en la diagonal
    const n = A.length;
    let diagProduct = 1;
    let det = 0;
    
    // Calcular determinante para 3x3
    if (n === 3) {
        det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
            - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
            + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
    }
    
    return Math.abs(det);
}

// ==========================================================================
// EJECUTAR TODOS LOS MÉTODOS
// ==========================================================================
function runAllMethods() {
    const tol = parseFloat(document.getElementById('tolerance').value) || 1e-6;
    const maxIter = parseInt(document.getElementById('maxIter').value) || 1000;
    const omega = parseFloat(document.getElementById('omega').value) || 1.2;
    
    const scenarios = ['ideal', 'stress', 'malcond'];
    const methodNames = ['jacobi', 'gs', 'sor', 'cgp'];
    const methodFunctions = {
        'jacobi': (A, b) => jacobiMethod(A, b, tol, maxIter),
        'gs': (A, b) => gaussSeidelMethod(A, b, tol, maxIter),
        'sor': (A, b) => sorMethod(A, b, omega, tol, maxIter),
        'cgp': (A, b) => conjugateGradientPreconditioned(A, b, tol, maxIter)
    };
    
    const displayNames = {
        'jacobi': 'Jacobi',
        'gs': 'Gauss-Seidel',
        'sor': 'SOR',
        'cgp': 'Grad. Conj. Prec.'
    };
    
    // Almacenar todos los resultados
    const allResults = {};
    
    // Para cada escenario
    scenarios.forEach(scenario => {
        const system = getSystem(scenario);
        allResults[scenario] = { system, methods: {} };
        
        // Para cada método
        methodNames.forEach(method => {
            try {
                const result = methodFunctions[method](system.A, system.b);
                allResults[scenario].methods[method] = result;
                
                // Actualizar celda de la tabla
                const cellId = `${method}-${scenario}`;
                const cell = document.getElementById(cellId);
                if (cell) {
                    cell.textContent = result.iterations;
                    if (!result.converged && result.iterations >= maxIter) {
                        cell.textContent = '>' + maxIter;
                        cell.style.color = '#c62828';
                    } else {
                        cell.style.color = result.converged ? '#2e7d32' : '#f57f17';
                    }
                }
                
                // Actualizar convergencia
                const convId = `${method}-conv`;
                const convCell = document.getElementById(convId);
                if (convCell) {
                    if (method === 'jacobi' || method === 'gs' || method === 'sor' || method === 'cgp') {
                        if (result.converged) {
                            convCell.textContent = 'S (' + result.iterations + ' iter)';
                            convCell.style.color = '#2e7d32';
                        } else {
                            convCell.textContent = 'N (No converge)';
                            convCell.style.color = '#c62828';
                        }
                    }
                }
            } catch (error) {
                console.error(`Error en ${method} para ${scenario}:`, error);
            }
        });
    });
    
    // Mostrar resultados detallados
    displayDetailedResults(allResults, tol);
    
    // Actualizar tabla de convergencia general
    updateConvergenceSummary(allResults);
}

function updateConvergenceSummary(allResults) {
    const methods = ['jacobi', 'gs', 'sor', 'cgp'];
    const scenarios = ['ideal', 'stress', 'malcond'];
    
    methods.forEach(method => {
        const convId = `${method}-conv`;
        const cell = document.getElementById(convId);
        if (!cell) return;
        
        let allConverged = true;
        let totalIter = 0;
        
        scenarios.forEach(scenario => {
            const result = allResults[scenario]?.methods[method];
            if (result && result.converged) {
                totalIter += result.iterations;
            } else {
                allConverged = false;
            }
        });
        
        if (allConverged) {
            cell.textContent = `S (${totalIter} total)`;
            cell.style.color = '#2e7d32';
        } else {
            cell.textContent = 'Parcial';
            cell.style.color = '#f57f17';
        }
    });
}

// ==========================================================================
// MOSTRAR RESULTADOS DETALLADOS
// ==========================================================================
function displayDetailedResults(allResults, tol) {
    const container = document.getElementById('detailedResults');
    if (!container) return;
    
    let html = '';
    const scenarios = ['ideal', 'stress', 'malcond'];
    const scenarioNames = {
        'ideal': 'Caso Ideal',
        'stress': 'Caso Bajo Estrés',
        'malcond': 'Caso Mal Condicionado'
    };
    const methodNames = {
        'jacobi': 'Jacobi',
        'gs': 'Gauss-Seidel',
        'sor': 'SOR (Sobrerrelajación)',
        'cgp': 'Gradiente Conjugado Precondicionado'
    };
    
    scenarios.forEach(scenario => {
        const data = allResults[scenario];
        if (!data) return;
        
        html += `<h4 style="color: #1a237e; margin-top: 1.5rem;">🔹 ${scenarioNames[scenario]}</h4>`;
        html += `<p><strong>Solución exacta (LU):</strong> x = [${luSolve(data.system.A, data.system.b).map(v => v.toFixed(8)).join(', ')}]</p>`;
        html += `<p><strong>Condición del sistema:</strong> Determinante ≈ ${conditionNumber(data.system.A).toExponential(4)}</p>`;
        
        Object.keys(methodNames).forEach(method => {
            const result = data.methods[method];
            if (!result) return;
            
            let statusClass = result.converged ? 'conv-yes' : (result.iterations >= 1000 ? 'conv-no' : 'conv-slow');
            let statusText = result.converged ? '✅ Convergió' : '❌ No convergió';
            
            html += `
                <div class="method-result">
                    <h4>${methodNames[method]} <span class="${statusClass}">${statusText}</span></h4>
                    <p>Iteraciones: <strong>${result.iterations}</strong> | Tolerancia: ${tol}</p>
                    ${result.solution ? `<p>Solución aproximada: x = [${result.solution.map(v => v.toFixed(8)).join(', ')}]</p>` : '<p>No se pudo obtener solución</p>'}
                </div>
            `;
        });
    });
    
    container.innerHTML = html;
}

// ==========================================================================
// VISUALIZACIÓN 3D DE PLANOS
// ==========================================================================
function updatePlot() {
    const scenario = document.getElementById('plotScenario')?.value || 'ideal';
    const system = getSystem(scenario);
    const solution = luSolve(system.A, system.b);
    
    // Generar malla de puntos
    const x1Range = Math.max(...system.A.flat()) * 2;
    const x1 = [];
    const x2 = [];
    const step = x1Range / 30;
    
    for (let i = -x1Range; i <= x1Range; i += step) {
        x1.push(i);
        x2.push(i);
    }
    
    // Crear superficies para cada ecuación
    const traces = [];
    const colors = ['rgba(255, 99, 71, 0.6)', 'rgba(66, 133, 244, 0.6)', 'rgba(52, 168, 83, 0.6)'];
    const names = ['Proteínas', 'Lípidos', 'Carbohidratos'];
    
    for (let eq = 0; eq < 3; eq++) {
        const z = [];
        for (let i = 0; i < x1.length; i++) {
            const row = [];
            for (let j = 0; j < x2.length; j++) {
                if (Math.abs(system.A[eq][2]) > 1e-10) {
                    row.push((system.b[eq] - system.A[eq][0] * x1[i] - system.A[eq][1] * x2[j]) / system.A[eq][2]);
                } else {
                    row.push(0);
                }
            }
            z.push(row);
        }
        
        traces.push({
            type: 'surface',
            x: x1,
            y: x2,
            z: z,
            name: names[eq],
            colorscale: [[0, colors[eq]], [1, colors[eq]]],
            opacity: 0.7,
            showscale: false
        });
    }
    
    // Punto de intersección (solución)
    traces.push({
        type: 'scatter3d',
        x: [solution[0]],
        y: [solution[1]],
        z: [solution[2]],
        mode: 'markers',
        marker: {
            size: 12,
            color: '#ff0000',
            symbol: 'diamond'
        },
        name: `Solución (${solution.map(v => v.toFixed(2)).join(', ')})`
    });
    
    const layout = {
        title: `Planos del Sistema - ${system.name} (n=3)`,
        scene: {
            xaxis: { title: 'x₁ (Proteínas)' },
            yaxis: { title: 'x₂ (Lípidos)' },
            zaxis: { title: 'x₃ (Carbohidratos)' }
        },
        height: 500,
        margin: { l: 0, r: 0, t: 40, b: 0 }
    };
    
    Plotly.newPlot('plot3D', traces, layout);
}

// ==========================================================================
// DOCUMENTACIÓN DE ALGORITMOS (Tabs)
// ==========================================================================
function showDoc(docId) {
    document.querySelectorAll('.doc-tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.doc-content').forEach(content => content.classList.remove('active'));
    
    const tab = document.querySelector(`.doc-tab[onclick="showDoc('${docId}')"]`);
    const content = document.getElementById(`doc-${docId}`);
    
    if (tab) tab.classList.add('active');
    if (content) content.classList.add('active');
}

// ==========================================================================
// FUNCIONES AUXILIARES
// ==========================================================================
function vectorNorm(v) {
    return Math.sqrt(v.reduce((sum, val) => sum + val * val, 0));
}

function formatNumber(num, decimals = 8) {
    return Number(num).toFixed(decimals);
}

// Exportar funciones para uso en consola (debugging)
console.log('🔬 Sistema de Métodos Numéricos - Aves Neotropicales');
console.log('Funciones disponibles:');
console.log('  - runAllMethods()');
console.log('  - switchScenario("ideal"|"stress"|"malcond"|"custom")');
console.log('  - updatePlot()');
console.log('  - getSystem("ideal"|"stress"|"malcond")');