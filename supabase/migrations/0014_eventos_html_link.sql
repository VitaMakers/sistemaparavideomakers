-- Guarda o link do compromisso no Google, para abrir direto de lá.
alter table eventos add column if not exists html_link text;
