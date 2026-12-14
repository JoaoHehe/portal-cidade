package portal.categoria;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categorias")
public class CategoriaController {
    private final CategoriaRepository repository;

    public CategoriaController(CategoriaRepository repository) { this.repository = repository; }

    @GetMapping
    public List<CategoriaResponse> listar() {
        return repository.findAll().stream()
                .map(c -> new CategoriaResponse(c.getId(), c.getNome(), c.getDescricao())).toList();
    }

    public record CategoriaResponse(Long id, String nome, String descricao) {}
}
