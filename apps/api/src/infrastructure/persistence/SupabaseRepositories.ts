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
import {
  BotRepositoryPort,
  CoronaRepositoryPort,
  CreateDonacionRecordInput,
  DifuntoRepositoryPort,
  DonacionRepositoryPort,
  FunerariaRepositoryPort,
  SettingsRepositoryPort,
} from '../../domain/ports/repositories';
import { getSupabaseAdmin } from './supabaseClient';

export class SupabaseFunerariaRepository implements FunerariaRepositoryPort {
  async create(input: RegisterFunerariaInput & { codigo_funeraria: string; logo_url: string | null }): Promise<FunerariaAdminDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('funerarias')
      .insert({
        codigo_funeraria: input.codigo_funeraria,
        nombre: input.nombre,
        correo: input.correo,
        telefono: input.telefono,
        direccion: input.direccion,
        ciudad: input.ciudad,
        estado: input.estado,
        logo_url: input.logo_url,
        banco: input.banco,
        titular_cuenta: input.titular_cuenta,
        clabe: input.clabe,
        status: 'PENDIENTE',
      })
      .select('*')
      .single();

    if (error) throw new Error(`Error registrando funeraria: ${error.message}`);
    return data as FunerariaAdminDTO;
  }

  async findAll(): Promise<FunerariaAdminDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('funerarias').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as FunerariaAdminDTO[];
  }

  async findById(id: string): Promise<FunerariaAdminDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('funerarias').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as FunerariaAdminDTO) || null;
  }

  async findByCodigo(codigo: string): Promise<FunerariaAdminDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('funerarias')
      .select('*')
      .eq('codigo_funeraria', codigo.trim())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as FunerariaAdminDTO) || null;
  }

  async updateStatus(id: string, status: FunerariaStatus): Promise<FunerariaAdminDTO> {
    const db = getSupabaseAdmin();
    const patch: Record<string, unknown> = { status };
    if (status === 'VALIDADA') {
      patch.aprobada_at = new Date().toISOString();
    }
    const { data, error } = await db.from('funerarias').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as FunerariaAdminDTO;
  }

  async updateDetails(id: string, patch: Partial<FunerariaAdminDTO>): Promise<FunerariaAdminDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('funerarias').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as FunerariaAdminDTO;
  }
}

export class SupabaseDifuntoRepository implements DifuntoRepositoryPort {
  private mapPublic(row: any, donacionesCount?: number): PublicDifuntoDTO {
    return {
      id: row.id,
      codigo_difunto: row.codigo_difunto,
      nombre_completo: row.nombre_completo,
      familia: row.familia,
      fecha_nacimiento: row.fecha_nacimiento,
      fecha_deceso: row.fecha_deceso,
      foto_url: row.foto_url,
      funeraria_nombre: row.funerarias?.nombre || 'Funeraria Aliada',
      funeraria_logo_url: row.funerarias?.logo_url || null,
      velorio_activo: Boolean(row.velorio_activo),
      donaciones_abiertas: Boolean(row.donaciones_abiertas),
      donaciones_count: donacionesCount,
    };
  }

  async create(input: RegisterDifuntoInput & { funeraria_id: string; codigo_difunto: string; foto_url: string | null }): Promise<DifuntoAdminDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('difuntos')
      .insert({
        codigo_difunto: input.codigo_difunto,
        funeraria_id: input.funeraria_id,
        nombre_completo: input.nombre_completo,
        familia: input.familia,
        fecha_nacimiento: input.fecha_nacimiento,
        fecha_deceso: input.fecha_deceso,
        foto_url: input.foto_url,
        beneficiario_nombre: input.beneficiario_nombre,
        banco_familia: input.banco_familia,
        clabe_familia: input.clabe_familia,
        velorio_activo: true,
        donaciones_abiertas: true,
      })
      .select('*, funerarias(nombre, logo_url)')
      .single();

