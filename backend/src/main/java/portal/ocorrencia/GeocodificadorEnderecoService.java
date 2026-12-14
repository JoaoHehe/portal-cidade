package portal.ocorrencia;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.text.Normalizer;
import java.util.Set;
import java.util.HashSet;
import java.util.Arrays;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import portal.erro.RegraDeNegocioException;
import portal.ocorrencia.dto.PontoGeocodificadoResponse;

@Service
public class GeocodificadorEnderecoService {
    private static final long INTERVALO_MINIMO_MS = 1_100;
    private static final int LIMITE_CACHE = 200;
    // Pontos de referência validados em fontes públicas; endereços de via podem não representar o portão exato.
    private static final List<ReferenciaLocal> REFERENCIAS_LOCAIS = List.of(
            new ReferenciaLocal(Set.of("alcebiades", "276"), -7.5125143, -35.3174260),
            new ReferenciaLocal(Set.of("cruz", "caboclo"), -7.5105120, -35.2966800),
            new ReferenciaLocal(Set.of("fazenda", "jardim"), -7.5252220, -35.3449170),
            new ReferenciaLocal(Set.of("pontilhao", "timbaubinha"), -7.4971414, -35.3190465));
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper json;
    private final Map<String, PontoGeocodificadoResponse> cache = new LinkedHashMap<>(16, .75f, true);
    private long ultimaConsulta;

    public GeocodificadorEnderecoService(ObjectMapper json) { this.json = json; }

