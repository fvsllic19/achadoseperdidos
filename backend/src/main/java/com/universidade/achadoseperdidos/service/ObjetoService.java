package com.universidade.achadoseperdidos.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.universidade.achadoseperdidos.dto.ObjetoRequestDTO;
import com.universidade.achadoseperdidos.dto.ObjetoResponseDTO;
import com.universidade.achadoseperdidos.model.Categoria;
import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.Usuario;
import com.universidade.achadoseperdidos.model.enums.Situacao;
import com.universidade.achadoseperdidos.observer.ObjetoDevolvidoEvent;
import com.universidade.achadoseperdidos.repository.ObjetoRepository;
import com.universidade.achadoseperdidos.repository.UsuarioRepository;
import com.universidade.achadoseperdidos.repository.spec.ObjetoSpecification;
import com.universidade.achadoseperdidos.service.exception.RecursoNaoEncontradoException;
import com.universidade.achadoseperdidos.service.exception.RegraNegocioException;

@Service
public class ObjetoService {

    private final ObjetoRepository objetoRepository;
    private final UsuarioRepository usuarioRepository;
    private final CategoriaService categoriaService;
    private final ApplicationEventPublisher eventPublisher;

    public ObjetoService(ObjetoRepository objetoRepository,
                         UsuarioRepository usuarioRepository,
                         CategoriaService categoriaService,
                         ApplicationEventPublisher eventPublisher) {
        this.objetoRepository = objetoRepository;
        this.usuarioRepository = usuarioRepository;
        this.categoriaService = categoriaService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> listar(Pageable pageable) {
        return objetoRepository.findAll(pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> listarComFiltros(
            String nome,
            Situacao situacao,
            LocalDate dataEncontrado,
            Long categoriaId,
            String localEncontrado,
            Pageable pageable) {

        Specification<Objeto> spec = ObjetoSpecification.comFiltros(
                nome, situacao, dataEncontrado, categoriaId, localEncontrado);

        return objetoRepository.findAll(spec, pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> listarDisponiveis(Pageable pageable) {
        return objetoRepository
                .findBySituacao(Situacao.DISPONIVEL, pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> listarDisponiveisComFiltros(
            String nome,
            LocalDate dataEncontrado,
            Long categoriaId,
            String localEncontrado,
            Pageable pageable) {

        Specification<Objeto> spec = ObjetoSpecification.comFiltros(
                nome, Situacao.DISPONIVEL, dataEncontrado, categoriaId, localEncontrado);

        return objetoRepository.findAll(spec, pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public ObjetoResponseDTO buscarPorId(Long id) {
        return ObjetoResponseDTO.fromEntity(buscarEntidadePorId(id));
    }

    @Transactional(readOnly = true)
    public List<ObjetoResponseDTO> buscarPorNome(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new RegraNegocioException("Informe o nome do objeto");
        }

        return objetoRepository
                .findByNomeContainingIgnoreCase(nome)
                .stream()
                .map(ObjetoResponseDTO::fromEntity)
                .toList();
    }

    @Transactional
    public ObjetoResponseDTO criar(ObjetoRequestDTO request, String email) {
        Categoria categoria = categoriaService.buscarEntidadePorId(request.getCategoriaId());

        Usuario responsavel = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado"));

        Objeto objeto = new Objeto(
                request.getNome(),
                request.getDescricao(),
                request.getLocalEncontrado(),
                request.getDataEncontrado(),
                request.getSituacao(),
                responsavel,
                categoria
        );

        return ObjetoResponseDTO.fromEntity(objetoRepository.save(objeto));
    }

    @Transactional
    public ObjetoResponseDTO atualizar(Long id, ObjetoRequestDTO request) {
        Objeto objeto = buscarEntidadePorId(id);

        Situacao situacaoAnterior = objeto.getSituacao();

        Categoria categoria = categoriaService.buscarEntidadePorId(request.getCategoriaId());

        objeto.setNome(request.getNome());
        objeto.setDescricao(request.getDescricao());
        objeto.setLocalEncontrado(request.getLocalEncontrado());
        objeto.setDataEncontrado(request.getDataEncontrado());
        objeto.setSituacao(request.getSituacao());
        objeto.setCategoria(categoria);

        Objeto objetoSalvo = objetoRepository.save(objeto);

        // Observer: publica o evento quando o objeto transita de DISPONIVEL para DEVOLVIDO
        if (situacaoAnterior == Situacao.DISPONIVEL
                && objetoSalvo.getSituacao() == Situacao.DEVOLVIDO) {

            eventPublisher.publishEvent(
                    new ObjetoDevolvidoEvent(
                            objetoSalvo.getId(),
                            objetoSalvo.getNome()
                    )
            );
        }

        return ObjetoResponseDTO.fromEntity(objetoSalvo);
    }

    @Transactional
    public void remover(Long id) {
        Objeto objeto = buscarEntidadePorId(id);
        objetoRepository.delete(objeto);
    }

    @Transactional(readOnly = true)
    public Objeto buscarEntidadePorId(Long id) {
        return objetoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Objeto não encontrado"));
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> filtrarPorNome(String nome, Pageable pageable) {
        return objetoRepository
                .findByNomeContainingIgnoreCase(nome, pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> filtrarPorSituacao(Situacao situacao, Pageable pageable) {
        return objetoRepository
                .findBySituacao(situacao, pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<ObjetoResponseDTO> filtrarPorData(LocalDate dataEncontrado, Pageable pageable) {
        return objetoRepository
                .findByDataEncontrado(dataEncontrado, pageable)
                .map(ObjetoResponseDTO::fromEntity);
    }
}