    if (error) throw new Error(`Error registrando difunto: ${error.message}`);
    return {
      ...this.mapPublic(data, 0),
      funeraria_id: data.funeraria_id,
      beneficiario_nombre: data.beneficiario_nombre,
      banco_familia: data.banco_familia,
      clabe_familia: data.clabe_familia,
      mp_beneficiary_id: data.mp_beneficiary_id,
      total_recaudado: 0,
      total_pendiente_liquidar: 0,
      created_at: data.created_at,
    };
  }

  async findPublicForDonaciones(): Promise<PublicDifuntoDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('difuntos')
      .select('*, funerarias(nombre, logo_url)')
      .or('velorio_activo.eq.true,donaciones_abiertas.eq.true')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((r) => this.mapPublic(r));
  }

  async findPublicForMemoriales(): Promise<PublicDifuntoDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('difuntos')
      .select('*, funerarias(nombre, logo_url), donaciones(id, estado, visible_memorial)')
      .eq('velorio_activo', true)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((r: any) => {
      const paidVisible = (r.donaciones || []).filter(
        (d: any) => d.estado === 'PAGADO' && d.visible_memorial !== false
      ).length;
      return this.mapPublic(r, paidVisible);
    });
  }

  async findPublicById(id: string): Promise<PublicDifuntoDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('difuntos')
      .select('*, funerarias(nombre, logo_url)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? this.mapPublic(data) : null;
  }

  async findAllAdmin(): Promise<DifuntoAdminDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('difuntos')
      .select('*, funerarias(nombre, logo_url), donaciones(monto_base, estado, liquidado_familia)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((r: any) => {
      const paid = (r.donaciones || []).filter((d: any) => d.estado === 'PAGADO');
      const totalRecaudado = paid.reduce((acc: number, d: any) => acc + Number(d.monto_base || 0), 0);
      const totalPendiente = paid
        .filter((d: any) => !d.liquidado_familia)
        .reduce((acc: number, d: any) => acc + Number(d.monto_base || 0), 0);
      return {
        ...this.mapPublic(r, paid.length),
        funeraria_id: r.funeraria_id,
        beneficiario_nombre: r.beneficiario_nombre,
        banco_familia: r.banco_familia,
        clabe_familia: r.clabe_familia,
        mp_beneficiary_id: r.mp_beneficiary_id,
        total_recaudado: Number(totalRecaudado.toFixed(2)),
        total_pendiente_liquidar: Number(totalPendiente.toFixed(2)),
        created_at: r.created_at,
      };
    });
  }

  async findByIdAdmin(id: string): Promise<DifuntoAdminDTO | null> {
    const all = await this.findAllAdmin();
    return all.find((d) => d.id === id) || null;
  }

  async updateFlags(
    id: string,
    patch: { velorio_activo?: boolean; donaciones_abiertas?: boolean; mp_beneficiary_id?: string | null }
  ): Promise<DifuntoAdminDTO> {
    const db = getSupabaseAdmin();
    const { error } = await db.from('difuntos').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    const updated = await this.findByIdAdmin(id);
    if (!updated) throw new Error('Difunto no encontrado tras actualizar.');
    return updated;
  }
}

export class SupabaseCoronaRepository implements CoronaRepositoryPort {
  private map(r: any): CoronaDTO {
    return {
      id: r.id,
      nombre: r.nombre,
      descripcion: r.descripcion || '',
      precio_min: Number(r.precio_min),
      precio_max: Number(r.precio_max),
      imagen_url: r.imagen_url,
      orden: Number(r.orden || 0),
      activa: Boolean(r.activa),
    };
  }

  async findActive(): Promise<CoronaDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('coronas')
      .select('*')
      .eq('activa', true)
      .order('orden', { ascending: true })
      .order('precio_min', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((r) => this.map(r));
  }

  async findAll(): Promise<CoronaDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('coronas')
      .select('*')
      .order('orden', { ascending: true })
      .order('precio_min', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((r) => this.map(r));
  }

  async findById(id: string): Promise<CoronaDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('coronas').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? this.map(data) : null;
  }

  async findForAmount(montoBase: number): Promise<CoronaDTO | null> {
    const active = await this.findActive();
    if (active.length === 0) return null;
    const match = active.find((c) => montoBase >= c.precio_min && montoBase <= c.precio_max);
    if (match) return match;
    if (montoBase > active[active.length - 1].precio_max) return active[active.length - 1];
    return active[0];
  }

  async create(input: UpsertCoronaInput & { imagen_url: string }): Promise<CoronaDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('coronas')
      .insert({
        nombre: input.nombre,
        descripcion: input.descripcion,
        precio_min: input.precio_min,
        precio_max: input.precio_max,
        imagen_url: input.imagen_url,
        orden: input.orden,
        activa: input.activa,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return this.map(data);
  }

  async update(id: string, input: Partial<UpsertCoronaInput> & { imagen_url?: string }): Promise<CoronaDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('coronas').update(input).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return this.map(data);
  }

  async delete(id: string): Promise<void> {
    const db = getSupabaseAdmin();
    const { error } = await db.from('coronas').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
}

