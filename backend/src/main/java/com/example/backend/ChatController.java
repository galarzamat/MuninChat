package com.example.backend;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class ChatController {

    @MessageMapping("/enviar/{salaId}")       // el cliente publica a /app/chat.send
    @SendTo("/topic/sala{salaId}")          // se retransmite a los suscriptos a /topic/messages
    public Mensaje reenviarMensaje(
        @DestinationVariable("salaId") String salaId,
        Mensaje mensaje){

            return mensaje;
        }
    
}
