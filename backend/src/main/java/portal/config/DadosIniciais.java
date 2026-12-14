package portal.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import portal.categoria.Categoria;
import portal.categoria.CategoriaRepository;
import portal.ocorrencia.Localizacao;
import portal.ocorrencia.Ocorrencia;
import portal.ocorrencia.OcorrenciaRepository;
import portal.ocorrencia.Prioridade;
import portal.ocorrencia.StatusOcorrencia;
import portal.usuario.Perfil;
import portal.usuario.Usuario;
import portal.usuario.UsuarioRepository;

// CommandLineRunner = "rode o método run() uma vez, logo depois que o app subir".
// Cria contas locais para demonstração do Portal do Cidadão de Timbaúba.
// Num sistema real, NUNCA deixaríamos senhas fixas no código.
@Component
public class DadosIniciais implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;
    private final CategoriaRepository categoriaRepository;
    private final OcorrenciaRepository ocorrenciaRepository;

    public DadosIniciais(UsuarioRepository usuarioRepository,
                         PasswordEncoder passwordEncoder,
                         JdbcTemplate jdbcTemplate,
                         CategoriaRepository categoriaRepository,
                         OcorrenciaRepository ocorrenciaRepository) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
        this.categoriaRepository = categoriaRepository;
        this.ocorrenciaRepository = ocorrenciaRepository;
    }

    @Override
    public void run(String... args) {
        // nome, e-mail, senha, perfil, sigla do departamento (null = nenhum)
        criarSeNaoExistir("Administração de Timbaúba", "admin@timbauba.example", "admin123", Perfil.ADMIN, null);
        criarSeNaoExistir("Equipe de Obras de Timbaúba", "obras@timbauba.example", "func123", Perfil.FUNCIONARIO, "SEINFRA");
        criarSeNaoExistir("Equipe de Iluminação de Timbaúba", "iluminacao@timbauba.example", "func123", Perfil.FUNCIONARIO, "ILUMIN");
        criarSeNaoExistir("Cidadão de Demonstração", "cidadao@timbauba.example", "cidadao123", Perfil.CIDADAO, null);
        criarOcorrenciasDeDemonstracao();
    }

    private void criarOcorrenciasDeDemonstracao() {
        Usuario cidadao = usuarioRepository.findByEmail("cidadao@timbauba.example").orElseThrow();
        criarOcorrenciaSeNaoExistir(cidadao, "DEMO-TIM-001", "Buraco na via próximo à praça", "Infraestrutura",
                "Buraco na via próximo à praça", "Centro", "Praça Siqueira Campos, Centro, Timbaúba - PE",
                -7.5052463, -35.3122018, StatusOcorrencia.RECEBIDO, Prioridade.ALTA);
        criarOcorrenciaSeNaoExistir(cidadao, "DEMO-TIM-002", "Poste apagado na rua", "Iluminação",
                "Trecho da rua está sem iluminação à noite.", "Ozanam", "Rua Luiz Gonzaga, Ozanam, Timbaúba - PE",
                -7.4972783, -35.3089575, StatusOcorrencia.EM_ANALISE, Prioridade.MEDIA);
        criarOcorrenciaSeNaoExistir(cidadao, "DEMO-TIM-003", "Descarte irregular de entulho", "Limpeza",
                "Entulho acumulado próximo às residências.", "Timbaubinha", "Área do pontilhão, Timbaubinha, Timbaúba - PE",
                -7.4971414, -35.3190465, StatusOcorrencia.ENCAMINHADO, Prioridade.MEDIA);
        criarOcorrenciaSeNaoExistir(cidadao, "DEMO-TIM-004", "Bueiro entupido", "Saneamento",
                "A água da chuva está acumulando junto ao meio-fio.", "Alto do Cruzeiro", "Rua do Cruzeiro, Alto do Cruzeiro, Timbaúba - PE",
                -7.5092910, -35.3211660, StatusOcorrencia.EM_EXECUCAO, Prioridade.URGENTE);
    }

    private void criarOcorrenciaSeNaoExistir(Usuario cidadao, String protocolo, String titulo, String categoriaNome,
            String descricao, String bairro, String endereco, double latitude, double longitude,
            StatusOcorrencia status, Prioridade prioridade) {
        if (ocorrenciaRepository.existsByProtocolo(protocolo)) return;

        Categoria categoria = categoriaRepository.findAll().stream()
                .filter(item -> item.getNome().equals(categoriaNome))
                .findFirst().orElseThrow();
        Localizacao localizacao = new Localizacao();
        localizacao.setLatitude(latitude);
        localizacao.setLongitude(longitude);
        localizacao.setEndereco(endereco);
        localizacao.setBairro(bairro);

        Ocorrencia ocorrencia = new Ocorrencia();
        ocorrencia.setProtocolo(protocolo);
        ocorrencia.setTitulo(titulo);
        ocorrencia.setDescricao(descricao);
        ocorrencia.setCategoria(categoria);
        ocorrencia.setCidadao(cidadao);
        ocorrencia.setLocalizacao(localizacao);
        ocorrencia.setStatus(status);
        ocorrencia.setPrioridade(prioridade);
        ocorrenciaRepository.save(ocorrencia);
    }

    private void criarSeNaoExistir(String nome, String email, String senha,
                                   Perfil perfil, String siglaDepartamento) {

        // Se já existe, não faz nada. Assim, rodar o app várias vezes
        // não cria usuários repetidos.
        if (usuarioRepository.existsByEmail(email)) {
            return;
        }

        Usuario usuario = new Usuario();
        usuario.setNome(nome);
        usuario.setEmail(email);
        usuario.setSenhaHash(passwordEncoder.encode(senha));
        usuario.setPerfil(perfil);

        // Funcionários pertencem a um departamento. Buscamos o id pela sigla
        // (SEINFRA, ILUMIN...) que cadastramos na migration V2.
        if (siglaDepartamento != null) {
            Long idDepartamento = jdbcTemplate.queryForObject(
                    "SELECT id FROM departamento WHERE sigla = ?",
                    Long.class,
                    siglaDepartamento);
            usuario.setDepartamentoId(idDepartamento);
        }

        usuarioRepository.save(usuario);
    }
}
