package portal.prefeitura.dto;

import portal.ocorrencia.Prioridade;
import portal.ocorrencia.StatusOcorrencia;

public record AtualizarOcorrenciaRequest(StatusOcorrencia status, Prioridade prioridade, String observacao) {}
