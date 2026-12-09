package com.universidade.achadoseperdidos.controller;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.universidade.achadoseperdidos.dto.ObjetoRequestDTO;
import com.universidade.achadoseperdidos.dto.ObjetoResponseDTO;
import com.universidade.achadoseperdidos.model.enums.Situacao;
import com.universidade.achadoseperdidos.service.ObjetoService;

@RestController
@RequestMapping("/objetos")
@Tag(name = "Objetos")
public class ObjetoController {

    private final ObjetoService objetoService;

    public ObjetoController(ObjetoService objetoService) {
        this.objetoService = objetoService;
    }

    @GetMapping
    @Operation(summary = "Lista objetos com filtros dinâmicos combináveis e paginação. Exige perfil ADMIN")
    public ResponseEntity<Page<ObjetoResponseDTO>> listar(
            @RequestParam(required = false) String nome,
            @RequestParam(required = false) Situacao situacao,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataEncontrado,
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) String localEncontrado,
            Pageable pageable) {

        return ResponseEntity.ok(
                objetoService.listarComFiltros(
                        nome, situacao, dataEncontrado, categoriaId, localEncontrado, pageable));
    }

    @GetMapping("/disponiveis")
    @Operation(summary = "Lista os objetos disponíveis com filtros dinâmicos opcionais e paginação")
    public ResponseEntity<Page<ObjetoResponseDTO>> listarDisponiveis(
            @RequestParam(required = false) String nome,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataEncontrado,
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) String localEncontrado,
            Pageable pageable) {

        return ResponseEntity.ok(
                objetoService.listarDisponiveisComFiltros(
                        nome, dataEncontrado, categoriaId, localEncontrado, pageable));
    }

    @GetMapping("/buscar")
    @Operation(summary = "Pesquisa objetos pelo nome")
    public ResponseEntity<?> buscarPorNome(@RequestParam String nome) {
        List<ObjetoResponseDTO> objetos = objetoService.buscarPorNome(nome);

        if (objetos.isEmpty()) {
            return ResponseEntity.ok("Objeto não encontrado");
        }

        return ResponseEntity.ok(objetos);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Busca um objeto pelo ID. Exige perfil ADMIN")
    public ResponseEntity<ObjetoResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(objetoService.buscarPorId(id));
    }

    @PostMapping
    @Operation(summary = "Cadastra um objeto. Exige perfil ADMIN")
    public ResponseEntity<ObjetoResponseDTO> criar(
            @Valid @RequestBody ObjetoRequestDTO request,
            Principal principal) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(objetoService.criar(request, principal.getName()));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualiza um objeto. Exige perfil ADMIN")
    public ResponseEntity<ObjetoResponseDTO> atualizar(
            @PathVariable Long id,
            @Valid @RequestBody ObjetoRequestDTO request) {

        return ResponseEntity.ok(objetoService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Remove um objeto. Exige perfil ADMIN")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        objetoService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
