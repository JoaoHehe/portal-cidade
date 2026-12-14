package portal.prefeitura;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import portal.ocorrencia.Prioridade;
import portal.ocorrencia.StatusOcorrencia;
import portal.ocorrencia.dto.OcorrenciaDetalheResponse;
import portal.ocorrencia.dto.OcorrenciaResponse;
import portal.prefeitura.dto.AtualizarOcorrenciaRequest;
import portal.prefeitura.dto.DashboardResumoResponse;

@RestController
@RequestMapping("/api/prefeitura")
@PreAuthorize("hasAnyRole('FUNCIONARIO', 'ADMIN')")
public class PrefeituraController {
    private final PrefeituraService service;

    public PrefeituraController(PrefeituraService service) { this.service = service; }

    @GetMapping("/resumo")
    public DashboardResumoResponse resumo() { return service.resumo(); }

    @GetMapping("/ocorrencias")
    public List<OcorrenciaResponse> listar(@RequestParam(required = false) StatusOcorrencia status,
            @RequestParam(required = false) Prioridade prioridade,
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) String bairro) {
        return service.listar(status, prioridade, categoriaId, bairro);
    }

    @GetMapping("/ocorrencias/{id}")
    public OcorrenciaDetalheResponse detalhar(@PathVariable Long id) { return service.detalhar(id); }

    @PatchMapping("/ocorrencias/{id}")
    public OcorrenciaResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @RequestBody AtualizarOcorrenciaRequest dados) {
        return service.atualizar(id, ((Number) jwt.getClaim("id")).longValue(), dados);
    }
}
