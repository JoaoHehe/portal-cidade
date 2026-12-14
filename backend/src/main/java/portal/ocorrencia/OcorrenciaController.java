package portal.ocorrencia;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import org.springframework.web.multipart.MultipartFile;
import portal.ocorrencia.dto.*;

@RestController
@RequestMapping("/api/ocorrencias")
public class OcorrenciaController {

    private final OcorrenciaService ocorrenciaService;
    private final FotoService fotoService;
    private final GeocodificadorEnderecoService geocodificadorEnderecoService;

    public OcorrenciaController(OcorrenciaService ocorrenciaService,
                                FotoService fotoService,
                                GeocodificadorEnderecoService geocodificadorEnderecoService) {
        this.ocorrenciaService = ocorrenciaService;
        this.fotoService = fotoService;
        this.geocodificadorEnderecoService = geocodificadorEnderecoService;
    }

    @GetMapping("/localizar-endereco")
    public PontoGeocodificadoResponse localizarEndereco(@RequestParam String endereco,
                                                       @RequestParam(required = false) String bairro) {
        return geocodificadorEnderecoService.localizar(endereco, bairro);
    }

    // POST /api/ocorrencias  ->  registrar uma nova ocorrência
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OcorrenciaResponse criar(@AuthenticationPrincipal Jwt jwt,
                                    @Valid @RequestBody CriarOcorrenciaRequest dados) {
        return ocorrenciaService.criar(idDoUsuario(jwt), dados);
    }

    // GET /api/ocorrencias/minhas  ->  as ocorrências de quem está logado
    @GetMapping("/minhas")
    public List<OcorrenciaResponse> minhas(@AuthenticationPrincipal Jwt jwt) {
        return ocorrenciaService.listarDoCidadao(idDoUsuario(jwt));
    }

    // GET /api/ocorrencias/{id}  ->  abrir uma ocorrência (com fotos e histórico)
    @GetMapping("/{id}")
    public OcorrenciaDetalheResponse detalhar(@AuthenticationPrincipal Jwt jwt,
                                              @PathVariable Long id) {
        return ocorrenciaService.detalhar(id, idDoUsuario(jwt));
    }

    // POST /api/ocorrencias/{id}/fotos  ->  enviar uma foto "antes"
    // O arquivo vai no campo de formulário chamado "arquivo"
    @PostMapping("/{id}/fotos")
    @ResponseStatus(HttpStatus.CREATED)
    public FotoResponse enviarFoto(@AuthenticationPrincipal Jwt jwt,
                                   @PathVariable Long id,
                                   @RequestParam("arquivo") MultipartFile arquivo) {
        return fotoService.enviarFotoAntes(id, idDoUsuario(jwt), arquivo);
    }

    // O id vem de DENTRO do token, nunca do JSON enviado pelo usuário.
    // Se viesse do JSON, qualquer pessoa poderia registrar ocorrências
    // "em nome" de outra, bastando trocar o número.
    private Long idDoUsuario(Jwt jwt) {
        Number id = jwt.getClaim("id");
        return id.longValue();
    }

    // GET /api/ocorrencias/proximas?latitude=..&longitude=..&categoriaId=..
    // O app chama isso ANTES de registrar, para avisar: "já existe uma
    // ocorrência parecida aqui perto, quer confirmar a existente?"
    @GetMapping("/proximas")
    public List<OcorrenciaProximaResponse> proximas(@RequestParam double latitude,
                                                    @RequestParam double longitude,
                                                    @RequestParam Long categoriaId) {
        return ocorrenciaService.buscarProximas(latitude, longitude, categoriaId);
    }

    // POST /api/ocorrencias/{id}/confirmar  ->  "isso também me afeta"
    @PostMapping("/{id}/confirmar")
    @ResponseStatus(HttpStatus.CREATED)
    public ConfirmacaoResponse confirmar(@AuthenticationPrincipal Jwt jwt,
                                         @PathVariable Long id) {
        return ocorrenciaService.confirmar(id, idDoUsuario(jwt));
    }
}
