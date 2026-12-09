package com.universidade.achadoseperdidos.dto;

import java.time.LocalDate;

import com.universidade.achadoseperdidos.model.enums.Situacao;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

public class ObjetoRequestDTO {

    @NotBlank(message = "O nome é obrigatório")
    @Size(max = 100)
    private String nome;

    @Size(max = 255)
    private String descricao;

    @NotBlank(message = "O local é obrigatório")
    @Size(max = 255)
    private String localEncontrado;

    @NotNull(message = "A data é obrigatória")
    @PastOrPresent(message = "A data não pode ser futura")
    private LocalDate dataEncontrado;

    @NotNull(message = "A situação é obrigatória")
    private Situacao situacao;

    @NotNull(message = "A categoria é obrigatória")
    private Long categoriaId;

    public ObjetoRequestDTO() {
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public String getLocalEncontrado() {
        return localEncontrado;
    }

    public void setLocalEncontrado(String localEncontrado) {
        this.localEncontrado = localEncontrado;
    }

    public LocalDate getDataEncontrado() {
        return dataEncontrado;
    }

    public void setDataEncontrado(LocalDate dataEncontrado) {
        this.dataEncontrado = dataEncontrado;
    }

    public Situacao getSituacao() {
        return situacao;
    }

    public void setSituacao(Situacao situacao) {
        this.situacao = situacao;
    }

    public Long getCategoriaId() {
        return categoriaId;
    }

    public void setCategoriaId(Long categoriaId) {
        this.categoriaId = categoriaId;
    }
}
