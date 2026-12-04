-- Guarda a etapa mais avançada que cada negócio já alcançou (0 contato,
-- 1 proposta, 2 negociação, 3 ganho), para o funil de conversão.
alter table fin_negocios add column if not exists maior_etapa int not null default 0;
update fin_negocios set maior_etapa = case etapa when 'proposta' then 1 when 'negociacao' then 2 when 'ganho' then 3 else maior_etapa end
 where etapa in ('proposta','negociacao','ganho') and maior_etapa < case etapa when 'proposta' then 1 when 'negociacao' then 2 else 3 end;
