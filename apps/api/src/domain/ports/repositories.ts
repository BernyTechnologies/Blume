import {
  BotContactDTO,
  CoronaDTO,
  DashboardMetricsDTO,
  DifuntoAdminDTO,
  DonacionAdminDTO,
  DonacionEstado,
  FunerariaAdminDTO,
  FunerariaStatus,
  PlatformSettingsDTO,
  PublicDifuntoDTO,
  PublicDonacionMemorialDTO,
  RegisterDifuntoInput,
  RegisterFunerariaInput,
  UpdateSettingsInput,
  UpsertCoronaInput,
} from '@blume/shared';

export interface CreateDonacionRecordInput {
  donacion_ref: string;
  difunto_id: string;
  corona_id: string | null;
  corona_nombre: string;
  corona_imagen_url: string;
  nombre_donante: string;
  email_donante: string | null;
  mensaje: string;
  monto_base: number;
  comision: number;
  iva: number;
  monto_total: number;
  mp_preference_id: string;
}

export interface FunerariaRepositoryPort {
  create(input: RegisterFunerariaInput & { codigo_funeraria: string; logo_url: string | null }): Promise<FunerariaAdminDTO>;
  findAll(): Promise<FunerariaAdminDTO[]>;
  findById(id: string): Promise<FunerariaAdminDTO | null>;
  findByCodigo(codigo: string): Promise<FunerariaAdminDTO | null>;
  updateStatus(id: string, status: FunerariaStatus): Promise<FunerariaAdminDTO>;
  updateDetails(id: string, patch: Partial<FunerariaAdminDTO>): Promise<FunerariaAdminDTO>;
}

export interface DifuntoRepositoryPort {
  create(input: RegisterDifuntoInput & { funeraria_id: string; codigo_difunto: string; foto_url: string | null }): Promise<DifuntoAdminDTO>;
  findPublicForDonaciones(): Promise<PublicDifuntoDTO[]>;
  findPublicForMemoriales(): Promise<PublicDifuntoDTO[]>;
  findPublicById(id: string): Promise<PublicDifuntoDTO | null>;
  findAllAdmin(): Promise<DifuntoAdminDTO[]>;
  findByIdAdmin(id: string): Promise<DifuntoAdminDTO | null>;
  updateFlags(id: string, patch: { velorio_activo?: boolean; donaciones_abiertas?: boolean; mp_beneficiary_id?: string | null }): Promise<DifuntoAdminDTO>;
}

export interface CoronaRepositoryPort {
  findActive(): Promise<CoronaDTO[]>;
  findAll(): Promise<CoronaDTO[]>;
  findById(id: string): Promise<CoronaDTO | null>;
  findForAmount(montoBase: number): Promise<CoronaDTO | null>;
  create(input: UpsertCoronaInput & { imagen_url: string }): Promise<CoronaDTO>;
  update(id: string, input: Partial<UpsertCoronaInput> & { imagen_url?: string }): Promise<CoronaDTO>;
  delete(id: string): Promise<void>;
}

export interface DonacionRepositoryPort {
  create(input: CreateDonacionRecordInput): Promise<DonacionAdminDTO>;
  findByRef(ref: string): Promise<DonacionAdminDTO | null>;
  findByMpPaymentId(mpPaymentId: string): Promise<DonacionAdminDTO | null>;
  markPaymentResult(params: {
    donacion_ref: string;
    estado: DonacionEstado;
    mp_payment_id: string;
    fecha_pago: string | null;
  }): Promise<DonacionAdminDTO | null>;
  findPaidForMemorial(difuntoId: string): Promise<PublicDonacionMemorialDTO[]>;
  findAllAdmin(filters?: { difunto_id?: string; estado?: string }): Promise<DonacionAdminDTO[]>;
  updateModeration(id: string, patch: { visible_memorial?: boolean; liquidado_familia?: boolean }): Promise<DonacionAdminDTO>;
  markBatchLiquidado(difuntoId: string): Promise<number>;
  getDashboardMetrics(): Promise<DashboardMetricsDTO>;
}

export interface BotRepositoryPort {
  upsertContact(params: { remote_jid: string; telefono: string; nombre?: string | null; ultimo_mensaje?: string }): Promise<BotContactDTO>;
  findAllContacts(): Promise<BotContactDTO[]>;
  updateContactFlags(id: string, patch: { es_spam?: boolean; bot_pausado?: boolean }): Promise<BotContactDTO>;
  saveMessage(contactId: string, role: 'user' | 'assistant', content: string): Promise<void>;
  getRecentMessages(contactId: string, limit: number): Promise<Array<{ role: 'user' | 'assistant'; content: string }>>;
}

export interface SettingsRepositoryPort {
  get(): Promise<PlatformSettingsDTO>;
  update(input: UpdateSettingsInput): Promise<PlatformSettingsDTO>;
}
