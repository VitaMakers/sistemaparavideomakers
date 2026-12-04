-- Marca eventos de "dia inteiro" (vindos do Google: start.date em vez de start.dateTime).
-- Serve para esconder o horário e para tratar o fim como exclusivo ao desenhar o evento
-- ao longo dos dias que ele cobre.
alter table eventos add column if not exists dia_inteiro boolean not null default false;
