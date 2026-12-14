-- Personaliza os dados iniciais do MVP para Timbaúba (PE).
UPDATE departamento SET nome = 'Secretaria Municipal de Obras e Infraestrutura de Timbaúba' WHERE sigla = 'SEINFRA';
UPDATE departamento SET nome = 'Iluminação Pública de Timbaúba' WHERE sigla = 'ILUMIN';
UPDATE departamento SET nome = 'Serviços Urbanos e Limpeza de Timbaúba' WHERE sigla = 'LIMPURB';
UPDATE departamento SET nome = 'Departamento de Trânsito de Timbaúba' WHERE sigla = 'TRANSIT';
UPDATE departamento SET nome = 'Saneamento de Timbaúba' WHERE sigla = 'SANEAM';
UPDATE departamento SET nome = 'Meio Ambiente de Timbaúba' WHERE sigla = 'SEMAM';

UPDATE equipe SET nome = 'Equipe Tapa-Buraco de Timbaúba' WHERE nome = 'Equipe Tapa-Buraco';
UPDATE equipe SET nome = 'Equipe de Calçadas e Praças de Timbaúba' WHERE nome = 'Equipe Calçadas e Praças';
UPDATE equipe SET nome = 'Equipe de Postes e Lâmpadas de Timbaúba' WHERE nome = 'Equipe Postes e Lâmpadas';
UPDATE equipe SET nome = 'Equipe de Coleta de Timbaúba' WHERE nome = 'Equipe Coleta Especial';
UPDATE equipe SET nome = 'Equipe de Sinalização de Timbaúba' WHERE nome = 'Equipe Sinalização';
UPDATE equipe SET nome = 'Equipe de Esgoto e Galerias de Timbaúba' WHERE nome = 'Equipe Esgoto e Galerias';
UPDATE equipe SET nome = 'Equipe de Poda e Arborização de Timbaúba' WHERE nome = 'Equipe Poda e Arborização';

UPDATE usuario SET nome = 'Administração de Timbaúba', email = 'admin@timbauba.example' WHERE email = 'admin@prefeitura.com';
UPDATE usuario SET nome = 'Equipe de Obras de Timbaúba', email = 'obras@timbauba.example' WHERE email = 'carlos@prefeitura.com';
UPDATE usuario SET nome = 'Equipe de Iluminação de Timbaúba', email = 'iluminacao@timbauba.example' WHERE email = 'ana@prefeitura.com';

-- Remove somente os quatro pontos de demonstração fictícios da migration V4.
DELETE FROM ponto_critico WHERE nome IN (
    'Escola Municipal Machado de Assis',
    'Hospital Municipal Boa Vida',
    'Creche Pequenos Passos',
    'Terminal Integrado Central'
);