export class SupabaseDonacionRepository implements DonacionRepositoryPort {
  private mapAdmin(r: any): DonacionAdminDTO {
    return {
      id: r.id,
      donacion_ref: r.donacion_ref,
      difunto_id: r.difunto_id,
      difunto_nombre: r.difuntos?.nombre_completo || 'Difunto',
      difunto_familia: r.difuntos?.familia || '',
      funeraria_nombre: r.difuntos?.funerarias?.nombre || '',
      corona_nombre: r.corona_nombre,
      corona_imagen_url: r.corona_imagen_url,
      nombre_donante: r.nombre_donante,
      email_donante: r.email_donante,
      mensaje: r.mensaje,
      monto_base: Number(r.monto_base),
      comision: Number(r.comision),
      iva: Number(r.iva),
      monto_total: Number(r.monto_total),
      mp_payment_id: r.mp_payment_id,
      estado: r.estado,
      fecha_pago: r.fecha_pago,
      liquidado_familia: Boolean(r.liquidado_familia),
      fecha_liquidacion: r.fecha_liquidacion,
      visible_memorial: Boolean(r.visible_memorial),
      created_at: r.created_at,
    };
  }

  async create(input: CreateDonacionRecordInput): Promise<DonacionAdminDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('donaciones')
      .insert({
        ...input,
        estado: 'PENDIENTE',
      })
      .select('*, difuntos(nombre_completo, familia, funerarias(nombre))')
      .single();
    if (error) throw new Error(`Error guardando donación: ${error.message}`);
    return this.mapAdmin(data);
  }

  async findByRef(ref: string): Promise<DonacionAdminDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('donaciones')
      .select('*, difuntos(nombre_completo, familia, funerarias(nombre))')
      .eq('donacion_ref', ref)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? this.mapAdmin(data) : null;
  }

  async findByMpPaymentId(mpPaymentId: string): Promise<DonacionAdminDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('donaciones')
      .select('*, difuntos(nombre_completo, familia, funerarias(nombre))')
      .eq('mp_payment_id', mpPaymentId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? this.mapAdmin(data) : null;
  }

  async markPaymentResult(params: {
    donacion_ref: string;
    estado: DonacionEstado;
    mp_payment_id: string;
    fecha_pago: string | null;
  }): Promise<DonacionAdminDTO | null> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('donaciones')
      .update({
        estado: params.estado,
        mp_payment_id: params.mp_payment_id,
        fecha_pago: params.fecha_pago,
      })
      .eq('donacion_ref', params.donacion_ref)
      .select('*, difuntos(nombre_completo, familia, funerarias(nombre))')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? this.mapAdmin(data) : null;
  }

  async findPaidForMemorial(difuntoId: string): Promise<PublicDonacionMemorialDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('donaciones')
      .select('id, nombre_donante, corona_nombre, corona_imagen_url, mensaje, fecha_pago')
      .eq('difunto_id', difuntoId)
      .eq('estado', 'PAGADO')
      .eq('visible_memorial', true)
      .order('fecha_pago', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as PublicDonacionMemorialDTO[];
  }

  async findAllAdmin(filters?: { difunto_id?: string; estado?: string }): Promise<DonacionAdminDTO[]> {
    const db = getSupabaseAdmin();
    let query = db
      .from('donaciones')
      .select('*, difuntos(nombre_completo, familia, funerarias(nombre))')
      .order('created_at', { ascending: false });
    if (filters?.difunto_id) query = query.eq('difunto_id', filters.difunto_id);
    if (filters?.estado) query = query.eq('estado', filters.estado);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map((r) => this.mapAdmin(r));
  }

  async updateModeration(
    id: string,
    patch: { visible_memorial?: boolean; liquidado_familia?: boolean }
  ): Promise<DonacionAdminDTO> {
    const db = getSupabaseAdmin();
    const updatePayload: Record<string, unknown> = { ...patch };
    if (patch.liquidado_familia === true) {
      updatePayload.fecha_liquidacion = new Date().toISOString();
    } else if (patch.liquidado_familia === false) {
      updatePayload.fecha_liquidacion = null;
    }
    const { data, error } = await db
      .from('donaciones')
      .update(updatePayload)
      .eq('id', id)
      .select('*, difuntos(nombre_completo, familia, funerarias(nombre))')
      .single();
    if (error) throw new Error(error.message);
    return this.mapAdmin(data);
  }

  async markBatchLiquidado(difuntoId: string): Promise<number> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('donaciones')
      .update({ liquidado_familia: true, fecha_liquidacion: new Date().toISOString() })
      .eq('difunto_id', difuntoId)
      .eq('estado', 'PAGADO')
      .eq('liquidado_familia', false)
      .select('id');
    if (error) throw new Error(error.message);
    return (data || []).length;
  }

  async getDashboardMetrics(): Promise<DashboardMetricsDTO> {
    const db = getSupabaseAdmin();
    const [donRes, difRes, funRes] = await Promise.all([
      db.from('donaciones').select('monto_base, comision, estado, liquidado_familia'),
      db.from('difuntos').select('velorio_activo'),
      db.from('funerarias').select('status'),
    ]);
    if (donRes.error) throw new Error(donRes.error.message);
    if (difRes.error) throw new Error(difRes.error.message);
    if (funRes.error) throw new Error(funRes.error.message);

    const paid = (donRes.data || []).filter((d) => d.estado === 'PAGADO');
    const totalBase = paid.reduce((s, d) => s + Number(d.monto_base || 0), 0);
    const totalComision = paid.reduce((s, d) => s + Number(d.comision || 0), 0);
    const pendienteLiquidar = paid
      .filter((d) => !d.liquidado_familia)
      .reduce((s, d) => s + Number(d.monto_base || 0), 0);

    return {
      total_recaudado_base: Number(totalBase.toFixed(2)),
      total_comisiones: Number(totalComision.toFixed(2)),
      donaciones_pagadas: paid.length,
      velorios_activos: (difRes.data || []).filter((d) => d.velorio_activo).length,
      funerarias_validadas: (funRes.data || []).filter((f) => f.status === 'VALIDADA').length,
      funerarias_pendientes: (funRes.data || []).filter((f) => f.status === 'PENDIENTE').length,
      monto_pendiente_liquidar: Number(pendienteLiquidar.toFixed(2)),
    };
  }
}

