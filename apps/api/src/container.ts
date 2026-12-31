import { BlumeUseCases } from './application/BlumeUseCases';
import { OpenAiAdapter } from './infrastructure/ai/OpenAiAdapter';
import { HostingerMailerAdapter } from './infrastructure/mail/HostingerMailerAdapter';
import { MercadoPagoAdapter } from './infrastructure/payments/MercadoPagoAdapter';
import {
  SupabaseBotRepository,
  SupabaseCoronaRepository,
  SupabaseDifuntoRepository,
  SupabaseDonacionRepository,
  SupabaseFunerariaRepository,
  SupabaseSettingsRepository,
} from './infrastructure/persistence/SupabaseRepositories';
import { SupabaseStorageAdapter } from './infrastructure/storage/SupabaseStorageAdapter';
import { EvolutionApiAdapter } from './infrastructure/whatsapp/EvolutionApiAdapter';

export const repositories = {
  funerarias: new SupabaseFunerariaRepository(),
  difuntos: new SupabaseDifuntoRepository(),
  coronas: new SupabaseCoronaRepository(),
  donaciones: new SupabaseDonacionRepository(),
  bot: new SupabaseBotRepository(),
  settings: new SupabaseSettingsRepository(),
};

export const services = {
  storage: new SupabaseStorageAdapter(),
  payments: new MercadoPagoAdapter(),
  mailer: new HostingerMailerAdapter(),
  ai: new OpenAiAdapter(),
  whatsapp: new EvolutionApiAdapter(),
};

export const blumeUseCases = new BlumeUseCases({
  ...repositories,
  ...services,
});
