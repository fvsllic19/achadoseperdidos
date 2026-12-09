package com.universidade.achadoseperdidos.controller;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.universidade.achadoseperdidos.model.Categoria;
import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.Usuario;
import com.universidade.achadoseperdidos.model.enums.Perfil;
import com.universidade.achadoseperdidos.model.enums.Situacao;
import com.universidade.achadoseperdidos.repository.CategoriaRepository;
import com.universidade.achadoseperdidos.repository.ObjetoRepository;
import com.universidade.achadoseperdidos.repository.UsuarioRepository;
import com.universidade.achadoseperdidos.security.jwt.JwtService;

import java.util.List;

@SpringBootTest
@ActiveProfiles("test")
class ObjetoControllerSecurityTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private ObjetoRepository objetoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;
    private String adminToken;
    private String usuarioToken;
    private Categoria categoria;
    private Objeto objetoDisponivel;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

        objetoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();

        Usuario admin = usuarioRepository.save(new Usuario(
                "admin@universidade.com",
                passwordEncoder.encode("senha123"),
                Perfil.ADMIN
        ));

        Usuario comum = usuarioRepository.save(new Usuario(
                "usuario@universidade.com",
                passwordEncoder.encode("senha123"),
                Perfil.USUARIO
        ));

        categoria = categoriaRepository.save(new Categoria("Eletronicos", "Aparelhos eletronicos"));

        objetoDisponivel = objetoRepository.save(new Objeto(
                "Celular",
                "Celular preto",
                "Biblioteca",
                LocalDate.of(2026, 12, 1),
                Situacao.DISPONIVEL,
                admin,
                categoria
        ));

        adminToken = jwtService.gerarToken(new UsernamePasswordAuthenticationToken(
                admin.getEmail(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        ));

        usuarioToken = jwtService.gerarToken(new UsernamePasswordAuthenticationToken(
                comum.getEmail(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_USUARIO"))
        ));
    }

    @Test
    void deveRetornar401QuandoSemToken() throws Exception {
        mockMvc.perform(get("/objetos/disponiveis"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void devePermitirUsuarioConsultarDisponiveisECategorias() throws Exception {
        mockMvc.perform(get("/objetos/disponiveis")
                        .header("Authorization", "Bearer " + usuarioToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].nome").value("Celular"));

        mockMvc.perform(get("/categorias")
                        .header("Authorization", "Bearer " + usuarioToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nome").value("Eletronicos"));
    }

    @Test
    void deveRetornar403QuandoUsuarioTentarAcessarRotasAdmin() throws Exception {
        mockMvc.perform(get("/objetos")
                        .header("Authorization", "Bearer " + usuarioToken))
                .andExpect(status().isForbidden());

        String novoObjeto = """
                {
                  "nome": "Notebook",
                  "descricao": "Cinza",
                  "localEncontrado": "Laboratorio",
                  "dataEncontrado": "%s",
                  "situacao": "DISPONIVEL",
                  "categoriaId": %d
                }
                """.formatted(LocalDate.now().minusDays(1), categoria.getId());

        mockMvc.perform(post("/objetos")
                        .header("Authorization", "Bearer " + usuarioToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(novoObjeto))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/objetos/{id}", objetoDisponivel.getId())
                        .header("Authorization", "Bearer " + usuarioToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void devePermitirAdminCriarListarERemoverObjetos() throws Exception {
        String novoObjeto = """
                {
                  "nome": "Fone Bluetooth",
                  "descricao": "Preto",
                  "localEncontrado": "Cantina",
                  "dataEncontrado": "%s",
                  "situacao": "DISPONIVEL",
                  "categoriaId": %d
                }
                """.formatted(LocalDate.now().minusDays(1), categoria.getId());

        mockMvc.perform(post("/objetos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(novoObjeto))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Fone Bluetooth"));

        mockMvc.perform(get("/objetos")
                        .param("nome", "fone")
                        .param("situacao", "DISPONIVEL")
                        .param("localEncontrado", "cant")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(delete("/objetos/{id}", objetoDisponivel.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveAceitarPreflightCorsDaOrigemDoFrontend() throws Exception {
        mockMvc.perform(options("/objetos")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "Authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
