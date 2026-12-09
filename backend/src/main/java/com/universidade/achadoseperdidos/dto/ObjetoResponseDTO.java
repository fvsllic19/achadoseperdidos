package com.universidade.achadoseperdidos.dto;

import java.time.LocalDate;

import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.enums.Situacao;

public class ObjetoResponseDTO {

    private Long id;
    private String nome;
    private String descricao;
    private String localEncontrado;
    private LocalDate dataEncontrado;
    private Situacao situacao;
    private CategoriaDTO categoria;

    public ObjetoResponseDTO() {
    }

    public ObjetoResponseDTO(Long id, String nome,
                             String descricao,
                             String localEncontrado,
                             LocalDate dataEncontrado,
                             Situacao situacao,
                             CategoriaDTO categoria) {

        this.id = id;
        this.nome = nome;
        this.descricao = descricao;
        this.localEncontrado = localEncontrado;
        this.dataEncontrado = dataEncontrado;
        this.situacao = situacao;
        this.categoria = categoria;
    }

    public static ObjetoResponseDTO fromEntity(Objeto objeto) {
        return new ObjetoResponseDTO(
                objeto.getId(),
                objeto.getNome(),
                objeto.getDescricao(),
                objeto.getLocalEncontrado(),
                objeto.getDataEncontrado(),
                objeto.getSituacao(),
                CategoriaDTO.fromEntity(objeto.getCategoria())
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public CategoriaDTO getCategoria() {
        return categoria;
    }

    public void setCategoria(CategoriaDTO categoria) {
        this.categoria = categoria;
    }
}
