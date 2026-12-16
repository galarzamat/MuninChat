package com.example.backend;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // Habilita el broker en memoria para destinos que comiencen con /topic
        config.enableSimpleBroker("/topic");
        
        // Prefijo para enviar mensajes desde el cliente hacia los métodos @MessageMapping
        config.setApplicationDestinationPrefixes("/app");
        
        // Prefijo opcional para usuarios específicos
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Endpoint WebSocket nativo sin SockJS
        registry.addEndpoint("/chat-room")
                .setAllowedOriginPatterns("*");
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registry) {
        // Ampliamos el límite (por defecto 64 KB) para permitir imágenes/archivos cifrados en Base64
        int limiteBytes = 5 * 1024 * 1024; // 5 MB
        registry.setMessageSizeLimit(limiteBytes);
        registry.setSendBufferSizeLimit(limiteBytes);
        registry.setSendTimeLimit(20 * 1000);
    }
}