package com.universidade.achadoseperdidos.repository.spec;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.enums.Situacao;

public final class ObjetoSpecification {

    private ObjetoSpecification() {
    }

    public static Specification<Objeto> comFiltros(
            String nome,
            Situacao situacao,
            LocalDate dataEncontrado,
            Long categoriaId,
            String localEncontrado) {

        List<Specification<Objeto>> specs = new ArrayList<>();

        if (nome != null && !nome.isBlank()) {
            String termo = "%" + nome.trim().toLowerCase() + "%";
            specs.add((root, query, cb) -> cb.like(cb.lower(root.get("nome")), termo));
        }

        if (situacao != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("situacao"), situacao));
        }

        if (dataEncontrado != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("dataEncontrado"), dataEncontrado));
        }

        if (categoriaId != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("categoria").get("id"), categoriaId));
        }

        if (localEncontrado != null && !localEncontrado.isBlank()) {
            String termoLocal = "%" + localEncontrado.trim().toLowerCase() + "%";
            specs.add((root, query, cb) -> cb.like(cb.lower(root.get("localEncontrado")), termoLocal));
        }

        return Specification.allOf(specs);
    }
}
