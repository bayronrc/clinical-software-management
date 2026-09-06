import { ROLES } from "./permissions";

export interface UserContext {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  role: string;
  permissions: string[];
  servicio?: string | null;
  shift?: "MORNING" | "AFTERNOON" | "NIGHT" | null;
  pacienteId?: string | null;
}

export const AbacRules = {
  /**
   * Administrador tiene bypass completo para supervisión médica y de auditoría.
   */
  isAdmin(user: UserContext): boolean {
    return user.role === ROLES.ADMIN;
  },

  /**
   * Un médico o administrativo solo puede interactuar con citas de su mismo servicio
   * a menos que sea ADMIN.
   */
  canAccessServicio(user: UserContext, targetServicio: string): boolean {
    if (this.isAdmin(user)) return true;
    if (!user.servicio) return false;
    return user.servicio.toLowerCase() === targetServicio.toLowerCase();
  },

  /**
   * Regla de citas para médico:
   * - ADMIN: true
   * - MEDICO: debe ser el médico asignado y pertenecer al servicio de la cita
   * - RECEPCIONISTA: puede gestionar citas de su servicio o generales
   */
  canModifyCita(
    user: UserContext,
    cita: { medicoId: string; servicio: string }
  ): boolean {
    if (this.isAdmin(user)) return true;

    if (user.role === ROLES.MEDICO) {
      return cita.medicoId === user.id && this.canAccessServicio(user, cita.servicio);
    }

    if (user.role === ROLES.RECEPCIONISTA) {
      return this.canAccessServicio(user, cita.servicio);
    }

    return false;
  },

  /**
   * Regla de citas para paciente:
   * Solo puede ver o solicitar cancelación de sus propias citas.
   */
  canAccessPatientCita(user: UserContext, cita: { pacienteId: string }): boolean {
    if (this.isAdmin(user)) return true;
    if (user.role === ROLES.PACIENTE && user.pacienteId) {
      return user.pacienteId === cita.pacienteId;
    }
    return false;
  },

  /**
   * Regla de historia clínica:
   * - ADMIN: consulta y supervisión
   * - MEDICO: solo puede crear/editar historias para pacientes que atiende en su servicio
   * - PACIENTE: solo puede leer su propio historial
   */
  canCreateHistoria(user: UserContext, targetServicio: string): boolean {
    if (this.isAdmin(user)) return true;
    if (user.role !== ROLES.MEDICO) return false;
    return this.canAccessServicio(user, targetServicio);
  },

  canViewHistoria(
    user: UserContext,
    historia: { pacienteId: string; servicio: string; medicoId: string }
  ): boolean {
    if (this.isAdmin(user)) return true;

    if (user.role === ROLES.PACIENTE) {
      return Boolean(user.pacienteId && user.pacienteId === historia.pacienteId);
    }

    if (user.role === ROLES.MEDICO) {
      // Puede ver si es el médico tratante o pertenece a la misma especialidad
      return historia.medicoId === user.id || this.canAccessServicio(user, historia.servicio);
    }

    return false;
  },

  /**
   * Verificación opcional de turno de trabajo (Shift):
   * Retorna si la hora actual está dentro del turno del personal (Mañana: 07:00-15:00, Tarde: 15:00-23:00, Noche: 23:00-07:00).
   */
  isWithinShift(user: UserContext, date: Date = new Date()): boolean {
    if (this.isAdmin(user) || !user.shift) return true;

    const hour = date.getHours();

    switch (user.shift) {
      case "MORNING":
        return hour >= 7 && hour < 15;
      case "AFTERNOON":
        return hour >= 15 && hour < 23;
      case "NIGHT":
        return hour >= 23 || hour < 7;
      default:
        return true;
    }
  },

  /**
   * Valida si un horario de cita se encuentra alineado a un slot exacto de 15 minutos
   * (minutos 00, 15, 30 o 45, y segundos/milisegundos en 0).
   */
  isValid15MinSlot(date: Date): boolean {
    return date.getMinutes() % 15 === 0 && date.getSeconds() === 0 && date.getMilliseconds() === 0;
  },

  /**
   * Determina si una cita está dentro de la ventana de confirmación anticipada (48h a 24h antes).
   * Los roles ADMIN o RECEPCIONISTA tienen bypass para confirmar fuera de ventana si el paciente llama.
   */
  canConfirmCita(user: UserContext, citaFecha: Date, now: Date = new Date()): boolean {
    if (this.isAdmin(user) || user.role === ROLES.RECEPCIONISTA) {
      // Recepción o admin pueden confirmar siempre que la cita no haya pasado
      return citaFecha.getTime() > now.getTime();
    }

    // Paciente solo puede confirmar entre 48h y 24h antes
    const diffMs = citaFecha.getTime() - now.getTime();
    const horasRestantes = diffMs / (1000 * 60 * 60);
    return horasRestantes >= 24 && horasRestantes <= 48;
  },

  /**
   * Determina si la cancelación de una cita ocurre el mismo día calendario o con menos de 24h.
   * Genera penalización si es verdadero.
   */
  isSameDayCancellation(citaFecha: Date, now: Date = new Date()): boolean {
    const esMismoDiaCalendario =
      now.getFullYear() === citaFecha.getFullYear() &&
      now.getMonth() === citaFecha.getMonth() &&
      now.getDate() === citaFecha.getDate();

    const menosDe24Horas = citaFecha.getTime() - now.getTime() < 24 * 60 * 60 * 1000;

    return esMismoDiaCalendario || menosDe24Horas;
  },

  /**
   * Solo el rol ADMIN puede perdonar o exonerar penalizaciones.
   */
  canExonerarPenalizacion(user: UserContext): boolean {
    return user.role === ROLES.ADMIN;
  },

  /**
   * RECEPCIONISTA o ADMIN pueden registrar el cobro de una penalización.
   */
  canCobrarPenalizacion(user: UserContext): boolean {
    return user.role === ROLES.ADMIN || user.role === ROLES.RECEPCIONISTA;
  },
};