export class SupabaseBotRepository implements BotRepositoryPort {
  async upsertContact(params: {
    remote_jid: string;
    telefono: string;
    nombre?: string | null;
    ultimo_mensaje?: string;
  }): Promise<BotContactDTO> {
    const db = getSupabaseAdmin();
    const { data: existing } = await db
      .from('bot_contacts')
      .select('*')
      .eq('remote_jid', params.remote_jid)
      .maybeSingle();

    if (existing) {
      const { data, error } = await db
        .from('bot_contacts')
        .update({
          nombre: params.nombre || existing.nombre,
          ultimo_mensaje: params.ultimo_mensaje ?? existing.ultimo_mensaje,
          ultimo_mensaje_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as BotContactDTO;
    }

    const { data, error } = await db
      .from('bot_contacts')
      .insert({
        remote_jid: params.remote_jid,
        telefono: params.telefono,
        nombre: params.nombre || null,
        ultimo_mensaje: params.ultimo_mensaje || null,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as BotContactDTO;
  }

  async findAllContacts(): Promise<BotContactDTO[]> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('bot_contacts')
      .select('*')
      .order('ultimo_mensaje_at', { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data || []) as BotContactDTO[];
  }

  async updateContactFlags(id: string, patch: { es_spam?: boolean; bot_pausado?: boolean }): Promise<BotContactDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('bot_contacts').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(error.message);
    return data as BotContactDTO;
  }

  async saveMessage(contactId: string, role: 'user' | 'assistant', content: string): Promise<void> {
    const db = getSupabaseAdmin();
    const { error } = await db.from('bot_messages').insert({ contact_id: contactId, role, content });
    if (error) throw new Error(error.message);
  }

  async getRecentMessages(contactId: string, limit: number): Promise<Array<{ role: 'user' | 'assistant'; content: string }>> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('bot_messages')
      .select('role, content')
      .eq('contact_id', contactId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return ((data || []) as Array<{ role: 'user' | 'assistant'; content: string }>).reverse();
  }
}

export class SupabaseSettingsRepository implements SettingsRepositoryPort {
  async get(): Promise<PlatformSettingsDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from('platform_settings').select('*').eq('id', 1).single();
    if (error) {
      return {
        whatsapp_numero: '8714082090',
        comision_porcentaje: 10,
        iva_porcentaje: 16,
        bot_activo: true,
        bot_system_prompt:
          'Eres el asistente oficial de Blume 🕊️. Ayuda con empatía y comparte los enlaces de blumecondolencias.cloud.',
        updated_at: new Date().toISOString(),
      };
    }
    return {
      whatsapp_numero: data.whatsapp_numero,
      comision_porcentaje: Number(data.comision_porcentaje),
      iva_porcentaje: Number(data.iva_porcentaje),
      bot_activo: Boolean(data.bot_activo),
      bot_system_prompt: data.bot_system_prompt,
      updated_at: data.updated_at,
    };
  }

  async update(input: UpdateSettingsInput): Promise<PlatformSettingsDTO> {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from('platform_settings')
      .upsert({ id: 1, ...input })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return {
      whatsapp_numero: data.whatsapp_numero,
      comision_porcentaje: Number(data.comision_porcentaje),
      iva_porcentaje: Number(data.iva_porcentaje),
      bot_activo: Boolean(data.bot_activo),
      bot_system_prompt: data.bot_system_prompt,
      updated_at: data.updated_at,
    };
  }
}
