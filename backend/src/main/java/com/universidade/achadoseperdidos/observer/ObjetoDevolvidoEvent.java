package com.universidade.achadoseperdidos.observer;

public class ObjetoDevolvidoEvent {

    private final Long id;
    private final String nome;

    public ObjetoDevolvidoEvent(Long id, String nome) {
        this.id = id;
        this.nome = nome;
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }
}
