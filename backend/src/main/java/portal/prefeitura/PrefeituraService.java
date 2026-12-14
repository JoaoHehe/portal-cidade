package portal.prefeitura;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import portal.erro.RegraDeNegocioException;
import portal.ocorrencia.*;
import portal.ocorrencia.dto.*;
import portal.prefeitura.dto.AtualizarOcorrenciaRequest;
import portal.prefeitura.dto.DashboardResumoResponse;
import portal.usuario.UsuarioRepository;

@Service
public class PrefeituraService {
    private final OcorrenciaRepository ocorrencias;
    private final HistoricoStatusRepository historicos;
    private final FotoRepository fotos;
    private final ConfirmacaoRepository confirmacoes;
    private final UsuarioRepository usuarios;

    public PrefeituraService(OcorrenciaRepository ocorrencias, HistoricoStatusRepository historicos,
            FotoRepository fotos, ConfirmacaoRepository confirmacoes, UsuarioRepository usuarios) {
        this.ocorrencias = ocorrencias;
        this.historicos = historicos;
        this.fotos = fotos;
        this.confirmacoes = confirmacoes;
        this.usuarios = usuarios;
    }

    @Transactional(readOnly = true)
    public List<OcorrenciaResponse> listar(StatusOcorrencia status, Prioridade prioridade,
            Long categoriaId, String bairro) {
        String bairroFiltro = bairro == null ? "" : bairro.trim().toLowerCase();
        return ocorrencias.findAll().stream()
                .filter(o -> status == null || o.getStatus() == status)
                .filter(o -> prioridade == null || o.getPrioridade() == prioridade)
                .filter(o -> categoriaId == null || o.getCategoria().getId().equals(categoriaId))
                .filter(o -> bairroFiltro.isEmpty() || o.getLocalizacao().getBairro().toLowerCase().contains(bairroFiltro))
                .sorted(Comparator.comparing(Ocorrencia::getCriadoEm).reversed())
                .map(this::paraResponse).toList();
    }

    @Transactional(readOnly = true)
    public DashboardResumoResponse resumo() {
        List<Ocorrencia> todos = ocorrencias.findAll();
        return new DashboardResumoResponse(todos.size(), contar(todos, StatusOcorrencia.RECEBIDO),
                contar(todos, StatusOcorrencia.EM_ANALISE),
                todos.stream().filter(o -> o.getPrioridade() == Prioridade.URGENTE).count(),
                contar(todos, StatusOcorrencia.RESOLVIDO));
    }

    @Transactional(readOnly = true)
    public OcorrenciaDetalheResponse detalhar(Long id) {
        Ocorrencia o = buscar(id);
        List<FotoResponse> fotosDaOcorrencia = fotos.findByOcorrenciaIdOrderByEnviadoEmAsc(id).stream()
                .map(f -> new FotoResponse(f.getId(), f.getTipo(), f.getEnviadoEm(), "/api/fotos/" + f.getId() + "/arquivo"))
                .toList();
        List<HistoricoResponse> historico = historicos.findByOcorrenciaIdOrderByCriadoEmAsc(id).stream()
                .map(h -> new HistoricoResponse(h.getStatusAnterior(), h.getStatusNovo(), h.getObservacao(),
                        h.getUsuario().getNome(), h.getCriadoEm())).toList();
        return new OcorrenciaDetalheResponse(paraResponse(o), fotosDaOcorrencia, historico);
    }

    @Transactional
    public OcorrenciaResponse atualizar(Long id, Long usuarioId, AtualizarOcorrenciaRequest dados) {
        if (dados.status() == null && dados.prioridade() == null)
            throw new RegraDeNegocioException("Informe um status ou prioridade para atualizar");
        Ocorrencia o = buscar(id);
        if (dados.status() != null && dados.status() != o.getStatus()) {
            HistoricoStatus h = new HistoricoStatus();
            h.setOcorrencia(o);
            h.setStatusAnterior(o.getStatus());
            h.setStatusNovo(dados.status());
            h.setUsuario(usuarios.findById(usuarioId).orElseThrow(() ->
                    new RegraDeNegocioException("Usuário não encontrado", HttpStatus.NOT_FOUND)));
            h.setObservacao(dados.observacao() == null || dados.observacao().isBlank()
                    ? "Status atualizado pela prefeitura" : dados.observacao().trim());
            historicos.save(h);
            o.setStatus(dados.status());
            o.setResolvidoEm(dados.status() == StatusOcorrencia.RESOLVIDO ? LocalDateTime.now() : null);
        }
        if (dados.prioridade() != null) o.setPrioridade(dados.prioridade());
        ocorrencias.save(o);
        return paraResponse(o);
    }

    private long contar(List<Ocorrencia> lista, StatusOcorrencia status) {
        return lista.stream().filter(o -> o.getStatus() == status).count();
    }

    private Ocorrencia buscar(Long id) {
        return ocorrencias.findById(id).orElseThrow(() ->
                new RegraDeNegocioException("Ocorrência não encontrada", HttpStatus.NOT_FOUND));
    }

    private OcorrenciaResponse paraResponse(Ocorrencia o) {
        return new OcorrenciaResponse(o.getId(), o.getProtocolo(), o.getTitulo(), o.getDescricao(),
                o.getCategoria().getNome(), o.getStatus(), o.getPrioridade(), o.getLocalizacao().getLatitude(),
                o.getLocalizacao().getLongitude(), o.getLocalizacao().getEndereco(), o.getLocalizacao().getBairro(),
                o.getCriadoEm(), confirmacoes.countByOcorrenciaId(o.getId()));
    }
}
