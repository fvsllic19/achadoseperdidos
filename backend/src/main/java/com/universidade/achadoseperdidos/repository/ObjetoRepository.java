package com.universidade.achadoseperdidos.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import com.universidade.achadoseperdidos.model.Objeto;
import com.universidade.achadoseperdidos.model.enums.Situacao;

@Repository
public interface ObjetoRepository extends JpaRepository<Objeto, Long>, JpaSpecificationExecutor<Objeto> {

    List<Objeto> findByNomeContainingIgnoreCase(String nome);

    Page<Objeto> findBySituacao(Situacao situacao, Pageable pageable);

    Page<Objeto> findByNomeContainingIgnoreCase(String nome, Pageable pageable);

    Page<Objeto> findByDataEncontrado(LocalDate dataEncontrado, Pageable pageable);
}
