# Portal do Cidadão de Timbaúba

MVP web exclusivo para Timbaúba, Pernambuco, para registrar ocorrências urbanas e acompanhar a triagem da Prefeitura de Timbaúba. A aplicação inclui frontend Angular, API Spring Boot e PostgreSQL.

## Iniciar com Docker

Requer Docker Desktop com Compose. No PowerShell, defina uma chave JWT local com pelo menos 32 caracteres:

```powershell
$env:APP_JWT_SEGREDO = 'uma-chave-local-com-mais-de-32-caracteres'
docker compose up --build
```

Acesse o portal em http://localhost:8080. A API também fica disponível em http://localhost:8081. O banco permanece interno à rede Compose e os dados são guardados no volume `dados-banco`.

## Acessos para demonstração

- Administrador: `admin@timbauba.example` / `admin123`
- Secretaria de Obras: `obras@timbauba.example` / `func123`
- Iluminação Pública: `iluminacao@timbauba.example` / `func123`
- Cidadão (ocorrências de exemplo): `cidadao@timbauba.example` / `cidadao123`

Cidadãos de Timbaúba podem criar uma conta pela tela inicial. O mapa e os exemplos usam bairros do município, como Centro, Ozanam e Timbaubinha. O banco é preenchido pelas migrations Flyway e pelos dados iniciais da aplicação.

## Rodar frontend e backend separadamente

1. Defina `$env:APP_JWT_SEGREDO` como no passo do Docker e inicie somente o PostgreSQL com `docker compose up banco`.
2. Configure Java 21 e Maven; rode a API na pasta `backend` com `mvn spring-boot:run`.
3. Na pasta `frontend`, rode `npm ci` e `npm start`.
4. Acesse http://localhost:4200. O frontend chama a API em `http://localhost:8081`.

## Escopo do MVP

- Cadastro e login de cidadãos com JWT.
- Registro de ocorrência com categoria, descrição, bairro, endereço obrigatório e localização no mapa; envio de até cinco fotos por ocorrência.
- Lista e acompanhamento das próprias solicitações.
- Painel da prefeitura com indicadores, mapa, filtros por status, prioridade, categoria e bairro.
- Detalhes, histórico e atualização de status/prioridade por funcionário ou administrador.
- API administrativa protegida para os perfis `FUNCIONARIO` e `ADMIN`.

O painel usa as ocorrências cadastradas; relatórios avançados, equipes, comentários e encaminhamento departamental ficam para a próxima etapa.
