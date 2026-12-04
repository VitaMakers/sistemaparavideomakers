-- Guarda o id do evento criado no Google a partir de um compromisso da Tona
-- (sentido Tona -> Google). Diferente de google_id, que marca os eventos
-- puxados do Google (sentido Google -> Tona).
alter table eventos add column if not exists google_sync_id text;
