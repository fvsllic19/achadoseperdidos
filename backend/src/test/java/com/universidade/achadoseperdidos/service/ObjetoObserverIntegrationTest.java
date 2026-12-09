package com.universidade.achadoseperdidos.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.universidade.achadoseperdidos.dto.ObjetoRequestDTO;
import com.universidade.achadoseperdidos.model.Categoria;
import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.Usuario;
import com.universidade.achadoseperdidos.model.enums.Perfil;
import com.universidade.achadoseperdidos.model.enums.Situacao;
import com.universidade.achadoseperdidos.observer.ObjetoDevolvidoEvent;
import com.universidade.achadoseperdidos.repository.CategoriaRepository;
import com.universidade.achadoseperdidos.repository.ObjetoRepository;
import com.universidade.achadoseperdidos.repository.UsuarioRepository;
import com.universidade.achadoseperdidos.service.exception.RecursoNaoEncontradoException;

@SpringBootTest
@ActiveProfiles("test")
class ObjetoObserverIntegrationTest {

    @TestConfiguration
    static class ObserverTestConfig {

        @Bean
        EventoDevolucaoRecorder eventoDevolucaoRecorder() {
            return new EventoDevolucaoRecorder();
        }
    }

    static class EventoDevolucaoRecorder {
        private final List<ObjetoDevolvidoEvent> eventos = new ArrayList<>();

        @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
        public void registrar(ObjetoDevolvidoEvent evento) {
            eventos.add(evento);
        }

        public List<ObjetoDevolvidoEvent> getEventos() {
            return eventos;
        }

        public void limpar() {
            eventos.clear();
        }
    }

    @Autowired
    private ObjetoService objetoService;

    @Autowired
    private ObjetoRepository objetoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private EventoDevolucaoRecorder recorder;

    private Categoria categoria;
    private Objeto objeto;

    @BeforeEach
    void setUp() {
        recorder.limpar();
        objetoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();

        Usuario admin = usuarioRepository.save(new Usuario(
                "admin@universidade.com",
                "hash",
                Perfil.ADMIN
        ));

        categoria = categoriaRepository.save(new Categoria("Eletronicos", "Aparelhos"));

        objeto = objetoRepository.save(new Objeto(
                "Celular", "Preto", "Biblioteca",
                LocalDate.now().minusDays(1), Situacao.DISPONIVEL, admin, categoria));
    }

    @Test
    void deveDispararEventoAposCommitApenasNaTransicaoDisponivelParaDevolvido() {
        ObjetoRequestDTO requestDevolucao = criarRequest(Situacao.DEVOLVIDO, categoria.getId());

        objetoService.atualizar(objeto.getId(), requestDevolucao);

        assertThat(recorder.getEventos()).hasSize(1);
        assertThat(recorder.getEventos().get(0).getId()).isEqualTo(objeto.getId());
        assertThat(recorder.getEventos().get(0).getNome()).isEqualTo("Celular");

        // Reatualizar ja DEVOLVIDO nao deve re-disparar evento
        objetoService.atualizar(objeto.getId(), criarRequest(Situacao.DEVOLVIDO, categoria.getId()));
        assertThat(recorder.getEventos()).hasSize(1);
    }

    @Test
    void naoDeveDispararEventoQuandoOcorrerRollback() {
        ObjetoRequestDTO requestInvalido = criarRequest(Situacao.DEVOLVIDO, 99999L);

        assertThatThrownBy(() -> objetoService.atualizar(objeto.getId(), requestInvalido))
                .isInstanceOf(RecursoNaoEncontradoException.class);

        assertThat(recorder.getEventos()).isEmpty();
    }

    private ObjetoRequestDTO criarRequest(Situacao situacao, Long categoriaId) {
        ObjetoRequestDTO dto = new ObjetoRequestDTO();
        dto.setNome("Celular");
        dto.setDescricao("Atualizado");
        dto.setLocalEncontrado("Biblioteca");
        dto.setDataEncontrado(LocalDate.now().minusDays(1));
        dto.setSituacao(situacao);
        dto.setCategoriaId(categoriaId);
        return dto;
    }
}
