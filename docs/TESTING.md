# Guia de testes (novos recursos)

Este roteiro valida os recursos de catálogo, execuções temporárias, exportação e configurações.

## Pré-requisitos

- Backend e Frontend rodando.
- Migração `Backend/db/2026-01-31-leads-catalog-runs-settings.sql` aplicada no Supabase.
- `APP_ENCRYPTION_KEY` definida no `.env` do backend.
- Acesso ao app (login).

## 1) Configurações (chave, limites, retenção)

1. Abra `Configurações`.
2. Informe uma nova chave do Google Places (campo senha) e salve.
3. Ajuste `Maximo de leads por execucao` e `Retencao`.
4. Salve e recarregue a página.

✅ Esperado:
- Mensagem de sucesso.
- A chave fica mascarada no placeholder.
- Retenção e limite persistem após recarregar.

## 2) Nova busca (catálogo e somente novos)

1. Abra `Nova Busca`.
2. Preencha cidade, tipo e quantidade.
3. Execute com `Somente novos Place IDs` desmarcado.
4. Execute novamente com o mesmo filtro e `Somente novos Place IDs` marcado.

✅ Esperado:
- Execução 1 retorna leads normalmente.
- Execução 2 retorna apenas IDs inéditos (possível zero).
- Contadores “Novos IDs” e “Reaproveitados” atualizam.

## 3) Resultados temporários e expiração

1. Vá em `Resultados`.
2. Verifique o banner de expiração.
3. Clique em `Baixar Excel`.

✅ Esperado:
- Mostra “Expira em X dia(s)”.
- O arquivo CSV é baixado (abrível no Excel).

## 4) Exportação por execução (backend)

1. Acesse a rota: `GET /api/leads/runs/:runId/export`.
2. Use um `runId` da execução recente.

✅ Esperado:
- CSV gerado sob demanda.
- Se a execução estiver expirada, retorna erro “Execucao expirada”.

## 5) Base de Leads (catálogo permanente)

1. Abra `Base de Leads`.
2. Selecione um range (7/30/90 dias).
3. Use filtros (tipo/cidade/estado/período) e clique `Baixar Excel`.

✅ Esperado:
- Tabela mostra totais por tipo.
- Exportação gera CSV consolidado por Place IDs do catálogo.
- Dados sensíveis só aparecem no arquivo exportado.

## 6) Dashboard / Histórico

1. Abra `Dashboard`.
2. Veja execuções recentes e métricas.

✅ Esperado:
- Executa e atualiza em tempo real via SSE.
- Custo e contagens correspondem à última execução.

## 7) Limpeza automática (expiração)

1. Aguarde após `retentionDays` ou altere manualmente no banco para expirar.
2. Tente exportar um run expirado.

✅ Esperado:
- Execução expirada não exporta.
- Registros de `lead_runs`/`lead_run_places` são removidos pelo cleanup.

## Checklist rápido (LGPD/Google)

- Nenhum dado sensível salvo permanentemente no banco.
- Apenas `place_id` e metadados persistem.
- CSV é gerado sob demanda e não é armazenado.
- Expiração bloqueia downloads.
