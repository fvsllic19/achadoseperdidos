package com.universidade.achadoseperdidos.observer;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ObjetoObserver {

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void notificarDevolucao(ObjetoDevolvidoEvent evento) {
        System.out.println(
                "Objeto devolvido: " + evento.getNome()
                        + " | ID: " + evento.getId()
        );
    }
}
