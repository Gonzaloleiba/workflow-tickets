// MEMORIA DE TICKETS
let tickets = JSON.parse(localStorage.getItem('tickets_workflow')) || [];
let editandoId = null;

// Elementos del DOM
const contenedor = document.getElementById('contenedor-tickets');
const modal = document.getElementById('modal');
const formTicket = document.getElementById('form-ticket');
const btnAbrirModal = document.getElementById('btn-abrir-modal');
const btnCerrarModal = document.getElementById('btn-cerrar-modal');
const buscador = document.getElementById('buscador');
const filtroEstado = document.getElementById('filtro-estado');
const filtroPrioridad = document.getElementById('filtro-prioridad');

// ABRIR Y CERRAR MODAL
btnAbrirModal.onclick = () => {
    editandoId = null;
    formTicket.reset();
    document.getElementById('modal-titulo').innerText = "Crear Nuevo Ticket";
    document.getElementById('btn-guardar').innerText = "Publicar Ticket";
    modal.style.display = 'flex';
};

btnCerrarModal.onclick = () => modal.style.display = 'none';

window.onclick = (event) => { if (event.target == modal) modal.style.display = 'none'; };

// GUARDAR TICKET
formTicket.onsubmit = (e) => {
    e.preventDefault();

    const nuevoTicket = {
        id: editandoId || "TKT-" + Math.floor(1000 + Math.random() * 9000),
        creado: new Date().toLocaleDateString(),
        titulo: document.getElementById('titulo').value,
        descripcion: document.getElementById('descripcion').value,
        categoria: document.getElementById('categoria').value,
        prioridad: document.getElementById('prioridad').value,
        responsable: document.getElementById('responsable').value,
        vencimiento: document.getElementById('vencimiento').value,
        estado: 'abierto'
    };

    if (editandoId) {
        const index = tickets.findIndex(t => t.id === editandoId);
        // Mantenemos el estado original si estamos editando
        nuevoTicket.estado = tickets[index].estado;
        tickets[index] = nuevoTicket;
    } else {
        tickets.push(nuevoTicket);
    }

    localStorage.setItem('tickets_workflow', JSON.stringify(tickets));
    modal.style.display = 'none';
    renderizar();
};

// RENDERIZAR TICKETS Y DASHBOARD
function renderizar() {
    contenedor.innerHTML = '';
    
    // 1. DASHBOARD CALCULATIONS
    document.getElementById('total-tickets').innerText = tickets.length;
    document.getElementById('tickets-abiertos').innerText = tickets.filter(t => t.estado === 'abierto').length;
    document.getElementById('tickets-proceso').innerText = tickets.filter(t => t.estado === 'proceso').length;
    document.getElementById('tickets-resueltos').innerText = tickets.filter(t => t.estado === 'resuelto').length;

    // 2. FILTRADO Y ORDENADO
    let lista = [...tickets];

    // Filtros
    if (filtroEstado.value !== 'todos') lista = lista.filter(t => t.estado === filtroEstado.value);
    if (filtroPrioridad.value !== 'todas') lista = lista.filter(t => t.prioridad === filtroPrioridad.value);
    
    const busqueda = buscador.value.toLowerCase();
    if (busqueda) {
        lista = lista.filter(t => 
            t.titulo.toLowerCase().includes(busqueda) || 
            t.responsable.toLowerCase().includes(busqueda) ||
            t.id.toLowerCase().includes(busqueda)
        );
    }

    // Orden Inteligente: Primero los de prioridad ALTA, luego el resto
    lista.sort((a, b) => {
        const orden = { "alta": 1, "media": 2, "baja": 3 };
        return orden[a.prioridad] - orden[b.prioridad];
    });

    // 3. DIBUJAR TARJETAS
    lista.forEach(t => {
        const card = document.createElement('div');
        card.className = `ticket-card priority-${t.prioridad}`;
        if (t.estado === 'resuelto') card.style.opacity = '0.6';

        // LÓGICA DE VENCIMIENTO
        const hoy = new Date();
        const fechaVenc = new Date(t.vencimiento);
        const diasRestantes = Math.ceil((fechaVenc - hoy) / (1000 * 60 * 60 * 24));
        
        let vencimientoHTML = "";
        if (t.estado !== 'resuelto') {
            if (diasRestantes < 0) {
                vencimientoHTML = `<span class="deadline-info deadline-danger"><i class="fas fa-exclamation-triangle"></i> VENCIDO</span>`;
            } else if (diasRestantes <= 2) {
                vencimientoHTML = `<span class="deadline-info deadline-warning"><i class="fas fa-clock"></i> VENCE PRONTO</span>`;
            }
        }

        card.innerHTML = `
            <div class="ticket-header">
                <span class="ticket-id">${t.id}</span>
                <span class="ticket-date">Creado: ${t.creado}</span>
            </div>
            <h3 class="ticket-title">${t.titulo}</h3>
            <p class="ticket-desc">${t.descripcion}</p>
            ${vencimientoHTML}
            <div class="badge-row">
                <span class="badge cat-badge">${t.categoria}</span>
                <span class="badge pri-badge-${t.prioridad}">Prioridad ${t.prioridad}</span>
            </div>
            <div class="ticket-footer">
                <div class="assignee"><i class="fas fa-user-circle"></i> ${t.responsable}</div>
                <select class="quick-status" onchange="cambiarEstado('${t.id}', this.value)">
                    <option value="abierto" ${t.estado === 'abierto' ? 'selected' : ''}>Abierto</option>
                    <option value="proceso" ${t.estado === 'proceso' ? 'selected' : ''}>En Proceso</option>
                    <option value="resuelto" ${t.estado === 'resuelto' ? 'selected' : ''}>Resuelto</option>
                </select>
            </div>
            <div style="margin-top: 10px; display: flex; gap: 10px;">
                <button onclick="editarTicket('${t.id}')" style="background:none; border:none; color:var(--primary); cursor:pointer; font-size:12px; font-weight:bold;">Editar</button>
                <button onclick="eliminarTicket('${t.id}')" style="background:none; border:none; color:var(--red); cursor:pointer; font-size:12px; font-weight:bold;">Eliminar</button>
            </div>
        `;
        contenedor.appendChild(card);
    });
}

// FUNCIONES DE ACCIÓN RÁPIDA
function cambiarEstado(id, nuevoEstado) {
    const index = tickets.findIndex(t => t.id === id);
    tickets[index].estado = nuevoEstado;
    localStorage.setItem('tickets_workflow', JSON.stringify(tickets));
    renderizar();
}

function eliminarTicket(id) {
    if (confirm("¿Seguro que deseás borrar este ticket?")) {
        tickets = tickets.filter(t => t.id !== id);
        localStorage.setItem('tickets_workflow', JSON.stringify(tickets));
        renderizar();
    }
}

function editarTicket(id) {
    const t = tickets.find(ticket => ticket.id === id);
    document.getElementById('titulo').value = t.titulo;
    document.getElementById('descripcion').value = t.descripcion;
    document.getElementById('categoria').value = t.categoria;
    document.getElementById('prioridad').value = t.prioridad;
    document.getElementById('responsable').value = t.responsable;
    document.getElementById('vencimiento').value = t.vencimiento;
    
    editandoId = id;
    document.getElementById('modal-titulo').innerText = "Editar Ticket";
    document.getElementById('btn-guardar').innerText = "Actualizar Cambios";
    modal.style.display = 'flex';
}

// EVENTOS DE CONTROL
buscador.addEventListener('input', renderizar);
filtroEstado.addEventListener('change', renderizar);
filtroPrioridad.addEventListener('change', renderizar);

// INICIAR APP
renderizar();