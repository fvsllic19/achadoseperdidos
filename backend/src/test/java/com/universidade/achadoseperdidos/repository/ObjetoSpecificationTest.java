package com.universidade.achadoseperdidos.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import com.universidade.achadoseperdidos.model.Categoria;
import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.Usuario;
import com.universidade.achadoseperdidos.model.enums.Perfil;
import com.universidade.achadoseperdidos.model.enums.Situacao;
import com.universidade.achadoseperdidos.repository.spec.ObjetoSpecification;

@SpringBootTest
@ActiveProfiles("test")
class ObjetoSpecificationTest {

    @Autowired
    private ObjetoRepository objetoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    private Categoria eletronicos;
    private Categoria acessorios;

    @BeforeEach
    void setUp() {
        objetoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();

        Usuario admin = usuarioRepository.save(new Usuario(
                "admin@universidade.com",
                "hash",
                Perfil.ADMIN
        ));

        eletronicos = categoriaRepository.save(new Categoria("Eletronicos", "Aparelhos"));
        acessorios = categoriaRepository.save(new Categoria("Acessorios", "Uso pessoal"));

        objetoRepository.save(new Objeto(
                "Celular", "Preto", "Biblioteca",
                LocalDate.of(2026, 12, 1), Situacao.DISPONIVEL, admin, eletronicos));

        objetoRepository.save(new Objeto(
                "Carteira", "Marrom", "Cantina",
                LocalDate.of(2026, 12, 2), Situacao.DISPONIVEL, admin, acessorios));

        objetoRepository.save(new Objeto(
                "Chave", "Azul", "Estacionamento",
                LocalDate.of(2026, 12, 3), Situacao.DEVOLVIDO, admin, acessorios));
    }

    @Test
    void deveCombinarMultiplosFiltrosSimultaneamente() {
        Page<Objeto> resultado = objetoRepository.findAll(
                ObjetoSpecification.comFiltros(
                        "cart",
                        Situacao.DISPONIVEL,
                        LocalDate.of(2026, 12, 2),
                        acessorios.getId(),
                        "cant"
                ),
                PageRequest.of(0, 10)
        );

        assertThat(resultado.getTotalElements()).isEqualTo(1);
        assertThat(resultado.getContent().get(0).getNome()).isEqualTo("Carteira");
    }

    @Test
    void deveFiltrarPorSituacaoECategoriaCombinados() {
        Page<Objeto> disponiveisAcessorios = objetoRepository.findAll(
                ObjetoSpecification.comFiltros(null, Situacao.DISPONIVEL, null, acessorios.getId(), null),
                PageRequest.of(0, 10)
        );

        assertThat(disponiveisAcessorios.getContent())
                .extracting(Objeto::getNome)
                .containsExactly("Carteira");
    }

    @Test
    void deveRetornarPaginaVaziaQuandoCombinacaoNaoCorresponder() {
        Page<Objeto> vazio = objetoRepository.findAll(
                ObjetoSpecification.comFiltros("cel", Situacao.DEVOLVIDO, null, eletronicos.getId(), null),
                PageRequest.of(0, 10)
        );

        assertThat(vazio.getTotalElements()).isZero();
        assertThat(vazio.getContent()).isEmpty();
    }

    @Test
    void deveRetornarTodosQuandoNenhumFiltroInformado() {
        Page<Objeto> todos = objetoRepository.findAll(
                ObjetoSpecification.comFiltros(null, null, null, null, null),
                PageRequest.of(0, 2)
        );

        assertThat(todos.getTotalElements()).isEqualTo(3);
        assertThat(todos.getTotalPages()).isEqualTo(2);
        assertThat(todos.getContent()).hasSize(2);
    }
}