    public PontoGeocodificadoResponse localizar(String endereco, String bairro) {
        String consulta = endereco.trim().replaceAll("\\s+", " ");
        String bairroInformado = bairro == null ? "" : bairro.trim().replaceAll("\\s+", " ");
        if (consulta.length() < 4 || consulta.length() > 255)
            throw new RegraDeNegocioException("Informe um endereço válido de até 255 caracteres.");
        if (bairroInformado.length() > 100)
            throw new RegraDeNegocioException("O bairro deve ter até 100 caracteres.");
        String chave = normalizar(consulta + "|" + bairroInformado);
        synchronized (cache) {
            if (cache.containsKey(chave)) return cache.get(chave);
        }
        PontoGeocodificadoResponse referenciaLocal = localizarReferenciaLocal(consulta, bairroInformado);
        if (referenciaLocal != null) {
            guardarCache(chave, referenciaLocal);
            return referenciaLocal;
        }
        try {
            List<String> consultas = new ArrayList<>();
            String consultaCompleta = consulta;
            if (!bairroInformado.isBlank() && !normalizar(consulta).contains(normalizar(bairroInformado)))
                consultaCompleta += ", " + bairroInformado;
            consultas.add(comContextoMunicipal(consultaCompleta));
            String consultaSemBairro = removerBairro(consulta, bairroInformado);
            String alternativa = comContextoMunicipal(consultaSemBairro);
            if (!normalizar(alternativa).equals(normalizar(consultas.getFirst()))) consultas.add(alternativa);

            JsonNode resultados = json.createArrayNode();
            JsonNode melhor = null;
            for (String texto : consultas) {
                resultados = buscar(texto);
                melhor = escolherResultado(resultados, consulta, bairroInformado);
                if (melhor != null) break;
            }
            if (melhor == null)
                throw new RegraDeNegocioException("Endereço não encontrado em Timbaúba. Marque o ponto manualmente no mapa.", HttpStatus.NOT_FOUND);
            PontoGeocodificadoResponse ponto = new PontoGeocodificadoResponse(
                    Double.parseDouble(melhor.path("lat").asText()),
                    Double.parseDouble(melhor.path("lon").asText()));
            synchronized (cache) {
                cache.put(chave, ponto);
                if (cache.size() > LIMITE_CACHE) cache.remove(cache.keySet().iterator().next());
            }
            return ponto;
        } catch (RegraDeNegocioException ex) {
            throw ex;
        } catch (Exception ex) {
            if (ex instanceof InterruptedException) Thread.currentThread().interrupt();
            throw new RegraDeNegocioException("Não foi possível consultar o serviço de endereços. Marque o ponto manualmente no mapa.", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private PontoGeocodificadoResponse localizarReferenciaLocal(String endereco, String bairro) {
        String texto = normalizar(endereco + " " + bairro);
        Set<String> palavras = new HashSet<>(Arrays.asList(texto.split(" ")));
        for (ReferenciaLocal referencia : REFERENCIAS_LOCAIS) {
            if (palavras.containsAll(referencia.termos()))
                return new PontoGeocodificadoResponse(referencia.latitude(), referencia.longitude());
        }
        return null;
    }

    private void guardarCache(String chave, PontoGeocodificadoResponse ponto) {
        synchronized (cache) {
            cache.put(chave, ponto);
            if (cache.size() > LIMITE_CACHE) cache.remove(cache.keySet().iterator().next());
        }
    }

    private JsonNode buscar(String consulta) throws Exception {
        aguardarLimiteDeUso();
        String query = URLEncoder.encode(consulta, StandardCharsets.UTF_8);
        String url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&countrycodes=br&bounded=1&viewbox=-35.4344,-7.4219,-35.2081,-7.6201&q=" + query;
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(10))
                .header("User-Agent", "PortalCidadaoTimbauba/1.0 (geocoding de enderecos informados no portal)")
                .header("Accept", "application/json")
                .GET().build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) throw new IllegalStateException("Nominatim HTTP " + response.statusCode());
        return json.readTree(response.body());
    }

    private JsonNode escolherResultado(JsonNode resultados, String endereco, String bairro) {
        JsonNode melhor = null;
        int melhorPontuacao = Integer.MIN_VALUE;
        String enderecoEsperado = normalizar(endereco);
        String ruaEsperada = normalizar(endereco.split(",", 2)[0]);
        String bairroEsperado = normalizar(bairro);
        for (JsonNode resultado : resultados) {
            JsonNode local = resultado.path("address");
            String display = normalizar(resultado.path("display_name").asText());
            String municipio = normalizar(local.path("town").asText() + " " + local.path("city").asText()
                    + " " + local.path("village").asText() + " " + local.path("municipality").asText()
                    + " " + local.path("city_district").asText());
            if (!municipio.contains("timbauba")) continue;
            String rua = normalizar(local.path("road").asText());
            String bairroDoResultado = normalizar(local.path("neighbourhood").asText() + " "
                    + local.path("suburb").asText() + " " + local.path("quarter").asText()
                    + " " + local.path("residential").asText());
            int pontuacao = 0;
            if (!ruaEsperada.isBlank() && !rua.isBlank() && (ruaEsperada.contains(rua) || rua.contains(ruaEsperada))) pontuacao += 100;
            if (!bairroEsperado.isBlank() && bairroDoResultado.contains(bairroEsperado)) pontuacao += 50;
            if (display.contains(enderecoEsperado)) pontuacao += 15;
            if (resultado.path("type").asText().equals("house")) pontuacao += 20;
            if (pontuacao == 0) continue;
            if (pontuacao > melhorPontuacao) { melhor = resultado; melhorPontuacao = pontuacao; }
        }
        return melhor;
    }

    private String removerBairro(String endereco, String bairro) {
        String semBairro = endereco;
        if (!bairro.isBlank()) semBairro = semBairro.replaceAll("(?i)\\s*,?\\s*" + java.util.regex.Pattern.quote(bairro), "");
        String[] partes = semBairro.split(",");
        if (partes.length > 1 && !partes[partes.length - 1].matches(".*\\d.*"))
            semBairro = String.join(",", java.util.Arrays.copyOf(partes, partes.length - 1));
        return semBairro.trim().replaceAll("\\s+", " ").replaceAll(",\\s*$", "");
    }

    private String comContextoMunicipal(String consulta) {
        return normalizar(consulta).matches(".*\\btimba[u]?ba\\b.*")
                ? consulta : consulta + ", Timbaúba, Pernambuco, Brasil";
    }

    private String normalizar(String valor) {
        return Normalizer.normalize(valor == null ? "" : valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(java.util.Locale.ROOT)
                .replaceAll("[^a-z0-9]+", " ").trim().replaceAll("\\s+", " ");
    }

    private void aguardarLimiteDeUso() {
        synchronized (this) {
            long espera = INTERVALO_MINIMO_MS - (System.currentTimeMillis() - ultimaConsulta);
            try { if (espera > 0) Thread.sleep(espera); }
            catch (InterruptedException ex) { Thread.currentThread().interrupt(); throw new RegraDeNegocioException("Busca de endereço interrompida.", HttpStatus.SERVICE_UNAVAILABLE); }
            ultimaConsulta = System.currentTimeMillis();
        }
    }

    private record ReferenciaLocal(Set<String> termos, double latitude, double longitude) {}
}
