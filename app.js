/**
 * @file app.js
 * @description Lógica principal de la aplicación: router, estado, renderizado de vistas.
 */

document.addEventListener('DOMContentLoaded', () => {
    const app = {
        // ELEMENTOS DEL DOM
        dom: {
            mainContent: document.getElementById('main-content'),
            viewTitle: document.getElementById('view-title'),
            userInfo: document.getElementById('user-info'),
            logoutButton: document.getElementById('logout-button'),
            header: document.querySelector('.topbar'),
            nav: document.querySelector('.navigation'),
            navMenu: document.getElementById('nav-menu'),
            toastContainer: document.getElementById('toast-container'),
        },
        // ESTADO GLOBAL
        state: {
            session: null, // { email, rol, persona_id }
            cache: {}, // Caché para datos de la API (ej: state.cache.personas)
        },
        // RUTAS Y VISTAS
        routes: {
            '#/login': { view: 'login.html', title: 'Iniciar Sesión', requiresAuth: false },
            '#/dashboard': { view: 'dashboard.html', title: 'Dashboard', requiresAuth: true },
            '#/pagos': { view: 'pagos.html', title: 'Gestión de Pagos', requiresAuth: true },
            '#/obligaciones': { view: 'obligaciones.html', title: 'Obligaciones Contractuales', requiresAuth: true },
            '#/precontractual': { view: 'precontractual.html', title: 'Documentos Precontractuales', requiresAuth: true },
            '#/personas': { view: 'personas.html', title: 'Personas', requiresAuth: true, roles: ['admin'] },
            '#/contratos': { view: 'contratos.html', title: 'Contratos', requiresAuth: true, roles: ['admin'] },
        },

        init() {
            this.loadSession();
            this.setupEventListeners();
            window.addEventListener('hashchange', this.router.bind(this));
            this.router();
        },

        loadSession() {
            const sessionData = localStorage.getItem('app_session');
            if (sessionData) {
                this.state.session = JSON.parse(sessionData);
            } else {
                // --- CAMBIO: Simular sesión de admin para saltar el login ---
                this.state.session = {
                    email: 'admin.demo@example.com',
                    rol: 'admin',
                    persona_id: 'PER-ADMIN-001' // ID de ejemplo
                };
                this.showToast('Modo desarrollador: Sesión de Admin simulada.', 'success');
            }
        },

        saveSession(sessionData) {
            this.state.session = sessionData;
            localStorage.setItem('app_session', JSON.stringify(sessionData));
        },

        logout() {
            this.state.session = null;
            this.state.cache = {};
            localStorage.removeItem('app_session');
            // Recargamos la página para que la sesión simulada se vuelva a crear
            window.location.reload();
        },

        setupEventListeners() {
            this.dom.logoutButton.addEventListener('click', () => this.logout());
        },

        async router() {
            const path = window.location.hash || '#/dashboard'; // CAMBIO: Iniciar en dashboard
            const route = this.routes[path];

            if (!route) {
                return this.navigateTo(this.state.session ? '#/dashboard' : '#/login');
            }

            // --- CAMBIO: Desactivar guardia de autenticación para modo demo ---
            // if (route.requiresAuth && !this.state.session) {
            //     this.showToast('Debes iniciar sesión para acceder.', 'error');
            //     return this.navigateTo('#/login');
            // }

            if (path === '#/login' && this.state.session) {
                return this.navigateTo('#/dashboard');
            }
            if (route.roles && !route.roles.includes(this.state.session.rol)) {
                this.showToast('No tienes permiso para acceder a esta sección.', 'error');
                return this.navigateTo('#/dashboard');
            }

            this.updateLayout(path);
            await this.loadView(route);
        },

        async loadView(route) {
            this.dom.viewTitle.textContent = route.title;
            this.dom.mainContent.innerHTML = this.getLoadingSkeletonHTML();

            try {
                const response = await fetch(`views/${route.view}`);
                if (!response.ok) throw new Error(`No se pudo cargar la vista: ${route.view}`);
                const viewHtml = await response.text();
                this.dom.mainContent.innerHTML = viewHtml;

                const viewName = route.view.split('.')[0];
                if (typeof this.viewLogics[viewName] === 'function') {
                    await this.viewLogics[viewName]();
                }
            } catch (error) {
                console.error(error);
                this.dom.mainContent.innerHTML = `<div class="empty-state">${error.message}</div>`;
                this.showToast(error.message, 'error');
            }
        },

        updateLayout(currentPath) {
            if (this.state.session) {
                this.dom.header.style.display = 'flex';
                this.dom.nav.style.display = 'block';
                this.dom.userInfo.textContent = `${this.state.session.email} (${this.state.session.rol})`;
                this.renderNavMenu();
            } else {
                this.dom.header.style.display = 'none';
                this.dom.nav.style.display = 'none';
            }
            this.dom.navMenu.querySelectorAll('a').forEach(a => {
                a.classList.toggle('active', a.getAttribute('href') === currentPath);
            });
        },

        renderNavMenu() {
            const { rol } = this.state.session;
            const allRoutes = [
                { path: '#/dashboard', label: 'Dashboard', roles: ['admin', 'revisor', 'contratista'] },
                { path: '#/pagos', label: 'Pagos', roles: ['admin', 'revisor', 'contratista'] },
                { path: '#/obligaciones', label: 'Obligaciones', roles: ['admin', 'contratista'] },
                { path: '#/precontractual', label: 'Precontractual', roles: ['admin', 'contratista'] },
                { path: '#/personas', label: 'Personas', roles: ['admin'] },
                { path: '#/contratos', label: 'Contratos', roles: ['admin'] },
            ];

            const menuItems = allRoutes.filter(r => r.roles.includes(rol));
            this.dom.navMenu.innerHTML = menuItems
                .map(item => `<li><a href="${item.path}">${item.label}</a></li>`)
                .join('');
        },

        navigateTo(path) {
            window.location.hash = path;
        },

        showToast(message, type = 'success') {
            const toast = document.createElement('div');
            toast.className = `toast ${type}`;
            toast.textContent = message;
            this.dom.toastContainer.appendChild(toast);
            setTimeout(() => { toast.remove(); }, 3000);
        },

        getLoadingSkeletonHTML() {
            return Array(3).fill('<div class="card loading-skeleton"><div class="skeleton-card"></div></div>').join('');
        },

        renderEmptyState(container, message, icon = '📄') {
            container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">${icon}</div><p>${message}</p></div>`;
        },

        // =================================================================================
        // LÓGICA DE CADA VISTA
        // =================================================================================
        viewLogics: {
            async login() {
                // Esta vista ya no debería aparecer en modo demo, pero se mantiene la lógica
                const form = document.getElementById('login-form');
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const email = document.getElementById('email').value.trim();
                    if (!email) return app.showToast('Por favor, ingresa tu correo.', 'error');
                    try {
                        const session = await getSessionInfo(email);
                        app.saveSession(session);
                        app.showToast(`Bienvenido/a ${session.email}`, 'success');
                        app.navigateTo('#/dashboard');
                    } catch (error) {
                        app.showToast(error.message, 'error');
                    }
                });
            },

            async dashboard() {
                document.getElementById('welcome-message').textContent = `Hola, ${app.state.session.email}`;
                const content = document.getElementById('dashboard-content');
                const templateId = `dashboard-${app.state.session.rol}`;
                const template = document.getElementById(templateId);
                if (template) {
                    content.innerHTML = '';
                    content.appendChild(template.content.cloneNode(true));
                    // Aquí se podrían hacer llamadas a la API para poblar los contadores
                } else {
                    content.innerHTML = '<div class="card"><p>No hay un dashboard configurado para tu rol.</p></div>';
                }
            },

            async pagos() {
                const { rol, persona_id } = app.state.session;
                const container = document.getElementById('pagos-list-container');

                // Lógica de renderizado principal
                const renderPagos = async (filters = {}) => {
                    container.innerHTML = app.getLoadingSkeletonHTML();
                    try {
                        const effectiveFilters = { ...filters };
                        if (rol === 'contratista') {
                            effectiveFilters.persona_id = persona_id;
                        }

                        const pagos = await listarPagos(effectiveFilters.contrato_id, effectiveFilters.persona_id, effectiveFilters.estado);
                        app.state.cache.pagos = pagos;

                        if (!pagos || pagos.length === 0) {
                            return app.renderEmptyState(container, 'No se encontraron pagos con los filtros seleccionados.');
                        }

                        const tableTemplate = document.getElementById('pagos-table-template').content.cloneNode(true);
                        const tableBody = tableTemplate.querySelector('tbody');
                        const rowTemplate = document.getElementById('pago-row-template');

                        pagos.forEach(pago => {
                            const row = rowTemplate.content.cloneNode(true);
                            const cells = row.querySelectorAll('td');
                            cells[0].textContent = pago.Numero_cobro;
                            cells[1].textContent = pago.contrato_id; // Mejorar con nombre de contrato si se tiene
                            cells[2].textContent = `${pago.Fecha_inicio} a ${pago.Fecha_fin}`;
                            cells[3].textContent = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(pago.Valor_pago);
                            cells[4].textContent = pago.Estado;
                            cells[5].innerHTML = pago.URL_PDF ? `<a href="${pago.URL_PDF}" target="_blank">Ver</a>` : 'N/A';

                            let actions = '';
                            if (rol === 'revisor' && pago.Estado === 'En revisión') {
                                actions += `<button class="button-secondary" onclick="window.App.viewLogics.pagos.changeStatus('${pago.pago_id}', 'Aprobada')">Aprobar</button>
                                            <button class="button-secondary" onclick="window.App.viewLogics.pagos.changeStatus('${pago.pago_id}', 'Rechazada')">Rechazar</button>`;
                            }
                            cells[6].innerHTML = actions || '---';
                            tableBody.appendChild(row);
                        });
                        container.innerHTML = '';
                        container.appendChild(tableTemplate);
                    } catch (error) {
                        app.showToast(error.message, 'error');
                        app.renderEmptyState(container, `Error al cargar pagos: ${error.message}`);
                    }
                };

                // Setup de filtros y botones
                if (rol === 'contratista') {
                    document.getElementById('new-pago-button').style.display = 'block';
                    document.getElementById('new-pago-button').addEventListener('click', this.pagos.showNewPagoModal);
                }
                if (rol === 'admin' || rol === 'revisor') {
                    const filtersContainer = document.getElementById('pagos-filters-form');
                    const adminFilters = document.getElementById('admin-pagos-filters-template').content.cloneNode(true);
                    filtersContainer.appendChild(adminFilters);
                }
                document.getElementById('pagos-filters-form').addEventListener('submit', (e) => {
                    e.preventDefault();
                    const filters = {
                        estado: document.getElementById('filter-estado')?.value,
                        // Añadir otros filtros aquí
                    };
                    renderPagos(filters);
                });

                // Carga inicial
                await renderPagos();
            },

            // Métodos auxiliares para pagos
            'pagos.showNewPagoModal': async () => {
                const modal = document.getElementById('new-pago-modal');
                const select = document.getElementById('pago-contrato-id');
                select.innerHTML = '<option>Cargando contratos...</option>';
                try {
                    const contratos = await listarContratosPorPersona(app.state.session.persona_id);
                    select.innerHTML = contratos.map(c => `<option value="${c.contrato_id}">${c.Numero_contrato} - ${c.Objeto.substring(0, 50)}...</option>`).join('');
                    modal.style.display = 'flex';
                } catch (error) {
                    app.showToast(`Error al cargar contratos: ${error.message}`, 'error');
                }
            },
            'pagos.changeStatus': async (pago_id, nuevo_estado) => {
                if (!confirm(`¿Estás seguro de que quieres cambiar el estado a "${nuevo_estado}"?`)) return;
                try {
                    await cambiarEstadoPago(pago_id, nuevo_estado);
                    app.showToast('Estado del pago actualizado con éxito.', 'success');
                    await this.pagos(); // Recargar la vista de pagos
                } catch(error) {
                    app.showToast(`Error: ${error.message}`, 'error');
                }
            },

            async obligaciones() {
                const { persona_id } = app.state.session;
                const contratoSelect = document.getElementById('filter-contrato-id');
                const form = document.getElementById('obligaciones-filters-form');
                const listContainer = document.getElementById('obligaciones-list');

                const renderObligaciones = async (contrato_id, periodo) => {
                    listContainer.innerHTML = app.getLoadingSkeletonHTML();
                    try {
                        const obligaciones = await listarObligacionesPorContrato(contrato_id, periodo);
                        if (!obligaciones || obligaciones.length === 0) {
                            return app.renderEmptyState(listContainer, 'No se encontraron obligaciones para este contrato y periodo.');
                        }

                        listContainer.innerHTML = '';
                        const template = document.getElementById('obligacion-item-template');
                        obligaciones.forEach(obl => {
                            const item = template.content.cloneNode(true);
                            // Poblar campos... (ej. item.querySelector('[name="obligacion_id"]').value = obl.obligacion_id)
                            // ...
                            listContainer.appendChild(item);
                        });

                    } catch (error) {
                        app.showToast(error.message, 'error');
                        app.renderEmptyState(listContainer, `Error: ${error.message}`);
                    }
                };

                // Cargar contratos en el select
                try {
                    const contratos = await listarContratosPorPersona(persona_id);
                    contratoSelect.innerHTML = '<option value="">-- Selecciona --</option>' + contratos.map(c => `<option value="${c.contrato_id}">${c.Numero_contrato}</option>`).join('');
                } catch(error) {
                    app.showToast(`Error al cargar contratos: ${error.message}`, 'error');
                }

                form.addEventListener('submit', e => {
                    e.preventDefault();
                    const contrato_id = contratoSelect.value;
                    const periodo = document.getElementById('filter-periodo').value;
                    if (contrato_id) {
                        renderObligaciones(contrato_id, periodo);
                    }
                });
            },

            async precontractual() {
                const { rol, persona_id } = app.state.session;
                const container = document.getElementById('precontractual-list-container');
                const filterContainer = document.getElementById('precontractual-filter-container');

                const renderPrecontractual = async (p_id) => {
                    container.innerHTML = app.getLoadingSkeletonHTML();
                    try {
                        const docs = await listarPrecontractualPorPersona(p_id);
                        if (!docs || docs.length === 0) {
                            return app.renderEmptyState(container, 'No hay documentos precontractuales para esta persona.');
                        }
                        // Lógica para renderizar la tabla...
                    } catch(error) {
                        app.showToast(error.message, 'error');
                    }
                };

                if (rol === 'admin') {
                    filterContainer.style.display = 'block';
                    const personaSelect = document.getElementById('filter-persona-id');
                    // Cargar personas en el select...
                    personaSelect.addEventListener('change', () => {
                        if (personaSelect.value) renderPrecontractual(personaSelect.value);
                    });
                } else {
                    await renderPrecontractual(persona_id);
                }
            },

            async personas() {
                 const container = document.getElementById('personas-list-container');
                 container.innerHTML = app.getLoadingSkeletonHTML();
                 try {
                     const personas = await listarPersonas();
                     // Lógica para renderizar la tabla de personas...
                     app.renderEmptyState(container, `Se encontraron ${personas.length} personas.`);
                 } catch(error) {
                     app.showToast(error.message, 'error');
                 }
            },

            async contratos() {
                const container = document.getElementById('contratos-list-container');
                container.innerHTML = app.getLoadingSkeletonHTML();
                try {
                    const contratos = await listarContratos();
                    // Lógica para renderizar la tabla de contratos...
                    app.renderEmptyState(container, `Se encontraron ${contratos.length} contratos.`);
                } catch(error) {
                    app.showToast(error.message, 'error');
                }
            },
        },
    };

    app.init();
    window.App = app; // Exponer para depuración y acciones inline
});
