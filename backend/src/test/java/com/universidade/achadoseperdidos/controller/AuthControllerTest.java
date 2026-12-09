package com.universidade.achadoseperdidos.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.universidade.achadoseperdidos.model.Usuario;
import com.universidade.achadoseperdidos.model.enums.Perfil;
import com.universidade.achadoseperdidos.repository.ObjetoRepository;
import com.universidade.achadoseperdidos.repository.UsuarioRepository;

@SpringBootTest
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private ObjetoRepository objetoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

        objetoRepository.deleteAll();
        usuarioRepository.deleteAll();

        usuarioRepository.save(new Usuario(
                "admin@universidade.com",
                passwordEncoder.encode("senha123"),
                Perfil.ADMIN
        ));
    }

    @Test
    void deveAutenticarComCredenciaisValidasERetornarTokenEPapel() throws Exception {
        String payload = """
                {
                  "email": "admin@universidade.com",
                  "senha": "senha123"
                }
                """;

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.expiresIn").value(3600))
                .andExpect(jsonPath("$.email").value("admin@universidade.com"))
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void deveRetornar401ParaCredenciaisInvalidas() throws Exception {
        String payload = """
                {
                  "email": "admin@universidade.com",
                  "senha": "errada"
                }
                """;

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveCadastrarNovoUsuarioSempreComPapelUsuario() throws Exception {
        String payload = """
                {
                  "email": "aluno@universidade.com",
                  "senha": "segura123"
                }
                """;

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.email").value("aluno@universidade.com"))
                .andExpect(jsonPath("$.role").value("USUARIO"));

        Usuario salvo = usuarioRepository.findByEmail("aluno@universidade.com").orElseThrow();
        assertThat(salvo.getRole()).isEqualTo(Perfil.USUARIO);
        assertThat(passwordEncoder.matches("segura123", salvo.getSenha())).isTrue();
    }

    @Test
    void deveRejeitarCadastroComEmailDuplicado() throws Exception {
        String payload = """
                {
                  "email": "admin@universidade.com",
                  "senha": "segura123"
                }
                """;

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest());
    }
}
