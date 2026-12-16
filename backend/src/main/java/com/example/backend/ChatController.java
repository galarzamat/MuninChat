package com.example.backend;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/enviar/{salaId}")
    public void recibirYReenviar(
            @DestinationVariable("salaId") String salaId, 
            Mensaje mensaje) {
        
        int bytesPayload = mensaje.getTexto() != null ? mensaje.getTexto().length() : 0;
        System.out.println("📩 Sala [" + salaId + "] tipo=" + mensaje.getTipo() + " payload=" + bytesPayload + " chars");

        // Enviamos manualmente al topic de la sala específica
        messagingTemplate.convertAndSend("/topic/sala/" + salaId, mensaje);
    }
}