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
        
        System.out.println("📩 Mensaje recibido para la sala [" + salaId + "]: " + mensaje.getTexto());

        // Enviamos manualmente al topic de la sala específica
        messagingTemplate.convertAndSend("/topic/sala/" + salaId, mensaje);
    }
}