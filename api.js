/**
 * @file api.js
 * @description Contiene el wrapper para las llamadas a la API de Google Apps Script.
 */

// IMPORTANTE: Reemplazar "DEPLOYMENT_ID" con el ID de despliegue real de la API.
const API_URL = "https://script.google.com/macros/s/DEPLOYMENT_ID/exec";

/**
 * Realiza una llamada a la API backend.
 * @param {string} path - El nombre del endpoint a llamar.
 * @param {object} payload - El cuerpo de la petición.
 * @returns {Promise<any>} - La propiedad "data" de la respuesta de la API.
 * @throws {Error} - Si la respuesta de la API no es "ok".
 */
async function apiCall(path, payload = {}) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ path, payload }),
            // Redirigir para seguir las respuestas de Google Apps Script
            redirect: 'follow'
        });

        if (!response.ok) {
            throw new Error(`Error de red: ${response.statusText}`);
        }

        const result = await response.json();

        if (result.ok) {
            return result.data;
        } else {
            throw new Error(result.error || 'Ocurrió un error desconocido en la API.');
        }
    } catch (error) {
        console.error(`Error en apiCall (${path}):`, error);
        throw error; // Re-lanzar para que el llamador pueda manejarlo.
    }
}

// --- Endpoints de la API ---

// Autenticación y Sesión
const getSessionInfo = (email) => apiCall('getSessionInfo', { email });

// Personas
const listarPersonas = (q = '') => apiCall('listarPersonas', { q });

// Contratos
const listarContratos = (q = '', estado = '') => apiCall('listarContratos', { q, estado });
const listarContratosPorPersona = (persona_id) => apiCall('listarContratosPorPersona', { persona_id });

// Pagos
const listarPagos = (contrato_id = null, persona_id = null, estado = null) => apiCall('listarPagos', { contrato_id, persona_id, estado });
const crearPagoBorrador = (pagoData) => apiCall('crearPagoBorrador', pagoData);
const cambiarEstadoPago = (pago_id, nuevo_estado) => apiCall('cambiarEstadoPago', { pago_id, nuevo_estado });

// Obligaciones
const listarObligacionesPorContrato = (contrato_id, periodo = '') => apiCall('listarObligacionesPorContrato', { contrato_id, periodo });
const actualizarObligacion = (updateData) => apiCall('actualizarObligacion', updateData);

// Precontractual
const listarPrecontractualPorPersona = (persona_id) => apiCall('listarPrecontractualPorPersona', { persona_id });
const actualizarPrecontractual = (updateData) => apiCall('actualizarPrecontractual', updateData);

// --- Ejemplos de llamadas reales (como se solicita en los requisitos) ---
/*
// Ejemplo 1: Obtener información de la sesión
getSessionInfo('usuario@example.com')
    .then(session => console.log('Sesión:', session))
    .catch(err => console.error(err));

// Ejemplo 2: Listar pagos con filtros (para un admin/revisor)
listarPagos(null, null, 'En revisión')
    .then(pagos => console.log('Pagos en revisión:', pagos))
    .catch(err => console.error(err));

// Ejemplo 3: Crear un nuevo pago en estado borrador
const nuevoPago = {
    contrato_id: 'CTR-123',
    persona_id: 'PER-456',
    Fecha_inicio: '2023-10-01',
    Fecha_fin: '2023-10-31',
    Valor_pago: 5000000,
    Observaciones: 'Pago correspondiente a Octubre'
};
crearPagoBorrador(nuevoPago)
    .then(pagoCreado => console.log('Pago creado:', pagoCreado))
    .catch(err => console.error(err));

// Ejemplo 4: Cambiar el estado de un pago
cambiarEstadoPago('PAGO-789', 'Aprobada')
    .then(pagoActualizado => console.log('Pago actualizado:', pagoActualizado))
    .catch(err => console.error(err));

// Ejemplo 5: Listar y luego actualizar una obligación
const contratoId = 'CTR-123';
const obligacionId = 'OBL-ABC';

listarObligacionesPorContrato(contratoId, '2023-10')
    .then(obligaciones => {
        console.log('Obligaciones de Octubre:', obligaciones);

        // Suponiendo que queremos actualizar la primera obligación
        if (obligaciones.length > 0) {
            const actualizacion = {
                obligacion_id: obligaciones[0].obligacion_id,
                Actividades_realizadas: 'Se completaron todas las actividades planificadas.',
                Producto: 'Informe final entregado.',
                Evidencia_URL: 'https://docs.google.com/document/d/...',
                Estado: 'Cumplida'
            };
            return actualizarObligacion(actualizacion);
        }
    })
    .then(obligacionActualizada => {
        if(obligacionActualizada) {
            console.log('Obligación actualizada:', obligacionActualizada);
        }
    })
    .catch(err => console.error(err));
*/
