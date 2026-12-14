-- Corrige as referências cartográficas das ocorrências de demonstração.
UPDATE localizacao l
SET latitude = -7.5052463,
    longitude = -35.3122018,
    endereco = 'Praça Siqueira Campos, Centro, Timbaúba - PE'
FROM ocorrencia o
WHERE o.localizacao_id = l.id AND o.protocolo = 'DEMO-TIM-001';

UPDATE localizacao l
SET latitude = -7.4972783,
    longitude = -35.3089575,
    endereco = 'Rua Luiz Gonzaga, Ozanam, Timbaúba - PE'
FROM ocorrencia o
WHERE o.localizacao_id = l.id AND o.protocolo = 'DEMO-TIM-002';

UPDATE localizacao l
SET latitude = -7.4971414,
    longitude = -35.3190465,
    endereco = 'Área do pontilhão, Timbaubinha, Timbaúba - PE'
FROM ocorrencia o
WHERE o.localizacao_id = l.id AND o.protocolo = 'DEMO-TIM-003';

UPDATE localizacao l
SET latitude = -7.5092910,
    longitude = -35.3211660,
    endereco = 'Rua do Cruzeiro, Alto do Cruzeiro, Timbaúba - PE'
FROM ocorrencia o
WHERE o.localizacao_id = l.id AND o.protocolo = 'DEMO-TIM-004';

-- Preenche registros antigos com o bairro como referência e exige endereço em novos registros.
UPDATE localizacao
SET endereco = concat_ws(', ', nullif(btrim(bairro), ''), 'Timbaúba - PE')
WHERE endereco IS NULL OR btrim(endereco) = '';

ALTER TABLE localizacao ALTER COLUMN endereco SET NOT NULL;
ALTER TABLE localizacao ADD CONSTRAINT ck_localizacao_endereco_nao_vazio CHECK (length(btrim(endereco)) > 0);
