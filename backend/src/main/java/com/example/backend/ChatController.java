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
        
        // Log mínimo: solo metadatos, nunca el contenido (cifrado o no)
        System.out.println("📩 Mensaje recibido para la sala [" + salaId + "] tipo=" + mensaje.getTipo() + " remitente=" + mensaje.getRemitente());

        // Repetidor ciego: reenvía el objeto tal cual llegó, sin inspeccionar ni procesar el payload
        messagingTemplate.convertAndSend("/topic/sala/" + salaId, mensaje);
    }
}